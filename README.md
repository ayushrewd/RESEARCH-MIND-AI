<div align="center">

# 🔬 ResearchMind AI

### Grounded AI Research Workspace powered by Retrieval-Augmented Generation

**Upload research papers → index them → retrieve relevant evidence → ask questions → get citation-grounded answers.**

<br/>

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![FAISS](https://img.shields.io/badge/FAISS-Vector_Search-FF6F00?style=for-the-badge)](https://github.com/facebookresearch/faiss)
[![Gemini](https://img.shields.io/badge/Gemini-3.6_Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)

<br/>

[🎥 YouTube Tutorial](https://www.youtube.com/watch?v=Lf2GeR54ByU) •
[💼 LinkedIn](https://www.linkedin.com/in/ayush-yadav-171161328/) •
[📸 Instagram](https://www.instagram.com/p/Db-uNNVE9OU/)

</div>

---

## 🧠 What is ResearchMind AI?

**ResearchMind AI** is a full-stack research workspace for asking questions over uploaded PDF documents.

The application combines a React + TypeScript interface, a Node/Express application server, and a FastAPI backend. The backend parses PDFs, preserves page/document metadata, splits text into overlapping chunks, creates embeddings, indexes those vectors in FAISS, retrieves relevant chunks, and sends grounded context to Gemini for answer generation.

The important distinction is simple:

```text
Generic LLM

Question ───────────────► LLM ───────────────► Answer


ResearchMind

PDFs
 ↓
Parse
 ↓
Chunk + Metadata
 ↓
Embeddings
 ↓
FAISS Index
 ↓
Semantic Retrieval
 ↓
Citation Context
 ↓
Gemini
 ↓
Grounded Answer
```

> **The model generates the answer. The document corpus supplies the evidence.**

---

# ✨ What You Can Do

- 📄 Upload multiple PDF research papers
- ✂️ Split documents with recursive character chunking
- 🧠 Generate dense embeddings
- 🔎 Run top-K semantic similarity retrieval
- 🗃️ Store vectors and chunk metadata in FAISS
- 💬 Chat with indexed research documents
- ⚡ Stream Gemini responses in real time
- 📚 Generate structured source citations
- 📑 Track filename, page number, chunk ID and relevance score
- 🧪 Inspect the RAG engine and vector-store statistics
- 🏥 Monitor FastAPI/Gemini system health
- 🧩 Test Gemini generation and embeddings
- 📤 Export research conversations as PDF
- 📝 Download Markdown transcripts
- 💾 Persist chat history in browser local storage
- 🏗️ Explore the architecture and implementation phases

---

# 🖥️ Product Preview

## 💬 Research Chat

The main workspace lets you ask questions over your indexed PDFs, inspect source citations, control retrieval/generation settings, and stream answers.

<p align="center">
  <img src="./assets/research-chat.png" alt="ResearchMind AI Research Chat" width="96%">
</p>

---

## 🏗️ Architecture Specs

The built-in architecture view documents the four implementation phases and exposes the backend endpoint catalog.

<p align="center">
  <img src="./assets/architecture.png" alt="ResearchMind AI Architecture Specifications" width="96%">
</p>

---

## 💻 Engineering / Codebase

The project uses a TypeScript application server to orchestrate the frontend and Python FastAPI backend.

<p align="center">
  <img src="./assets/code.png" alt="ResearchMind AI Codebase" width="96%">
</p>

---

# 🏗️ Architecture

```text
                         ┌──────────────────────┐
                         │        USER          │
                         │ PDF Upload / Query   │
                         └──────────┬───────────┘
                                    │
                                    ▼
                         ┌──────────────────────┐
                         │   React + Vite UI    │
                         │   Research Workspace │
                         └──────────┬───────────┘
                                    │
                                    ▼
                         ┌──────────────────────┐
                         │ Node.js + Express     │
                         │ Application Server    │
                         └──────────┬───────────┘
                                    │
                         ┌──────────▼───────────┐
                         │ FastAPI Backend       │
                         │ /api/v1               │
                         └──────────┬───────────┘
                                    │
             ┌──────────────────────┼──────────────────────┐
             │                      │                      │
             ▼                      ▼                      ▼
      ┌─────────────┐       ┌─────────────┐       ┌─────────────┐
      │   PyMuPDF   │       │    FAISS    │       │   Gemini    │
      │ PDF Parsing │       │ Vector Index│       │ Generation  │
      └──────┬──────┘       └──────┬──────┘       └─────────────┘
             │                     │
             ▼                     │
      ┌─────────────┐              │
      │   Recursive │              │
      │   Chunking  │              │
      └──────┬──────┘              │
             │                     │
             ▼                     │
      ┌─────────────┐              │
      │  Embedding  │──────────────┘
      │   Service   │
      └─────────────┘
```

---

# 🔬 End-to-End RAG Pipeline

## 1. PDF Ingestion

`PyMuPDF` extracts text from uploaded PDFs while retaining document/page information.

```text
PDF
 ↓
PyMuPDF
 ↓
PDFDocument
 ↓
Pages + Metadata
```

The API supports multiple PDF files in one ingestion request.

---

## 2. Recursive Chunking

The backend uses `RecursiveCharacterTextSplitter`.

Default configuration:

```text
Chunk size:     1000 characters
Chunk overlap:   200 characters
```

Each generated chunk keeps metadata including:

- Document ID
- Filename
- Page number
- Chunk ID
- Chunk index
- Character count
- Word count
- Document title
- Author

This metadata becomes important later when generating citations.

---

## 3. Embeddings

The embedding service supports:

### Local

```text
SentenceTransformers
all-MiniLM-L6-v2
```

### Gemini

```text
gemini-embedding-2-preview
```

The service also maintains an in-memory hash-based cache to avoid repeatedly embedding identical text.

---

## 4. FAISS Vector Search

Embeddings are inserted into an in-memory FAISS index.

The vector store supports:

```text
add_chunks()
search()
get_stats()
reset()
```

The default vector dimension is `384`, matching the local `all-MiniLM-L6-v2` embedding model.

Similarity search returns ranked chunks with their relevance scores and original metadata.

---

## 5. Citation Construction

Retrieved chunks are transformed into structured citations containing:

```text
Citation Number
Filename
Page Number
Chunk ID
Excerpt
Relevance Score
Document ID
```

The citation service also builds the context passed into the generation prompt.

The prompt explicitly instructs Gemini to use bracketed source references such as:

```text
[1]
[1, 2]
```

and not invent information outside the retrieved sources.

---

## 6. Gemini Generation

ResearchMind uses the Google GenAI SDK for:

- Text generation
- Streaming generation
- Embedding generation

The configured default generation model is:

```text
gemini-3.6-flash
```

The streaming endpoint sends generated content incrementally to the frontend.

---

# 🧩 Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| UI | React 19 | Research workspace |
| Language | TypeScript 5.8 | Frontend/application server |
| Build | Vite 6 | Frontend build tooling |
| Server | Node.js + Express | Application server / proxy |
| Backend | FastAPI | RAG API |
| Validation | Pydantic | Typed request/response models |
| PDF | PyMuPDF | PDF parsing |
| Chunking | LangChain Text Splitters | Recursive text splitting |
| Embeddings | SentenceTransformers / Gemini | Dense vectors |
| Vector Search | FAISS CPU | Similarity indexing/search |
| LLM | Gemini 3.6 Flash | Answer generation |
| Export | ReportLab | PDF report generation |
| UI Icons | Lucide React | Interface icons |
| Motion | Motion | UI animation |
| Testing | Pytest | Backend tests |

---

# 🗂️ Project Structure

```text
ResearchMind-AI/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── endpoints/
│   │   │       │   ├── config_api.py
│   │   │       │   ├── gemini.py
│   │   │       │   ├── health.py
│   │   │       │   └── rag.py
│   │   │       └── router.py
│   │   │
│   │   ├── core/
│   │   │   ├── exceptions.py
│   │   │   └── logging.py
│   │   │
│   │   ├── schemas/
│   │   ├── services/
│   │   │   ├── citation_service.py
│   │   │   ├── embedding_service.py
│   │   │   ├── gemini_service.py
│   │   │   ├── pdf_processor.py
│   │   │   ├── retriever.py
│   │   │   ├── text_chunker.py
│   │   │   └── vector_store.py
│   │   ├── config.py
│   │   └── main.py
│   │
│   └── tests/
│       ├── test_health.py
│       └── test_rag.py
│
├── src/
│   ├── components/
│   │   ├── ArchitectureOverview.tsx
│   │   ├── GeminiTester.tsx
│   │   ├── Header.tsx
│   │   ├── RAGEngineInspector.tsx
│   │   ├── ResearchChatInterface.tsx
│   │   ├── Sidebar.tsx
│   │   └── SystemStatus.tsx
│   ├── services/
│   │   └── api.ts
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
│
├── assets/
│   ├── architecture.png
│   ├── code.png
│   ├── research-chat.png
│   └── .aistudio/
│
├── server.ts
├── package.json
├── requirements.txt
├── setup.bat
├── RUN_RESEARCHMIND.bat
├── .env.example
├── vite.config.ts
├── tsconfig.json
├── metadata.json
└── README.md
```

---

# 🔌 API Reference

Base URL:

```text
/api/v1
```

## Health & Configuration

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | Backend health and Gemini configuration status |
| `GET` | `/api/v1/config` | Application configuration metadata |

## Gemini

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/gemini/status` | Gemini service status |
| `POST` | `/api/v1/gemini/generate` | Direct Gemini text generation |
| `POST` | `/api/v1/gemini/embeddings` | Generate embeddings |

## RAG

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/rag/upload-pdfs` | Parse, chunk, embed and index PDFs |
| `POST` | `/api/v1/rag/query` | Semantic search over indexed chunks |
| `GET` | `/api/v1/rag/stats` | Vector-store statistics |
| `DELETE` | `/api/v1/rag/clear` | Clear the in-memory vector store |
| `POST` | `/api/v1/rag/chat` | Generate a research answer with citations |
| `POST` | `/api/v1/rag/chat/stream` | Stream a research answer |
| `POST` | `/api/v1/rag/export-pdf` | Generate a PDF research report |

FastAPI also exposes interactive API documentation at:

```text
http://localhost:8000/api/v1/docs
```

when the backend is running directly.

---

# ⚙️ Getting Started

## Requirements

You need:

- **Node.js**
- **npm**
- **Python 3.10+**
- A **Gemini API key** for AI generation

---

## Windows — Recommended Setup

This repository includes automated Windows scripts.

### 1. Run setup

```bat
setup.bat
```

The script:

1. Checks Node.js/npm
2. Detects Python 3.10+
3. Installs Node dependencies
4. Installs Python dependencies
5. Verifies Uvicorn
6. Creates `.env` from `.env.example` when necessary
7. Optionally configures the Gemini API key

### 2. Start ResearchMind

```bat
RUN_RESEARCHMIND.bat
```

The application opens at:

```text
http://localhost:3000
```

---

## Manual Setup

### 1. Install JavaScript dependencies

```bash
npm install
```

### 2. Install Python dependencies

```bash
python -m pip install -r requirements.txt
```

### 3. Configure `.env`

```env
GEMINI_API_KEY="your_api_key_here"

PROJECT_NAME="ResearchMind AI"
API_V1_STR="/api/v1"
DEBUG=true
ENVIRONMENT="development"

HOST="0.0.0.0"
PORT=8000

DEFAULT_CHUNK_SIZE=1000
DEFAULT_CHUNK_OVERLAP=200
DEFAULT_EMBEDDING_MODEL="gemini-embedding-2-preview"
DEFAULT_LLM_MODEL="gemini-3.6-flash"
```

### 4. Start

```bash
npm run dev
```

The TypeScript server starts the FastAPI process and serves the frontend.

---

# 🧪 Testing

Run the backend test suite:

```bash
pytest
```

TypeScript type-check:

```bash
npm run lint
```

Production build:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

---

# 🧠 Engineering Decisions

## Why RAG?

The application is designed for questions about a user's own research corpus.

Retrieval gives the model access to relevant document context at query time rather than requiring the model to have memorized the document.

---

## Why FAISS?

FAISS keeps vector indexing and similarity search local and straightforward for this implementation.

That makes it useful for a self-contained research project without requiring a hosted vector database.

---

## Why Preserve Page Metadata?

A retrieved paragraph is much more useful when the application can tell the user:

```text
Filename
Page
Chunk
Similarity Score
```

That metadata is retained from ingestion through retrieval and citation construction.

---

## Why Have Both Local and Gemini Embeddings?

The embedding service supports a local SentenceTransformer model and Gemini embeddings.

This creates a practical fallback path:

```text
Gemini Embeddings
       │
       ├── available → use Gemini
       │
       └── unavailable/fails
                    ↓
          SentenceTransformer
```

The local model is:

```text
all-MiniLM-L6-v2
```

---

# ⚠️ Reliability & Limitations

RAG improves grounding, but it does **not** guarantee perfect answers.

Potential failure points include:

- Poor PDF extraction
- Bad chunk boundaries
- Irrelevant retrieval
- Missing evidence in the corpus
- Embedding quality
- Context selection
- LLM generation errors

The project therefore treats citations and retrieval as mechanisms for **traceability and grounding**, not as proof that every generated statement is correct.

### Current architectural limitations

- FAISS storage is in-memory
- Chat history is browser-local
- No authentication / multi-user isolation
- No persistent cloud document store
- Retrieval evaluation is not yet automated
- No production observability stack
- PDF quality directly affects extraction quality

---

# 🚀 Roadmap

### Foundation

- [x] React research workspace
- [x] FastAPI backend
- [x] Node/Express application server
- [x] Health/configuration endpoints
- [x] Structured logging
- [x] Global exception handling

### RAG

- [x] Multi-PDF ingestion
- [x] PyMuPDF parsing
- [x] Recursive chunking
- [x] Metadata preservation
- [x] Embedding service
- [x] FAISS vector index
- [x] Top-K semantic retrieval
- [x] Citation generation
- [x] Gemini answer synthesis
- [x] Streaming generation

### Product

- [x] Research Chat
- [x] PDF Library / FAISS inspector
- [x] System Health
- [x] Gemini Playground
- [x] Architecture Specs
- [x] Local chat history
- [x] PDF export
- [x] Markdown transcript export
- [x] Responsive dark UI

### Next

- [ ] Persistent vector storage
- [ ] Authentication
- [ ] Multi-user document isolation
- [ ] Hybrid keyword + vector retrieval
- [ ] Reranking
- [ ] Retrieval benchmarking
- [ ] Automated faithfulness evaluation
- [ ] Multi-document comparison
- [ ] OCR support
- [ ] Table / figure extraction
- [ ] Multimodal document understanding
- [ ] Cloud deployment
- [ ] Production observability

---

# 📊 RAG Evaluation — Next Level

A serious production version should measure the RAG pipeline instead of judging it only by whether the chatbot "looks good."

Useful evaluation dimensions:

### Retrieval Precision

How many retrieved chunks are actually relevant?

### Retrieval Recall

How much of the relevant evidence was retrieved?

### Faithfulness

Does the generated answer remain supported by the retrieved context?

### Answer Relevance

Does the response actually answer the user's question?

### Citation Accuracy

Do the cited pages/chunks actually support the associated claims?

---

# 🎓 Use Cases

ResearchMind is particularly suited to:

- 📚 Literature review
- 🧪 Scientific papers
- 🤖 AI/ML research
- ⚙️ Engineering documentation
- 🧬 Biomedical literature
- 📊 Technical reports
- 🎓 Academic projects
- 🏢 Internal document knowledge bases
- 📖 Technical documentation

---

# 👨‍💻 Developer

## Ayush Yadav

**AI/ML Engineer · Co-Founder, DNA Coders · AI/ML Engineer Intern, SKY O AND P RESEARCH CENTRE**

ResearchMind AI is built as a practical exploration of:

- Retrieval-Augmented Generation
- Semantic Search
- Vector Search
- LLM Applications
- AI Engineering
- FastAPI Backend Architecture
- Research Automation

The project focuses on the engineering surrounding an LLM — from document ingestion and retrieval to context construction, generation, streaming, citations, and application design.

---

# 🔗 Connect

| Platform | Link |
|---|---|
| 💼 LinkedIn | https://www.linkedin.com/in/ayush-yadav-171161328/ |
| 📸 Instagram | https://www.instagram.com/p/Db-uNNVE9OU/ |
| 🎥 YouTube Tutorial | https://www.youtube.com/watch?v=Lf2GeR54ByU |

---

# ⭐ Support

If ResearchMind AI is useful:

- ⭐ Star the repository
- 🍴 Fork it
- 🧪 Experiment with the RAG pipeline
- 💡 Open issues with ideas or improvements
- 🛠️ Build your own research workflow

---

<div align="center">

## 🔬 ResearchMind AI

### Retrieve. Reason. Research.

**Built by Ayush Yadav**

`RAG` · `FAISS` · `FastAPI` · `React` · `Gemini` · `PyMuPDF`

<br/>

> **Give AI the right knowledge. Then make its answers traceable.**

</div>
