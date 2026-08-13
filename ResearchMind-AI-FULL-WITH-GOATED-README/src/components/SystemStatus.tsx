import React from 'react';
import { HealthCheckData, SystemConfigData } from '../types';
import { Activity, Server, ShieldCheck, Clock, Settings, RefreshCw, Code, Cpu } from 'lucide-react';

interface SystemStatusProps {
  health: HealthCheckData | null;
  config: SystemConfigData | null;
  loading: boolean;
  onRefresh: () => void;
}

export const SystemStatus: React.FC<SystemStatusProps> = ({ health, config, loading, onRefresh }) => {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-zinc-800">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-lg bg-zinc-800 border border-zinc-700/60 text-zinc-300">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-zinc-100">System Infrastructure & Health</h2>
            <p className="text-xs text-zinc-400 font-mono">Real-time status of FastAPI server & environment config</p>
          </div>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center space-x-2 px-3 py-1.5 text-xs font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700 rounded-lg border border-zinc-700/60 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: FastAPI Status */}
        <div className="bg-zinc-950 rounded-lg p-4 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-mono text-[11px]">Backend Engine</span>
            <Server className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-zinc-100">
            {health?.status === 'healthy' ? 'FastAPI 0.110+' : 'Offline'}
          </div>
          <div className="text-xs text-emerald-400 font-mono flex items-center space-x-1.5">
            <span className="relative flex h-2 w-2">
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>Uvicorn ASGI Active</span>
          </div>
        </div>

        {/* Metric 2: Python Runtime */}
        <div className="bg-zinc-950 rounded-lg p-4 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-mono text-[11px]">Python Runtime</span>
            <Code className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-xl font-bold text-zinc-100">
            Python {health?.python_version || '3.10'}
          </div>
          <div className="text-xs text-zinc-400 font-mono">
            Pydantic Settings Engine
          </div>
        </div>

        {/* Metric 3: System Uptime */}
        <div className="bg-zinc-950 rounded-lg p-4 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-mono text-[11px]">Backend Uptime</span>
            <Clock className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-xl font-bold text-zinc-100 font-mono">
            {health ? `${health.uptime_seconds.toFixed(1)}s` : '--'}
          </div>
          <div className="text-xs text-zinc-400 font-mono">
            Active & Serving
          </div>
        </div>

        {/* Metric 4: Gemini Readiness */}
        <div className="bg-zinc-950 rounded-lg p-4 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-mono text-[11px]">Gemini GenAI SDK</span>
            <Cpu className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-xl font-bold text-zinc-100">
            {health?.gemini_configured ? 'Configured' : 'Missing Key'}
          </div>
          <div className={`text-xs font-mono ${health?.gemini_configured ? 'text-emerald-400' : 'text-amber-400'}`}>
            {health?.gemini_configured ? 'google-genai SDK Ready' : 'Set GEMINI_API_KEY'}
          </div>
        </div>
      </div>

      {/* RAG Default Configurations */}
      {config && (
        <div className="mt-6 pt-4 border-t border-zinc-800">
          <div className="flex items-center space-x-2 text-xs font-semibold text-zinc-300 mb-3 font-mono">
            <Settings className="w-4 h-4 text-zinc-400" />
            <span>Configured System Parameters</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
            <div className="bg-zinc-950 p-2.5 rounded-lg border border-zinc-800">
              <span className="text-zinc-500 block text-[10px]">Primary LLM</span>
              <span className="text-zinc-200 font-medium">{config.default_models.llm}</span>
            </div>
            <div className="bg-zinc-950 p-2.5 rounded-lg border border-zinc-800">
              <span className="text-zinc-500 block text-[10px]">Embedding Model</span>
              <span className="text-zinc-200 font-medium">{config.default_models.embedding}</span>
            </div>
            <div className="bg-zinc-950 p-2.5 rounded-lg border border-zinc-800">
              <span className="text-zinc-500 block text-[10px]">Default Chunk Size</span>
              <span className="text-zinc-200 font-medium">{config.rag_parameters.chunk_size} chars</span>
            </div>
            <div className="bg-zinc-950 p-2.5 rounded-lg border border-zinc-800">
              <span className="text-zinc-500 block text-[10px]">Chunk Overlap</span>
              <span className="text-zinc-200 font-medium">{config.rag_parameters.chunk_overlap} chars</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
