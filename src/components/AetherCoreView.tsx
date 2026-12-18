import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  MessageSquarePlus,
  Send,
  Square,
  Trash2,
} from 'lucide-react';
import { useAether } from '../contexts/AetherContext';
import { MODULE_BLUEPRINTS } from '../data/moduleBlueprints';
import { sendAetherStructuredChat, streamAetherChat } from '../services/aetherApi';
import {
  createConversation,
  createClientDocId,
  listMessages,
  logActivity,
  persistChatMessage,
} from '../services/firestoreService';
import type { ChatMessage, ModuleId } from '../types/aether';
import { AetherOrb } from './AetherOrb';

interface AetherCoreViewProps {
  initialPrompt?: string;
  initialScope?: ModuleId;
  onConsumeInitialPrompt: () => void;
  onOpenSettings: () => void;
}

const LANGUAGES = [
  'English',
  'Spanish',
  'French',
  'German',
  'Hindi',
  'Japanese',
  'Portuguese',
  'Arabic',
  'Mandarin',
];

export function AetherCoreView({
  initialPrompt,
  initialScope = 'core',
  onConsumeInitialPrompt,
  onOpenSettings,
}: AetherCoreViewProps) {
  const {
    user,
    profile,
    reducedMotion,
    preferredLanguage,
    conversations,
    refreshUserData,
    removeConversation,
  } = useAether();

  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [moduleScope, setModuleScope] = useState<ModuleId>(initialScope);
  const [language, setLanguage] = useState<string>(preferredLanguage || 'English');
  const [responseMode, setResponseMode] = useState<'structured' | 'stream'>('structured');

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [input, setInput] = useState('');
  const [statusMode, setStatusMode] = useState<'idle' | 'thinking' | 'streaming'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedReasoning, setExpandedReasoning] = useState<Record<string, boolean>>({});
  const [confirmedMessages, setConfirmedMessages] = useState<Record<string, boolean>>({});

  const abortRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialScope) {
      setModuleScope(initialScope);
    }
  }, [initialScope]);

  useEffect(() => {
    setLanguage(preferredLanguage || 'English');
  }, [preferredLanguage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, [messages, reducedMotion]);

  const handleSelectConversation = async (convId: string, scope: ModuleId, convLang: string) => {
    setActiveConversationId(convId);
    setModuleScope(scope);
    setLanguage(convLang || 'English');
    setErrorMsg(null);
    if (!user) return;
    setLoadingMessages(true);
    try {
      const loaded = await listMessages(user.uid, convId);
      setMessages(loaded);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load conversation messages.');
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleNewConversation = () => {
    abortRef.current?.abort();
    setStatusMode('idle');
    setActiveConversationId(null);
    setMessages([]);
    setErrorMsg(null);
  };

  const sendMessage = async (textOverride?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || statusMode !== 'idle') return;

    if (user && profile && !profile.dataProcessingConsent) {
      setErrorMsg(
        'AI processing consent is currently paused in your Privacy Settings. Enable it to submit prompts.',
      );
      return;
    }

    setErrorMsg(null);
    if (!textOverride) setInput('');

    const historySnapshot = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const canPersist = Boolean(user && (profile?.memoryRetentionConsent ?? true));
    let convId = activeConversationId;
    let currentCount = messages.length;

    const tempUserId = createClientDocId('local');
    const userMessageLocal: ChatMessage = {
      id: tempUserId,
      ownerId: user?.uid || 'guest',
      conversationId: convId || 'session',
      role: 'user',
      content: prompt,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessageLocal]);
    setStatusMode(responseMode === 'stream' ? 'streaming' : 'thinking');

    try {
      if (canPersist && user) {
        if (!convId) {
          const created = await createConversation({
            uid: user.uid,
            title: prompt.slice(0, 80),
            moduleContext: moduleScope,
            language,
          });
          convId = created.id;
          setActiveConversationId(convId);
        }

        await persistChatMessage({
          uid: user.uid,
          conversationId: convId,
          message: { role: 'user', content: prompt },
          nextMessageCount: currentCount + 1,
          conversationTitle: currentCount === 0 ? prompt.slice(0, 80) : undefined,
        });
        currentCount += 1;
      }

      if (responseMode === 'structured') {
        const res = await sendAetherStructuredChat({
          message: prompt,
          history: historySnapshot,
          moduleContext: moduleScope,
          language,
        });

        const assistantLocalId = createClientDocId('msg');
        const assistantMsg: ChatMessage = {
          id: assistantLocalId,
          ownerId: user?.uid || 'guest',
          conversationId: convId || 'session',
          role: 'assistant',
          content: res.reply,
          intent: res.intent,
          reasoningSummary: res.reasoningSummary,
          steps: res.steps,
          uncertaintyNote: res.uncertaintyNote,
          recommendedActions: res.recommendedActions,
          requiresConfirmation: res.requiresConfirmation,
          modelUsed: res.modelUsed,
          createdAt: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, assistantMsg]);
        setExpandedReasoning((prev) => ({ ...prev, [assistantLocalId]: true }));

        if (canPersist && user && convId) {
          await persistChatMessage({
            uid: user.uid,
            conversationId: convId,
            message: {
              role: 'assistant',
              content: res.reply,
              intent: res.intent,
              reasoningSummary: res.reasoningSummary,
              steps: res.steps,
              uncertaintyNote: res.uncertaintyNote,
              recommendedActions: res.recommendedActions,
              requiresConfirmation: res.requiresConfirmation,
              modelUsed: res.modelUsed,
            },
            nextMessageCount: currentCount + 1,
          });
          await logActivity(
            user.uid,
            'conversation',
            'AETHER Core reasoning turn',
            `Module: ${moduleScope} · Language: ${language}`,
          ).catch(() => undefined);
          await refreshUserData();
        }
      } else {
        const streamMsgId = createClientDocId('stream');
        setMessages((prev) => [
          ...prev,
          {
            id: streamMsgId,
            ownerId: user?.uid || 'guest',
            conversationId: convId || 'session',
            role: 'assistant',
            content: '',
            modelUsed: 'gemini-4-hydrogen',
            createdAt: new Date().toISOString(),
          },
        ]);

        const controller = new AbortController();
        abortRef.current = controller;

        const { fullText, modelUsed } = await streamAetherChat(
          {
            message: prompt,
            history: historySnapshot,
            moduleContext: moduleScope,
            language,
          },
          (chunk) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === streamMsgId ? { ...m, content: m.content + chunk } : m)),
            );
          },
          controller.signal,
        );

        if (canPersist && user && convId && fullText.trim()) {
          await persistChatMessage({
            uid: user.uid,
            conversationId: convId,
            message: {
              role: 'assistant',
              content: fullText,
              modelUsed,
            },
            nextMessageCount: currentCount + 1,
          });
          await refreshUserData();
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to reach AETHER Core intelligence service.',
        );
      }
    } finally {
      abortRef.current = null;
      setStatusMode('idle');
    }
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      const promptToRun = initialPrompt.trim();
      onConsumeInitialPrompt();
      void sendMessage(promptToRun);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const activeBlueprint = MODULE_BLUEPRINTS.find((m) => m.id === moduleScope) || MODULE_BLUEPRINTS[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[calc(100vh-11rem)]">
      {/* Left Thread History Rail */}
      <aside className="lg:col-span-3 border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] rounded-xl p-4 flex flex-col gap-4">
        <button
          type="button"
          onClick={handleNewConversation}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
        >
          <MessageSquarePlus className="w-4 h-4" />
          New Session
        </button>

        <div className="space-y-1.5">
          <label
            htmlFor="module-scope-select"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Reasoning Scope
          </label>
          <select
            id="module-scope-select"
            value={moduleScope}
            onChange={(e) => setModuleScope(e.target.value as ModuleId)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07090E] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {MODULE_BLUEPRINTS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 border-t border-slate-200 dark:border-slate-800/80 pt-3">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Saved Sessions
          </div>
          {!user ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Guest session active. Sign in with Google to save and search conversation history.
            </p>
          ) : !profile?.memoryRetentionConsent ? (
            <p className="text-xs text-amber-600 dark:text-amber-400 leading-relaxed">
              Memory retention is turned off in Privacy Settings. Sessions are not saved to Firestore.
            </p>
          ) : conversations.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No saved threads yet.
            </p>
          ) : (
            <ul className="space-y-1">
              {conversations.map((conv) => {
                const selected = conv.id === activeConversationId;
                return (
                  <li
                    key={conv.id}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors ${
                      selected
                        ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        void handleSelectConversation(conv.id, conv.moduleContext, conv.language)
                      }
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-xs font-medium truncate">{conv.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {conv.moduleContext} · {conv.messageCount} msgs
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete conversation ${conv.title}`}
                      onClick={() => {
                        if (activeConversationId === conv.id) {
                          handleNewConversation();
                        }
                        void removeConversation(conv.id);
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      {/* Main Conversational Canvas */}
      <section className="lg:col-span-9 border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] rounded-xl flex flex-col min-h-[600px]">
        {/* Header Bar */}
        <div className="p-4 sm:px-6 border-b border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <AetherOrb mode={statusMode} reducedMotion={reducedMotion} size={52} />
            <div className="min-w-0">
              <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeBlueprint.name}
              </h1>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {statusMode === 'thinking'
                  ? 'Decomposing intent and structuring reasoning...'
                  : statusMode === 'streaming'
                    ? 'Streaming response from AETHER Core...'
                    : activeBlueprint.subtitle}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#07090E] rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setResponseMode('structured')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  responseMode === 'structured'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Structured Plan
              </button>
              <button
                type="button"
                onClick={() => setResponseMode('stream')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  responseMode === 'stream'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Live Stream
              </button>
            </div>

            <label htmlFor="core-language-select" className="sr-only">
              Response Language
            </label>
            <select
              id="core-language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07090E] text-slate-800 dark:text-slate-200"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {loadingMessages ? (
            <div className="space-y-4">
              <div className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
              <div className="h-28 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
            </div>
          ) : messages.length === 0 ? (
            <div className="max-w-2xl mx-auto py-8 space-y-6 text-center">
              <div className="flex justify-center">
                <AetherOrb mode={statusMode} reducedMotion={reducedMotion} size={96} />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  AETHER Core Intelligence
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Ask complex questions in any supported language. AETHER breaks tasks into steps,
                  explains its reasoning, discloses uncertainty, and asks confirmation before
                  consequential actions.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                {[
                  activeBlueprint.samplePrompt,
                  'Compare solar microgrids vs grid-tied battery storage for a rural clinic, including key uncertainties.',
                  'Summarize the core principles of explainable machine learning in plain language.',
                  'Help me design a personal emergency preparedness checklist for extreme weather.',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="p-3.5 text-xs text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-sky-500/60 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              const hasReasoning =
                !isUser &&
                Boolean(
                  msg.intent ||
                    msg.reasoningSummary ||
                    (msg.steps && msg.steps.length > 0) ||
                    msg.uncertaintyNote,
                );
              const isExpanded = expandedReasoning[msg.id] ?? false;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-3xl w-full rounded-xl p-4 sm:p-5 border ${
                      isUser
                        ? 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800/70 text-slate-900 dark:text-slate-100'
                        : 'bg-slate-50 dark:bg-[#07090E] border-slate-200 dark:border-slate-800/80 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {isUser ? profile?.displayName || 'You' : 'AETHER Core'}
                      </span>
                      {!isUser && msg.modelUsed && (
                        <span className="font-mono-tabular">{msg.modelUsed}</span>
                      )}
                    </div>

                    <div className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap">
                      {msg.content || (statusMode === 'streaming' ? 'Connecting...' : '')}
                    </div>

                    {/* Consequential Action Confirmation Gate */}
                    {!isUser && msg.requiresConfirmation && (
                      <div className="mt-4 p-3.5 rounded-lg border border-amber-300 dark:border-amber-700/70 bg-amber-50/70 dark:bg-amber-950/30 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          Confirmation Requested Before Consequential Action
                        </div>
                        <p className="text-xs text-amber-900 dark:text-amber-200/90">
                          This guidance touches on consequential real-world decisions. Confirm if
                          you want to explore concrete next steps or refine constraints first.
                        </p>
                        {confirmedMessages[msg.id] ? (
                          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Confirmed by user
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmedMessages((prev) => ({ ...prev, [msg.id]: true }));
                                void sendMessage(
                                  'I confirm. Please proceed with detailed step-by-step guidance and risk checks.',
                                );
                              }}
                              className="px-3 py-1.5 text-xs font-medium rounded-md bg-amber-600 hover:bg-amber-500 text-white transition-colors"
                            >
                              Confirm & Continue
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setInput('Before proceeding, let me adjust the constraints: ')
                              }
                              className="px-3 py-1.5 text-xs font-medium rounded-md border border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
                            >
                              Adjust Constraints
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Structured Reasoning & Uncertainty Drawer */}
                    {hasReasoning && (
                      <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedReasoning((prev) => ({
                              ...prev,
                              [msg.id]: !isExpanded,
                            }))
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                          {isExpanded
                            ? 'Hide Reasoning, Steps & Uncertainty'
                            : 'Inspect Reasoning, Steps & Uncertainty'}
                        </button>

                        {isExpanded && (
                          <div className="mt-3 space-y-3 text-xs text-slate-600 dark:text-slate-300">
                            {msg.intent && (
                              <div>
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  Identified Intent:{' '}
                                </span>
                                {msg.intent}
                              </div>
                            )}

                            {msg.reasoningSummary && (
                              <div>
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  Reasoning:{' '}
                                </span>
                                {msg.reasoningSummary}
                              </div>
                            )}

                            {msg.steps && msg.steps.length > 0 && (
                              <div className="space-y-1">
                                <div className="font-semibold text-slate-800 dark:text-slate-200">
                                  Action Plan:
                                </div>
                                <ol className="space-y-1 pl-4 list-decimal">
                                  {msg.steps.map((step, idx) => (
                                    <li key={idx}>{step}</li>
                                  ))}
                                </ol>
                              </div>
                            )}

                            {msg.uncertaintyNote && (
                              <div className="flex items-start gap-2 pt-1 text-slate-500 dark:text-slate-400">
                                <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                                <span>
                                  <strong className="text-slate-700 dark:text-slate-300">
                                    Uncertainty & Limits:{' '}
                                  </strong>
                                  {msg.uncertaintyNote}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Recommended Next Actions */}
                    {!isUser && msg.recommendedActions && msg.recommendedActions.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap gap-2">
                        {msg.recommendedActions.map((action, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => void sendMessage(action)}
                            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0E17] hover:border-sky-500 text-slate-700 dark:text-slate-300 transition-colors text-left"
                          >
                            {action}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Error / Consent Alert */}
        {errorMsg && (
          <div className="mx-4 sm:mx-6 mb-2 p-3 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            {errorMsg.includes('Privacy Settings') && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="underline font-medium whitespace-nowrap"
              >
                Open Settings
              </button>
            )}
          </div>
        )}

        {/* Composer */}
        <div className="p-4 sm:px-6 border-t border-slate-200 dark:border-slate-800/80">
          <div className="flex items-end gap-3">
            <label htmlFor="aether-core-input" className="sr-only">
              Message AETHER Core
            </label>
            <textarea
              id="aether-core-input"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Ask AETHER Core (${language})... Press Enter to send, Shift+Enter for new line.`}
              className="flex-1 min-w-0 px-4 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07090E] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
            />
            {statusMode === 'streaming' ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-4 h-4" />
                Stop
              </button>
            ) : (
              <button
                type="button"
                disabled={!input.trim() || statusMode !== 'idle'}
                onClick={() => void sendMessage()}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                {statusMode === 'thinking' ? 'Reasoning...' : 'Send'}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
