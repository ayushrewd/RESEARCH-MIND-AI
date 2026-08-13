import React from 'react';
import {
  Layers,
  FileText,
  Cpu,
  Database,
  Network,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Terminal,
  Download,
  BookOpen,
  GraduationCap
} from 'lucide-react';

export const ArchitectureOverview: React.FC = () => {
  const modules = [
    {
      phase: 'Phase 1',
      title: 'Foundation & FastAPI Backend Core',
      status: 'Completed',
      items: [
        'FastAPI 0.110+ Clean Architecture Server',
        'Pydantic Settings Configuration Engine',
        'google-genai Python SDK Integration',
        'Structured Logging & Global Exception Handlers',
        'System Health & Diagnostic Harness'
      ]
    },
    {
      phase: 'Phase 2',
      title: 'PDF Ingestion & FAISS Vector Store',
      status: 'Completed',
      items: [
        'PyMuPDF Multi-Page PDF Parsing',
        'Recursive Character Text Splitter',
        'Metadata Preservation (Page numbers, Chunks)',
        'FAISS Vector Store Similarity Index'
      ]
    },
    {
      phase: 'Phase 3',
      title: 'Real-Time Research Chat & Citations',
      status: 'Completed',
      items: [
        'Interactive Research Chat Workspace',
        'Real-Time SSE AI Token Streaming',
        'Grounded Source Citation Cards',
        'Auto Scroll & Local Storage History Sync'
      ]
    },
    {
      phase: 'Phase 4',
      title: 'Polished Minimal UI & PDF/Markdown Export',
      status: 'Completed',
      items: [
        'Clean Minimal Flat Dark UI Theme',
        'Responsive Collapsible Sidebar Navigation',
        'Drag & Drop PDF Upload Zone',
        'ReportLab Backend PDF Export Endpoint',
        'Markdown Transcript Download Engine'
      ]
    }
  ];

  const apiEndpoints = [
    { method: 'GET', path: '/api/v1/health', desc: 'System Health Check & Gemini Status' },
    { method: 'GET', path: '/api/v1/config', desc: 'System Configuration Metadata' },
    { method: 'POST', path: '/api/v1/rag/upload-pdfs', desc: 'Ingest and index multiple PDFs into FAISS' },
    { method: 'POST', path: '/api/v1/rag/query', desc: 'Execute FAISS semantic similarity search' },
    { method: 'POST', path: '/api/v1/rag/chat', desc: 'Batch research question synthesis' },
    { method: 'POST', path: '/api/v1/rag/chat/stream', desc: 'SSE real-time streaming answer generation' },
    { method: 'POST', path: '/api/v1/rag/export-pdf', desc: 'ReportLab PDF research report generator' },
    { method: 'GET', path: '/api/v1/rag/stats', desc: 'Retrieve FAISS store vector counts and stats' },
    { method: 'DELETE', path: '/api/v1/rag/clear', desc: 'Reset and purge indexed FAISS vector database' }
  ];

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-lg bg-zinc-800 border border-zinc-700/60 text-zinc-300">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-100">Project Architecture & Capstone Specifications</h2>
              <p className="text-xs text-zinc-400 font-mono">Final-Year AI/ML Major Project • Full 4-Phase System Overview</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-xs font-semibold font-mono px-3 py-1.5 rounded-lg bg-zinc-800 text-emerald-400 border border-zinc-700/60">
            <GraduationCap className="w-4 h-4" />
            <span>All 4 Phases Fully Completed</span>
          </div>
        </div>

        {/* Visual RAG Pipeline Architecture Flowchart */}
        <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-800 space-y-3">
          <h3 className="text-xs font-semibold text-zinc-300 font-mono uppercase tracking-wider">
            End-to-End RAG Dataflow Pipeline Architecture
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-zinc-900 rounded-lg border border-zinc-800 text-center space-y-1">
              <FileText className="w-5 h-5 text-zinc-300 mx-auto" />
              <span className="font-medium text-zinc-200 block">1. PDF Ingestion</span>
              <span className="text-[10px] text-zinc-400 block font-mono">PyMuPDF text extraction & recursive chunking</span>
            </div>

            <div className="p-3 bg-zinc-900 rounded-lg border border-zinc-800 text-center space-y-1">
              <Database className="w-5 h-5 text-zinc-300 mx-auto" />
              <span className="font-medium text-zinc-200 block">2. FAISS Indexing</span>
              <span className="text-[10px] text-zinc-400 block font-mono">Gemini Embedding 2 vector generation</span>
            </div>

            <div className="p-3 bg-zinc-900 rounded-lg border border-zinc-800 text-center space-y-1">
              <Network className="w-5 h-5 text-zinc-300 mx-auto" />
              <span className="font-medium text-zinc-200 block">3. Semantic Retrieval</span>
              <span className="text-[10px] text-zinc-400 block font-mono">Top-K similarity search with score filtering</span>
            </div>

            <div className="p-3 bg-zinc-900 rounded-lg border border-zinc-800 text-center space-y-1">
              <Cpu className="w-5 h-5 text-indigo-400 mx-auto" />
              <span className="font-medium text-zinc-200 block">4. Gemini Synthesis</span>
              <span className="text-[10px] text-zinc-400 block font-mono">Real-time SSE token stream & citation cards</span>
            </div>
          </div>
        </div>

        {/* 4-Phase Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {modules.map((m, idx) => (
            <div key={idx} className="bg-zinc-950 rounded-lg p-4 border border-zinc-800 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono font-medium text-zinc-300 bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700/60">
                    {m.phase}
                  </span>
                  <span className="flex items-center space-x-1 text-[10px] font-mono font-medium text-emerald-400 bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700/60">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Done</span>
                  </span>
                </div>

                <h4 className="text-xs font-semibold text-zinc-100 mb-2">{m.title}</h4>

                <ul className="space-y-1.5 text-xs text-zinc-400">
                  {m.items.map((item, i) => (
                    <li key={i} className="flex items-start space-x-1.5">
                      <span className="text-indigo-400 font-bold">•</span>
                      <span className="leading-tight text-[11px]">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* REST API Endpoints Specification Catalog */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center space-x-2 pb-3 border-b border-zinc-800">
          <Terminal className="w-4 h-4 text-zinc-300" />
          <h3 className="text-sm font-semibold text-zinc-100">FastAPI Backend Endpoints Catalog</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 font-medium bg-zinc-950">
                <th className="p-3">Method</th>
                <th className="p-3">Endpoint Path</th>
                <th className="p-3 font-sans">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 text-zinc-300">
              {apiEndpoints.map((ep, i) => (
                <tr key={i} className="hover:bg-zinc-950 transition-colors">
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                        ep.method === 'GET'
                          ? 'bg-zinc-800 text-zinc-300 border border-zinc-700/60'
                          : ep.method === 'POST'
                          ? 'bg-zinc-800 text-emerald-400 border border-zinc-700/60'
                          : 'bg-zinc-800 text-rose-400 border border-zinc-700/60'
                      }`}
                    >
                      {ep.method}
                    </span>
                  </td>
                  <td className="p-3 text-zinc-200">{ep.path}</td>
                  <td className="p-3 text-zinc-400 font-sans text-xs">{ep.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
