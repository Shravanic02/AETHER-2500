import React, { useState } from 'react';
import {
  BrainCircuit,
  Compass,
  Globe2,
  HeartPulse,
  Languages,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react';
import { AetherCoreView } from './components/AetherCoreView';
import { DashboardView } from './components/DashboardView';
import { ModuleBlueprintView } from './components/ModuleBlueprintView';
import { SettingsPrivacyView } from './components/SettingsPrivacyView';
import { useAether } from './contexts/AetherContext';
import { MODULE_BLUEPRINTS } from './data/moduleBlueprints';
import type { ModuleId } from './types/aether';

type ActiveRoute =
  | { view: 'dashboard' }
  | { view: 'core' }
  | { view: 'settings' }
  | { view: 'module'; moduleId: ModuleId };

const NAV_ICONS: Record<ModuleId, React.ComponentType<{ className?: string }>> = {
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

export default function App() {
  const { authReady, user, profile, authError, theme, setTheme, signInWithGoogle, signOutUser } =
    useAether();

  const [route, setRoute] = useState<ActiveRoute>({ view: 'dashboard' });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | undefined>(undefined);
  const [pendingScope, setPendingScope] = useState<ModuleId>('core');

  const navigateToCore = (initialPrompt?: string, scope: ModuleId = 'core') => {
    setPendingPrompt(initialPrompt);
    setPendingScope(scope);
    setRoute({ view: 'core' });
    setMobileMenuOpen(false);
  };

  const navigateTo = (next: ActiveRoute) => {
    setRoute(next);
    setMobileMenuOpen(false);
  };

  const breadcrumbLabel =
    route.view === 'dashboard'
      ? 'Central Dashboard'
      : route.view === 'core'
        ? 'AETHER Core Intelligence'
        : route.view === 'settings'
          ? 'Settings & Privacy'
          : MODULE_BLUEPRINTS.find((m) => m.id === route.moduleId)?.name || 'Module';

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between py-5 px-3">
      <div className="space-y-6">
        <div className="px-3">
          <div className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
            AETHER 2500
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Human Empowerment OS
          </div>
        </div>

        <nav aria-label="Primary navigation" className="space-y-1">
          <button
            type="button"
            onClick={() => navigateTo({ view: 'dashboard' })}
            className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              route.view === 'dashboard'
                ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            Dashboard
          </button>

          <button
            type="button"
            onClick={() => navigateToCore(undefined, 'core')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              route.view === 'core'
                ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            AETHER Core
          </button>

          <div className="pt-4 pb-1 px-3 text-xs font-medium text-slate-400 dark:text-slate-500">
            Ecosystem Roadmap
          </div>

          {MODULE_BLUEPRINTS.filter((m) => m.id !== 'core').map((mod) => {
            const Icon = NAV_ICONS[mod.id];
            const isActive = route.view === 'module' && route.moduleId === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => navigateTo({ view: 'module', moduleId: mod.id })}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                  isActive
                    ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{mod.name}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 space-y-1">
        <button
          type="button"
          onClick={() => navigateTo({ view: 'settings' })}
          className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            route.view === 'settings'
              ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" />
          Settings & Privacy
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#07090E] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17]">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#0B0E17] border-r border-slate-200 dark:border-slate-800 h-full overflow-y-auto">
            <div className="flex justify-end p-3">
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0B0E17]/95 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-slate-600 dark:text-slate-400 truncate">
              AETHER 2500 <span className="mx-1.5">/</span>{' '}
              <span className="text-slate-900 dark:text-slate-100">{breadcrumbLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() => void setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {!authReady ? (
              <span className="text-xs text-slate-500 dark:text-slate-400">Checking auth...</span>
            ) : user ? (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline text-xs font-medium text-slate-700 dark:text-slate-300 max-w-[160px] truncate">
                  {profile?.displayName || user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign in
              </button>
            )}
          </div>
        </header>

        {authError && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 p-3 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
            Authentication notice: {authError}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {route.view === 'dashboard' && (
            <DashboardView
              onOpenCore={(prompt, scope) => navigateToCore(prompt, scope)}
              onSelectModule={(moduleId) => navigateTo({ view: 'module', moduleId })}
              onOpenSettings={() => navigateTo({ view: 'settings' })}
            />
          )}

          {route.view === 'core' && (
            <AetherCoreView
              initialPrompt={pendingPrompt}
              initialScope={pendingScope}
              onConsumeInitialPrompt={() => setPendingPrompt(undefined)}
              onOpenSettings={() => navigateTo({ view: 'settings' })}
            />
          )}

          {route.view === 'module' && (
            <ModuleBlueprintView
              moduleId={route.moduleId}
              onBack={() => navigateTo({ view: 'dashboard' })}
              onLaunchInCore={(prompt, scope) => navigateToCore(prompt, scope)}
            />
          )}

          {route.view === 'settings' && <SettingsPrivacyView />}
        </main>
      </div>
    </div>
  );
}
