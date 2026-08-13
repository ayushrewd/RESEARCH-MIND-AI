import {
  APIResponse,
  HealthCheckData,
  SystemConfigData,
  GeminiStatusData,
  GeminiGenerateResponse,
  EmbeddingResponse,
  ResearchChatResponse,
  SourceCitation,
  ChunkSearchResultSchema
} from '../types';

const API_BASE = '/api/v1';

async function fetchJson<T>(url: string, options?: RequestInit, retries: number = 3): Promise<APIResponse<T>> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options?.headers
        },
        ...options
      });

      if (response.status === 503 && attempt < retries) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }

      const data = await response.json();
      return data as APIResponse<T>;
    } catch (error: any) {
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }
      return {
        status: 'error',
        message: error.message || 'Failed to communicate with backend server',
        error: {
          type: 'NetworkError',
          message: error.message || 'Network request failed'
        },
        timestamp: new Date().toISOString()
      };
    }
  }
  return {
    status: 'error',
    message: 'Max retries reached communicating with backend server',
    timestamp: new Date().toISOString()
  };
}

export const api = {
  getHealth: () => fetchJson<HealthCheckData>(`${API_BASE}/health`),

  getConfig: () => fetchJson<SystemConfigData>(`${API_BASE}/config`),

  getGeminiStatus: () => fetchJson<GeminiStatusData>(`${API_BASE}/gemini/status`),

  generateText: (
    prompt: string,
    systemInstruction?: string,
    model?: string,
    temperature?: number,
    topP?: number
  ) =>
    fetchJson<GeminiGenerateResponse>(`${API_BASE}/gemini/generate`, {
      method: 'POST',
      body: JSON.stringify({
        prompt,
        system_instruction: systemInstruction,
        model,
        temperature,
        top_p: topP
      })
    }),

  generateEmbeddings: (text: string, model?: string) =>
    fetchJson<EmbeddingResponse>(`${API_BASE}/gemini/embeddings`, {
      method: 'POST',
      body: JSON.stringify({ text, model })
    }),

  // Phase 2 RAG Endpoints
  uploadPDFs: async (files: File[], chunkSize?: number, chunkOverlap?: number) => {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    if (chunkSize) formData.append('chunk_size', chunkSize.toString());
    if (chunkOverlap) formData.append('chunk_overlap', chunkOverlap.toString());

    try {
      const response = await fetch(`${API_BASE}/rag/upload-pdfs`, {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      return data as APIResponse<import('../types').IngestResponse>;
    } catch (error: any) {
      return {
        status: 'error',
        message: error.message || 'Failed to upload PDFs',
        timestamp: new Date().toISOString()
      };
    }
  },

  queryRAG: (query: string, topK: number = 5, minScore: number = 0.0, documentId?: string) =>
    fetchJson<import('../types').QueryResponse>(`${API_BASE}/rag/query`, {
      method: 'POST',
      body: JSON.stringify({
        query,
        top_k: topK,
        min_score: minScore,
        document_id: documentId
      })
    }),

  getRAGStats: () => fetchJson<import('../types').VectorStoreStatsResponse>(`${API_BASE}/rag/stats`),

  clearRAGStore: () =>
    fetchJson<{ message: string }>(`${API_BASE}/rag/clear`, {
      method: 'DELETE'
    }),

  // Phase 3 Research Chat Endpoints
  researchChat: (question: string, topK: number = 5, minScore: number = 0.0, temperature: number = 0.3) =>
    fetchJson<ResearchChatResponse>(`${API_BASE}/rag/chat`, {
      method: 'POST',
      body: JSON.stringify({
        question,
        top_k: topK,
        min_score: minScore,
        temperature
      })
    }),

  researchChatStream: async (
    question: string,
    onRetrieved: (data: { results_count: number; citations: SourceCitation[]; retrieved_chunks: ChunkSearchResultSchema[] }) => void,
    onToken: (token: string) => void,
    onError: (err: string) => void,
    topK: number = 5,
    minScore: number = 0.0,
    temperature: number = 0.3
  ) => {
    try {
      const response = await fetch(`${API_BASE}/rag/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          top_k: topK,
          min_score: minScore,
          temperature
        })
      });

      if (!response.ok || !response.body) {
        throw new Error(`HTTP error ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data: ')) {
            const jsonStr = trimmed.slice(6);
            try {
              const parsed = JSON.parse(jsonStr);
              if (parsed.type === 'retrieved') {
                onRetrieved(parsed);
              } else if (parsed.type === 'token') {
                onToken(parsed.content);
              } else if (parsed.type === 'error') {
                onError(parsed.message);
              }
            } catch (e) {
              console.error('SSE parse error:', e);
            }
          }
        }
      }
    } catch (err: any) {
      onError(err.message || 'Stream connection failed');
    }
  },

  exportChatPDF: async (messages: any[], title: string = "ResearchMind AI – Session Transcript") => {
    const response = await fetch(`${API_BASE}/rag/export-pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, messages })
    });
    if (!response.ok) {
      throw new Error(`Export failed with HTTP ${response.status}`);
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ResearchMind_Session_Export.pdf';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }
};


