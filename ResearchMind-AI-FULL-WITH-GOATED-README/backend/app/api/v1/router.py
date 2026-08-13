from fastapi import APIRouter
from backend.app.api.v1.endpoints import health, config_api, gemini, rag

api_router = APIRouter()

api_router.include_router(health.router, prefix="/health", tags=["Health & Status"])
api_router.include_router(config_api.router, prefix="/config", tags=["Configuration"])
api_router.include_router(gemini.router, prefix="/gemini", tags=["Gemini AI Integration"])
api_router.include_router(rag.router, prefix="/rag", tags=["RAG Engine & Vector Search"])
