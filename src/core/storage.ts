import type {
  ActiveDraft,
  ErrorNotebookEntry,
  ExamResult,
  ExerciseAttempt,
  SavedTree,
  SkillId,
  UserProgress,
} from './types';

const STORAGE_KEY = 'phuoc_ds_lab_v1';

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getDefaultProgress(): UserProgress {
  return {
    attempts: [],
    examResults: [],
    errorNotebook: [],
    savedTrees: [],
    streakDays: 0,
    lastActiveDate: '',
    totalPracticeSec: 0,
    activeDraft: null,
    theme: 'dark',
  };
}

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      ...getDefaultProgress(),
      ...parsed,
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      examResults: Array.isArray(parsed.examResults) ? parsed.examResults : [],
      errorNotebook: Array.isArray(parsed.errorNotebook) ? parsed.errorNotebook : [],
      savedTrees: Array.isArray(parsed.savedTrees) ? parsed.savedTrees : [],
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeNextStreak(prev: UserProgress): { streakDays: number; lastActiveDate: string } {
  const today = todayStr();
  if (prev.lastActiveDate === today) {
    return { streakDays: Math.max(1, prev.streakDays), lastActiveDate: today };
  }
  if (!prev.lastActiveDate) {
    return { streakDays: 1, lastActiveDate: today };
  }
  const prevDate = new Date(prev.lastActiveDate + 'T00:00:00');
  const nowDate = new Date(today + 'T00:00:00');
  const diffDays = Math.round((nowDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) {
    return { streakDays: prev.streakDays + 1, lastActiveDate: today };
  }
  return { streakDays: 1, lastActiveDate: today };
}

export function appendAttempt(prev: UserProgress, attempt: Omit<ExerciseAttempt, 'id' | 'timestamp'>): UserProgress {
  const entry: ExerciseAttempt = {
    ...attempt,
    id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  };
  const streak = computeNextStreak(prev);
  return {
    ...prev,
    attempts: [entry, ...prev.attempts].slice(0, 300),
    totalPracticeSec: prev.totalPracticeSec + Math.max(0, Math.round(attempt.durationSec)),
    ...streak,
  };
}

export function appendErrorEntry(
  prev: UserProgress,
  entry: Omit<ErrorNotebookEntry, 'id' | 'timestamp' | 'resolved'>
): UserProgress {
  const next: ErrorNotebookEntry = {
    ...entry,
    id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    resolved: false,
  };
  return {
    ...prev,
    errorNotebook: [next, ...prev.errorNotebook].slice(0, 100),
  };
}

export function resolveErrorEntry(prev: UserProgress, id: string): UserProgress {
  return {
    ...prev,
    errorNotebook: prev.errorNotebook.map((e) => (e.id === id ? { ...e, resolved: true } : e)),
  };
}

export function appendExamResult(prev: UserProgress, result: Omit<ExamResult, 'id' | 'timestamp'>): UserProgress {
  const entry: ExamResult = {
    ...result,
    id: `exr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  };
  const streak = computeNextStreak(prev);
  return {
    ...prev,
    examResults: [entry, ...prev.examResults].slice(0, 50),
    totalPracticeSec: prev.totalPracticeSec + Math.max(0, Math.round(result.durationSec)),
    ...streak,
  };
}

export function addSavedTree(prev: UserProgress, tree: SavedTree): UserProgress {
  return {
    ...prev,
    savedTrees: [tree, ...prev.savedTrees].slice(0, 30),
  };
}

export function removeSavedTree(prev: UserProgress, id: string): UserProgress {
  return {
    ...prev,
    savedTrees: prev.savedTrees.filter((t) => t.id !== id),
  };
}

export function setActiveDraft(prev: UserProgress, draft: ActiveDraft | null): UserProgress {
  return {
    ...prev,
    activeDraft: draft,
  };
}

export const SKILL_META: Record<SkillId, { label: string; short: string; level: 'FOUNDATION' | 'DEVELOPMENT' | 'ADVANCED' | 'MASTERY'; module: UserProgress['attempts'][number]['module'] }> = {
  'build-nlr': { label: 'Dựng cây từ NLR', short: 'NLR', level: 'FOUNDATION', module: 'traversal' },
  traversal: { label: 'Duyệt cây', short: 'Duyệt', level: 'FOUNDATION', module: 'traversal' },
  'bst-insert': { label: 'Thêm node BST', short: 'Thêm BST', level: 'DEVELOPMENT', module: 'bst-insert' },
  'bst-delete': { label: 'Xóa node BST', short: 'Xóa BST', level: 'DEVELOPMENT', module: 'bst-delete' },
  height: { label: 'Tính chiều cao', short: 'Chiều cao', level: 'DEVELOPMENT', module: 'balance-factor' },
  'balance-factor': { label: 'Tính BF', short: 'BF', level: 'DEVELOPMENT', module: 'balance-factor' },
  'rotate-ll': { label: 'Xoay LL', short: 'LL', level: 'ADVANCED', module: 'avl-rotation' },
  'rotate-rr': { label: 'Xoay RR', short: 'RR', level: 'ADVANCED', module: 'avl-rotation' },
  'rotate-lr': { label: 'Xoay LR', short: 'LR', level: 'ADVANCED', module: 'avl-rotation' },
  'rotate-rl': { label: 'Xoay RL', short: 'RL', level: 'ADVANCED', module: 'avl-rotation' },
  'avl-balance': { label: 'Cân bằng toàn bộ cây', short: 'Cân bằng AVL', level: 'ADVANCED', module: 'avl-challenge' },
  'avl-operations': { label: 'Thêm & xóa trên AVL', short: 'AVL Ops', level: 'MASTERY', module: 'avl-operations' },
};

export function getSkillStats(attempts: ExerciseAttempt[]): Array<{
  skill: SkillId;
  label: string;
  short: string;
  total: number;
  correct: number;
  accuracy: number;
  avgSec: number;
  level: 'FOUNDATION' | 'DEVELOPMENT' | 'ADVANCED' | 'MASTERY';
  module: UserProgress['attempts'][number]['module'];
}> {
  const skills = Object.keys(SKILL_META) as SkillId[];
  return skills.map((skill) => {
    const list = attempts.filter((a) => a.skill === skill);
    const total = list.length;
    const correct = list.filter((a) => a.correct).length;
    const avgSec = total ? Math.round(list.reduce((s, a) => s + a.durationSec, 0) / total) : 0;
    const meta = SKILL_META[skill];
    return {
      skill,
      label: meta.label,
      short: meta.short,
      total,
      correct,
      accuracy: total ? Math.round((correct / total) * 100) : 0,
      avgSec,
      level: meta.level,
      module: meta.module,
    };
  });
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} giây`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m < 60) return s > 0 ? `${m}p ${s}g` : `${m} phút`;
  const h = Math.floor(m / 60);
  return `${h}g ${m % 60}p`;
}
