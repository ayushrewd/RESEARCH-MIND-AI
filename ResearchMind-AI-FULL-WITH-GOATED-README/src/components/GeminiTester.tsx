import React, { useState } from 'react';
import { api } from '../services/api';
import { GeminiGenerateResponse, EmbeddingResponse } from '../types';
import { Sparkles, Play, Code2, Check, Copy, AlertTriangle, Layers, Cpu } from 'lucide-react';

interface GeminiTesterProps {
  isConfigured: boolean;
}

export const GeminiTester: React.FC<GeminiTesterProps> = ({ isConfigured }) => {
  const [prompt, setPrompt] = useState<string>(
    'Explain Retrieval-Augmented Generation (RAG) in 3 clear bullet points.'
  );
  const [systemInstruction, setSystemInstruction] = useState<string>(
    'You are ResearchMind AI, an expert research assistant.'
  );
  const [model, setModel] = useState<string>('gemini-3.6-flash');

  const [textLoading, setTextLoading] = useState<boolean>(false);
  const [textResult, setTextResult] = useState<GeminiGenerateResponse | null>(null);
  const [textError, setTextError] = useState<string | null>(null);

  const [embeddingText, setEmbeddingText] = useState<string>(
    'Artificial Intelligence and Machine Learning for document retrieval systems.'
  );
  const [embeddingLoading, setEmbeddingLoading] = useState<boolean>(false);
  const [embeddingResult, setEmbeddingResult] = useState<EmbeddingResponse | null>(null);
  const [embeddingError, setEmbeddingError] = useState<string | null>(null);

  const [copied, setCopied] = useState<boolean>(false);

  const handleTestGeneration = async () => {
    if (!prompt.trim()) return;
    setTextLoading(true);
    setTextError(null);
    setTextResult(null);

    const res = await api.generateText(prompt, systemInstruction, model);
    if (res.status === 'success' && res.data) {
      setTextResult(res.data);
    } else {
      setTextError(res.message || res.error?.message || 'Failed to generate text');
    }
    setTextLoading(false);
  };

  const handleTestEmbeddings = async () => {
    if (!embeddingText.trim()) return;
    setEmbeddingLoading(true);
    setEmbeddingError(null);
    setEmbeddingResult(null);

    const res = await api.generateEmbeddings(embeddingText, 'gemini-embedding-2-preview');
    if (res.status === 'success' && res.data) {
      setEmbeddingResult(res.data);
    } else {
      setEmbeddingError(res.message || res.error?.message || 'Failed to generate embeddings');
    }
    setEmbeddingLoading(false);
  };

  const handleCopyText = (content: string) => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
      {/* Title */}
      <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-lg bg-zinc-800 border border-zinc-700/60 text-zinc-300">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-zinc-100">Gemini Model Test Harness</h2>
            <p className="text-xs text-zinc-400 font-mono">Direct server-side testing for Gemini 3.6 Flash & Embeddings</p>
          </div>
        </div>

        {!isConfigured && (
          <div className="flex items-center space-x-1.5 px-3 py-1 bg-amber-950/40 text-amber-400 border border-amber-800 rounded-md text-xs font-mono font-medium">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>GEMINI_API_KEY Missing</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Test Panel 1: LLM Generation */}
        <div className="bg-zinc-950 rounded-xl p-5 border border-zinc-800 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-zinc-300 font-mono flex items-center space-x-1.5 uppercase">
                <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
                <span>Text Generation ({model})</span>
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">System Instruction</label>
              <input
                type="text"
                value={systemInstruction}
                onChange={(e) => setSystemInstruction(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-700 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Test Prompt</label>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs text-zinc-200 focus:outline-none focus:border-zinc-700 resize-none font-sans"
              />
            </div>

            <button
              onClick={handleTestGeneration}
              disabled={textLoading || !prompt.trim()}
              className="w-full mt-2 flex items-center justify-center space-x-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
            >
              {textLoading ? (
                <span>Generating via FastAPI...</span>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Execute Generation Test</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-4 pt-4 border-t border-zinc-800">
            {textError && (
              <div className="bg-zinc-900 border border-rose-900/50 rounded-lg p-3 text-xs text-rose-300">
                <p className="font-semibold mb-1">FastAPI Error:</p>
                <p>{textError}</p>
              </div>
            )}

            {textResult && (
              <div className="bg-zinc-900 rounded-lg p-3 border border-zinc-800 relative">
                <div className="flex items-center justify-between mb-2 pb-2 border-b border-zinc-800 text-[11px] text-zinc-400">
                  <span className="font-mono text-zinc-300 font-medium">Model: {textResult.model_used}</span>
                  <button
                    onClick={() => handleCopyText(textResult.text)}
                    className="flex items-center space-x-1 text-zinc-400 hover:text-zinc-200 transition-colors"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto font-sans">
                  {textResult.text}
                </div>
              </div>
            )}

            {!textResult && !textError && !textLoading && (
              <p className="text-xs text-zinc-500 italic text-center py-4">
                Click "Execute Generation Test" to verify Gemini via FastAPI
              </p>
            )}
          </div>
        </div>

        {/* Test Panel 2: Vector Embeddings */}
        <div className="bg-zinc-950 rounded-xl p-5 border border-zinc-800 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-zinc-300 font-mono flex items-center space-x-1.5 uppercase">
                <Layers className="w-3.5 h-3.5 text-zinc-400" />
                <span>Vector Embeddings (gemini-embedding-2-preview)</span>
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Text Chunk for Embedding</label>
              <textarea
                rows={5}
                value={embeddingText}
                onChange={(e) => setEmbeddingText(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs text-zinc-200 focus:outline-none focus:border-zinc-700 resize-none font-sans"
              />
            </div>

            <button
              onClick={handleTestEmbeddings}
              disabled={embeddingLoading || !embeddingText.trim()}
              className="w-full mt-2 flex items-center justify-center space-x-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
            >
              {embeddingLoading ? (
                <span>Generating Vector...</span>
              ) : (
                <>
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Generate Dense Embeddings</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-4 pt-4 border-t border-zinc-800">
            {embeddingError && (
              <div className="bg-zinc-900 border border-rose-900/50 rounded-lg p-3 text-xs text-rose-300">
                <p className="font-semibold mb-1">FastAPI Error:</p>
                <p>{embeddingError}</p>
              </div>
            )}

            {embeddingResult && (
              <div className="bg-zinc-900 rounded-lg p-3 border border-zinc-800">
                <div className="flex items-center justify-between mb-2 pb-2 border-b border-zinc-800 text-[11px]">
                  <span className="font-mono text-zinc-300 font-medium">Model: {embeddingResult.model_used}</span>
                  <span className="font-mono text-zinc-300 bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700/60">
                    {embeddingResult.dimensions} Dimensions
                  </span>
                </div>
                <div className="bg-zinc-950 p-2.5 rounded text-[11px] font-mono text-zinc-400 max-h-32 overflow-y-auto break-all border border-zinc-800/80">
                  [{embeddingResult.embedding.slice(0, 10).map(n => n.toFixed(5)).join(', ')}, ... {embeddingResult.embedding.length - 10} more floats]
                </div>
              </div>
            )}

            {!embeddingResult && !embeddingError && !embeddingLoading && (
              <p className="text-xs text-zinc-500 italic text-center py-4">
                Click "Generate Dense Embeddings" to verify vector representation
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
