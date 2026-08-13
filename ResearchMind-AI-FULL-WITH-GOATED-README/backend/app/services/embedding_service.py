"""
ResearchMind AI - Embedding Service
Generates dense vector representations for text using Sentence Transformers or Gemini API,
with built-in LRU hashing and memory caching.
"""

import hashlib
import numpy as np
from typing import List, Dict, Any, Optional, Union
from pydantic import BaseModel, Field

from backend.app.services.gemini_service import gemini_service
from backend.app.core.logging import logger
from backend.app.core.exceptions import BaseAppException


class EmbeddingResult(BaseModel):
    vector: List[float] = Field(..., description="Dense float embedding vector")
    dimension: int = Field(..., description="Vector dimensionality")
    model_name: str = Field(..., description="Embedding model used")
    from_cache: bool = Field(default=False, description="True if vector hit the in-memory cache")


class EmbeddingException(BaseAppException):
    """Raised when embedding generation fails across providers."""
    def __init__(self, message: str, details: Optional[Dict[str, Any]] = None):
        super().__init__(
            message=f"Embedding Service Error: {message}",
            status_code=500,
            details=details
        )


class EmbeddingService:
    """
    Embedding Service supporting SentenceTransformers (local CPU/GPU)
    and Gemini API embeddings with in-memory hashing cache.
    """

    def __init__(self, default_provider: str = "sentence-transformer"):
        self.default_provider = default_provider
        self.sentence_model_name = "all-MiniLM-L6-v2"
        self._st_model = None
        self._cache: Dict[str, List[float]] = {}
        self._cache_max_size = 10000

    def _get_st_model(self):
        """Lazy load SentenceTransformer model to save memory until requested."""
        if self._st_model is None:
            try:
                from sentence_transformers import SentenceTransformer
                logger.info(f"Loading SentenceTransformer model '{self.sentence_model_name}'...")
                self._st_model = SentenceTransformer(self.sentence_model_name)
                logger.info("SentenceTransformer model loaded successfully.")
            except Exception as e:
                logger.error(f"Failed to load SentenceTransformer: {str(e)}")
                raise EmbeddingException(f"Failed to load local embedding model: {str(e)}")
        return self._st_model

    def _get_cache_key(self, text: str, model_name: str) -> str:
        content = f"{model_name}::{text}"
        return hashlib.sha256(content.encode("utf-8")).hexdigest()

    def embed_text(
        self,
        text: str,
        provider: Optional[str] = None,
        model_name: Optional[str] = None
    ) -> EmbeddingResult:
        """
        Embeds a single string into a vector.
        """
        if not text.strip():
            raise EmbeddingException("Cannot generate embedding for empty string.")

        chosen_provider = provider or self.default_provider
        target_model = model_name or (
            self.sentence_model_name if chosen_provider == "sentence-transformer" else "gemini-embedding-2-preview"
        )

        cache_key = self._get_cache_key(text, target_model)
        if cache_key in self._cache:
            vector = self._cache[cache_key]
            return EmbeddingResult(
                vector=vector,
                dimension=len(vector),
                model_name=target_model,
                from_cache=True
            )

        if chosen_provider == "gemini" and gemini_service.is_ready:
            try:
                res = gemini_service.generate_embedding(text, model=target_model)
                vector = res["embedding"]
            except Exception as e:
                logger.warning(f"Gemini embedding failed ({str(e)}), falling back to SentenceTransformer.")
                st_model = self._get_st_model()
                vector = st_model.encode(text, convert_to_numpy=True).tolist()
                target_model = self.sentence_model_name
        else:
            # Local SentenceTransformer
            st_model = self._get_st_model()
            vector = st_model.encode(text, convert_to_numpy=True).tolist()

        # Cache result
        if len(self._cache) >= self._cache_max_size:
            # Simple eviction of oldest item
            self._cache.pop(next(iter(self._cache)))
        self._cache[cache_key] = vector

        return EmbeddingResult(
            vector=vector,
            dimension=len(vector),
            model_name=target_model,
            from_cache=False
        )

    def embed_batch(
        self,
        texts: List[str],
        provider: Optional[str] = None,
        model_name: Optional[str] = None
    ) -> List[EmbeddingResult]:
        """
        Embeds a list of string texts efficiently.
        """
        if not texts:
            return []

        results: List[EmbeddingResult] = []
        uncached_indices: List[int] = []
        uncached_texts: List[str] = []

        chosen_provider = provider or self.default_provider
        target_model = model_name or (
            self.sentence_model_name if chosen_provider == "sentence-transformer" else "gemini-embedding-2-preview"
        )

        # Check cache first
        for idx, text in enumerate(texts):
            cache_key = self._get_cache_key(text, target_model)
            if cache_key in self._cache:
                vector = self._cache[cache_key]
                results.append(
                    EmbeddingResult(
                        vector=vector,
                        dimension=len(vector),
                        model_name=target_model,
                        from_cache=True
                    )
                )
            else:
                results.append(None)  # Placeholder
                uncached_indices.append(idx)
                uncached_texts.append(text)

        if uncached_texts:
            logger.info(f"Generating embeddings for {len(uncached_texts)} uncached chunks (Provider: {chosen_provider}).")

            if chosen_provider == "gemini" and gemini_service.is_ready:
                for i, text in enumerate(uncached_texts):
                    res = gemini_service.generate_embedding(text, model=target_model)
                    vector = res["embedding"]
                    cache_key = self._get_cache_key(text, target_model)
                    self._cache[cache_key] = vector
                    res_obj = EmbeddingResult(
                        vector=vector,
                        dimension=len(vector),
                        model_name=target_model,
                        from_cache=False
                    )
                    results[uncached_indices[i]] = res_obj
            else:
                st_model = self._get_st_model()
                st_embeddings = st_model.encode(uncached_texts, batch_size=32, show_progress_bar=False)
                for i, text in enumerate(uncached_texts):
                    vector = st_embeddings[i].tolist()
                    cache_key = self._get_cache_key(text, target_model)
                    self._cache[cache_key] = vector
                    
                    res_obj = EmbeddingResult(
                        vector=vector,
                        dimension=len(vector),
                        model_name=target_model,
                        from_cache=False
                    )
                    results[uncached_indices[i]] = res_obj

        return results


embedding_service = EmbeddingService()
