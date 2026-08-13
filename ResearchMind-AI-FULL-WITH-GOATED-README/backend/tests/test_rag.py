"""
ResearchMind AI - RAG Engine Unit Tests
Tests PDF processing, chunking, FAISS vector store, retriever, and RAG endpoints.
"""

import fitz  # PyMuPDF
import pytest
from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.services.pdf_processor import pdf_processor
from backend.app.services.text_chunker import text_chunker
from backend.app.services.embedding_service import embedding_service
from backend.app.services.vector_store import vector_store
from backend.app.services.retriever import retriever
from backend.app.services.citation_service import citation_service

client = TestClient(app)


def create_sample_pdf_bytes(title: str = "Test Document", num_pages: int = 2) -> bytes:
    """Helper to generate sample PDF bytes in memory using PyMuPDF."""
    doc = fitz.open()
    for p in range(num_pages):
        page = doc.new_page()
        page.insert_text(
            (50, 50),
            f"Title: {title}\nPage {p+1} content.\n"
            f"Artificial Intelligence and Machine Learning are revolutionizing research software. "
            f"Retrieval-Augmented Generation combines dense vector retrieval with LLM reasoning."
        )
    pdf_bytes = doc.write()
    doc.close()
    return pdf_bytes


def test_pdf_processor():
    pdf_bytes = create_sample_pdf_bytes("Quantum Computing Research", num_pages=2)
    doc = pdf_processor.extract_from_bytes(pdf_bytes, "quantum.pdf")
    
    assert doc.filename == "quantum.pdf"
    assert doc.total_pages == 2
    assert len(doc.pages) == 2
    assert doc.pages[0].page_number == 1
    assert "Artificial Intelligence" in doc.pages[0].text


def test_text_chunker():
    pdf_bytes = create_sample_pdf_bytes("RAG Architecture Overview", num_pages=2)
    doc = pdf_processor.extract_from_bytes(pdf_bytes, "rag_overview.pdf")
    
    chunks = text_chunker.chunk_pdf_document(doc, chunk_size=200, chunk_overlap=30)
    assert len(chunks) > 0
    first_chunk = chunks[0]
    assert first_chunk.filename == "rag_overview.pdf"
    assert first_chunk.page_number == 1
    assert "p1_c0" in first_chunk.chunk_id


def test_vector_store_and_retriever():
    vector_store.reset()
    pdf_bytes = create_sample_pdf_bytes("FAISS Search Test", num_pages=1)
    doc = pdf_processor.extract_from_bytes(pdf_bytes, "faiss_test.pdf")
    chunks = text_chunker.chunk_pdf_document(doc, chunk_size=500, chunk_overlap=50)
    
    texts = [c.text for c in chunks]
    embed_results = embedding_service.embed_batch(texts)
    vectors = [e.vector for e in embed_results]
    
    added = vector_store.add_chunks(chunks, vectors)
    assert added == len(chunks)
    
    stats = vector_store.get_stats()
    assert stats["total_chunks"] == len(chunks)
    
    # Retrieve
    retrieved = retriever.retrieve("Retrieval-Augmented Generation", top_k=2)
    assert retrieved.results_count > 0
    assert "Source: faiss_test.pdf" in retrieved.context_text


def test_rag_upload_and_query_endpoints():
    vector_store.reset()
    
    pdf1 = create_sample_pdf_bytes("Deep Learning Paper", num_pages=2)
    pdf2 = create_sample_pdf_bytes("Transformers Paper", num_pages=2)
    
    # Test upload
    response = client.post(
        "/api/v1/rag/upload-pdfs",
        files=[
            ("files", ("deep_learning.pdf", pdf1, "application/pdf")),
            ("files", ("transformers.pdf", pdf2, "application/pdf"))
        ]
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert data["data"]["total_chunks_indexed"] > 0
    assert len(data["data"]["processed_documents"]) == 2
    
    # Test query
    query_resp = client.post(
        "/api/v1/rag/query",
        json={"query": "What is Retrieval-Augmented Generation?", "top_k": 3}
    )
    assert query_resp.status_code == 200
    query_data = query_resp.json()
    assert query_data["status"] == "success"
    assert query_data["data"]["results_count"] > 0
    assert len(query_data["data"]["citations"]) > 0
    
    # Test clear
    clear_resp = client.delete("/api/v1/rag/clear")
    assert clear_resp.status_code == 200
    stats_resp = client.get("/api/v1/rag/stats")
    assert stats_resp.json()["data"]["total_chunks"] == 0
