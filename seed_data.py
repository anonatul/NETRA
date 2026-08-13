import asyncio
import random
import httpx
import sys

# Fix Windows console encoding for emoji output
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

MUMBAI_CENTER_LAT, MUMBAI_CENTER_LNG = 19.0760, 72.8777

MOCK_MESSAGES = [
    ("Building collapse near Dadar station! Multiple people trapped in rubble.", "TELEPHONY_VOICE"),
    ("Severe chest pain and heavy bleeding at Kurla West. Need ambulance urgently!", "TELEPHONY_VOICE"),
    ("Road completely blocked by fallen tree and downed power line in Bandra.", "TELEPHONY_VOICE"),
    ("Water logging reaching waist level near Sion hospital. Need rescue boat.", "TELEPHONY_VOICE"),
    ("No drinking water or food rations for 2 days in Dharavi sector 4.", "TELEPHONY_VOICE"),
    ("MISSED_CALL_SIGNAL", "TELEPHONY_MISSED_CALL"),
    ("Elderly person unresponsive at Mahim west.", "TELEPHONY_VOICE"),
    ("Trapped on roof with infant. Water rising fast near Chembur.", "TELEPHONY_VOICE"),
    ("BLUETOOTH_MESH_ALERT: Emergency medical supplies depleted at community center.", "BLUETOOTH_MESH")
]

BASE_URL = "http://localhost:8000"

async def seed_database():
    # Use a generous per-request timeout (Ollama can be slow), but NOT infinite
    timeout = httpx.Timeout(120.0, connect=10.0)

    async with httpx.AsyncClient(timeout=timeout) as client:
        # Pre-flight check: make sure the API server is reachable
        print("🔍 Checking if the API server is reachable...")
        try:
            health = await client.get(f"{BASE_URL}/docs")
            print(f"✅ API server is up (status {health.status_code})")
        except httpx.ConnectError:
            print("❌ Cannot connect to the API server at http://localhost:8000")
            print("   Make sure to start it first: uvicorn main:app --reload")
            sys.exit(1)
        except httpx.TimeoutException:
            print("❌ API server connection timed out.")
            sys.exit(1)

        url = f"{BASE_URL}/api/v1/reports/ingest"
        print("🌱 Seeding mock disaster data around Mumbai & surrounding areas...")

        success_count = 0
        fail_count = 0

        for i in range(50):
            # Scatter coordinates around Mumbai metropolitan region
            lat = MUMBAI_CENTER_LAT + random.uniform(-0.15, 0.15)
            lng = MUMBAI_CENTER_LNG + random.uniform(-0.15, 0.15)
            msg, source = random.choice(MOCK_MESSAGES)

            payload = {
                "source_type": source,
                "caller_phone": f"+9198{random.randint(10000000, 99999999)}",
                "latitude": lat,
                "longitude": lng,
                "raw_content": msg
            }

            try:
                resp = await client.post(url, json=payload)
                if resp.status_code == 200:
                    data = resp.json()
                    print(f"[{i+1}/50] ✅ Ingested: {data.get('category', '?')} (Urgency: {data.get('urgency_score', '?')})")
                    success_count += 1
                else:
                    print(f"[{i+1}/50] ⚠️  Server returned {resp.status_code}: {resp.text[:200]}")
                    fail_count += 1
            except httpx.TimeoutException:
                print(f"[{i+1}/50] ⏱️  Request timed out (Ollama may be overloaded or not running)")
                fail_count += 1
            except httpx.ConnectError:
                print(f"[{i+1}/50] ❌ Connection lost to API server. Aborting.")
                break
            except Exception as e:
                print(f"[{i+1}/50] ❌ Unexpected error: {e}")
                fail_count += 1

        print(f"\n📊 Seeding complete: {success_count} succeeded, {fail_count} failed out of 50.")

if __name__ == "__main__":
    asyncio.run(seed_database())