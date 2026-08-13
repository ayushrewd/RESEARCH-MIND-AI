from typing import Dict, Any
from fastapi import APIRouter
from backend.app.config import settings
from backend.app.schemas.common import APIResponse
from backend.app.services.gemini_service import gemini_service

router = APIRouter()


@router.get("", response_model=APIResponse[Dict[str, Any]])
async def get_system_config():
    """
    Returns non-sensitive system configuration and active RAG parameters for frontend visualization.
    """
    config_summary = {
        "project_name": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "debug": settings.DEBUG,
        "is_gemini_configured": gemini_service.is_ready,
        "default_models": {
            "llm": settings.DEFAULT_LLM_MODEL,
            "embedding": settings.DEFAULT_EMBEDDING_MODEL
        },
        "rag_parameters": {
            "chunk_size": settings.DEFAULT_CHUNK_SIZE,
            "chunk_overlap": settings.DEFAULT_CHUNK_OVERLAP
        },
        "supported_features": [
            "pdf_ingestion",
            "text_chunking",
            "gemini_embeddings",
            "faiss_vector_store",
            "citation_backed_rag",
            "pdf_report_export"
        ]
    }

    return APIResponse[Dict[str, Any]](
        status="success",
        data=config_summary,
        message="System configuration retrieved successfully."
    )
