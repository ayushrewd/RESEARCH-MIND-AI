import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MessageSquare,
  BookOpen,
  Activity,
  Sparkles,
  Layers,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  FileText,
  Plus,
  Trash2,
  Clock,
  Cpu,
  Upload,
  CheckCircle2,
  Search,
  Compass,
  ArrowUpRight
} from 'lucide-react';

interface SidebarProps {
  activeTab: 'chat' | 'rag' | 'status' | 'test' | 'architecture';
  setActiveTab: (tab: 'chat' | 'rag' | 'status' | 'test' | 'architecture') => void;
  vectorCount?: number;
  docCount?: number;
  apiHealthy?: boolean;
  onNewChat?: () => void;
  onOpenUploadModal?: () => void;
  chatHistoryTitles?: string[];
  onSelectHistoryItem?: (title: string) => void;
}

interface NavItem {
  id: 'chat' | 'rag' | 'status' | 'test' | 'architecture';
  label: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  vectorCount = 0,
  docCount = 0,
  apiHealthy = true,
  onNewChat,
  onOpenUploadModal,
  chatHistoryTitles = [
    'Methodology summary in AI papers',
    'Experimental validation & metrics',
    'RAG pipeline vs fine-tuning trade-offs'
  ],
  onSelectHistoryItem
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: NavItem[] = [
    {
      id: 'chat',
      label: 'Research Chat',
      icon: MessageSquare,
      badge: vectorCount > 0 ? `${vectorCount} chunks` : undefined,
      description: 'Grounded Answer Stream'
    },
    {
      id: 'rag',
      label: 'PDF Library & Store',
      icon: BookOpen,
      badge: docCount > 0 ? `${docCount} PDFs` : 'Upload',
      description: 'FAISS Vector Index'
    },
    {
      id: 'status',
      label: 'System Health',
      icon: Activity,
      badge: apiHealthy ? 'Online' : 'Offline',
      description: 'FastAPI Backend Engine'
    },
    {
      id: 'test',
      label: 'Gemini Playground',
      icon: Sparkles,
      description: 'Direct Model Testing'
    },
    {
      id: 'architecture',
      label: 'Architecture Specs',
      icon: Layers,
      description: 'Capstone Blueprint'
    }
  ];

  const handleTabClick = (tabId: 'chat' | 'rag' | 'status' | 'test' | 'architecture') => {
    setActiveTab(tabId);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Top Header */}
      <div className="md:hidden bg-zinc-900 border-b border-zinc-800 px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-zinc-100 tracking-tight flex items-center space-x-1.5">
              <span>ResearchMind AI</span>
            </h1>
          </div>
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg bg-zinc-800 text-zinc-300 border border-zinc-700/60"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="md:hidden fixed inset-0 z-50 bg-black/70 flex"
          >
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-72 bg-zinc-900 h-full p-4 border-r border-zinc-800 flex flex-col justify-between overflow-y-auto"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                      <Compass className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-zinc-100">ResearchMind AI</h2>
                      <span className="text-[11px] text-zinc-400">RAG Research Tool</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setMobileOpen(false)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* New Chat Button */}
                <button
                  onClick={() => {
                    if (onNewChat) onNewChat();
                    setActiveTab('chat');
                    setMobileOpen(false);
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs flex items-center justify-center space-x-2 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Research Thread</span>
                </button>

                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleTabClick(item.id)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-lg text-left text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-zinc-800 text-zinc-100 border border-zinc-700/60'
                            : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-zinc-400'}`} />
                          <span>{item.label}</span>
                        </div>
                        {item.badge && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700/50 font-mono">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Main Sidebar */}
      <aside
        className={`hidden md:flex flex-col bg-zinc-900 border-r border-zinc-800 h-screen sticky top-0 transition-all duration-200 z-30 select-none ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {/* Top Header & Branding */}
        <div className="p-3.5 flex items-center justify-between border-b border-zinc-800">
          {!collapsed && (
            <div className="flex items-center space-x-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0">
                <Compass className="w-4 h-4" />
              </div>
              <div className="truncate">
                <h1 className="text-sm font-semibold text-zinc-100 tracking-tight">ResearchMind</h1>
                <p className="text-[10px] text-zinc-500 truncate font-mono">Grounded AI Engine</p>
              </div>
            </div>
          )}

          {collapsed && (
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white mx-auto">
              <Compass className="w-4 h-4" />
            </div>
          )}

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Primary Action Button: New Thread */}
        <div className="p-3">
          <button
            onClick={() => {
              if (onNewChat) onNewChat();
              setActiveTab('chat');
            }}
            className={`w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs flex items-center justify-center space-x-2 transition-colors ${
              collapsed ? 'p-2' : 'py-2 px-3'
            }`}
            title="Start New Research Thread"
          >
            <Plus className="w-4 h-4 shrink-0" />
            {!collapsed && <span>New Thread</span>}
          </button>
        </div>

        {/* Main Navigation Items */}
        <div className="flex-1 overflow-y-auto px-2.5 space-y-4 py-1">
          <nav className="space-y-0.5">
            {!collapsed && (
              <div className="px-2 text-[10px] font-mono font-medium text-zinc-500 uppercase tracking-wider mb-1">
                Navigation
              </div>
            )}
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={`w-full flex items-center justify-between p-2 rounded-lg text-left text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-zinc-800 text-zinc-100 border border-zinc-700/60'
                      : 'text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200 border border-transparent'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                  title={item.label}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-indigo-400' : 'text-zinc-400'}`} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!collapsed && item.badge && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/50 shrink-0 font-mono">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Uploaded PDF Library Section */}
          {!collapsed && (
            <div className="pt-3 border-t border-zinc-800 space-y-2">
              <div className="flex items-center justify-between px-2">
                <span className="text-[10px] font-mono font-medium text-zinc-500 uppercase tracking-wider">
                  PDF Library ({docCount})
                </span>
                <button
                  onClick={() => {
                    if (onOpenUploadModal) onOpenUploadModal();
                    setActiveTab('rag');
                  }}
                  className="text-[10px] text-indigo-400 hover:text-indigo-300 font-medium flex items-center space-x-1"
                >
                  <Upload className="w-3 h-3" />
                  <span>Upload</span>
                </button>
              </div>

              <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                {docCount > 0 ? (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300">
                    <div className="flex items-center space-x-2 overflow-hidden">
                      <FileText className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate font-mono text-[11px]">{docCount} PDF Documents</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700/50 font-mono">
                      Indexed
                    </span>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      if (onOpenUploadModal) onOpenUploadModal();
                      setActiveTab('rag');
                    }}
                    className="w-full text-left p-2 rounded-lg bg-zinc-950 hover:bg-zinc-800/60 border border-dashed border-zinc-800 text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors flex items-center space-x-2"
                  >
                    <Upload className="w-3.5 h-3.5 text-zinc-500" />
                    <span>Upload PDFs to index</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Recent Threads History Section */}
          {!collapsed && (
            <div className="pt-3 border-t border-zinc-800 space-y-2">
              <div className="flex items-center justify-between px-2">
                <span className="text-[10px] font-mono font-medium text-zinc-500 uppercase tracking-wider">
                  Recent Threads
                </span>
                <Clock className="w-3 h-3 text-zinc-500" />
              </div>

              <div className="space-y-0.5 max-h-36 overflow-y-auto pr-1">
                {chatHistoryTitles.map((title, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      if (onSelectHistoryItem) onSelectHistoryItem(title);
                      setActiveTab('chat');
                    }}
                    className="w-full text-left p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs transition-colors truncate flex items-center space-x-2 group"
                  >
                    <MessageSquare className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300 shrink-0" />
                    <span className="truncate text-[11px]">{title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Model & Status Box */}
        <div className="p-3 border-t border-zinc-800 bg-zinc-900">
          {!collapsed ? (
            <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-800 space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-zinc-400 flex items-center space-x-1.5">
                  <Cpu className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Gemini 3.6 Flash</span>
                </span>
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              </div>
              <div className="text-[10px] text-zinc-500 flex items-center justify-between font-mono">
                <span>Vector Chunks:</span>
                <span className="text-zinc-300 font-semibold">{vectorCount}</span>
              </div>
            </div>
          ) : (
            <div className="flex justify-center">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" title="FastAPI Engine Active" />
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
