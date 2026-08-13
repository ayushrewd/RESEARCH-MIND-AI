import sys
import time
from fastapi import APIRouter
from backend.app.config import settings
from backend.app.schemas.common import APIResponse, HealthCheckData
from backend.app.services.gemini_service import gemini_service

router = APIRouter()
START_TIME = time.time()


@router.get("", response_model=APIResponse[HealthCheckData])
async def check_health():
    """
    Returns system health status, uptime, Python runtime information, and Gemini configuration state.
    """
    uptime = round(time.time() - START_TIME, 2)
    health_data = HealthCheckData(
        status="healthy",
        version=settings.VERSION,
        environment=settings.ENVIRONMENT,
        gemini_configured=gemini_service.is_ready,
        python_version=sys.version.split()[0],
        uptime_seconds=uptime
    )
    
    return APIResponse[HealthCheckData](
        status="success",
        data=health_data,
        message="ResearchMind AI Backend is operating normally."
    )
