from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from models import SourceType, CategoryType, PriorityType

# Incoming Payload from Webhook / Telephony / Bluetooth Sync
class ReportIngestSchema(BaseModel):
    id: Optional[str] = Field(None, description="UUID generated at origin (mesh-safe)")
    source_type: SourceType
    external_id: Optional[str] = None
    caller_phone: Optional[str] = "+910000000000"
    latitude: float
    longitude: float
    raw_content: str

# Structured response from Ollama
class AIClassificationResult(BaseModel):
    category: CategoryType
    priority: PriorityType
    urgency_score: int = Field(ge=1, le=10)
    summary: str

# Outgoing API Schema for Deck.gl & Frontend Dashboard
class ReportResponseSchema(BaseModel):
    id: str
    source_type: SourceType
    caller_phone: Optional[str]
    latitude: float
    longitude: float
    raw_content: str
    category: CategoryType
    priority: PriorityType
    urgency_score: int
    summary: Optional[str]
    status: str
    created_at: datetime

    class Config:
        from_attributes = True