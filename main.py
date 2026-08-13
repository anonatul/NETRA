import asyncio
import json
from typing import List
from fastapi import FastAPI, Depends, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from database import engine, Base, get_db
from models import IncidentReport, SourceType
from schemas import ReportIngestSchema, ReportResponseSchema
from ollama_service import classify_disaster_report

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Disaster Tactical API")

# Enable CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Active SSE client listeners for real-time map updates
event_subscribers: List[asyncio.Queue] = []

@app.post("/api/v1/reports/ingest", response_model=ReportResponseSchema)
async def ingest_report(payload: ReportIngestSchema, db: Session = Depends(get_db)):
    # Deduplication check for Bluetooth Mesh / Multiple uploads
    if payload.id:
        existing = db.query(IncidentReport).filter(IncidentReport.id == payload.id).first()
        if existing:
            return existing

    # Execute AI Classification
    is_missed = payload.source_type == SourceType.TELEPHONY_MISSED_CALL
    ai_result = await classify_disaster_report(payload.raw_content, is_missed_call=is_missed)

    report = IncidentReport(
        id=payload.id,
        source_type=payload.source_type,
        external_id=payload.external_id,
        caller_phone=payload.caller_phone,
        latitude=payload.latitude,
        longitude=payload.longitude,
        raw_content=payload.raw_content,
        category=ai_result.category,
        priority=ai_result.priority,
        urgency_score=ai_result.urgency_score,
        summary=ai_result.summary
    )

    db.add(report)
    db.commit()
    db.refresh(report)

    # Broadcast to SSE clients for instant 3D map update
    report_dict = ReportResponseSchema.model_validate(report).model_dump(mode="json")
    for queue in event_subscribers:
        await queue.put(json.dumps(report_dict))

    return report

@app.get("/api/v1/reports", response_model=List[ReportResponseSchema])
def get_all_reports(limit: int = 200, db: Session = Depends(get_db)):
    return db.query(IncidentReport).order_by(IncidentReport.created_at.desc()).limit(limit).all()

# Real-time SSE Stream Endpoint for Deck.gl Map Updates
@app.get("/api/v1/reports/stream")
async def stream_reports():
    async def event_generator():
        queue = asyncio.Queue()
        event_subscribers.append(queue)
        try:
            while True:
                data = await queue.get()
                yield f"data: {data}\n\n"
        except asyncio.CancelledError:
            event_subscribers.remove(queue)

    return StreamingResponse(event_generator(), media_type="text/event-stream")