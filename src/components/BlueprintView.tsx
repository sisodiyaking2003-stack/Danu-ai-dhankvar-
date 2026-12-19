import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  CORE_MODULES,
  EXTENDED_BLUEPRINT_GROUPS,
  STATUS_LABELS,
  TOTAL_PLAN_MODULES,
} from '../data/modulesData';
import type { ModuleStatus } from '../types/dhanno';

const STATUS_COLOR: Record<ModuleStatus, string> = {
  active: 'text-emerald-700 dark:text-emerald-400',
  simulated: 'text-sky-700 dark:text-sky-400',
  setup_required: 'text-amber-700 dark:text-amber-400',
  native_android: 'text-[#6250e0] dark:text-[#a89bff]',
};

export const BlueprintView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ModuleStatus | 'all'>('all');

  const counts = useMemo(() => {
    const c = { active: 0, simulated: 0, setup_required: 0, native_android: 0 };
    CORE_MODULES.forEach((m) => {
      c[m.status] += 1;
    });
    return c;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CORE_MODULES.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.part.toLowerCase().includes(q) ||
        String(m.id).includes(q)
      );
    });
  }, [query, statusFilter]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 pb-24 lg:pb-10">
      <div className="mb-5">
        <h1 className="font-display text-2xl font-semibold text-[#141724] dark:text-white">
          190-मॉड्यूल मास्टर योजना और वास्तविक स्थिति
        </h1>
        <p className="mt-1 text-sm text-[#58607a] dark:text-[#9aa3bd]">
          संस्करण 8.0 समेकन · कुल {TOTAL_PLAN_MODULES} क्रमांकित मॉड्यूल में से इस वेब संस्करण में क्या सक्रिय है और किसके लिए Android APK या अतिरिक्त सेवा चाहिए — ईमानदार सूची
        </p>
      </div>

      {/* Honest Summary Metrics */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="text-xs text-[#58607a] dark:text-[#9aa3bd]">सक्रिय (Web Live)</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {counts.active}
          </div>
        </div>
        <div className="rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="text-xs text-[#58607a] dark:text-[#9aa3bd]">पेपर / सिमुलेशन</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-sky-700 dark:text-sky-400">
            {counts.simulated}
          </div>
        </div>
        <div className="rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="text-xs text-[#58607a] dark:text-[#9aa3bd]">Setup Required</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
            {counts.setup_required}
          </div>
        </div>
        <div className="rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="text-xs text-[#58607a] dark:text-[#9aa3bd]">Android APK आवश्यक</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#6250e0] dark:text-[#a89bff]">
            {counts.native_android}
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#737c96]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="मॉड्यूल नंबर या नाम खोजें..."
            className="w-full rounded-xl border border-[#e2e5f0] bg-white py-2 pr-3 pl-9 text-sm text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#121726] dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#eef0f6] p-1 dark:bg-[#161e31]">
          {(
            [
              ['all', 'सभी'],
              ['active', 'सक्रिय'],
              ['simulated', 'सिमुलेशन'],
              ['setup_required', 'Setup बाकी'],
              ['native_android', 'APK'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-medium whitespace-nowrap ${
                statusFilter === val
                  ? 'bg-white text-[#141724] shadow-xs dark:bg-[#273252] dark:text-white'
                  : 'text-[#58607a] dark:text-[#9aa3bd]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Core Modules Table */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e5f0] bg-white dark:border-[#232c45] dark:bg-[#121726]">
        <div className="divide-y divide-[#e2e5f0] dark:divide-[#232c45]">
          {filtered.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#58607a] dark:text-[#9aa3bd]">
              इस खोज से कोई मॉड्यूल नहीं मिला।
            </p>
          ) : (
            filtered.map((m) => (
              <div key={m.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-xs tabular-nums text-[#58607a] dark:text-[#8f98b3]">
                      {String(m.id).padStart(2, '0')}.
                    </span>
                    <span className="text-sm font-semibold text-[#141724] dark:text-white">
                      {m.title}
                    </span>
                    <span className="text-xs text-[#58607a] dark:text-[#8f98b3]">
                      · {m.part}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#454d66] dark:text-[#b4bdd6]">
                    {m.description}
                  </p>
                </div>
                <span className={`shrink-0 text-xs font-medium whitespace-nowrap ${STATUS_COLOR[m.status]}`}>
                  {STATUS_LABELS[m.status]}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Extended 86-190 Groups */}
      <div className="mt-8">
        <h2 className="mb-3 font-display text-lg font-semibold text-[#141724] dark:text-white">
          विस्तारित मॉड्यूल समूह (86–190)
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {EXTENDED_BLUEPRINT_GROUPS.map((g) => (
            <div
              key={g.range}
              className="rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium text-[#58607a] dark:text-[#9aa3bd]">
                  {g.range}
                </span>
                <span className={`text-xs font-medium ${STATUS_COLOR[g.status]}`}>
                  {STATUS_LABELS[g.status]}
                </span>
              </div>
              <h3 className="mt-1.5 font-display text-sm font-semibold text-[#141724] dark:text-white">
                {g.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#454d66] dark:text-[#b4bdd6]">
                {g.summary}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
