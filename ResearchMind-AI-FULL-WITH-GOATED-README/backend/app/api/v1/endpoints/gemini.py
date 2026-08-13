from fastapi import APIRouter
from backend.app.config import settings
from backend.app.schemas.common import APIResponse
from backend.app.schemas.gemini import (
    GeminiGenerateRequest,
    GeminiGenerateResponse,
    EmbeddingRequest,
    EmbeddingResponse,
    GeminiStatusResponse
)
from backend.app.services.gemini_service import gemini_service

router = APIRouter()


@router.get("/status", response_model=APIResponse[GeminiStatusResponse])
async def get_gemini_status():
    """
    Checks the status and readiness of the Gemini API service.
    """
    is_ready = gemini_service.is_ready
    status_msg = (
        "Gemini API is fully initialized and operational."
        if is_ready
        else "GEMINI_API_KEY is not set or invalid. Please configure it in Secrets or environment variables."
    )

    status_data = GeminiStatusResponse(
        configured=is_ready,
        default_llm=settings.DEFAULT_LLM_MODEL,
        default_embedding_model=settings.DEFAULT_EMBEDDING_MODEL,
        status_message=status_msg
    )

    return APIResponse[GeminiStatusResponse](
        status="success" if is_ready else "error",
        data=status_data,
        message=status_msg
    )


@router.post("/generate", response_model=APIResponse[GeminiGenerateResponse])
async def generate_text(request: GeminiGenerateRequest):
    """
    Generates text output using the Gemini API (e.g. gemini-3.6-flash).
    """
    result = gemini_service.generate_text(
        prompt=request.prompt,
        system_instruction=request.system_instruction,
        model=request.model or settings.DEFAULT_LLM_MODEL,
        temperature=request.temperature or 0.7,
        top_p=request.top_p or 0.95
    )

    response_payload = GeminiGenerateResponse(
        text=result["text"],
        model_used=result["model_used"],
        candidates_count=result.get("candidates_count", 1)
    )

    return APIResponse[GeminiGenerateResponse](
        status="success",
        data=response_payload,
        message="Gemini text generation completed successfully."
    )


@router.post("/embeddings", response_model=APIResponse[EmbeddingResponse])
async def generate_embeddings(request: EmbeddingRequest):
    """
    Generates text vector embeddings using Gemini Embedding API (gemini-embedding-2-preview).
    """
    result = gemini_service.generate_embedding(
        text=request.text,
        model=request.model or settings.DEFAULT_EMBEDDING_MODEL
    )

    response_payload = EmbeddingResponse(
        embedding=result["embedding"],
        dimensions=result["dimensions"],
        model_used=result["model_used"]
    )

    return APIResponse[EmbeddingResponse](
        status="success",
        data=response_payload,
        message=f"Generated {result['dimensions']}-dimensional vector embedding."
    )
