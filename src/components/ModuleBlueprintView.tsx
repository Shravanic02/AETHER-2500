import { ArrowLeft, Cpu, Send } from 'lucide-react';
import { MODULE_BLUEPRINTS } from '../data/moduleBlueprints';
import type { ModuleId } from '../types/aether';

interface ModuleBlueprintViewProps {
  moduleId: ModuleId;
  onBack: () => void;
  onLaunchInCore: (prompt: string, scope: ModuleId) => void;
}

export function ModuleBlueprintView({
  moduleId,
  onBack,
  onLaunchInCore,
}: ModuleBlueprintViewProps) {
  const blueprint = MODULE_BLUEPRINTS.find((m) => m.id === moduleId) || MODULE_BLUEPRINTS[0];

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </button>

      <section className="border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0E17] rounded-xl p-6 lg:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 pb-6">
          <div className="space-y-1.5">
            <div className="text-xs font-mono-tabular text-sky-600 dark:text-sky-400">
              {blueprint.stage} · Architecture Specification
            </div>
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {blueprint.name}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              {blueprint.summary}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onLaunchInCore(blueprint.samplePrompt, blueprint.id)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            Run Scoped Session in AETHER Core
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Target Capabilities
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {blueprint.capabilities.map((cap, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono-tabular text-xs text-sky-600 dark:text-sky-400 mt-0.5">
                    0{idx + 1}.
                  </span>
                  <span>{cap}</span>
                </li>
              ))}
            </ul>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Sample Domain Prompt
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 italic">
                "{blueprint.samplePrompt}"
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100">
              <Cpu className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <h2>Documented ML & AI Architecture</h2>
            </div>

            <dl className="divide-y divide-slate-200 dark:divide-slate-800/80 border border-slate-200 dark:border-slate-800/80 rounded-lg">
              <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Problem Definition
                </dt>
                <dd className="sm:col-span-2 text-sm text-slate-800 dark:text-slate-200">
                  {blueprint.mlArchitecture.problemDefinition}
                </dd>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Dataset & Inputs
                </dt>
                <dd className="sm:col-span-2 text-sm text-slate-800 dark:text-slate-200">
                  {blueprint.mlArchitecture.datasetAndInputs}
                </dd>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Model Selection
                </dt>
                <dd className="sm:col-span-2 text-sm text-slate-800 dark:text-slate-200">
                  {blueprint.mlArchitecture.modelApproach}
                </dd>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Evaluation Metrics
                </dt>
                <dd className="sm:col-span-2 text-sm text-slate-800 dark:text-slate-200">
                  {blueprint.mlArchitecture.evaluationMetrics}
                </dd>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Honest Limitations
                </dt>
                <dd className="sm:col-span-2 text-sm text-amber-700 dark:text-amber-300">
                  {blueprint.mlArchitecture.limitations}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}
