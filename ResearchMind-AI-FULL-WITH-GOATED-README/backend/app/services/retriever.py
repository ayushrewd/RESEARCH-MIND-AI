"""
ResearchMind AI - Retriever Service
Performs semantic retrieval against FAISS vector store with thresholding and context construction.
"""

from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

from backend.app.services.embedding_service import embedding_service
from backend.app.services.vector_store import vector_store, SearchResult
from backend.app.services.text_chunker import TextChunk
from backend.app.core.logging import logger
from backend.app.core.exceptions import BaseAppException


class RetrievedContext(BaseModel):
    query: str
    top_k: int
    results_count: int
    retrieved_chunks: List[SearchResult]
    context_text: str = Field(..., description="Formatted context string ready for LLM prompt insertion")


class RetrieverException(BaseAppException):
    """Raised when query retrieval or context assembly fails."""
    def __init__(self, message: str, details: Optional[Dict[str, Any]] = None):
        super().__init__(
            message=f"Retriever Error: {message}",
            status_code=500,
            details=details
        )


class Retriever:
    """
    Semantic Retriever linking queries, embedding generation, vector search,
    and formatted context construction.
    """

    def retrieve(
        self,
        query: str,
        top_k: int = 5,
        min_score: float = 0.0,
        filter_document_id: Optional[str] = None
    ) -> RetrievedContext:
        """
        Executes semantic search for a query and constructs structured context.
        """
        if not query.strip():
            raise RetrieverException("Search query cannot be empty.")

        stats = vector_store.get_stats()
        if stats["total_chunks"] == 0:
            logger.warning("Retrieval requested on empty vector store.")
            return RetrievedContext(
                query=query,
                top_k=top_k,
                results_count=0,
                retrieved_chunks=[],
                context_text="No documents have been indexed yet. Please upload a PDF."
            )

        # Generate query vector
        query_embed_res = embedding_service.embed_text(query)
        raw_results = vector_store.search(query_embed_res.vector, top_k=top_k * 2)

        # Apply filtering (min score or specific document_id)
        filtered_results: List[SearchResult] = []
        for item in raw_results:
            if item.score < min_score:
                continue
            if filter_document_id and item.chunk.document_id != filter_document_id:
                continue
            filtered_results.append(item)
            if len(filtered_results) == top_k:
                break

        # Build formatted context block for LLM prompt
        context_blocks = []
        for idx, res in enumerate(filtered_results, start=1):
            chunk = res.chunk
            block = (
                f"--- CONTEXT BLOCK [{idx}] ---\n"
                f"Source: {chunk.filename} (Page {chunk.page_number})\n"
                f"Chunk ID: {chunk.chunk_id}\n"
                f"Relevance Score: {res.score:.4f}\n"
                f"Content:\n{chunk.text}\n"
            )
            context_blocks.append(block)

        formatted_context = "\n".join(context_blocks) if context_blocks else "No relevant context found in uploaded documents."

        logger.info(
            f"Retrieved {len(filtered_results)} chunks for query: '{query[:40]}...' "
            f"(top_k={top_k}, total_indexed={stats['total_chunks']})"
        )

        return RetrievedContext(
            query=query,
            top_k=top_k,
            results_count=len(filtered_results),
            retrieved_chunks=filtered_results,
            context_text=formatted_context
        )


retriever = Retriever()
