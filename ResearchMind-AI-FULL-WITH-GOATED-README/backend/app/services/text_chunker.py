"""
ResearchMind AI - Text Chunking Service
Splits document text into overlapping chunks while preserving rich page and document metadata.
"""

import uuid
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

from langchain_text_splitters import RecursiveCharacterTextSplitter
from backend.app.services.pdf_processor import PDFDocument, PageData
from backend.app.core.logging import logger


class TextChunk(BaseModel):
    chunk_id: str = Field(..., description="Unique chunk identifier (e.g. docid_p1_c0)")
    document_id: str = Field(..., description="Parent PDF document MD5 hash")
    filename: str = Field(..., description="Original PDF filename")
    page_number: int = Field(..., description="1-indexed page number where chunk originates")
    text: str = Field(..., description="The chunk text string")
    chunk_index: int = Field(..., description="Index of this chunk within the page/document")
    char_count: int = Field(..., description="Length of chunk text in characters")
    word_count: int = Field(..., description="Word count in chunk text")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Custom document/page metadata")


class TextChunker:
    """
    Recursive Character Text Chunker with rich metadata retention.
    Follows Clean Architecture principles and supports customizable chunk sizes & overlaps.
    """

    def __init__(self, default_chunk_size: int = 1000, default_chunk_overlap: int = 200):
        self.default_chunk_size = default_chunk_size
        self.default_chunk_overlap = default_chunk_overlap
        self._separators = ["\n\n", "\n", ". ", "; ", ", ", " ", ""]

    def _get_splitter(self, chunk_size: int, chunk_overlap: int) -> RecursiveCharacterTextSplitter:
        return RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            length_function=len,
            separators=self._separators,
            is_separator_regex=False
        )

    def chunk_pdf_document(
        self,
        document: PDFDocument,
        chunk_size: Optional[int] = None,
        chunk_overlap: Optional[int] = None
    ) -> List[TextChunk]:
        """
        Splits all pages of a PDFDocument into TextChunks with full metadata preservation.
        """
        size = chunk_size or self.default_chunk_size
        overlap = chunk_overlap or self.default_chunk_overlap

        splitter = self._get_splitter(size, overlap)
        all_chunks: List[TextChunk] = []
        global_chunk_idx = 0

        for page in document.pages:
            if not page.text.strip():
                continue

            raw_page_chunks = splitter.split_text(page.text)

            for page_chunk_idx, chunk_text in enumerate(raw_page_chunks):
                clean_text = chunk_text.strip()
                if not clean_text:
                    continue

                chunk_id = f"{document.document_id[:8]}_p{page.page_number}_c{page_chunk_idx}"
                words = len(clean_text.split())

                chunk_meta = {
                    "document_id": document.document_id,
                    "filename": document.filename,
                    "page_number": page.page_number,
                    "chunk_id": chunk_id,
                    "chunk_index": page_chunk_idx,
                    "global_chunk_idx": global_chunk_idx,
                    "title": document.metadata.get("title", document.filename),
                    "author": document.metadata.get("author", "Unknown")
                }

                chunk_obj = TextChunk(
                    chunk_id=chunk_id,
                    document_id=document.document_id,
                    filename=document.filename,
                    page_number=page.page_number,
                    text=clean_text,
                    chunk_index=page_chunk_idx,
                    char_count=len(clean_text),
                    word_count=words,
                    metadata=chunk_meta
                )

                all_chunks.append(chunk_obj)
                global_chunk_idx += 1

        logger.info(
            f"Chunked '{document.filename}': {len(all_chunks)} chunks generated "
            f"(chunk_size={size}, overlap={overlap})."
        )
        return all_chunks

    def chunk_multiple_documents(
        self,
        documents: List[PDFDocument],
        chunk_size: Optional[int] = None,
        chunk_overlap: Optional[int] = None
    ) -> List[TextChunk]:
        """
        Processes a collection of PDFDocuments and returns a flat list of all TextChunks.
        """
        total_chunks: List[TextChunk] = []
        for doc in documents:
            chunks = self.chunk_pdf_document(doc, chunk_size, chunk_overlap)
            total_chunks.extend(chunks)

        logger.info(f"Total chunks generated across {len(documents)} documents: {len(total_chunks)}")
        return total_chunks


text_chunker = TextChunker()
