"""
ResearchMind AI - PDF Processing Service
Uses PyMuPDF (fitz) for fast, accurate text and page extraction from PDF documents.
"""

import fitz  # PyMuPDF
import io
import hashlib
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

from backend.app.core.logging import logger
from backend.app.core.exceptions import BaseAppException


class PageData(BaseModel):
    page_number: int = Field(..., description="1-indexed page number")
    text: str = Field(..., description="Extracted text from the page")
    character_count: int = Field(..., description="Total characters on page")


class PDFDocument(BaseModel):
    document_id: str = Field(..., description="Unique MD5 hash of PDF content")
    filename: str = Field(..., description="Original filename")
    total_pages: int = Field(..., description="Total page count")
    pages: List[PageData] = Field(default_factory=list, description="Extracted page text data")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Embedded PDF metadata")


class PDFProcessingException(BaseAppException):
    """Raised when PDF extraction or parsing fails."""
    def __init__(self, message: str, details: Optional[Dict[str, Any]] = None):
        super().__init__(
            message=f"PDF Processing Error: {message}",
            status_code=400,
            details=details
        )


class PDFProcessor:
    """
    Production-grade PDF Processor using PyMuPDF.
    Parses single and multiple PDF files with error handling and metadata extraction.
    """

    def extract_from_bytes(self, file_bytes: bytes, filename: str) -> PDFDocument:
        """
        Extracts structured page text and metadata from raw PDF bytes.
        """
        if not file_bytes:
            raise PDFProcessingException(f"File '{filename}' is empty or null.")

        try:
            doc_hash = hashlib.md5(file_bytes).hexdigest()
            doc = fitz.open(stream=file_bytes, filetype="pdf")

            if doc.is_encrypted:
                try:
                    doc.authenticate("")
                except Exception:
                    raise PDFProcessingException(f"PDF '{filename}' is password protected and cannot be read.")

            total_pages = len(doc)
            if total_pages == 0:
                raise PDFProcessingException(f"PDF '{filename}' contains 0 pages.")

            pages: List[PageData] = []
            for page_num in range(total_pages):
                page = doc.load_page(page_num)
                # Extract clean text
                text = page.get_text("text").strip()
                pages.append(PageData(
                    page_number=page_num + 1,  # 1-indexed
                    text=text,
                    character_count=len(text)
                ))

            # Embedded PDF metadata
            pdf_meta = {
                "title": doc.metadata.get("title") or filename,
                "author": doc.metadata.get("author") or "Unknown",
                "subject": doc.metadata.get("subject") or "",
                "producer": doc.metadata.get("producer") or "",
            }

            doc.close()

            logger.info(f"Successfully processed PDF '{filename}': {total_pages} pages extracted (Doc ID: {doc_hash[:8]}).")

            return PDFDocument(
                document_id=doc_hash,
                filename=filename,
                total_pages=total_pages,
                pages=pages,
                metadata=pdf_meta
            )

        except fitz.FileDataError as e:
            logger.error(f"Invalid or corrupted PDF file '{filename}': {str(e)}")
            raise PDFProcessingException(f"File '{filename}' is not a valid or readable PDF document.")
        except PDFProcessingException:
            raise
        except Exception as e:
            logger.error(f"Unexpected error parsing PDF '{filename}': {str(e)}", exc_info=True)
            raise PDFProcessingException(f"Failed to process PDF '{filename}': {str(e)}")

    def process_multiple_pdfs(self, pdf_files: List[tuple[bytes, str]]) -> List[PDFDocument]:
        """
        Processes a batch of (file_bytes, filename) tuples.
        """
        processed_docs: List[PDFDocument] = []
        for file_bytes, filename in pdf_files:
            try:
                doc = self.extract_from_bytes(file_bytes, filename)
                processed_docs.append(doc)
            except PDFProcessingException as e:
                logger.warning(f"Skipping PDF '{filename}' due to processing error: {e.message}")
        return processed_docs


pdf_processor = PDFProcessor()
