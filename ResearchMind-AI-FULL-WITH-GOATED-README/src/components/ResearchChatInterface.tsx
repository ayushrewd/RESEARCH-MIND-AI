import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send,
  Trash2,
  Copy,
  Check,
  Sparkles,
  BookOpen,
  FileText,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Sliders,
  Bot,
  User,
  ArrowDown,
  HelpCircle,
  Clock,
  Zap,
  Download,
  FileType,
  Info,
  CheckCircle2,
  Search,
  Cpu,
  Layers,
  Compass,
  Share2,
  ExternalLink,
  Sparkle,
  MessageSquare
} from 'lucide-react';
import { api } from '../services/api';
import { ChatMessage, SourceCitation, VectorStoreStatsResponse } from '../types';

const SUGGESTED_PROMPTS = [
  {
    title: 'Methodology & Framework',
    desc: 'Summarize the core methodology, datasets, and experimental pipeline.',
    icon: Layers,
    query: 'Summarize the methodology, datasets, and experimental framework in the indexed PDFs.'
  },
  {
    title: 'Research Objectives & Findings',
    desc: 'What are the main research goals and primary conclusions?',
    icon: Compass,
    query: 'What are the primary research objectives and main conclusions in the indexed PDFs?'
  },
  {
    title: 'Quantitative Metrics & Results',
    desc: 'Extract all statistical scores, evaluation benchmarks, and comparison tables.',
    icon: Cpu,
    query: 'Extract all key quantitative metrics, statistical scores, and evaluation results.'
  },
  {
    title: 'Limitations & Future Work',
    desc: 'Identify core challenges, constraints, or proposed future research.',
    icon: Sparkles,
    query: 'What core limitations, challenges, or future research directions were mentioned?'
  }
];

const LOCAL_STORAGE_KEY = 'researchmind_chat_history_v1';

export const ResearchChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to parse saved chat history:', e);
    }
    return [
      {
        id: 'welcome-1',
        sender: 'assistant',
        content: `Welcome to **ResearchMind AI** — your citation-grounded research assistant.\n\nAsk any question based on your uploaded PDF papers. The system executes an end-to-end RAG pipeline:\n\n1. **Semantic Search**: Scans the FAISS dense vector store\n2. **Context Synthesis**: Prompts Gemini 3.6 Flash with top context chunks\n3. **Verifiable Citations**: Maps exact page numbers, document IDs, and relevance scores.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model_used: 'gemini-3.6-flash'
      }
    ];
  });

  const [inputQuery, setInputQuery] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState<string>('');
  const [useStreaming, setUseStreaming] = useState(true);
  const [topK, setTopK] = useState(5);
  const [temperature, setTemperature] = useState(0.3);
  const [showConfig, setShowConfig] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeCitationId, setActiveCitationId] = useState<string | null>(null);
  const [stats, setStats] = useState<VectorStoreStatsResponse | null>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [isExportingPDF, setIsExportingPDF] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(messages));
    } catch (e) {
      console.error('Failed to save chat history:', e);
    }
  }, [messages]);

  // Fetch vector store stats
  const fetchStats = async () => {
    try {
      const res = await api.getRAGStats();
      if (res.status === 'success' && res.data) {
        setStats(res.data);
      }
    } catch (e) {
      console.error('Failed to fetch stats:', e);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  // Auto scroll logic
  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isGenerating, generationStep]);

  // Scroll listener
  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isUp = scrollHeight - scrollTop - clientHeight > 120;
    setShowScrollBtn(isUp);
  };

  // Copy handler
  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Clear Chat
  const handleClearChat = () => {
    if (window.confirm('Clear current research session chat history?')) {
      const initialMsg: ChatMessage = {
        id: 'welcome-' + Date.now(),
        sender: 'assistant',
        content: 'Chat history cleared. Upload new PDFs in the Library tab or ask any research query to start.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model_used: 'gemini-3.6-flash'
      };
      setMessages([initialMsg]);
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    }
  };

  // Export Chat to Markdown
  const handleExportMarkdown = () => {
    let md = `# ResearchMind AI – Grounded Research Transcript\n\n`;
    md += `**Date:** ${new Date().toLocaleString()}\n`;
    md += `**Indexed Chunks:** ${stats?.total_chunks ?? 0} (${stats?.total_documents ?? 0} PDFs)\n\n`;
    md += `---\n\n`;

    messages.forEach((msg) => {
      if (msg.sender === 'user') {
        md += `### User Query:\n> ${msg.content}\n\n`;
      } else {
        md += `### Assistant Answer:\n${msg.content}\n\n`;
        if (msg.citations && msg.citations.length > 0) {
          md += `#### Source Citations:\n`;
          msg.citations.forEach(c => {
            md += `- **[${c.citation_number}] ${c.filename}** (Page ${c.page_number}, Match: ${Math.round(c.relevance_score * 100)}%)\n  *Excerpt:* "${c.excerpt}"\n`;
          });
          md += `\n`;
        }
        md += `---\n\n`;
      }
    });

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ResearchMind_Session_${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  // Export Chat to PDF (ReportLab Backend Endpoint)
  const handleExportPDF = async () => {
    try {
      setIsExportingPDF(true);
      const formattedMsgs = messages.map(m => ({
        sender: m.sender,
        content: m.content,
        timestamp: m.timestamp,
        citations: m.citations
      }));
      await api.exportChatPDF(formattedMsgs, "ResearchMind AI – Major Project Research Report");
    } catch (err: any) {
      alert("Failed to export PDF report: " + (err.message || "Server error"));
    } finally {
      setIsExportingPDF(false);
    }
  };

  // Submit Query - Main RAG Pipeline
  const handleSendQuery = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || isGenerating) return;

    const userMsgId = 'user-' + Date.now();
    const assistantMsgId = 'asst-' + Date.now();
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const userMessage: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      content: textToSend.trim(),
      timestamp: nowTime
    };

    const initialAssistantMessage: ChatMessage = {
      id: assistantMsgId,
      sender: 'assistant',
      content: '',
      timestamp: nowTime,
      isStreaming: true
    };

    setMessages(prev => [...prev, userMessage, initialAssistantMessage]);
    setInputQuery('');
    setIsGenerating(true);
    setGenerationStep('Searching FAISS vector database...');

    if (useStreaming) {
      await api.researchChatStream(
        textToSend.trim(),
        (retrievedData) => {
          setGenerationStep('Synthesizing answer with Gemini 3.6 Flash...');
          setMessages(prev =>
            prev.map(msg =>
              msg.id === assistantMsgId
                ? {
                    ...msg,
                    citations: retrievedData.citations,
                    retrieved_chunks: retrievedData.retrieved_chunks,
                    results_count: retrievedData.results_count
                  }
                : msg
            )
          );
        },
        (token) => {
          setGenerationStep('Streaming answer...');
          setMessages(prev =>
            prev.map(msg =>
              msg.id === assistantMsgId
                ? { ...msg, content: msg.content + token }
                : msg
            )
          );
        },
        (errorMsg) => {
          setMessages(prev =>
            prev.map(msg =>
              msg.id === assistantMsgId
                ? {
                    ...msg,
                    content: msg.content + `\n\n*Error generating response: ${errorMsg}*`,
                    isStreaming: false
                  }
                : msg
            )
          );
          setIsGenerating(false);
          setGenerationStep('');
        },
        topK,
        0.0,
        temperature
      );

      setMessages(prev =>
        prev.map(msg =>
          msg.id === assistantMsgId
            ? { ...msg, isStreaming: false, model_used: 'gemini-3.6-flash' }
            : msg
        )
      );
      setIsGenerating(false);
      setGenerationStep('');
    } else {
      // Non-streaming call
      try {
        setGenerationStep('Executing FAISS retrieval & Gemini synthesis...');
        const res = await api.researchChat(textToSend.trim(), topK, 0.0, temperature);
        if (res.status === 'success' && res.data) {
          const data = res.data;
          setMessages(prev =>
            prev.map(msg =>
              msg.id === assistantMsgId
                ? {
                    ...msg,
                    content: data.answer,
                    citations: data.citations,
                    retrieved_chunks: data.retrieved_chunks,
                    results_count: data.results_count,
                    model_used: data.model_used,
                    isStreaming: false
                  }
                : msg
            )
          );
        } else {
          setMessages(prev =>
            prev.map(msg =>
              msg.id === assistantMsgId
                ? {
                    ...msg,
                    content: `Unable to synthesize research answer: ${res.message || 'Unknown server error.'}`,
                    isStreaming: false
                  }
                : msg
            )
          );
        }
      } catch (err: any) {
        setMessages(prev =>
          prev.map(msg =>
            msg.id === assistantMsgId
              ? {
                  ...msg,
                  content: `Error: ${err.message || 'Failed to reach research chat server.'}`,
                  isStreaming: false
                }
              : msg
          )
        );
      } finally {
        setIsGenerating(false);
        setGenerationStep('');
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendQuery();
    }
  };

  const totalIndexedChunks = stats?.total_chunks ?? 0;
  const totalIndexedDocs = stats?.total_documents ?? 0;
  const isFreshSession = messages.length <= 1;

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] min-h-[640px] bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden relative">
      {/* Top Controls Header Bar */}
      <div className="bg-zinc-900 border-b border-zinc-800 px-5 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700/60 flex items-center justify-center text-zinc-300">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-xs font-semibold text-zinc-100 tracking-tight">Research Assistant</h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-zinc-800 text-zinc-300 border border-zinc-700/60">
                FAISS RAG
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 font-mono">
              Store: <span className="text-zinc-200 font-medium">{totalIndexedChunks} chunks</span> ({totalIndexedDocs} PDFs)
            </p>
          </div>
        </div>

        {/* Action Controls & Export Buttons */}
        <div className="flex items-center space-x-2">
          {/* PDF Export Button */}
          <button
            onClick={handleExportPDF}
            disabled={isExportingPDF || messages.length === 0}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700/60 text-xs font-medium transition-colors disabled:opacity-40"
            title="Export session transcript to PDF"
          >
            {isExportingPDF ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5 text-zinc-400" />
            )}
            <span className="hidden sm:inline">PDF Report</span>
          </button>

          {/* Markdown Export Button */}
          <button
            onClick={handleExportMarkdown}
            disabled={messages.length === 0}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700/60 text-xs font-medium transition-colors disabled:opacity-40"
            title="Export session transcript to Markdown"
          >
            <FileType className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden sm:inline">Export .MD</span>
          </button>

          {/* Settings Drawer Toggle */}
          <button
            onClick={() => setShowConfig(!showConfig)}
            className={`p-2 rounded-md text-xs font-medium transition-colors ${
              showConfig
                ? 'bg-zinc-700 text-white'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700 border border-zinc-700/60'
            }`}
            title="RAG & Model Parameters"
          >
            <Sliders className="w-4 h-4" />
          </button>

          {/* Clear Chat */}
          <button
            onClick={handleClearChat}
            className="p-2 rounded-md bg-zinc-800 text-zinc-400 hover:text-rose-400 hover:bg-zinc-700 border border-zinc-700/60 transition-colors"
            title="Clear Chat Thread"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Settings Drawer Panel */}
      <AnimatePresence>
        {showConfig && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-zinc-950 border-b border-zinc-800 p-4 px-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs z-10"
          >
            <div>
              <label className="block text-zinc-400 font-medium mb-1.5 flex items-center justify-between">
                <span>Streaming Synthesis</span>
                <span className={useStreaming ? 'text-indigo-400 font-mono font-medium' : 'text-zinc-500 font-mono'}>
                  {useStreaming ? 'SSE Active' : 'Batch'}
                </span>
              </label>
              <button
                type="button"
                onClick={() => setUseStreaming(!useStreaming)}
                className={`w-full py-1.5 px-3 rounded-md border text-xs font-medium flex items-center justify-center space-x-2 transition-colors ${
                  useStreaming
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-100'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                <Zap className={`w-3.5 h-3.5 ${useStreaming ? 'text-indigo-400' : ''}`} />
                <span>{useStreaming ? 'Real-Time SSE Streaming' : 'Standard Response'}</span>
              </button>
            </div>

            <div>
              <label className="block text-zinc-400 font-medium mb-1.5 flex justify-between font-mono">
                <span>Top-K Chunks</span>
                <span className="text-zinc-200 font-semibold">{topK}</span>
              </label>
              <input
                type="range"
                min="1"
                max="15"
                value={topK}
                onChange={e => setTopK(parseInt(e.target.value))}
                className="w-full accent-indigo-500 bg-zinc-800 h-1.5 rounded cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-zinc-400 font-medium mb-1.5 flex justify-between font-mono">
                <span>Temperature</span>
                <span className="text-zinc-200 font-semibold">{temperature}</span>
              </label>
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.05"
                value={temperature}
                onChange={e => setTemperature(parseFloat(e.target.value))}
                className="w-full accent-indigo-500 bg-zinc-800 h-1.5 rounded cursor-pointer"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Chat Scroll Container */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6"
      >
        {/* Index Warning Banner */}
        {totalIndexedChunks === 0 && (
          <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 flex items-start space-x-3 text-zinc-300 text-xs">
            <Info className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-zinc-200 mb-0.5">No PDF documents indexed in FAISS vector store</p>
              <p className="text-zinc-400 leading-relaxed">
                You can ask questions using general knowledge, or switch to the <strong>PDF Library</strong> tab to upload and index PDF papers for grounded citations.
              </p>
            </div>
          </div>
        )}

        {/* Clean Hero State when starting new thread */}
        {isFreshSession && (
          <div className="max-w-3xl mx-auto text-center py-6 space-y-5">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded bg-zinc-800 text-zinc-300 border border-zinc-700/60 text-xs font-mono font-medium">
              <Sparkle className="w-3.5 h-3.5 text-indigo-400" />
              <span>Citation-Grounded AI Research</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-semibold text-zinc-100 tracking-tight">
              Where knowledge begins.
            </h1>
            <p className="text-xs text-zinc-400 max-w-xl mx-auto leading-relaxed">
              Ask any research question grounded in your indexed PDF papers. Receive real-time synthesized answers with page citations and verbatim source excerpts.
            </p>

            {/* Suggested Prompt Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-left">
              {SUGGESTED_PROMPTS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSendQuery(item.query)}
                    className="p-4 rounded-lg bg-zinc-950 hover:bg-zinc-800/80 border border-zinc-800 hover:border-zinc-700 text-xs transition-colors group text-left space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Icon className="w-4 h-4 text-zinc-400 group-hover:text-indigo-400 transition-colors" />
                        <span className="font-medium text-zinc-200 group-hover:text-white transition-colors">
                          {item.title}
                        </span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Chat Messages Stream */}
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';

          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className={`flex space-x-3.5 max-w-4xl mx-auto ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-lg bg-zinc-800 border border-zinc-700/60 flex items-center justify-center text-indigo-400 shrink-0 mt-1">
                  <Compass className="w-4 h-4" />
                </div>
              )}

              <div className={`flex-1 space-y-3 min-w-0 ${isUser ? 'max-w-2xl' : ''}`}>
                <div
                  className={`relative rounded-xl p-4 text-xs leading-relaxed ${
                    isUser
                      ? 'bg-indigo-600 text-white font-medium rounded-tr-none'
                      : 'bg-zinc-950 border border-zinc-800 text-zinc-100 rounded-tl-none'
                  }`}
                >
                  {/* Message Header */}
                  <div className="flex items-center justify-between gap-4 mb-2.5 pb-2 border-b border-zinc-800/80 text-[11px]">
                    <span className="font-semibold tracking-wide flex items-center space-x-2">
                      <span>{isUser ? 'You' : 'ResearchMind AI'}</span>
                      {!isUser && msg.model_used && (
                        <span className="px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-300 text-[10px] font-mono border border-zinc-700/60">
                          {msg.model_used}
                        </span>
                      )}
                    </span>
                    <span className="opacity-60 flex items-center space-x-1 font-mono text-[10px]">
                      <Clock className="w-3 h-3" />
                      <span>{msg.timestamp}</span>
                    </span>
                  </div>

                  {/* Body Content */}
                  {isUser ? (
                    <div className="whitespace-pre-wrap text-xs sm:text-sm font-normal leading-relaxed">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Search Status Pill when synthesizing */}
                      {msg.isStreaming && !msg.content && (
                        <div className="flex items-center space-x-2.5 py-2 px-3 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-xs">
                          <Search className="w-3.5 h-3.5 animate-spin text-zinc-400" />
                          <span>{generationStep || 'Searching vector store & synthesizing...'}</span>
                        </div>
                      )}

                      {/* Main Markdown Text */}
                      {msg.content ? (
                        <div className="prose-custom text-xs sm:text-sm">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                          {msg.isStreaming && (
                            <span className="inline-block w-2 h-4 bg-indigo-400 animate-pulse ml-1 align-middle" />
                          )}
                        </div>
                      ) : null}
                    </div>
                  )}

                  {/* Copy Action */}
                  {!isUser && msg.content && (
                    <div className="flex justify-end mt-3 pt-2 border-t border-zinc-800/80">
                      <button
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-[10px] font-mono transition-colors border border-zinc-800"
                        title="Copy Response"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400 font-semibold">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy Text</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Grounded Citation Cards */}
                {!isUser && msg.citations && msg.citations.length > 0 && (
                  <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <BookOpen className="w-4 h-4 text-zinc-400" />
                        <h4 className="text-xs font-semibold text-zinc-200 tracking-wide">
                          Grounded Sources ({msg.citations.length})
                        </h4>
                      </div>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {msg.results_count ?? msg.citations.length} FAISS chunks
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {msg.citations.map((cite) => {
                        const isExpanded = activeCitationId === `${msg.id}-${cite.citation_number}`;

                        return (
                          <div
                            key={`${msg.id}-${cite.citation_number}`}
                            onClick={() =>
                              setActiveCitationId(
                                isExpanded ? null : `${msg.id}-${cite.citation_number}`
                              )
                            }
                            className="bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800 hover:border-zinc-700 rounded-lg p-3 transition-colors cursor-pointer text-xs group space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center space-x-2 overflow-hidden">
                                <span className="w-5 h-5 rounded bg-zinc-800 text-zinc-300 font-semibold font-mono text-[10px] flex items-center justify-center shrink-0 border border-zinc-700/60">
                                  [{cite.citation_number}]
                                </span>
                                <span className="font-medium text-zinc-200 truncate group-hover:text-white transition-colors">
                                  {cite.filename}
                                </span>
                              </div>
                              <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 text-[10px] font-mono border border-zinc-700/60 shrink-0">
                                Pg {cite.page_number}
                              </span>
                            </div>

                            <p
                              className={`text-[11px] text-zinc-400 italic leading-relaxed ${
                                isExpanded ? '' : 'line-clamp-2'
                              }`}
                            >
                              "{cite.excerpt}"
                            </p>

                            <div className="flex items-center justify-between pt-1 border-t border-zinc-800 text-[10px] text-zinc-500 font-mono">
                              <span>Match: {Math.round(cite.relevance_score * 100)}%</span>
                              <span className="text-indigo-400 flex items-center space-x-0.5 font-sans font-medium">
                                <span>{isExpanded ? 'Less' : 'View Excerpt'}</span>
                                {isExpanded ? (
                                  <ChevronDown className="w-3 h-3" />
                                ) : (
                                  <ChevronRight className="w-3 h-3" />
                                )}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {isUser && (
                <div className="w-7 h-7 rounded-lg bg-zinc-800 border border-zinc-700/60 flex items-center justify-center text-zinc-300 shrink-0 mt-1">
                  <User className="w-4 h-4" />
                </div>
              )}
            </motion.div>
          );
        })}

        <div ref={messagesEndRef} />
      </div>

      {/* Floating Scroll Down Button */}
      {showScrollBtn && (
        <button
          onClick={() => scrollToBottom('smooth')}
          className="absolute bottom-24 right-8 p-2 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-200 hover:bg-zinc-700 transition-colors z-20"
          title="Scroll to bottom"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}

      {/* Input Box Area */}
      <div className="bg-zinc-900 border-t border-zinc-800 p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendQuery();
          }}
          className="max-w-4xl mx-auto relative flex flex-col bg-zinc-950 border border-zinc-800 focus-within:border-zinc-700 rounded-xl p-2.5 transition-colors"
        >
          <textarea
            ref={textareaRef}
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything grounded in your indexed PDFs... (Enter to send, Shift+Enter for new line)"
            rows={2}
            disabled={isGenerating}
            className="w-full bg-transparent text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 px-3 py-1.5 focus:outline-none resize-none max-h-32"
          />

          <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 px-2">
            <div className="flex items-center space-x-2 text-[11px] text-zinc-500 font-mono">
              <span className="flex items-center space-x-1">
                <Cpu className="w-3.5 h-3.5 text-zinc-400" />
                <span>gemini-3.6-flash</span>
              </span>
              <span>•</span>
              <span>{totalIndexedChunks} chunks indexed</span>
            </div>

            <button
              type="submit"
              disabled={!inputQuery.trim() || isGenerating}
              className={`px-4 py-2 rounded-lg font-medium text-xs flex items-center space-x-2 shrink-0 transition-colors ${
                inputQuery.trim() && !isGenerating
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              }`}
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-zinc-300" />
                  <span>Synthesizing...</span>
                </>
              ) : (
                <>
                  <span>Search</span>
                  <Send className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
