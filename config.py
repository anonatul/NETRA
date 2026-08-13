import os
from pydantic import BaseModel

class Settings(BaseModel):
    PROJECT_NAME: str = "Tactical Disaster Management Core"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./disaster_relief.db")
    OLLAMA_URL: str = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
    # Configured to use your pulled qwen3.5:9b model (or deepseek-r1:14b)
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "qwen3.5:9b")

settings = Settings()