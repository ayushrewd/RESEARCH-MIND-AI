"""
ResearchMind AI - Gemini Service Integration
Provides clean abstractions for Google Gemini LLMs and Embedding models.
"""

import os
from typing import List, Optional, Dict, Any
from google import genai
from google.genai import types

from backend.app.config import settings
from backend.app.core.logging import logger
from backend.app.core.exceptions import GeminiAPIException, ConfigurationException


class GeminiService:
    """
    Production wrapper for Google GenAI SDK.
    Handles text generation, embeddings, and API configuration status.
    """

    def __init__(self):
        self._client: Optional[genai.Client] = None
        self._initialize_client()

    def _get_api_key(self) -> str:
        return settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")

    def _initialize_client(self) -> None:
        api_key = self._get_api_key()
        if not api_key:
            logger.warning("GEMINI_API_KEY is not set. Gemini API features will be disabled until configured.")
            self._client = None
            return

        try:
            self._client = genai.Client(
                api_key=api_key,
                http_options={"headers": {"User-Agent": "aistudio-build"}}
            )
            logger.info("Gemini GenAI client initialized successfully.")
        except Exception as e:
            logger.error(f"Failed to initialize Gemini GenAI client: {str(e)}")
            self._client = None

    @property
    def is_ready(self) -> bool:
        if self._client is None and self._get_api_key():
            self._initialize_client()
        return self._client is not None

    def generate_text(
        self,
        prompt: str,
        system_instruction: Optional[str] = "You are ResearchMind AI, an expert research assistant.",
        model: str = "gemini-3.6-flash",
        temperature: float = 0.7,
        top_p: float = 0.95
    ) -> Dict[str, Any]:
        """
        Generates text using the Gemini API.
        """
        if not self.is_ready:
            raise ConfigurationException(
                "Gemini API key is missing or unconfigured. Please configure GEMINI_API_KEY in Secrets or environment variables."
            )

        try:
            logger.info(f"Sending prompt to Gemini model '{model}' (Length: {len(prompt)})")
            
            config = types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=temperature,
                top_p=top_p
            )

            response = self._client.models.generate_content(
                model=model,
                contents=prompt,
                config=config
            )

            response_text = response.text or ""
            
            return {
                "text": response_text,
                "model_used": model,
                "candidates_count": len(response.candidates) if response.candidates else 1
            }

        except Exception as e:
            logger.error(f"Error during Gemini text generation: {str(e)}", exc_info=True)
            raise GeminiAPIException(f"Failed to generate text: {str(e)}")

    def generate_text_stream(
        self,
        prompt: str,
        system_instruction: Optional[str] = "You are ResearchMind AI, an expert research assistant.",
        model: str = "gemini-3.6-flash",
        temperature: float = 0.7,
        top_p: float = 0.95
    ):
        """
        Generates streaming text content from Gemini model.
        """
        if not self.is_ready:
            raise ConfigurationException(
                "Gemini API key is missing or unconfigured. Please configure GEMINI_API_KEY."
            )

        try:
            logger.info(f"Streaming content from Gemini model '{model}' (Prompt len: {len(prompt)})")
            config = types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=temperature,
                top_p=top_p
            )

            response_stream = self._client.models.generate_content_stream(
                model=model,
                contents=prompt,
                config=config
            )

            for chunk in response_stream:
                if chunk.text:
                    yield chunk.text

        except Exception as e:
            logger.error(f"Error during Gemini text streaming: {str(e)}", exc_info=True)
            raise GeminiAPIException(f"Streaming failed: {str(e)}")

    def generate_embedding(
        self,
        text: str,
        model: str = "gemini-embedding-2-preview"
    ) -> Dict[str, Any]:
        """
        Generates dense vector embeddings using Gemini Embedding API.
        """
        if not self.is_ready:
            raise ConfigurationException("Gemini API Key missing.")

        try:
            logger.info(f"Generating embedding for text length {len(text)} using '{model}'")
            response = self._client.models.embed_content(
                model=model,
                contents=text
            )

            # Handle embedding extraction across SDK response variants
            embedding_vector: List[float] = []
            if hasattr(response, 'embedding') and response.embedding:
                if hasattr(response.embedding, 'values'):
                    embedding_vector = list(response.embedding.values)
                elif isinstance(response.embedding, list):
                    embedding_vector = list(response.embedding)
            elif hasattr(response, 'embeddings') and response.embeddings:
                embedding_vector = list(response.embeddings[0].values)

            return {
                "embedding": embedding_vector,
                "dimensions": len(embedding_vector),
                "model_used": model
            }

        except Exception as e:
            logger.error(f"Error during Gemini embedding generation: {str(e)}", exc_info=True)
            raise GeminiAPIException(f"Failed to generate embedding: {str(e)}")


# Shared singleton instance
gemini_service = GeminiService()
