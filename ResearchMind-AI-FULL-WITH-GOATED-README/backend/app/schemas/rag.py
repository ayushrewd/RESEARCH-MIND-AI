"""
ResearchMind AI - RAG API Schemas
Pydantic schemas for PDF upload, ingestion, retrieval, vector search, and citation responses.
"""

from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from backend.app.services.citation_service import SourceCitation


class IngestDocumentSummary(BaseModel):
    document_id: str
    filename: str
    total_pages: int
    total_chunks: int


class IngestResponse(BaseModel):
    processed_documents: List[IngestDocumentSummary]
    total_chunks_indexed: int
    vector_store_total: int
    chunk_size_used: int
    chunk_overlap_used: int


class QueryRequest(BaseModel):
    query: str = Field(..., min_length=1, description="Research or search query string")
    top_k: Optional[int] = Field(default=5, ge=1, le=20, description="Top-K chunks to retrieve")
    min_score: Optional[float] = Field(default=0.0, ge=-1.0, le=1.0, description="Minimum similarity threshold")
    document_id: Optional[str] = Field(default=None, description="Optional document ID filter")


class ChunkSearchResultSchema(BaseModel):
    chunk_id: str
    document_id: str
    filename: str
    page_number: int
    text: str
    score: float
    rank: int


class QueryResponse(BaseModel):
    query: str
    results_count: int
    retrieved_chunks: List[ChunkSearchResultSchema]
    citations: List[SourceCitation]
    formatted_context: str


class VectorStoreStatsResponse(BaseModel):
    total_chunks: int
    total_documents: int
    vector_dimension: int
    metric: str
    faiss_total_vectors: int


class ResearchChatRequest(BaseModel):
    question: str = Field(..., min_length=1, description="Research query or chat message")
    top_k: Optional[int] = Field(default=5, ge=1, le=20, description="Number of context chunks to retrieve")
    min_score: Optional[float] = Field(default=0.0, ge=-1.0, le=1.0, description="Minimum context similarity score")
    temperature: Optional[float] = Field(default=0.3, ge=0.0, le=1.0, description="LLM generation temperature")


class ResearchChatResponse(BaseModel):
    question: str
    answer: str
    citations: List[SourceCitation]
    retrieved_chunks: List[ChunkSearchResultSchema]
    results_count: int
    model_used: str


class ExportChatMessage(BaseModel):
    sender: str
    content: str
    timestamp: Optional[str] = None
    citations: Optional[List[SourceCitation]] = None


class ExportChatRequest(BaseModel):
    title: Optional[str] = "ResearchMind AI – Session Transcript"
    messages: List[ExportChatMessage]

