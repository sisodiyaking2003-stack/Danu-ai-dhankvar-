import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { AuditEntry, MemoryItem, ProjectGoal } from '../types/dhanno';
import { formatDateTime } from '../utils/storage';

interface MemoryProjectsViewProps {
  memories: MemoryItem[];
  onAddMemory: (item: Omit<MemoryItem, 'id' | 'updatedAt'>) => void;
  onToggleMemory: (id: string) => void;
  onDeleteMemory: (id: string) => void;
  goals: ProjectGoal[];
  onAddGoal: (goal: Omit<ProjectGoal, 'id' | 'updatedAt'>) => void;
  onUpdateGoalProgress: (id: string, progress: number) => void;
  onDeleteGoal: (id: string) => void;
  audit: AuditEntry[];
  onClearAudit: () => void;
}

const CAT_LABELS: Record<MemoryItem['category'], string> = {
  profile: 'प्रोफ़ाइल',
  preference: 'प्राथमिकता',
  project: 'प्रोजेक्ट',
  safety: 'सुरक्षा नियम',
  note: 'नोट',
};

const OUTCOME_LABELS: Record<AuditEntry['outcome'], string> = {
  completed: 'पूर्ण',
  blocked: 'रोका गया',
  stopped: 'Emergency Stop',
  cancelled: 'रद्द',
};

export const MemoryProjectsView: React.FC<MemoryProjectsViewProps> = ({
  memories,
  onAddMemory,
  onToggleMemory,
  onDeleteMemory,
  goals,
  onAddGoal,
  onUpdateGoalProgress,
  onDeleteGoal,
  audit,
  onClearAudit,
}) => {
  const [tab, setTab] = useState<'memory' | 'goals' | 'audit'>('memory');

  const [memKey, setMemKey] = useState('');
  const [memValue, setMemValue] = useState('');
  const [memCat, setMemCat] = useState<MemoryItem['category']>('note');

  const [goalTitle, setGoalTitle] = useState('');
  const [goalDesc, setGoalDesc] = useState('');

  const handleCreateMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memKey.trim() || !memValue.trim()) return;
    onAddMemory({
      key: memKey.trim(),
      value: memValue.trim(),
      category: memCat,
      enabled: true,
    });
    setMemKey('');
    setMemValue('');
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    onAddGoal({
      title: goalTitle.trim(),
      description: goalDesc.trim(),
      progress: 0,
      status: 'active',
    });
    setGoalTitle('');
    setGoalDesc('');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 pb-24 lg:pb-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#141724] dark:text-white">
            मेमोरी, प्रोजेक्ट्स और Audit लॉग
          </h1>
          <p className="mt-1 text-sm text-[#58607a] dark:text-[#9aa3bd]">
            सभी डेटा आपके नियंत्रण में और इस डिवाइस पर स्थानीय रूप से सुरक्षित (Firebase अस्वीकृत)
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#eef0f6] p-1 dark:bg-[#161e31]">
          <button
            type="button"
            onClick={() => setTab('memory')}
            className={`min-h-[36px] rounded-lg px-3 text-xs font-medium whitespace-nowrap ${
              tab === 'memory'
                ? 'bg-white text-[#141724] shadow-xs dark:bg-[#273252] dark:text-white'
                : 'text-[#58607a] dark:text-[#9aa3bd]'
            }`}
          >
            मेमोरी ({memories.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('goals')}
            className={`min-h-[36px] rounded-lg px-3 text-xs font-medium whitespace-nowrap ${
              tab === 'goals'
                ? 'bg-white text-[#141724] shadow-xs dark:bg-[#273252] dark:text-white'
                : 'text-[#58607a] dark:text-[#9aa3bd]'
            }`}
          >
            लक्ष्य ({goals.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('audit')}
            className={`min-h-[36px] rounded-lg px-3 text-xs font-medium whitespace-nowrap ${
              tab === 'audit'
                ? 'bg-white text-[#141724] shadow-xs dark:bg-[#273252] dark:text-white'
                : 'text-[#58607a] dark:text-[#9aa3bd]'
            }`}
          >
            Audit ({audit.length})
          </button>
        </div>
      </div>

      {tab === 'memory' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateMemory}
            className="grid gap-3 rounded-2xl border border-[#e2e5f0] bg-white p-4 sm:grid-cols-[1fr_1.6fr_auto_auto] dark:border-[#232c45] dark:bg-[#121726]"
          >
            <input
              type="text"
              value={memKey}
              onChange={(e) => setMemKey(e.target.value)}
              placeholder="शीर्षक (जैसे: कार्य समय)"
              className="rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
            />
            <input
              type="text"
              value={memValue}
              onChange={(e) => setMemValue(e.target.value)}
              placeholder="क्या याद रखना है?"
              className="rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
            />
            <select
              value={memCat}
              onChange={(e) => setMemCat(e.target.value as MemoryItem['category'])}
              className="rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-xs text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
            >
              {Object.entries(CAT_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-[#6250e0] px-4 text-sm font-medium text-white hover:bg-[#5240cf] dark:bg-[#7c6bf2] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>जोड़ें</span>
            </button>
          </form>

          <div className="divide-y divide-[#e2e5f0] overflow-hidden rounded-2xl border border-[#e2e5f0] bg-white dark:divide-[#232c45] dark:border-[#232c45] dark:bg-[#121726]">
            {memories.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#58607a] dark:text-[#9aa3bd]">
                कोई सहेजी गई मेमोरी नहीं। पासवर्ड या निजी वित्तीय नंबर यहाँ कभी न रखें।
              </p>
            ) : (
              memories.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold text-[#141724] dark:text-white">{m.key}</span>
                      <span className="text-xs text-[#58607a] dark:text-[#9aa3bd]">
                        · {CAT_LABELS[m.category]} · {m.enabled ? 'चैट में सक्रिय' : 'बंद'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-[#394158] dark:text-[#c7cee4]">{m.value}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleMemory(m.id)}
                      className="rounded-lg border border-[#e2e5f0] px-3 py-1.5 text-xs font-medium hover:bg-[#eef0f6] dark:border-[#232c45] dark:hover:bg-[#192034]"
                    >
                      {m.enabled ? 'बंद करें' : 'चालू करें'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMemory(m.id)}
                      title="हटाएँ"
                      className="rounded-lg p-2 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'goals' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateGoal}
            className="grid gap-3 rounded-2xl border border-[#e2e5f0] bg-white p-4 sm:grid-cols-[1fr_1.5fr_auto] dark:border-[#232c45] dark:bg-[#121726]"
          >
            <input
              type="text"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="लक्ष्य या प्रोजेक्ट का नाम"
              className="rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
            />
            <input
              type="text"
              value={goalDesc}
              onChange={(e) => setGoalDesc(e.target.value)}
              placeholder="संक्षिप्त विवरण या अगला कदम"
              className="rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-[#6250e0] px-4 text-sm font-medium text-white hover:bg-[#5240cf] dark:bg-[#7c6bf2] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>लक्ष्य जोड़ें</span>
            </button>
          </form>

          <div className="grid gap-3 md:grid-cols-2">
            {goals.map((g) => (
              <div
                key={g.id}
                className="rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#141724] dark:text-white">
                      {g.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#58607a] dark:text-[#9aa3bd]">
                      {g.description || 'कोई विवरण नहीं'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteGoal(g.id)}
                    className="rounded p-1 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    title="हटाएँ"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-[#58607a] dark:text-[#9aa3bd]">
                      {g.progress >= 100 ? 'पूर्ण' : g.status === 'paused' ? 'विराम' : 'प्रगति पर'}
                    </span>
                    <span className="font-mono tabular-nums font-medium">{g.progress}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={g.progress}
                    onChange={(e) => onUpdateGoalProgress(g.id, Number(e.target.value))}
                    className="w-full accent-[#6250e0] dark:accent-[#8b7cff]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#58607a] dark:text-[#9aa3bd]">
              किस कार्रवाई को किस अनुमति से चलाया गया और परिणाम क्या रहा।
            </p>
            <button
              type="button"
              onClick={onClearAudit}
              className="rounded-lg border border-[#e2e5f0] px-3 py-1.5 text-xs font-medium text-[#58607a] hover:bg-[#eef0f6] dark:border-[#232c45] dark:text-[#c7cee4]"
            >
              लॉग साफ़ करें
            </button>
          </div>
          <div className="divide-y divide-[#e2e5f0] overflow-hidden rounded-2xl border border-[#e2e5f0] bg-white dark:divide-[#232c45] dark:border-[#232c45] dark:bg-[#121726]">
            {audit.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#58607a] dark:text-[#9aa3bd]">
                कोई ऑडिट प्रविष्टि नहीं।
              </p>
            ) : (
              audit.map((a) => (
                <div key={a.id} className="p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-[#141724] dark:text-white">{a.action}</span>
                    <span
                      className={`text-xs font-medium ${
                        a.outcome === 'stopped'
                          ? 'text-red-600 dark:text-red-400'
                          : a.outcome === 'cancelled' || a.outcome === 'blocked'
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {OUTCOME_LABELS[a.outcome]}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#58607a] dark:text-[#9aa3bd] tabular-nums">
                    {formatDateTime(a.timestamp)} · {a.area} · अनुमति: {a.permission}
                  </div>
                  {a.detail && (
                    <p className="mt-1 text-xs text-[#4b536b] dark:text-[#b2bad3]">{a.detail}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
