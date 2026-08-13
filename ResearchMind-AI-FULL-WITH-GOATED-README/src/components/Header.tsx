import React from 'react';
import {
  Compass,
  Cpu,
  Upload,
  Settings,
  Sparkles,
  Zap,
  Activity,
  FileText
} from 'lucide-react';

interface HeaderProps {
  fastapiOnline: boolean;
  geminiConfigured: boolean;
  onOpenUpload?: () => void;
  onToggleSettings?: () => void;
  activeTabTitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  fastapiOnline,
  geminiConfigured,
  onOpenUpload,
  onToggleSettings,
  activeTabTitle = 'Research Chat'
}) => {
  return (
    <header className="bg-zinc-900 border-b border-zinc-800 sticky top-0 z-30 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        {/* Left: Active View Breadcrumb / Title */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono text-zinc-500 hidden sm:inline">ResearchMind</span>
            <span className="text-xs text-zinc-600 hidden sm:inline">/</span>
            <h2 className="text-sm font-semibold text-zinc-100 tracking-tight flex items-center space-x-2">
              <span>{activeTabTitle}</span>
            </h2>
          </div>
        </div>

        {/* Right: Engine Badges & Quick Action Controls */}
        <div className="flex items-center space-x-2.5 text-xs">
          {/* Status Indicators */}
          <div className="hidden md:flex items-center space-x-2">
            {/* FastAPI Status Pill */}
            <div
              className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md border text-[11px] font-mono ${
                fastapiOnline
                  ? 'bg-zinc-800 text-zinc-300 border-zinc-700/60'
                  : 'bg-zinc-800 text-rose-400 border-rose-900/50'
              }`}
            >
              <span className={`inline-block h-2 w-2 rounded-full ${fastapiOnline ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              <span>FastAPI {fastapiOnline ? 'Online' : 'Offline'}</span>
            </div>

            {/* Gemini Model Badge */}
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-zinc-800 text-zinc-300 border border-zinc-700/60 text-[11px] font-mono">
              <Cpu className="w-3.5 h-3.5 text-zinc-400" />
              <span>Gemini 3.6 Flash</span>
            </div>
          </div>

          {/* Quick Action Buttons */}
          {onOpenUpload && (
            <button
              onClick={onOpenUpload}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload PDF</span>
            </button>
          )}

          {onToggleSettings && (
            <button
              onClick={onToggleSettings}
              className="p-1.5 rounded-md bg-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-700 border border-zinc-700/60 transition-colors"
              title="Toggle Parameters"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
