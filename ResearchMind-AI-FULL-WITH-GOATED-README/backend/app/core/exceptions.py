from typing import Any, Dict, Optional
from fastapi import Request, status
from fastapi.responses import JSONResponse
from backend.app.config import settings
from backend.app.core.logging import logger


class BaseAppException(Exception):
    """Base exception class for ResearchMind AI application errors."""

    def __init__(
        self,
        message: str,
        status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR,
        details: Optional[Dict[str, Any]] = None
    ):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.details = details or {}


class GeminiAPIException(BaseAppException):
    """Raised when interaction with Gemini API fails."""

    def __init__(self, message: str, details: Optional[Dict[str, Any]] = None):
        super().__init__(
            message=f"Gemini API Error: {message}",
            status_code=status.HTTP_502_BAD_GATEWAY,
            details=details
        )


class ConfigurationException(BaseAppException):
    """Raised when required environment configuration is missing."""

    def __init__(self, message: str):
        super().__init__(
            message=f"Configuration Error: {message}",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catches unhandled exceptions and formats a consistent JSON error response."""
    if isinstance(exc, BaseAppException):
        logger.warning(f"Handled application error on {request.url.path}: {exc.message}")
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "status": "error",
                "error": {
                    "type": exc.__class__.__name__,
                    "message": exc.message,
                    "details": exc.details
                }
            }
        )

    logger.error(f"Unhandled exception on {request.url.path}: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "status": "error",
            "error": {
                "type": "InternalServerError",
                "message": "An unexpected error occurred. Please try again later.",
                "details": {"exception": str(exc)} if settings.DEBUG else {}
            }
        }
    )
