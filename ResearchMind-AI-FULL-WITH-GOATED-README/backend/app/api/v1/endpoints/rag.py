"""
ResearchMind AI - RAG API Endpoints
Handles multiple PDF uploads, PDF parsing, recursive chunking, vector indexing, semantic search, and citations.
"""

import json
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, status
from fastapi.responses import StreamingResponse

from backend.app.config import settings
from backend.app.schemas.common import APIResponse
from backend.app.schemas.rag import (
    IngestResponse,
    IngestDocumentSummary,
    QueryRequest,
    QueryResponse,
    ChunkSearchResultSchema,
    VectorStoreStatsResponse,
    ResearchChatRequest,
    ResearchChatResponse,
    ExportChatRequest
)
import io
from fastapi.responses import Response, StreamingResponse
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from backend.app.services.pdf_processor import pdf_processor
from backend.app.services.text_chunker import text_chunker
from backend.app.services.embedding_service import embedding_service
from backend.app.services.vector_store import vector_store
from backend.app.services.retriever import retriever
from backend.app.services.citation_service import citation_service
from backend.app.services.gemini_service import gemini_service
from backend.app.core.logging import logger

router = APIRouter()


@router.post("/upload-pdfs", response_model=APIResponse[IngestResponse])
async def upload_and_ingest_pdfs(
    files: List[UploadFile] = File(..., description="Multiple PDF files to upload and index"),
    chunk_size: Optional[int] = Form(default=None),
    chunk_overlap: Optional[int] = Form(default=None)
):
    """
    Uploads multiple PDF files, parses text via PyMuPDF, chunks with metadata preservation,
    generates dense embeddings, and indexes into the FAISS vector database.
    """
    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No PDF files provided for upload."
        )

    pdf_tuples = []
    for file in files:
        if not file.filename.lower().endswith(".pdf"):
            logger.warning(f"File '{file.filename}' rejected: Not a PDF file.")
            continue
        content = await file.read()
        pdf_tuples.append((content, file.filename))

    if not pdf_tuples:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="None of the uploaded files were valid PDF documents."
        )

    logger.info(f"Ingesting {len(pdf_tuples)} PDF file(s)...")

    # 1. PDF Parsing
    parsed_docs = pdf_processor.process_multiple_pdfs(pdf_tuples)
    if not parsed_docs:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract text from any of the provided PDF files."
        )

    # 2. Text Chunking
    use_chunk_size = chunk_size or settings.DEFAULT_CHUNK_SIZE
    use_chunk_overlap = chunk_overlap or settings.DEFAULT_CHUNK_OVERLAP

    all_chunks = text_chunker.chunk_multiple_documents(
        parsed_docs,
        chunk_size=use_chunk_size,
        chunk_overlap=use_chunk_overlap
    )

    if not all_chunks:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="PDF text extraction produced no non-empty text chunks."
        )

    # 3. Embedding Generation
    chunk_texts = [c.text for c in all_chunks]
    embed_results = embedding_service.embed_batch(chunk_texts)
    vectors = [e.vector for e in embed_results]

    # 4. Vector Store Indexing
    added_count = vector_store.add_chunks(all_chunks, vectors)

    # Build response summary
    doc_summaries: List[IngestDocumentSummary] = []
    for doc in parsed_docs:
        doc_chunks = [c for c in all_chunks if c.document_id == doc.document_id]
        doc_summaries.append(
            IngestDocumentSummary(
                document_id=doc.document_id,
                filename=doc.filename,
                total_pages=doc.total_pages,
                total_chunks=len(doc_chunks)
            )
        )

    stats = vector_store.get_stats()

    payload = IngestResponse(
        processed_documents=doc_summaries,
        total_chunks_indexed=added_count,
        vector_store_total=stats["total_chunks"],
        chunk_size_used=use_chunk_size,
        chunk_overlap_used=use_chunk_overlap
    )

    return APIResponse[IngestResponse](
        status="success",
        data=payload,
        message=f"Successfully ingested and indexed {len(parsed_docs)} PDF(s) into FAISS ({added_count} chunks)."
    )


@router.post("/query", response_model=APIResponse[QueryResponse])
async def query_rag_engine(request: QueryRequest):
    """
    Performs semantic similarity search over indexed PDF chunks and returns top-K retrieved context with citations.
    """
    retrieved = retriever.retrieve(
        query=request.query,
        top_k=request.top_k or 5,
        min_score=request.min_score or 0.0,
        filter_document_id=request.document_id
    )

    citation_pkg = citation_service.generate_citations_and_context(retrieved.retrieved_chunks)

    chunk_schemas = [
        ChunkSearchResultSchema(
            chunk_id=r.chunk.chunk_id,
            document_id=r.chunk.document_id,
            filename=r.chunk.filename,
            page_number=r.chunk.page_number,
            text=r.chunk.text,
            score=r.score,
            rank=r.rank
        )
        for r in retrieved.retrieved_chunks
    ]

    payload = QueryResponse(
        query=request.query,
        results_count=retrieved.results_count,
        retrieved_chunks=chunk_schemas,
        citations=citation_pkg.citations,
        formatted_context=citation_pkg.formatted_prompt_context
    )

    return APIResponse[QueryResponse](
        status="success",
        data=payload,
        message=f"Retrieved {retrieved.results_count} relevant context chunks."
    )


@router.get("/stats", response_model=APIResponse[VectorStoreStatsResponse])
async def get_rag_stats():
    """
    Returns statistics on current FAISS vector store and indexed PDF document metrics.
    """
    stats = vector_store.get_stats()
    payload = VectorStoreStatsResponse(
        total_chunks=stats["total_chunks"],
        total_documents=stats["total_documents"],
        vector_dimension=stats["vector_dimension"],
        metric=stats["metric"],
        faiss_total_vectors=stats["faiss_total_vectors"]
    )

    return APIResponse[VectorStoreStatsResponse](
        status="success",
        data=payload,
        message="Retrieved RAG vector store statistics."
    )


@router.delete("/clear", response_model=APIResponse[Dict[str, str]])
async def clear_rag_store():
    """
    Clears all vectors, indexed documents, and chunk metadata from memory.
    """
    vector_store.reset()
    return APIResponse[Dict[str, str]](
        status="success",
        data={"message": "FAISS vector store and document index have been cleared."},
        message="Vector store successfully reset."
    )


@router.post("/chat", response_model=APIResponse[ResearchChatResponse])
async def research_chat(request: ResearchChatRequest):
    """
    Executes the full RAG Research pipeline:
    Question -> FAISS Retriever -> Gemini Synthesis -> Citation Mapping -> Answer with Citations
    """
    retrieved = retriever.retrieve(
        query=request.question,
        top_k=request.top_k or 5,
        min_score=request.min_score or 0.0
    )

    citation_pkg = citation_service.generate_citations_and_context(retrieved.retrieved_chunks)

    if retrieved.results_count > 0:
        system_instruction = (
            "You are ResearchMind AI, an expert academic and technical research assistant. "
            "Answer the user's research question clearly, accurately, and strictly based on the provided context. "
            "Use inline bracket citations like [1], [2] corresponding to the source citations provided in context. "
            "If the context does not contain the complete answer, synthesize what is available and clarify what is missing."
        )
        prompt = (
            f"--- START RETRIEVED RESEARCH CONTEXT ---\n"
            f"{citation_pkg.formatted_prompt_context}\n"
            f"--- END RETRIEVED RESEARCH CONTEXT ---\n\n"
            f"User Research Question: {request.question}\n\n"
            f"Please provide a well-structured research answer with citations:"
        )
    else:
        system_instruction = (
            "You are ResearchMind AI, an expert academic and technical research assistant. "
            "Note: No uploaded PDF documents were found in the vector store matching this query. "
            "Answer the user's question using general research knowledge and inform them that indexing relevant PDFs will enable grounded citations."
        )
        prompt = f"User Research Question: {request.question}"

    try:
        gemini_result = gemini_service.generate_text(
            prompt=prompt,
            system_instruction=system_instruction,
            temperature=request.temperature or 0.3
        )
        answer_text = gemini_result["text"]
        model_used = gemini_result["model_used"]
    except Exception as e:
        logger.error(f"Error calling Gemini in research chat: {str(e)}")
        if retrieved.results_count > 0:
            answer_text = (
                f"**[Retrieved Context Synthesis]**\n\n"
                f"I retrieved {retrieved.results_count} relevant excerpt(s) from your indexed PDFs. "
                f"Here is the retrieved context:\n\n"
                f"{citation_pkg.formatted_prompt_context}\n\n"
                f"*(Note: Configure your GEMINI_API_KEY in environment variables or Secrets to enable full AI generative synthesis.)*"
            )
            model_used = "retriever-fallback"
        else:
            answer_text = (
                "No documents are currently indexed in the FAISS vector store. "
                "Please upload one or more PDFs in the 'RAG Engine' tab to ask research questions."
            )
            model_used = "none"

    chunk_schemas = [
        ChunkSearchResultSchema(
            chunk_id=r.chunk.chunk_id,
            document_id=r.chunk.document_id,
            filename=r.chunk.filename,
            page_number=r.chunk.page_number,
            text=r.chunk.text,
            score=r.score,
            rank=r.rank
        )
        for r in retrieved.retrieved_chunks
    ]

    payload = ResearchChatResponse(
        question=request.question,
        answer=answer_text,
        citations=citation_pkg.citations,
        retrieved_chunks=chunk_schemas,
        results_count=retrieved.results_count,
        model_used=model_used
    )

    return APIResponse[ResearchChatResponse](
        status="success",
        data=payload,
        message=f"Research synthesis completed ({retrieved.results_count} citation sources retrieved)."
    )


@router.post("/chat/stream")
async def research_chat_stream(request: ResearchChatRequest):
    """
    Streaming SSE endpoint for Research Chat.
    Streams AI tokens in real-time followed by citation details.
    """
    retrieved = retriever.retrieve(
        query=request.question,
        top_k=request.top_k or 5,
        min_score=request.min_score or 0.0
    )

    citation_pkg = citation_service.generate_citations_and_context(retrieved.retrieved_chunks)

    chunk_schemas = [
        ChunkSearchResultSchema(
            chunk_id=r.chunk.chunk_id,
            document_id=r.chunk.document_id,
            filename=r.chunk.filename,
            page_number=r.chunk.page_number,
            text=r.chunk.text,
            score=r.score,
            rank=r.rank
        ).model_dump()
        for r in retrieved.retrieved_chunks
    ]

    citations_dump = [c.model_dump() for c in citation_pkg.citations]

    async def event_generator():
        # First event: metadata & citations
        retrieval_data = {
            "type": "retrieved",
            "results_count": retrieved.results_count,
            "citations": citations_dump,
            "retrieved_chunks": chunk_schemas
        }
        yield f"data: {json.dumps(retrieval_data)}\n\n"

        if retrieved.results_count > 0:
            system_instruction = (
                "You are ResearchMind AI, an expert academic and technical research assistant. "
                "Answer the user's research question clearly, accurately, and strictly based on the provided context. "
                "Use inline bracket citations like [1], [2] corresponding to the source citations provided in context."
            )
            prompt = (
                f"--- START RETRIEVED RESEARCH CONTEXT ---\n"
                f"{citation_pkg.formatted_prompt_context}\n"
                f"--- END RETRIEVED RESEARCH CONTEXT ---\n\n"
                f"User Research Question: {request.question}\n\n"
                f"Please provide a well-structured research answer with citations:"
            )
        else:
            system_instruction = (
                "You are ResearchMind AI, an expert academic and technical research assistant. "
                "Note: No uploaded PDF documents were found in the vector store matching this query. "
                "Answer the user's question using general research knowledge and inform them that indexing relevant PDFs will enable grounded citations."
            )
            prompt = f"User Research Question: {request.question}"

        try:
            if gemini_service.is_ready:
                for text_chunk in gemini_service.generate_text_stream(
                    prompt=prompt,
                    system_instruction=system_instruction,
                    temperature=request.temperature or 0.3
                ):
                    yield f"data: {json.dumps({'type': 'token', 'content': text_chunk})}\n\n"
            else:
                if retrieved.results_count > 0:
                    fallback = (
                        f"**[Retrieved Context Excerpts]**\n\n"
                        f"Retrieved {retrieved.results_count} relevant excerpt(s) from indexed PDFs:\n\n"
                        f"{citation_pkg.formatted_prompt_context}\n\n"
                        f"*(Configure GEMINI_API_KEY in Settings/Secrets to enable full AI generative synthesis.)*"
                    )
                else:
                    fallback = "No documents are currently indexed in the vector store. Please upload PDFs to begin."
                yield f"data: {json.dumps({'type': 'token', 'content': fallback})}\n\n"
        except Exception as e:
            logger.error(f"Error in chat stream: {str(e)}")
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"

        yield f"data: {json.dumps({'type': 'done'})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.post("/export-pdf")
async def export_chat_pdf(request: ExportChatRequest):
    """
    Generates a PDF document for a research chat session transcript using ReportLab.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontSize=18,
        leading=22,
        textColor=colors.HexColor('#1e1b4b'),
        spaceAfter=6
    )
    subtitle_style = ParagraphStyle(
        'DocSub',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#475569'),
        spaceAfter=15
    )
    user_style = ParagraphStyle(
        'UserQ',
        parent=styles['Heading3'],
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#312e81'),
        spaceBefore=12,
        spaceAfter=4
    )
    asst_style = ParagraphStyle(
        'AsstAns',
        parent=styles['Normal'],
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor('#0f172a'),
        spaceAfter=8
    )
    citation_style = ParagraphStyle(
        'CitationText',
        parent=styles['Normal'],
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor('#047857'),
        leftIndent=12
    )

    story = []
    story.append(Paragraph(request.title or "ResearchMind AI – Session Transcript", title_style))
    story.append(Paragraph("Grounded Citation RAG Pipeline Export • Major Project Capstone", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e2e8f0'), spaceAfter=15))

    for idx, msg in enumerate(request.messages, 1):
        if msg.sender == 'user':
            story.append(Paragraph(f"<b>Query #{idx}:</b> {msg.content}", user_style))
        else:
            # Clean markdown bold/italics basic tags for ReportLab Paragraph
            content_clean = (
                msg.content.replace("**", "<b>")
                .replace("`", "<code>")
                .replace("\n\n", "<br/><br/>")
            )
            story.append(Paragraph(f"<b>Research Assistant:</b>", ParagraphStyle('SubHeader', parent=styles['Normal'], fontSize=9.5, textColor=colors.HexColor('#4338ca'))))
            story.append(Paragraph(content_clean, asst_style))

            if msg.citations:
                story.append(Spacer(1, 4))
                story.append(Paragraph("<b>Source Citations:</b>", ParagraphStyle('CiteHead', parent=styles['Normal'], fontSize=8.5, textColor=colors.HexColor('#065f46'))))
                for c in msg.citations:
                    cite_text = f"[{c.citation_number}] <b>{c.filename}</b> (Page {c.page_number}, Match: {int(c.relevance_score * 100)}%): <i>\"{c.excerpt[:200]}...\"</i>"
                    story.append(Paragraph(cite_text, citation_style))
                story.append(Spacer(1, 6))

        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor('#f1f5f9'), spaceBefore=8, spaceAfter=8))

    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=researchmind_chat_export.pdf"}
    )

