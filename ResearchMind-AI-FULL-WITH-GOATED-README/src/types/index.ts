export interface APIResponse<T> {
  status: 'success' | 'error';
  data?: T;
  message?: string;
  error?: {
    type: string;
    message: string;
    details?: Record<string, any>;
  };
  timestamp: string;
}

export interface HealthCheckData {
  status: string;
  version: string;
  environment: string;
  gemini_configured: boolean;
  python_version: string;
  uptime_seconds: number;
}

export interface SystemConfigData {
  project_name: string;
  version: string;
  environment: string;
  debug: boolean;
  is_gemini_configured: boolean;
  default_models: {
    llm: string;
    embedding: string;
  };
  rag_parameters: {
    chunk_size: number;
    chunk_overlap: number;
  };
  supported_features: string[];
}

export interface GeminiStatusData {
  configured: boolean;
  default_llm: string;
  default_embedding_model: string;
  status_message: string;
}

export interface GeminiGenerateResponse {
  text: string;
  model_used: string;
  prompt_tokens?: number;
  candidates_count: number;
}

export interface EmbeddingResponse {
  embedding: number[];
  dimensions: number;
  model_used: string;
}

// Phase 2 RAG Types
export interface IngestDocumentSummary {
  document_id: string;
  filename: string;
  total_pages: number;
  total_chunks: number;
}

export interface IngestResponse {
  processed_documents: IngestDocumentSummary[];
  total_chunks_indexed: number;
  vector_store_total: number;
  chunk_size_used: number;
  chunk_overlap_used: number;
}

export interface ChunkSearchResultSchema {
  chunk_id: string;
  document_id: string;
  filename: string;
  page_number: number;
  text: string;
  score: number;
  rank: number;
}

export interface SourceCitation {
  citation_number: number;
  filename: string;
  page_number: number;
  chunk_id: string;
  excerpt: string;
  relevance_score: number;
  document_id: string;
}

export interface QueryResponse {
  query: string;
  results_count: number;
  retrieved_chunks: ChunkSearchResultSchema[];
  citations: SourceCitation[];
  formatted_context: string;
}

export interface VectorStoreStatsResponse {
  total_chunks: number;
  total_documents: number;
  vector_dimension: number;
  metric: string;
  faiss_total_vectors: number;
}

// Phase 3 Research Chat Types
export interface ResearchChatResponse {
  question: string;
  answer: string;
  citations: SourceCitation[];
  retrieved_chunks: ChunkSearchResultSchema[];
  results_count: number;
  model_used: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citations?: SourceCitation[];
  retrieved_chunks?: ChunkSearchResultSchema[];
  results_count?: number;
  model_used?: string;
  isStreaming?: boolean;
}


