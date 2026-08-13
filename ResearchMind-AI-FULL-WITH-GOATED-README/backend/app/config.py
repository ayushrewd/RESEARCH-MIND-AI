import os
from typing import List, Union
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Application Settings loaded from environment variables.
    Follows 12-factor app principles and Clean Architecture.
    """
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=True
    )

    PROJECT_NAME: str = Field(default="ResearchMind AI")
    VERSION: str = Field(default="1.0.0")
    DESCRIPTION: str = Field(default="Intelligent Research Assistant - Production RAG System")
    API_V1_STR: str = Field(default="/api/v1")
    
    ENVIRONMENT: str = Field(default="development")
    DEBUG: bool = Field(default=True)
    
    HOST: str = Field(default="0.0.0.0")
    PORT: int = Field(default=8000)
    
    GEMINI_API_KEY: str = Field(default="")
    
    ALLOWED_ORIGINS: Union[List[str], str] = Field(
        default=["http://localhost:3000", "http://127.0.0.1:3000", "http://0.0.0.0:3000"]
    )

    # RAG System Configuration Defaults
    DEFAULT_LLM_MODEL: str = Field(default="gemini-3.6-flash")
    DEFAULT_EMBEDDING_MODEL: str = Field(default="gemini-embedding-2-preview")
    DEFAULT_CHUNK_SIZE: int = Field(default=1000)
    DEFAULT_CHUNK_OVERLAP: int = Field(default=200)

    @field_validator("ALLOWED_ORIGINS", mode="before")
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            if v.startswith("[") and v.endswith("]"):
                import json
                try:
                    return json.loads(v)
                except Exception:
                    pass
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, list):
            return v
        return ["*"]

    @property
    def is_gemini_configured(self) -> bool:
        """Returns True if a non-empty Gemini API key is available."""
        key = self.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")
        return len(key.strip()) > 0


settings = Settings()
