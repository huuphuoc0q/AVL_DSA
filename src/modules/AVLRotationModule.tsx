import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Undo2,
  XCircle,
} from 'lucide-react';
import { HintPanel } from '../components/HintPanel';
import { TreeCanvas } from '../components/TreeCanvas';
import {
  annotateTree,
  balanceAVLAuto,
  cloneTree,
  getTreeValues,
  rotateLeft,
  rotateLR,
  rotateRight,
  rotateRL,
  validateAnswer,
} from '../core/bst';
import { generateAVLHints, generateRotationChallenge } from '../core/generators';
import type { ErrorNotebookEntry, ExerciseAttempt, ImbalanceCase, SkillId, TreeNode } from '../core/types';

interface AVLRotationModuleProps {
  initialCase?: NonNullable<ImbalanceCase>;
  onRecordAttempt: (attempt: Omit<ExerciseAttempt, 'id' | 'timestamp'>) => void;
  onRecordError: (entry: Omit<ErrorNotebookEntry, 'id' | 'timestamp' | 'resolved'>) => void;
}

const CASES: Array<{ id: NonNullable<ImbalanceCase>; title: string; skill: SkillId }> = [
  { id: 'LL', title: 'LL Rotation Challenge', skill: 'rotate-ll' },
  { id: 'RR', title: 'RR Rotation Challenge', skill: 'rotate-rr' },
  { id: 'LR', title: 'LR Rotation Challenge', skill: 'rotate-lr' },
  { id: 'RL', title: 'RL Rotation Challenge', skill: 'rotate-rl' },
];

export function AVLRotationModule({ initialCase = 'LL', onRecordAttempt, onRecordError }: AVLRotationModuleProps) {
  const [activeCase, setActiveCase] = useState<NonNullable<ImbalanceCase>>(initialCase);
  const [challenge, setChallenge] = useState(() => generateRotationChallenge(initialCase));
  const [history, setHistory] = useState<Array<TreeNode | null>>([cloneTree(challenge.tree)]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [selectedValue, setSelectedValue] = useState<number | null>(null);
  const [guessedCase, setGuessedCase] = useState<ImbalanceCase>(null);
  const [recentNodes, setRecentNodes] = useState<number[]>([]);
  const [hintLevel, setHintLevel] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [allowDoubleBtn, setAllowDoubleBtn] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [startTime, setStartTime] = useState(() => Date.now());
  const [solved, setSolved] = useState(false);

  const currentTree = history[historyIndex];
  const initialValues = useMemo(() => getTreeValues(challenge.tree), [challenge.tree]);
  const annotations = useMemo(() => annotateTree(currentTree), [currentTree]);
  const hints = useMemo(() => generateAVLHints(currentTree), [currentTree]);
  const solution = useMemo(() => balanceAVLAuto(challenge.tree), [challenge.tree]);

  const startNew = (c: NonNullable<ImbalanceCase>) => {
    const next = generateRotationChallenge(c);
    setActiveCase(c);
    setChallenge(next);
    setHistory([cloneTree(next.tree)]);
    setHistoryIndex(0);
    setSelectedValue(null);
    setGuessedCase(null);
    setRecentNodes([]);
    setHintLevel(0);
    setShowSolution(false);
    setMessage(null);
    setLog([]);
    setStartTime(Date.now());
    setSolved(false);
  };

  const applyRotation = (kind: 'L' | 'R' | 'LR' | 'RL') => {
    if (selectedValue === null) {
      setMessage({ ok: false, text: 'Hãy click chọn một node làm tâm xoay trước.' });
      return;
    }
    const r =
      kind === 'L'
        ? rotateLeft(currentTree, selectedValue)
        : kind === 'R'
          ? rotateRight(currentTree, selectedValue)
          : kind === 'LR'
            ? rotateLR(currentTree, selectedValue)
            : rotateRL(currentTree, selectedValue);
    if (!r.changed) {
      setMessage({ ok: false, text: r.error || 'Không thể xoay tại node này.' });
      return;
    }
    setHistory((prev) => [...prev.slice(0, historyIndex + 1), cloneTree(r.root)]);
    setHistoryIndex((i) => i + 1);
    setLog((prev) => [r.description, ...prev]);
    setRecentNodes(r.involved);
    setMessage(null);
    window.setTimeout(() => setRecentNodes([]), 1000);
  };

  const handleCheck = () => {
    const res = validateAnswer(currentTree, initialValues, { requireAVL: true });
    const caseCorrect = guessedCase === activeCase;
    const skill = CASES.find((c) => c.id === activeCase)!.skill;
    const dur = Math.max(1, Math.round((Date.now() - startTime) / 1000));

    if (res.valid && (guessedCase === null || caseCorrect)) {
      setSolved(true);
      setMessage({
        ok: true,
        text: caseCorrect
          ? `Chính xác! Bạn nhận diện đúng dạng ${activeCase} và cân bằng thành công cây AVL.`
          : 'Cây đã cân bằng AVL hợp lệ! Bạn có thể chọn thêm loại mất cân bằng ở bước phân tích.',
      });
      onRecordAttempt({
        skill,
        module: 'avl-rotation',
        correct: true,
        score: Math.max(60, 100 - hintLevel * 10),
        durationSec: dur,
        hintsUsed: hintLevel,
        rotations: log.length,
        seed: challenge.seed,
        summary: `Hoàn thành bài xoay ${activeCase} (${challenge.seed}).`,
      });
    } else {
      const reason = !res.valid
        ? res.summary
        : `Bạn chọn dạng ${guessedCase}, nhưng dạng mất cân bằng ban đầu là ${activeCase}.`;
      setMessage({ ok: false, text: reason });
      onRecordError({
        skill,
        module: 'avl-rotation',
        title: `AVL Rotation · ${activeCase}`,
        mistake: reason,
        correction: solution.steps.map((s) => `${s.type}(${s.pivot})`).join(' → '),
        seed: challenge.seed,
      });
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) setHistoryIndex((i) => Math.min(history.length - 1, i + 1));
        else setHistoryIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'l' || e.key === 'L') applyRotation('L');
      else if (e.key === 'r' || e.key === 'R') applyRotation('R');
      else if (e.key === 'Escape') setSelectedValue(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap gap-1.5">
          {CASES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => startNew(c.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeCase === c.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {c.id} Challenge
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <input
            type="checkbox"
            checked={allowDoubleBtn}
            onChange={(e) => setAllowDoubleBtn(e.target.checked)}
            className="accent-violet-600"
          />
          <span>Hiện nút gộp LR / RL</span>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <TreeCanvas
            root={currentTree}
            selectedValue={selectedValue}
            onSelectNode={(v) => setSelectedValue((prev) => (prev === v ? null : v))}
            rotationValues={recentNodes}
            validValues={solved ? initialValues : []}
            showBF
            showHeight
            showImbalanceColors
            minHeight={440}
            showLegend
          />

          {message && (
            <div
              className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs ${
                message.ok
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                  : 'border-red-500/40 bg-red-500/10 text-red-800 dark:text-red-200'
              }`}
            >
              {message.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /> : <XCircle className="h-4 w-4 shrink-0 text-red-500" />}
              <span>{message.text}</span>
            </div>
          )}

          {showSolution && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="mb-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                Lời giải tham khảo ({activeCase} tại node {challenge.pivotValue})
              </div>
              <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {solution.steps.map((s, idx) => (
                  <li key={idx}>
                    <span className="mr-1.5 font-mono font-semibold text-violet-600 dark:text-violet-400">{idx + 1}.</span>
                    {s.description}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Mã bài: {challenge.seed}</div>
              <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                1. Nhận diện dạng mất cân bằng
              </h3>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {(['LL', 'RR', 'LR', 'RL'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setGuessedCase(k)}
                    className={`rounded-lg border py-1.5 font-mono text-xs font-semibold transition-colors ${
                      guessedCase === k
                        ? 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-white">2. Chọn tâm xoay &amp; thực hiện</span>
                <span className="font-mono text-amber-600 dark:text-amber-400">
                  {selectedValue !== null
                    ? `Node ${selectedValue} (BF ${annotations.get(selectedValue)?.bf ?? 0})`
                    : 'Chưa chọn'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => applyRotation('L')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium text-white hover:bg-violet-500"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Rotate Left
                </button>
                <button
                  type="button"
                  onClick={() => applyRotation('R')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium text-white hover:bg-violet-500"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Rotate Right
                </button>
                {allowDoubleBtn && (
                  <>
                    <button
                      type="button"
                      onClick={() => applyRotation('LR')}
                      className="rounded-lg border border-violet-500/40 bg-violet-500/10 py-1.5 text-xs font-medium text-violet-700 dark:text-violet-300"
                    >
                      Rotate LR
                    </button>
                    <button
                      type="button"
                      onClick={() => applyRotation('RL')}
                      className="rounded-lg border border-violet-500/40 bg-violet-500/10 py-1.5 text-xs font-medium text-violet-700 dark:text-violet-300"
                    >
                      Rotate RL
                    </button>
                  </>
                )}
              </div>

              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                Ưu tiên dùng Rotate Left và Rotate Right để tự thực hiện đầy đủ 2 bước khi gặp LR / RL.
              </p>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={historyIndex <= 0}
                  onClick={() => setHistoryIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-xs text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Undo
                </button>
                <button
                  type="button"
                  disabled={historyIndex >= history.length - 1}
                  onClick={() => setHistoryIndex((i) => Math.min(history.length - 1, i + 1))}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-xs text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                  Redo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHistory([cloneTree(challenge.tree)]);
                    setHistoryIndex(0);
                    setLog([]);
                    setMessage(null);
                  }}
                  title="Reset"
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={handleCheck}
                className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Check Answer
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShowSolution((v) => !v)}
                  className="rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {showSolution ? 'Ẩn đáp án' : 'Show Solution'}
                </button>
                <button
                  type="button"
                  onClick={() => startNew(activeCase)}
                  className="rounded-lg bg-slate-900 py-1.5 text-xs font-medium text-white hover:bg-slate-700 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Next Challenge
                </button>
              </div>
            </div>
          </div>

          <HintPanel
            hints={hints}
            unlockedLevel={hintLevel}
            onUnlockNext={() => setHintLevel((l) => Math.min(4, l + 1))}
          />

          {log.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/70">
              <div className="mb-1.5 font-semibold text-slate-900 dark:text-slate-100">Các bước đã xoay</div>
              <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                {log.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
