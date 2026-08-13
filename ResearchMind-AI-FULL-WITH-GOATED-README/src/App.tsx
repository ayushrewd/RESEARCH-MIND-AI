import React, { useEffect, useState, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { SystemStatus } from './components/SystemStatus';
import { GeminiTester } from './components/GeminiTester';
import { ArchitectureOverview } from './components/ArchitectureOverview';
import { RAGEngineInspector } from './components/RAGEngineInspector';
import { ResearchChatInterface } from './components/ResearchChatInterface';
import { api } from './services/api';
import { HealthCheckData, SystemConfigData, VectorStoreStatsResponse } from './types';
import { Compass, GraduationCap, CheckCircle2 } from 'lucide-react';

export default function App() {
  const [health, setHealth] = useState<HealthCheckData | null>(null);
  const [config, setConfig] = useState<SystemConfigData | null>(null);
  const [ragStats, setRagStats] = useState<VectorStoreStatsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'chat' | 'rag' | 'status' | 'test' | 'architecture'>('chat');

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const [healthRes, configRes, statsRes] = await Promise.all([
        api.getHealth(),
        api.getConfig(),
        api.getRAGStats()
      ]);

      if (healthRes.status === 'success' && healthRes.data) {
        setHealth(healthRes.data);
      }
      if (configRes.status === 'success' && configRes.data) {
        setConfig(configRes.data);
      }
      if (statsRes.status === 'success' && statsRes.data) {
        setRagStats(statsRes.data);
      }
    } catch (err) {
      console.error('Failed to load system status:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 15000);
    return () => clearInterval(interval);
  }, [fetchStatus]);

  const fastapiOnline = health?.status === 'healthy';
  const geminiConfigured = health?.gemini_configured ?? false;

  const tabTitles = {
    chat: 'Research Chat',
    rag: 'PDF Library & FAISS Index',
    status: 'System Health & Engine',
    test: 'Gemini Playground',
    architecture: 'Architecture Specs'
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row font-sans antialiased selection:bg-indigo-600 selection:text-white">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        vectorCount={ragStats?.total_chunks ?? 0}
        docCount={ragStats?.total_documents ?? 0}
        apiHealthy={fastapiOnline}
        onOpenUploadModal={() => setActiveTab('rag')}
      />

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 bg-zinc-950">
        <Header
          fastapiOnline={fastapiOnline}
          geminiConfigured={geminiConfigured}
          activeTabTitle={tabTitles[activeTab]}
          onOpenUpload={() => setActiveTab('rag')}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-6 overflow-x-hidden">
          {/* Active View Display */}
          {activeTab === 'chat' && (
            <ResearchChatInterface />
          )}

          {activeTab === 'rag' && (
            <RAGEngineInspector />
          )}

          {activeTab === 'status' && (
            <div className="space-y-6">
              <SystemStatus
                health={health}
                config={config}
                loading={loading}
                onRefresh={fetchStatus}
              />
              <GeminiTester isConfigured={geminiConfigured} />
            </div>
          )}

          {activeTab === 'test' && (
            <GeminiTester isConfigured={geminiConfigured} />
          )}

          {activeTab === 'architecture' && (
            <ArchitectureOverview />
          )}
        </main>

        {/* Footer */}
        <footer className="bg-zinc-950 border-t border-zinc-800/80 py-3 mt-auto">
          <div className="max-w-7xl mx-auto px-4 text-center text-xs text-zinc-500 flex flex-col sm:flex-row justify-between items-center gap-2 font-mono">
            <span>ResearchMind AI • Professional Research Workspace</span>
            <span className="text-[11px] text-zinc-500">
              FastAPI • PyMuPDF • FAISS Vector Store • Gemini 3.6 Flash
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
