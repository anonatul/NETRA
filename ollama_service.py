import httpx
import json
import logging
import re
from config import settings
from schemas import AIClassificationResult
from models import CategoryType, PriorityType

logger = logging.getLogger("ollama_service")

SYSTEM_PROMPT = """
You are a tactical disaster triage AI parsing incoming voice transcripts and missed call logs.
Analyze the message and return ONLY a JSON object with this EXACT structure:
{
  "category": "HEALTH" | "BLOCKAGE" | "FOOD_WATER" | "RESCUE" | "OTHER",
  "priority": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
  "urgency_score": <Integer from 1 to 10>,
  "summary": "<1-sentence tactical summary>"
}

Urgency Scoring Rules:
- 9-10 (CRITICAL): Immediate life threat, severe hemorrhage, collapsed building trapping people, drowning.
- 7-8 (HIGH): Severe injury, medical emergency, trapped without immediate life threat, main road blocked.
- 4-6 (MEDIUM): Need for clean water, food, minor injuries, utility outage.
- 1-3 (LOW): Missed call without context, general query, minor info.

CRITICAL INSTRUCTION: DO NOT output any <think> tags, reasoning, or explanations. Output ONLY the raw JSON block starting with { and ending with }.
"""

async def classify_disaster_report(raw_text: str, is_missed_call: bool = False) -> AIClassificationResult:
    if is_missed_call or raw_text.strip() == "MISSED_CALL_SIGNAL":
        return AIClassificationResult(
            category=CategoryType.OTHER,
            priority=PriorityType.LOW,
            urgency_score=2,
            summary="Missed call signal detected. Location logged."
        )

    payload = {
        "model": settings.OLLAMA_MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Parse this emergency report:\n\"{raw_text}\""}
        ],
        "format": "json",
        "stream": False,
        "options": {"temperature": 0.1}
    }

    try:
        # Quick pre-flight: check if Ollama is reachable before the expensive chat call
        async with httpx.AsyncClient(timeout=httpx.Timeout(5.0, connect=3.0)) as probe:
            await probe.get(f"{settings.OLLAMA_URL}/")
    except Exception:
        logger.warning("Ollama is not reachable. Using fallback keyword parser.")
        return fallback_keyword_parser(raw_text)

    try:
        # Ollama is up — proceed with the AI classification (generous timeout for inference)
        async with httpx.AsyncClient(timeout=httpx.Timeout(90.0, connect=5.0)) as client:
            response = await client.post(f"{settings.OLLAMA_URL}/api/chat", json=payload)
            if response.status_code == 200:
                result_data = response.json()
                content = result_data["message"]["content"]
                
                # 1. Strip out any <think> blocks if the model still generates them
                content = re.sub(r'<think>.*?</think>', '', content, flags=re.DOTALL)
                
                # 2. Extract only the JSON bracketed area
                json_match = re.search(r'\{.*\}', content, re.DOTALL)
                if json_match:
                    content = json_match.group(0)
                    
                parsed_json = json.loads(content)
                return AIClassificationResult(**parsed_json)
            else:
                logger.error(f"Ollama returned status {response.status_code}. Falling back.")
    except Exception as e:
        logger.error(f"Ollama parsing failed: {e}. Falling back to default rules.")

    # Fallback rule-based parsing
    return fallback_keyword_parser(raw_text)

def fallback_keyword_parser(text: str) -> AIClassificationResult:
    text_lower = text.lower()
    if any(w in text_lower for w in ["bleed", "dying", "heart", "unconscious", "head injury"]):
        return AIClassificationResult(category=CategoryType.HEALTH, priority=PriorityType.CRITICAL, urgency_score=10, summary="Critical medical emergency detected.")
    elif any(w in text_lower for w in ["trapped", "collapse", "rubble", "landslide"]):
        return AIClassificationResult(category=CategoryType.RESCUE, priority=PriorityType.HIGH, urgency_score=8, summary="Trapped persons reported.")
    elif any(w in text_lower for w in ["water", "food", "ration", "hungry"]):
        return AIClassificationResult(category=CategoryType.FOOD_WATER, priority=PriorityType.MEDIUM, urgency_score=5, summary="Request for supplies.")
    return AIClassificationResult(category=CategoryType.OTHER, priority=PriorityType.LOW, urgency_score=3, summary="General incident reported.")