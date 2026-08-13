"""
ResearchMind AI - FAISS Vector Store Service
In-memory and file-persistent vector database using FAISS for fast L2 and Cosine similarity search.
"""

import os
import faiss
import numpy as np
from typing import List, Dict, Any, Optional, Tuple
from pydantic import BaseModel, Field

from backend.app.services.text_chunker import TextChunk
from backend.app.core.logging import logger
from backend.app.core.exceptions import BaseAppException


class SearchResult(BaseModel):
    chunk: TextChunk
    score: float = Field(..., description="Similarity distance or cosine similarity score")
    rank: int = Field(..., description="1-indexed rank order in search results")


class VectorStoreException(BaseAppException):
    """Raised when FAISS indexing or retrieval fails."""
    def __init__(self, message: str, details: Optional[Dict[str, Any]] = None):
        super().__init__(
            message=f"Vector Store Error: {message}",
            status_code=500,
            details=details
        )


class FAISSVectorStore:
    """
    FAISS-backed Vector Database supporting L2 and Normalized Cosine Similarity.
    Maintains index mapping between vector row IDs and rich TextChunk objects.
    """

    def __init__(self, dimension: int = 384, metric: str = "cosine"):
        self.dimension = dimension
        self.metric = metric
        self.index: Optional[faiss.Index] = None
        self.chunks: List[TextChunk] = []
        self.document_ids: set[str] = set()
        self._initialize_index()

    def _initialize_index(self):
        if self.metric == "cosine":
            # Inner Product index used with L2 normalized vectors equals Cosine Similarity
            self.index = faiss.IndexFlatIP(self.dimension)
        else:
            self.index = faiss.IndexFlatL2(self.dimension)
        logger.info(f"Initialized FAISS index (dimension={self.dimension}, metric={self.metric}).")

    def reset(self, new_dimension: Optional[int] = None, metric: Optional[str] = None):
        """
        Clears the FAISS vector index and all chunk metadata.
        """
        if new_dimension:
            self.dimension = new_dimension
        if metric:
            self.metric = metric
        
        self.chunks = []
        self.document_ids = set()
        self._initialize_index()
        logger.info("FAISS Vector Store reset completed.")

    def add_chunks(self, chunks: List[TextChunk], vectors: List[List[float]]) -> int:
        """
        Adds text chunks and their corresponding embedding vectors to the FAISS index.
        """
        if not chunks or not vectors:
            logger.warning("Empty chunks or vectors provided to add_chunks.")
            return 0

        if len(chunks) != len(vectors):
            raise VectorStoreException(f"Mismatch: received {len(chunks)} chunks and {len(vectors)} vectors.")

        vector_dim = len(vectors[0])
        if self.index is None or self.index.ntotal == 0:
            self.dimension = vector_dim
            self._initialize_index()
        elif vector_dim != self.dimension:
            logger.info(f"Re-initializing FAISS index due to dimension change from {self.dimension} to {vector_dim}.")
            self.dimension = vector_dim
            self._initialize_index()

        np_vectors = np.array(vectors, dtype=np.float32)

        if self.metric == "cosine":
            # Normalize vectors to unit length for Cosine Similarity via Inner Product
            faiss.normalize_L2(np_vectors)

        self.index.add(np_vectors)
        self.chunks.extend(chunks)
        for c in chunks:
            self.document_ids.add(c.document_id)

        total = self.index.ntotal
        logger.info(f"Added {len(chunks)} vectors to FAISS index. Total indexed vectors: {total}.")
        return len(chunks)

    def search(self, query_vector: List[float], top_k: int = 5) -> List[SearchResult]:
        """
        Performs Top-K similarity search on FAISS index using query vector.
        """
        if self.index is None or self.index.ntotal == 0:
            logger.warning("Search attempted on empty vector store.")
            return []

        k = min(top_k, self.index.ntotal)
        np_query = np.array([query_vector], dtype=np.float32)

        if self.metric == "cosine":
            faiss.normalize_L2(np_query)

        distances, indices = self.index.search(np_query, k)

        results: List[SearchResult] = []
        for rank, (score, idx) in enumerate(zip(distances[0], indices[0])):
            if idx < 0 or idx >= len(self.chunks):
                continue

            chunk = self.chunks[idx]
            results.append(
                SearchResult(
                    chunk=chunk,
                    score=float(score),
                    rank=rank + 1
                )
            )

        return results

    def get_stats(self) -> Dict[str, Any]:
        """
        Returns index metrics and document count.
        """
        return {
            "total_chunks": len(self.chunks),
            "total_documents": len(self.document_ids),
            "vector_dimension": self.dimension,
            "metric": self.metric,
            "faiss_total_vectors": self.index.ntotal if self.index else 0
        }


vector_store = FAISSVectorStore()
