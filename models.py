import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, Integer, DateTime, Text, Enum as SQLEnum
import enum
from database import Base

class SourceType(str, enum.Enum):
    TELEPHONY_VOICE = "TELEPHONY_VOICE"
    TELEPHONY_MISSED_CALL = "TELEPHONY_MISSED_CALL"
    BLUETOOTH_MESH = "BLUETOOTH_MESH"

class CategoryType(str, enum.Enum):
    HEALTH = "HEALTH"
    BLOCKAGE = "BLOCKAGE"
    FOOD_WATER = "FOOD_WATER"
    RESCUE = "RESCUE"
    OTHER = "OTHER"

class PriorityType(str, enum.Enum):
    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"

class IncidentReport(Base):
    __tablename__ = "incident_reports"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    source_type = Column(SQLEnum(SourceType), nullable=False)
    external_id = Column(String(100), nullable=True, index=True)
    caller_phone = Column(String(50), nullable=True)
    
    # Location coordinates
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    
    # Raw message
    raw_content = Column(Text, nullable=False)
    
    # AI Processed fields
    category = Column(SQLEnum(CategoryType), default=CategoryType.OTHER)
    priority = Column(SQLEnum(PriorityType), default=PriorityType.LOW)
    urgency_score = Column(Integer, default=1)  # Scale 1-10 (Drives 3D height)
    summary = Column(Text, nullable=True)
    
    status = Column(String(30), default="UNASSIGNED")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class MeshPeer(Base):
    __tablename__ = "mesh_peers"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    peer_id = Column(String(100), nullable=False, unique=True, index=True)
    display_name = Column(String(200), nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    last_seen = Column(DateTime, nullable=False)
    reporting_device_id = Column(String(100), nullable=False, index=True)
    synced_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))