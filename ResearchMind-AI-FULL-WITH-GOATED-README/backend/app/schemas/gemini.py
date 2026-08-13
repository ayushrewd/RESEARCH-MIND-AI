from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class GeminiGenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1, description="Text prompt for Gemini model")
    system_instruction: Optional[str] = Field(
        default="You are ResearchMind AI, an expert research assistant.",
        description="Optional system instruction"
    )
    model: Optional[str] = Field(default="gemini-3.6-flash", description="Gemini model alias or name")
    temperature: Optional[float] = Field(default=0.7, ge=0.0, le=2.0)
    top_p: Optional[float] = Field(default=0.95, ge=0.0, le=1.0)


class GeminiGenerateResponse(BaseModel):
    text: str
    model_used: str
    prompt_tokens: Optional[int] = None
    candidates_count: int = 1


class EmbeddingRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Input text to generate embeddings for")
    model: Optional[str] = Field(default="gemini-embedding-2-preview", description="Embedding model")


class EmbeddingResponse(BaseModel):
    embedding: List[float]
    dimensions: int
    model_used: str


class GeminiStatusResponse(BaseModel):
    configured: bool
    default_llm: str
    default_embedding_model: str
    status_message: str
