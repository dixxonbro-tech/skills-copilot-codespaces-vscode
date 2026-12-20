'use client';

import { useState, useRef, useEffect, useCallback, useSyncExternalStore } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Send,
  Sparkles,
  Plus,
  FileText,
  Loader2,
  Terminal,
  MessageSquare,
  Download,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { usePathname } from 'next/navigation';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { useAppStore } from '@/lib/store';
import { useViewportMode } from '@/components/layout/ViewportModeProvider';
import { supabase } from '@/lib/supabase';
import { isDemoHost } from '@/lib/demo-data';
import { generateIQueDemoResponse } from '@/lib/ique-demo';

const emptySubscribe = () => () => {};

interface WorkspaceFile {
  name: string;
  path: string;
  mimeType: string;
  sizeBytes: number | null;
}

interface ChatMessage {
  id: string;
  from: 'user' | 'iQue';
  text: string;
  streaming?: boolean;
  stepLabel?: string;
  environmentId?: string;
  files?: WorkspaceFile[];
}

type EngineMode = 'chat' | 'workspace';

export default function IQue() {
  const { openTaskModal, role, activeEventId } = useAppStore();
  const pathname = usePathname();
  const { taskbarHidden } = useViewportMode();
  const [isOpen, setIsOpen] = useState(false);
  const [engineMode, setEngineMode] = useState<EngineMode>('chat');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [downloadingPath, setDownloadingPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const chatInteractionIdRef = useRef<string | null>(null);
  const workspaceInteractionIdRef = useRef<string | null>(null);
  const environmentIdRef = useRef<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const canUseWorkspace = role === 'Mastermind' || role === 'Coordinator';
  const isDemoSite = useSyncExternalStore(
    emptySubscribe,
    () => isDemoHost(window.location.hostname),
    () => false
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const resetSession = useCallback(() => {
    setMessages([]);
    setError(null);
    chatInteractionIdRef.current = null;
    workspaceInteractionIdRef.current = null;
    environmentIdRef.current = null;
  }, []);

  const fetchArtifactBlob = useCallback(async (envId: string, file: WorkspaceFile) => {
    const { data: { session } } = await supabase.auth.getSession();
    const headers: Record<string, string> = {};
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }
    const url = `/api/ai/managed-agent/files?environmentId=${encodeURIComponent(
      envId
    )}&path=${encodeURIComponent(file.path)}&download=1`;
    const res = await fetch(url, { headers });
    if (!res.ok) {
      throw new Error(`Download failed (${res.status})`);
    }
    const rawBlob = await res.blob();
    const type = file.mimeType || rawBlob.type || 'application/octet-stream';
    return new Blob([rawBlob], { type });
  }, []);

  const downloadArtifact = useCallback(async (envId: string, file: WorkspaceFile) => {
    setDownloadingPath(file.path);
    setError(null);
    try {
      const blob = await fetchArtifactBlob(envId, file);
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = file.name || 'artifact';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    } catch {
      setError(`Could not download ${file.name}.`);
    } finally {
      setDownloadingPath(null);
    }
  }, [fetchArtifactBlob]);

  const openPrintableArtifact = useCallback(async (envId: string, file: WorkspaceFile) => {
    setDownloadingPath(`open:${file.path}`);
    setError(null);
    try {
      const blob = await fetchArtifactBlob(envId, file);
      const objectUrl = URL.createObjectURL(blob);
      window.open(objectUrl, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    } catch {
      setError(`Could not open ${file.name} for preview/print.`);
    } finally {
      setDownloadingPath(null);
    }
  }, [fetchArtifactBlob]);

  const sendMessage = useCallback(async () => {
    const text = message.trim();
    if (!text || loading) return;

    const activeEngine: EngineMode = canUseWorkspace ? engineMode : 'chat';
    setMessage('');
    setError(null);

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, from: 'user', text };
    const iQueId = `z-${Date.now()}`;
    const iQueMsg: ChatMessage = {
      id: iQueId,
      from: 'iQue',
      text: '',
      streaming: true,
      stepLabel: activeEngine === 'workspace' ? 'Starting sandbox…' : undefined,
    };

    setMessages(prev => [...prev, userMsg, iQueMsg]);
    setLoading(true);

    try {
      const history = [...messages, userMsg].map(m => ({ from: m.from, text: m.text }));
      const { data: { session } } = await supabase.auth.getSession();
      if (isDemoSite || (!session?.access_token && typeof window !== 'undefined' && isDemoHost(window.location.hostname))) {
        const previewReply = generateIQueDemoResponse({
          message: text,
          role,
          engineMode: activeEngine,
          pathname,
        });
        setMessages(prev =>
          prev.map(m =>
            m.id === iQueId ? { ...m, text: previewReply, streaming: false, stepLabel: undefined } : m
          )
        );
        return;
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const endpoint = activeEngine === 'workspace' ? '/api/ai/managed-agent' : '/api/ai/chat';
      const payloadBody =
        activeEngine === 'workspace'
          ? {
              message: text,
              pathname,
              eventId: activeEventId,
              previousInteractionId: workspaceInteractionIdRef.current,
              environmentId: environmentIdRef.current,
            }
          : {
              message: text,
              history,
              pathname,
              eventId: activeEventId,
              role,
              previousInteractionId: chatInteractionIdRef.current,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payloadBody),
      });

      if (!res.ok || !res.body) {
        const errPayload = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errPayload?.error || `Server error ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';
      let messageEnvId = environmentIdRef.current ?? undefined;
      let attachedFiles: WorkspaceFile[] | undefined;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (payload === '[DONE]') break;

          try {
            const parsedChunk = JSON.parse(payload) as {
              text?: string;
              interactionId?: string;
              environmentId?: string;
              step?: { phase?: string; type?: string; name?: string };
              tool_call?: { name?: string; result?: Record<string, unknown> };
              files?: WorkspaceFile[];
            };
            if (parsedChunk.interactionId) {
              if (activeEngine === 'workspace') {
                workspaceInteractionIdRef.current = parsedChunk.interactionId;
              } else {
                chatInteractionIdRef.current = parsedChunk.interactionId;
              }
            }
            if (parsedChunk.environmentId) {
              environmentIdRef.current = parsedChunk.environmentId;
              messageEnvId = parsedChunk.environmentId;
            }
            if (parsedChunk.step?.type) {
              const pretty = (parsedChunk.step.name || parsedChunk.step.type).replace(/_/g, ' ');
              const stepLabel = parsedChunk.step.phase === 'start' ? `Running ${pretty}…` : undefined;
              setMessages(prev =>
                prev.map(m => (m.id === iQueId ? { ...m, stepLabel } : m))
              );
            }
            if (parsedChunk.tool_call?.name) {
              const pretty = parsedChunk.tool_call.name.replace(/_/g, ' ');
              setMessages(prev =>
                prev.map(m => (m.id === iQueId ? { ...m, stepLabel: `Generated via ${pretty}…` } : m))
              );
            }
            if (Array.isArray(parsedChunk.files)) {
              attachedFiles = parsedChunk.files;
              setMessages(prev =>
                prev.map(m =>
                  m.id === iQueId
                    ? { ...m, files: attachedFiles, environmentId: messageEnvId }
                    : m
                )
              );
            }
            if (parsedChunk.text) {
              accumulated += parsedChunk.text;
              setMessages(prev =>
                prev.map(m =>
                  m.id === iQueId
                    ? { ...m, text: accumulated, streaming: true, stepLabel: undefined }
                    : m
                )
              );
            }
          } catch {
            // ignore parse errors on partial chunks
          }
        }
      }

      setMessages(prev =>
        prev.map(m =>
          m.id === iQueId
            ? {
                ...m,
                streaming: false,
                stepLabel: undefined,
                environmentId: messageEnvId,
                files: attachedFiles,
              }
            : m
        )
      );
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'iQue is unavailable right now. Please try again.');
      setMessages(prev => prev.filter(m => m.id !== iQueId));
    } finally {
      setLoading(false);
    }
  }, [message, messages, loading, pathname, role, activeEventId, canUseWorkspace, engineMode, isDemoSite]);

  const hasMessages = messages.length > 0;

  return (
    <>
      {/* Floating iQue Launcher */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed ${taskbarHidden ? 'bottom-4' : 'bottom-14 lg:bottom-5'} right-4 lg:right-5 w-11 h-11 rounded-full overflow-hidden bg-[#0d0d0f] ring-2 ring-indigo-500/60 flex items-center justify-center text-white shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(99,102,241,0.6)] transition-all z-50 hover:scale-105`}
        aria-label="Open iQue"
      >
        <LogoIcon className="w-full h-full object-cover" />
      </button>

      {/* iQue Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={`fixed ${taskbarHidden ? 'bottom-18' : 'bottom-28 lg:bottom-18'} right-4 lg:right-5 w-[min(380px,calc(100vw-2rem))] h-[min(500px,calc(100dvh-7rem))] bg-[#0a0a0a] border border-indigo-500/30 rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden`}
          >
            {/* Header */}
            <div className="border-b border-white/10 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 px-3.5 py-2.5 shrink-0 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full overflow-hidden ring-1 ring-indigo-500/40 bg-[#0d0d0f] flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
                    <LogoIcon className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-xs font-bold text-white">iQue</h3>
                      {isDemoSite && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[9px] font-bold uppercase tracking-wider text-amber-300">
                          Demo Mode
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-zinc-400 font-medium">
                      {isDemoSite
                        ? 'Paid Capabilities Preview (Read-Only)'
                        : engineMode === 'workspace' && canUseWorkspace
                        ? 'Antigravity Sandbox Workspace'
                        : 'Your AI Event Expert'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {hasMessages && (
                    <button
                      type="button"
                      onClick={resetSession}
                      disabled={loading}
                      className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors disabled:opacity-40"
                      aria-label="New session"
                      title="Start new session"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
                    aria-label="Close iQue"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {canUseWorkspace && (
                <div className="flex items-center gap-1 bg-black/40 border border-white/10 p-0.5 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setEngineMode('chat')}
                    disabled={loading}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                      engineMode === 'chat'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    <MessageSquare className="w-3 h-3" />
                    Fast Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => setEngineMode('workspace')}
                    disabled={loading}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                      engineMode === 'workspace'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    <Terminal className="w-3 h-3" />
                    Workspace Mode
                  </button>
                </div>
              )}
            </div>

            {/* Chat Body */}
            <div className="flex-1 p-3.5 overflow-y-auto space-y-3">
              {!hasMessages && (
                <div className="flex gap-2.5">
                  <div className="w-7 h-7 shrink-0 rounded-full overflow-hidden ring-1 ring-indigo-500/40 bg-[#0d0d0f] flex items-center justify-center mt-0.5">
                    <LogoIcon className="w-full h-full object-cover" />
                  </div>
                  <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl rounded-tl-sm p-3 text-xs text-zinc-200">
                    {isDemoSite ? (
                      <>
                        <p>
                          Hello! 👋 I&apos;m <strong>iQue</strong> in <strong>Demo Mode</strong>.
                        </p>
                        <p className="mt-1.5 text-[11px] text-zinc-300 leading-relaxed">
                          Here in the sandbox I&apos;m limited to describing what I can execute for you in the real paid versions on{' '}
                          <a
                            href="https://upque.app/onboarding"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-300 underline hover:text-white"
                          >
                            upque.app
                          </a>
                          :
                        </p>
                        <ul className="mt-2 space-y-1 text-[11px] text-zinc-400">
                          <li className="flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-indigo-400" /> Workspace PDF, Word, PPTX, Chart &amp; Flyer exports</li>
                          <li className="flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-indigo-400" /> Live Run of Show &amp; cascade delay alerts</li>
                          <li className="flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-indigo-400" /> Stripe/PayPal links &amp; change-order billing</li>
                          <li className="flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-indigo-400" /> Vendor COI chasers &amp; crew shift sweeps</li>
                        </ul>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {[
                            ['Workspace PDFs & Docs', 'What PDF, Word, PowerPoint, chart, flyer, and printable tools does iQ Workspace run in the paid version?'],
                            ['ROS & Delays', 'How does iQ manage Run of Show schedules and cascade delays?'],
                            ['Payments & Margin', 'How does iQ handle budgets, payment links, and change orders?'],
                            ['Vendors & Crew', 'How does iQ chase COIs, schedule staff, and sync the DJ Booth?'],
                          ].map(([label, prompt]) => (
                            <button
                              key={label}
                              type="button"
                              onClick={() => setMessage(prompt)}
                              className="px-2.5 py-1 bg-amber-500/15 border border-amber-500/25 rounded-lg text-[10px] font-bold text-amber-200 hover:bg-amber-500/25 transition-all"
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <p>Hello! 👋 I&apos;m <strong>iQue</strong>, your AI event expert.</p>
                        <ul className="mt-2 space-y-1 text-[11px] text-zinc-400">
                          <li className="flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-indigo-400" /> Generating ROS schedules</li>
                          <li className="flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-indigo-400" /> Drafting client contracts</li>
                          <li className="flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-indigo-400" /> Managing vendor budgets</li>
                          <li className="flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-indigo-400" /> Automating task assignment</li>
                        </ul>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          <button
                            onClick={() => openTaskModal(null, 'Todo')}
                            className="px-2.5 py-1 bg-indigo-500/20 border border-indigo-500/30 rounded-lg text-[10px] font-bold text-indigo-300 hover:bg-indigo-500/30 transition-all flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" /> Create Task
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setMessage(
                                engineMode === 'workspace'
                                  ? 'Create an Adobe PDF Run of Show packet for my upcoming event.'
                                  : 'Draft a professional event coordination contract template.'
                              )
                            }
                            className="px-2.5 py-1 bg-purple-500/20 border border-purple-500/30 rounded-lg text-[10px] font-bold text-purple-300 hover:bg-purple-500/30 transition-all flex items-center gap-1"
                          >
                            <FileText className="w-3 h-3" />
                            {engineMode === 'workspace' ? 'Build ROS PDF' : 'Draft Contract'}
                          </button>
                          {engineMode === 'workspace' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setMessage(
                                    'Create a printable Event Flyer for our flagship upcoming event with midnight gold styling.'
                                  )
                                }
                                className="px-2.5 py-1 bg-amber-500/20 border border-amber-500/30 rounded-lg text-[10px] font-bold text-amber-300 hover:bg-amber-500/30 transition-all flex items-center gap-1"
                              >
                                <Sparkles className="w-3 h-3" /> Event Flyer
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setMessage(
                                    'Create a PowerPoint presentation deck summarizing the event vision, timeline, and budget tiers.'
                                  )
                                }
                                className="px-2.5 py-1 bg-rose-500/20 border border-rose-500/30 rounded-lg text-[10px] font-bold text-rose-300 hover:bg-rose-500/30 transition-all flex items-center gap-1"
                              >
                                <Terminal className="w-3 h-3" /> Slide Deck
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setMessage(
                                    'Generate a bar chart SVG breaking down my event budget categories.'
                                  )
                                }
                                className="px-2.5 py-1 bg-emerald-500/20 border border-emerald-500/30 rounded-lg text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/30 transition-all flex items-center gap-1"
                              >
                                <Terminal className="w-3 h-3" /> Budget Chart
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setMessage(
                                    'Create an editable Word (.docx) client proposal and scope of work document.'
                                  )
                                }
                                className="px-2.5 py-1 bg-sky-500/20 border border-sky-500/30 rounded-lg text-[10px] font-bold text-sky-300 hover:bg-sky-500/30 transition-all flex items-center gap-1"
                              >
                                <FileText className="w-3 h-3" /> Word Doc
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setMessage(
                                    'Generate a clean white-paper printable Run of Show & contract sheet for my current event.'
                                  )
                                }
                                className="px-2.5 py-1 bg-zinc-500/20 border border-zinc-500/30 rounded-lg text-[10px] font-bold text-zinc-200 hover:bg-zinc-500/30 transition-all flex items-center gap-1"
                              >
                                <Printer className="w-3 h-3" /> Printable Sheet
                              </button>
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {messages.map(msg => (
                <div key={msg.id} className={`flex gap-2.5 ${msg.from === 'user' ? 'justify-end' : ''}`}>
                  {msg.from === 'iQue' && (
                    <div className="w-7 h-7 shrink-0 rounded-full overflow-hidden ring-1 ring-indigo-500/40 bg-[#0d0d0f] flex items-center justify-center mt-0.5">
                      <LogoIcon className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="max-w-[82%] space-y-1.5">
                    <div className={`rounded-2xl p-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.from === 'user'
                        ? 'bg-indigo-500/20 border border-indigo-500/30 text-indigo-200 rounded-tr-sm'
                        : 'bg-indigo-500/10 border border-indigo-500/20 text-zinc-200 rounded-tl-sm'
                    }`}>
                      {msg.text || (msg.streaming && (
                        <span className="inline-flex items-center gap-1.5 text-zinc-300">
                          <Loader2 className="w-3 h-3 animate-spin" /> {msg.stepLabel || 'Thinking…'}
                        </span>
                      ))}
                      {msg.streaming && msg.text && (
                        <span className="inline-block w-1.5 h-3 bg-indigo-400 ml-0.5 animate-pulse rounded-sm" />
                      )}
                    </div>

                    {msg.files && msg.files.length > 0 && msg.environmentId && (
                      <div className="space-y-1">
                        {msg.files.map((file) => {
                          const canPreviewPrint = /\.(html?|svg|pdf)$/i.test(file.name);
                          return (
                            <div
                              key={file.path}
                              className="w-full flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/10"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  canPreviewPrint
                                    ? openPrintableArtifact(msg.environmentId!, file)
                                    : downloadArtifact(msg.environmentId!, file)
                                }
                                disabled={
                                  downloadingPath === file.path ||
                                  downloadingPath === `open:${file.path}`
                                }
                                className="min-w-0 flex-1 flex items-center gap-1.5 text-left hover:text-white transition-colors"
                              >
                                <FileText className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                                <span className="text-[11px] font-semibold text-zinc-200 truncate">
                                  {file.name}
                                </span>
                              </button>
                              <div className="flex items-center gap-1 shrink-0">
                                {canPreviewPrint && (
                                  <button
                                    type="button"
                                    onClick={() => openPrintableArtifact(msg.environmentId!, file)}
                                    disabled={downloadingPath === `open:${file.path}`}
                                    title="Open & Print"
                                    aria-label={`Open and print ${file.name}`}
                                    className="p-1 rounded-lg hover:bg-white/10 text-zinc-300 hover:text-white transition-colors"
                                  >
                                    {downloadingPath === `open:${file.path}` ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-300" />
                                    ) : (
                                      <Printer className="w-3.5 h-3.5 text-amber-300" />
                                    )}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => downloadArtifact(msg.environmentId!, file)}
                                  disabled={downloadingPath === file.path}
                                  title="Download file"
                                  aria-label={`Download ${file.name}`}
                                  className="p-1 rounded-lg hover:bg-white/10 text-indigo-300 hover:text-white transition-colors"
                                >
                                  {downloadingPath === file.path ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Download className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {error && (
                <p className="text-center text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-2">{error}</p>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-3 border-t border-white/10 bg-black/20">
              <div className="relative flex items-center">
                <input
                  ref={inputRef}
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    isDemoSite
                      ? 'Ask what iQ can do in the paid version…'
                      : engineMode === 'workspace' && canUseWorkspace
                      ? 'Ask iQue for PDFs, Word docs, slides, charts, flyers, printables…'
                      : 'Ask iQue anything…'
                  }
                  disabled={loading}
                  className="w-full bg-white/5 border border-white/10 rounded-full pl-3.5 pr-10 py-2 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/50 focus:bg-white/10 transition-all disabled:opacity-60"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && message.trim()) {
                      sendMessage();
                    }
                  }}
                />
                <button
                  className={`absolute right-1.5 w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                    message.trim() && !loading ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30' : 'bg-white/5 text-zinc-500'
                  }`}
                  onClick={sendMessage}
                  disabled={!message.trim() || loading}
                  aria-label="Send message"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                </button>
              </div>
              <p className="text-center text-[9.5px] text-zinc-500 mt-1.5 font-medium">
                iQue AI Event Expert · Verify critical production details.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
