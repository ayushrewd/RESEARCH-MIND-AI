"""
ResearchMind AI - Citation Service
Formats and maps source citations with explicit page numbers and chunk references for RAG answers.
"""

from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

from backend.app.services.vector_store import SearchResult
from backend.app.core.logging import logger


class SourceCitation(BaseModel):
    citation_number: int = Field(..., description="1-indexed citation reference number, e.g. [1]")
    filename: str = Field(..., description="Source PDF filename")
    page_number: int = Field(..., description="Page number in PDF")
    chunk_id: str = Field(..., description="Unique chunk identifier")
    excerpt: str = Field(..., description="First 200 characters of context snippet")
    relevance_score: float = Field(..., description="Similarity score from vector search")
    document_id: str = Field(..., description="Unique document ID")


class CitationPackage(BaseModel):
    citations: List[SourceCitation]
    formatted_prompt_context: str
    citation_guide: str


class CitationService:
    """
    Generates standardized citations and citation-guided context for RAG prompts.
    """

    def generate_citations_and_context(self, search_results: List[SearchResult]) -> CitationPackage:
        """
        Transforms raw vector search results into structured citations and citation-guided context.
        """
        citations: List[SourceCitation] = []
        context_lines: List[str] = []

        for idx, res in enumerate(search_results, start=1):
            chunk = res.chunk
            excerpt = chunk.text[:200].replace("\n", " ") + ("..." if len(chunk.text) > 200 else "")

            cit = SourceCitation(
                citation_number=idx,
                filename=chunk.filename,
                page_number=chunk.page_number,
                chunk_id=chunk.chunk_id,
                excerpt=excerpt,
                relevance_score=res.score,
                document_id=chunk.document_id
            )
            citations.append(cit)

            line = (
                f"[{idx}] (File: {chunk.filename}, Page {chunk.page_number}, Chunk: {chunk.chunk_id})\n"
                f"{chunk.text}\n"
            )
            context_lines.append(line)

        formatted_context = "\n".join(context_lines) if context_lines else "No source context available."

        guide = (
            "IMPORTANT CITATION INSTRUCTIONS:\n"
            "When answering, you MUST back up statements using the bracketed citation numbers above, "
            "e.g. '[1]' or '[1, 2]'. Do not invent information outside these sources."
        )

        logger.info(f"Generated {len(citations)} source citations for RAG prompt.")

        return CitationPackage(
            citations=citations,
            formatted_prompt_context=formatted_context,
            citation_guide=guide
        )


citation_service = CitationService()
