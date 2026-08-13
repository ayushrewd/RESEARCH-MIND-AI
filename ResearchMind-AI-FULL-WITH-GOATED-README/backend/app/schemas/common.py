from typing import Generic, Optional, TypeVar, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime

T = TypeVar('T')


class ErrorDetail(BaseModel):
    type: str
    message: str
    details: Optional[Dict[str, Any]] = None


class APIResponse(BaseModel, Generic[T]):
    """Standardized API Response wrapper."""
    status: str = Field(default="success", description="Status string: 'success' or 'error'")
    data: Optional[T] = Field(default=None, description="Response payload")
    message: Optional[str] = Field(default=None, description="Human readable message")
    error: Optional[ErrorDetail] = Field(default=None, description="Error payload if status is error")
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class HealthCheckData(BaseModel):
    status: str
    version: str
    environment: str
    gemini_configured: bool
    python_version: str
    uptime_seconds: float
