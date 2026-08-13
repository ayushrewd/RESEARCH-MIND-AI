import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Upload,
  FileText,
  Search,
  Database,
  Layers,
  Trash2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  BookOpen,
  ArrowRight,
  Sparkles,
  Sliders,
  Compass,
  FileUp,
  Cpu
} from 'lucide-react';
import { api } from '../services/api';
import {
  IngestResponse,
  QueryResponse,
  VectorStoreStatsResponse
} from '../types';

export const RAGEngineInspector: React.FC = () => {
  // Upload State
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [chunkSize, setChunkSize] = useState<number>(1000);
  const [chunkOverlap, setChunkOverlap] = useState<number>(200);
  const [uploading, setUploading] = useState<boolean>(false);
  const [ingestResult, setIngestResult] = useState<IngestResponse | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFiles = Array.from(e.dataTransfer.files).filter((f: File) =>
        f.name.toLowerCase().endsWith('.pdf')
      );
      if (droppedFiles.length === 0) {
        setErrorMsg('Only .pdf files are supported.');
      } else {
        setFiles(prev => [...prev, ...droppedFiles]);
        setErrorMsg(null);
      }
    }
  };

  const handleRemoveFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Search State
  const [query, setQuery] = useState<string>('Artificial Intelligence and Retrieval Augmented Generation');
  const [topK, setTopK] = useState<number>(5);
  const [minScore, setMinScore] = useState<number>(0.0);
  const [searching, setSearching] = useState<boolean>(false);
  const [queryResult, setQueryResult] = useState<QueryResponse | null>(null);

  // Stats State
  const [stats, setStats] = useState<VectorStoreStatsResponse | null>(null);
  const [statsLoading, setStatsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await api.getRAGStats();
      if (res.status === 'success' && res.data) {
        setStats(res.data);
      }
    } catch (err) {
      console.error('Failed to load RAG stats:', err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files).filter((f: File) =>
        f.name.toLowerCase().endsWith('.pdf')
      );
      setFiles(selectedFiles);
      setErrorMsg(null);
    }
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      setErrorMsg('Please select at least one PDF file to upload.');
      return;
    }

    setUploading(true);
    setErrorMsg(null);
    try {
      const res = await api.uploadPDFs(files, chunkSize, chunkOverlap);
      if (res.status === 'success' && 'data' in res && res.data) {
        setIngestResult(res.data);
        fetchStats();
      } else {
        setErrorMsg(res.message || 'Failed to process and index PDF files.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unexpected upload error.');
    } finally {
      setUploading(false);
    }
  };

  const handleSearch = async () => {
    if (!query.trim()) {
      setErrorMsg('Please enter a search query.');
      return;
    }

    setSearching(true);
    setErrorMsg(null);
    try {
      const res = await api.queryRAG(query, topK, minScore);
      if (res.status === 'success' && 'data' in res && res.data) {
        setQueryResult(res.data);
      } else {
        setErrorMsg(res.message || 'Semantic search failed.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unexpected search error.');
    } finally {
      setSearching(false);
    }
  };

  const handleClearStore = async () => {
    if (!window.confirm('Are you sure you want to clear all indexed vector data?')) return;
    try {
      await api.clearRAGStore();
      setIngestResult(null);
      setQueryResult(null);
      fetchStats();
    } catch (err) {
      console.error('Failed to clear vector store:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-lg bg-zinc-800 border border-zinc-700/60 text-zinc-300">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-100">PDF Library & FAISS Vector Index</h2>
              <p className="text-xs text-zinc-400 font-mono">
                PyMuPDF Parsing • Recursive Text Chunking • Dense Embeddings • Semantic Search
              </p>
            </div>
          </div>

          <button
            onClick={handleClearStore}
            className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-rose-950/40 text-rose-400 border border-zinc-700/60 hover:border-rose-800 text-xs font-medium transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Reset Vector Index</span>
          </button>
        </div>

        {/* Real-time FAISS Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-zinc-800">
          <div className="bg-zinc-950 p-3.5 rounded-lg border border-zinc-800 space-y-1">
            <span className="text-[10px] font-mono font-medium text-zinc-500 uppercase tracking-wider block">
              Indexed Chunks
            </span>
            <span className="text-lg font-bold font-mono text-zinc-100">
              {statsLoading ? '...' : stats?.total_chunks ?? 0}
            </span>
          </div>

          <div className="bg-zinc-950 p-3.5 rounded-lg border border-zinc-800 space-y-1">
            <span className="text-[10px] font-mono font-medium text-zinc-500 uppercase tracking-wider block">
              Total PDFs
            </span>
            <span className="text-lg font-bold font-mono text-zinc-100">
              {statsLoading ? '...' : stats?.total_documents ?? 0}
            </span>
          </div>

          <div className="bg-zinc-950 p-3.5 rounded-lg border border-zinc-800 space-y-1">
            <span className="text-[10px] font-mono font-medium text-zinc-500 uppercase tracking-wider block">
              Vector Dimension
            </span>
            <span className="text-lg font-bold font-mono text-zinc-100">
              {statsLoading ? '...' : stats?.vector_dimension ?? 384}
            </span>
          </div>

          <div className="bg-zinc-950 p-3.5 rounded-lg border border-zinc-800 space-y-1">
            <span className="text-[10px] font-mono font-medium text-zinc-500 uppercase tracking-wider block">
              Distance Metric
            </span>
            <span className="text-lg font-bold font-mono text-zinc-100 uppercase">
              {statsLoading ? '...' : stats?.metric ?? 'Cosine'}
            </span>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center space-x-3 bg-zinc-900 border border-rose-900/50 p-4 rounded-xl text-rose-300 text-xs font-medium">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Grid: 1. Multiple PDF Ingestion & 2. Semantic Search Harness */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: PDF File Upload & Processing */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
          <div className="flex items-center space-x-3 pb-4 border-b border-zinc-800">
            <div className="p-2.5 rounded-lg bg-zinc-800 border border-zinc-700/60 text-zinc-300">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">1. PDF Document Upload</h3>
              <p className="text-xs text-zinc-400">Drag & drop research papers or book chapters</p>
            </div>
          </div>

          {/* Drag & Drop Upload Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
              isDragging
                ? 'border-indigo-500 bg-zinc-800/80'
                : 'border-zinc-800 hover:border-zinc-700 bg-zinc-950'
            }`}
          >
            <input
              type="file"
              multiple
              accept=".pdf"
              onChange={handleFileChange}
              id="pdf-upload-input"
              className="hidden"
            />
            <label htmlFor="pdf-upload-input" className="cursor-pointer flex flex-col items-center space-y-3">
              <div className="p-3 bg-zinc-800 rounded-full text-zinc-300">
                <FileUp className="w-6 h-6" />
              </div>
              <div>
                <span className="text-sm font-medium text-zinc-200 block">Click or Drag & Drop PDFs Here</span>
                <span className="text-xs text-zinc-500">Supports multiple PDF papers or chapters</span>
              </div>
            </label>

            {files.length > 0 && (
              <div className="mt-4 pt-4 border-t border-zinc-800 text-left space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-zinc-300">
                  <span>Selected PDF Files ({files.length}):</span>
                  <button
                    onClick={() => setFiles([])}
                    className="text-[10px] text-rose-400 hover:underline font-mono"
                  >
                    Clear All
                  </button>
                </div>
                <ul className="space-y-1.5 max-h-36 overflow-y-auto pr-1 text-xs">
                  {files.map((f, i) => (
                    <li key={i} className="flex items-center justify-between bg-zinc-900 p-2 rounded-lg border border-zinc-800">
                      <div className="flex items-center space-x-2 overflow-hidden">
                        <FileText className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <span className="text-zinc-200 font-medium truncate max-w-[200px]">{f.name}</span>
                        <span className="text-[10px] text-zinc-500 font-mono">({(f.size / 1024).toFixed(1)} KB)</span>
                      </div>
                      <button
                        onClick={() => handleRemoveFile(i)}
                        className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-rose-400 transition"
                        title="Remove file"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Chunking Parameters */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-mono font-medium text-zinc-400 block mb-1">Chunk Size (chars)</label>
              <input
                type="number"
                value={chunkSize}
                onChange={e => setChunkSize(Number(e.target.value))}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-zinc-100 focus:outline-none focus:border-zinc-700"
              />
            </div>
            <div>
              <label className="text-xs font-mono font-medium text-zinc-400 block mb-1">Overlap (chars)</label>
              <input
                type="number"
                value={chunkOverlap}
                onChange={e => setChunkOverlap(Number(e.target.value))}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-zinc-100 focus:outline-none focus:border-zinc-700"
              />
            </div>
          </div>

          <button
            onClick={handleUpload}
            disabled={uploading || files.length === 0}
            className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-medium text-xs transition flex items-center justify-center space-x-2"
          >
            {uploading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Parsing & Indexing into FAISS...</span>
              </>
            ) : (
              <>
                <Layers className="w-4 h-4" />
                <span>Process & Index {files.length > 0 ? `${files.length} PDF(s)` : 'PDFs'}</span>
              </>
            )}
          </button>

          {/* Ingestion Output Summary */}
          {ingestResult && (
            <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-800 space-y-3">
              <div className="flex items-center space-x-2 text-emerald-400 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>PDF Ingestion & Indexing Successful</span>
              </div>
              <div className="space-y-1.5 text-xs text-zinc-300">
                {ingestResult.processed_documents.map((doc, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-zinc-900 p-2 rounded-lg border border-zinc-800 font-mono text-xs">
                    <div>
                      <span className="font-medium text-zinc-200 block">{doc.filename}</span>
                      <span className="text-[10px] text-zinc-500">{doc.total_pages} Pages • Doc ID: {doc.document_id.slice(0, 8)}</span>
                    </div>
                    <span className="text-xs font-semibold text-zinc-200 bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700/60">
                      {doc.total_chunks} Chunks
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Semantic Search & Top-K Citation Retrieval */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
          <div className="flex items-center space-x-3 pb-4 border-b border-zinc-800">
            <div className="p-2.5 rounded-lg bg-zinc-800 border border-zinc-700/60 text-zinc-300">
              <Search className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">2. FAISS Vector Search Test</h3>
              <p className="text-xs text-zinc-400">Test semantic similarity search & top-K retrieval</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-zinc-300 block mb-1">Search Query</label>
              <div className="relative">
                <input
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Enter research query or question..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-4 pr-12 py-2.5 text-xs text-zinc-100 focus:outline-none focus:border-zinc-700"
                />
                <button
                  onClick={handleSearch}
                  disabled={searching}
                  className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-xs font-medium transition flex items-center space-x-1"
                >
                  {searching ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Sliders for Top-K and Min Score */}
            <div className="grid grid-cols-2 gap-4 bg-zinc-950 p-3 rounded-lg border border-zinc-800 font-mono">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-zinc-400">Top-K Chunks:</span>
                  <span className="text-zinc-200 font-semibold">{topK}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="20"
                  value={topK}
                  onChange={e => setTopK(Number(e.target.value))}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-zinc-400">Min Score:</span>
                  <span className="text-zinc-200 font-semibold">{minScore.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="0.9"
                  step="0.05"
                  value={minScore}
                  onChange={e => setMinScore(Number(e.target.value))}
                  className="w-full accent-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Search Results Display */}
          {queryResult && (
            <div className="space-y-4 pt-4 border-t border-zinc-800">
              <div className="flex items-center justify-between font-mono">
                <span className="text-xs font-medium text-zinc-200">
                  Retrieved Results ({queryResult.results_count})
                </span>
                <span className="text-[10px] text-zinc-500">
                  Citations: {queryResult.citations.length}
                </span>
              </div>

              {/* Citations List */}
              <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                {queryResult.retrieved_chunks.map((item, idx) => (
                  <div key={idx} className="bg-zinc-950 p-3.5 rounded-lg border border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2">
                        <span className="w-5 h-5 rounded bg-zinc-800 text-zinc-300 text-[10px] font-mono font-medium flex items-center justify-center border border-zinc-700/60">
                          {item.rank}
                        </span>
                        <span className="font-medium text-zinc-200">{item.filename}</span>
                        <span className="text-[10px] bg-zinc-800 px-2 py-0.5 rounded text-zinc-400 font-mono">
                          Page {item.page_number}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700/60">
                        Score: {item.score.toFixed(4)}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-300 leading-relaxed bg-zinc-900 p-2.5 rounded-md border border-zinc-800">
                      "{item.text}"
                    </p>

                    <span className="text-[10px] text-zinc-500 block font-mono">
                      Chunk ID: {item.chunk_id}
                    </span>
                  </div>
                ))}
              </div>

              {/* Formatted RAG Prompt Context Preview */}
              <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300 flex items-center space-x-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Formatted Prompt Context</span>
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">LLM Ready</span>
                </div>
                <pre className="text-[10px] text-zinc-400 bg-zinc-900 p-2.5 rounded max-h-36 overflow-y-auto whitespace-pre-wrap font-mono">
                  {queryResult.formatted_context}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
