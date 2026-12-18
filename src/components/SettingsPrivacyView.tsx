import React, { useEffect, useState } from 'react';
import { Check, Download, ShieldCheck, Trash2 } from 'lucide-react';
import { useAether } from '../contexts/AetherContext';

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

export function SettingsPrivacyView() {
  const {
    user,
    profile,
    theme,
    reducedMotion,
    preferredLanguage,
    setTheme,
    setReducedMotion,
    setPreferredLanguage,
    setDisplayName: saveDisplayName,
    updateConsents,
    exportMyData,
    deleteMyData,
    signInWithGoogle,
  } = useAether();

  const [displayName, setDisplayName] = useState(
    profile?.displayName || user?.displayName || '',
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
  }, [profile?.displayName, user?.displayName]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !displayName.trim()) return;
    setSavingProfile(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await saveDisplayName(displayName.trim());
      setFeedback('Profile display name updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update display name.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await exportMyData();
      setFeedback('Your data archive has been exported as JSON.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAll = async () => {
    setDeleting(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await deleteMyData();
      setConfirmDelete(false);
      setFeedback('All persisted account data has been deleted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Deletion failed.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Settings & Privacy Controls
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage appearance, accessibility preferences, AI data consent, and full ownership of your
          persisted records.
        </p>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-sm text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Appearance & Accessibility */}
      <section className="border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] rounded-xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Interface & Accessibility
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="text-sm font-medium text-slate-800 dark:text-slate-200">Color Theme</div>
            <div className="inline-flex p-1 bg-slate-100 dark:bg-[#07090E] rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => void setTheme('dark')}
                className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  theme === 'dark'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Dark Midnight
              </button>
              <button
                type="button"
                onClick={() => void setTheme('light')}
                className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  theme === 'light'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Light Precision
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="settings-language"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Default Response Language
            </label>
            <select
              id="settings-language"
              value={preferredLanguage}
              onChange={(e) => void setPreferredLanguage(e.target.value)}
              className="w-full max-w-xs px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07090E] text-slate-900 dark:text-slate-100"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Reduced Motion
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Disables continuous animations in the AETHER Core orbital visualizer and transitions.
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={reducedMotion}
            onClick={() => void setReducedMotion(!reducedMotion)}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              reducedMotion
                ? 'bg-sky-600 border-sky-600 text-white'
                : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {reducedMotion ? 'Enabled' : 'Disabled'}
          </button>
        </div>
      </section>

      {/* Account & Privacy Vault */}
      <section className="border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Privacy, Consent & Data Ownership
          </h2>
        </div>

        {!user ? (
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
            <p>
              You are currently using AETHER 2500 in guest session mode. No personal records are
              written to Firestore until you sign in with Google.
            </p>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors"
            >
              Sign in with Google
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <form onSubmit={handleSaveName} className="flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1 w-full space-y-1.5">
                <label
                  htmlFor="display-name-input"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Display Name ({user.email})
                </label>
                <input
                  id="display-name-input"
                  type="text"
                  maxLength={120}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07090E] text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile || !displayName.trim()}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white transition-colors whitespace-nowrap"
              >
                {savingProfile ? 'Saving...' : 'Save Name'}
              </button>
            </form>

            <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800/80">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    AI Processing Consent
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Allow submitted prompts to be processed by the server-side Gemini API.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(profile?.dataProcessingConsent)}
                  onClick={() =>
                    void updateConsents({
                      dataProcessingConsent: !profile?.dataProcessingConsent,
                      memoryRetentionConsent: Boolean(profile?.memoryRetentionConsent),
                    })
                  }
                  className={`px-4 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    profile?.dataProcessingConsent
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {profile?.dataProcessingConsent ? 'Allowed' : 'Paused'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Conversation Memory Retention
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Save conversation history privately in your encrypted-at-rest Firestore account.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(profile?.memoryRetentionConsent)}
                  onClick={() =>
                    void updateConsents({
                      dataProcessingConsent: Boolean(profile?.dataProcessingConsent),
                      memoryRetentionConsent: !profile?.memoryRetentionConsent,
                    })
                  }
                  className={`px-4 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    profile?.memoryRetentionConsent
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {profile?.memoryRetentionConsent ? 'Saving History' : 'Session Only'}
                </button>
              </div>
            </div>

            {/* Export & Delete Controls */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExport()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200 transition-colors"
              >
                <Download className="w-4 h-4" />
                {exporting ? 'Exporting...' : 'Export My Data (JSON)'}
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete All Account Data
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                    Permanently erase all threads, logs, and profile?
                  </span>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleDeleteAll()}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-rose-600 hover:bg-rose-500 text-white transition-colors"
                  >
                    {deleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
