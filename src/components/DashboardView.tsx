import React, { useState } from 'react';
import {
  ArrowRight,
  BrainCircuit,
  Compass,
  Globe2,
  HeartPulse,
  Languages,
  Leaf,
  Send,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useAether } from '../contexts/AetherContext';
import { MODULE_BLUEPRINTS } from '../data/moduleBlueprints';
import type { ModuleId } from '../types/aether';
import { AetherOrb } from './AetherOrb';

interface DashboardViewProps {
  onOpenCore: (initialPrompt?: string, scope?: ModuleId) => void;
  onSelectModule: (moduleId: ModuleId) => void;
  onOpenSettings: () => void;
}

const MODULE_ICONS: Record<ModuleId, React.ComponentType<{ className?: string }>> = {
  core: Sparkles,
  learning: BrainCircuit,
  health: HeartPulse,
  safety: ShieldAlert,
  communication: Languages,
  environment: Leaf,
  resources: Compass,
  decisions: TrendingUp,
  earth: Globe2,
};

export function DashboardView({
  onOpenCore,
  onSelectModule,
  onOpenSettings,
}: DashboardViewProps) {
  const {
    user,
    profile,
    reducedMotion,
    systemHealth,
    firestoreReachable,
    conversations,
    recentActivity,
    signInWithGoogle,
  } = useAether();

  const [quickPrompt, setQuickPrompt] = useState('');

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickPrompt.trim();
    if (!trimmed) return;
    onOpenCore(trimmed, 'core');
    setQuickPrompt('');
  };

  const firstName = profile?.displayName?.split(' ')[0] || user?.displayName?.split(' ')[0] || null;

  return (
    <div className="space-y-8">
      {/* Welcome & Central Core Interaction */}
      <section className="border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] rounded-xl p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="text-xs font-mono-tabular text-sky-600 dark:text-sky-400">
              AETHER 2500 · Stage 1 Foundation · Intelligence for Humanity
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {firstName
                ? `Welcome back, ${firstName}. What challenge should we reason through today?`
                : 'Human-centered intelligence built for clarity, resilience, and discovery.'}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Technology should not replace humanity—it should help humanity become more capable.
              Start directly with AETHER Core Intelligence below, or inspect the roadmap and ML
              architecture for each upcoming module.
            </p>

            <form onSubmit={handleQuickSubmit} className="pt-2 flex flex-col sm:flex-row gap-3">
              <label htmlFor="dashboard-quick-prompt" className="sr-only">
                Ask AETHER Core
              </label>
              <input
                id="dashboard-quick-prompt"
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="Ask AETHER Core to break down a problem, plan research, or explain a concept..."
                className="flex-1 min-w-0 px-4 py-3 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07090E] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="submit"
                disabled={!quickPrompt.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                Ask AETHER Core
              </button>
            </form>
          </div>

          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-center lg:items-end justify-between gap-4 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800/80 pt-6 lg:pt-0 lg:pl-8">
            <div className="flex items-center gap-4">
              <AetherOrb mode="idle" reducedMotion={reducedMotion} size={84} />
              <div className="space-y-1 text-left">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  AETHER Core Status
                </div>
                <div className="text-xs font-mono-tabular text-slate-600 dark:text-slate-400">
                  AI Engine:{' '}
                  <span
                    className={
                      systemHealth?.geminiConfigured
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }
                  >
                    {systemHealth?.geminiConfigured ? 'Connected' : 'API key needed'}
                  </span>
                </div>
                <div className="text-xs font-mono-tabular text-slate-600 dark:text-slate-400">
                  Database:{' '}
                  <span
                    className={
                      firestoreReachable
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }
                  >
                    {firestoreReachable === null
                      ? 'Checking...'
                      : firestoreReachable
                        ? 'Firestore ready'
                        : 'Offline'}
                  </span>
                </div>
                <div className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                  Model: {systemHealth?.model ?? 'gemini-4-hydrogen'}
                </div>
              </div>
            </div>

            {!user ? (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full sm:w-auto lg:w-full px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-900 dark:text-slate-100 transition-colors whitespace-nowrap"
              >
                Sign in with Google to save history
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenSettings}
                className="w-full sm:w-auto lg:w-full px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap"
              >
                Manage Privacy & Data Export
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Real Stage 1 Summary Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Active Stage</div>
          <div className="mt-1 text-2xl font-semibold font-mono-tabular text-slate-900 dark:text-slate-100">
            Stage 1 / 7
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Foundation & Core Intelligence
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Saved Conversations</div>
          <div className="mt-1 text-2xl font-semibold font-mono-tabular text-slate-900 dark:text-slate-100">
            {user ? conversations.length : 'Guest'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {user ? 'Synced to your private Firestore vault' : 'Sign in to persist across devices'}
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Active Language</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {profile?.preferredLanguage || 'English'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Configurable per session or in Settings
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Privacy & Consent</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {user
              ? profile?.dataProcessingConsent
                ? 'Active'
                : 'Paused'
              : 'Session Only'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {user
              ? `Memory retention: ${profile?.memoryRetentionConsent ? 'On' : 'Off'}`
              : 'No personal data stored'}
          </div>
        </div>
      </section>

      {/* Modules A-I Architecture Grid */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              AETHER Ecosystem Modules
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Module A is live in Stage 1. Select any scheduled module to inspect its ML
              architecture or run a scoped session through AETHER Core.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {MODULE_BLUEPRINTS.map((mod) => {
            const Icon = MODULE_ICONS[mod.id];
            const isLive = mod.status === 'live';

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => (isLive ? onOpenCore(undefined, 'core') : onSelectModule(mod.id))}
                className="text-left border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] hover:border-sky-500/60 dark:hover:border-sky-500/50 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 text-slate-900 dark:text-slate-100">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isLive
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      />
                      <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                        {mod.stage}
                      </span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-sky-500 transition-colors shrink-0" />
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {mod.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {mod.summary}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/70 text-xs font-medium text-sky-600 dark:text-sky-400">
                  {isLive ? 'Open Intelligence Workspace' : 'View ML Architecture & Scoped Prompt'}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Activity & Conversations */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Conversations
            </h2>
            <button
              type="button"
              onClick={() => onOpenCore(undefined, 'core')}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap"
            >
              Open AETHER Core
            </button>
          </div>

          {!user ? (
            <div className="py-6 text-sm text-slate-500 dark:text-slate-400 space-y-3">
              <p>Sign in with Google to persist conversation threads and resume them across devices.</p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-500 transition-colors"
              >
                Sign in with Google
              </button>
            </div>
          ) : conversations.length === 0 ? (
            <div className="py-6 text-sm text-slate-500 dark:text-slate-400 space-y-3">
              <p>No saved conversations yet. Start your first session with AETHER Core.</p>
              <button
                type="button"
                onClick={() => onOpenCore(undefined, 'core')}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-500 transition-colors"
              >
                Start First Conversation
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {conversations.slice(0, 5).map((conv) => (
                <li key={conv.id} className="py-3 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenCore(undefined, conv.moduleContext)}
                    className="text-left min-w-0 flex-1 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                  >
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {conv.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {conv.moduleContext} · {conv.language} · {conv.messageCount} messages
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Privacy & Activity Log
            </h2>
            <button
              type="button"
              onClick={onOpenSettings}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap"
            >
              Privacy Controls
            </button>
          </div>

          {!user ? (
            <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
              Activity auditing, consent records, and data export controls become active when signed in.
            </p>
          ) : recentActivity.length === 0 ? (
            <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
              No logged activity events yet.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {recentActivity.slice(0, 5).map((ev) => (
                <li key={ev.id} className="py-3 space-y-0.5">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {ev.action}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {ev.category} · {ev.detail}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
