import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  History,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Shuffle,
  Undo2,
  XCircle,
} from 'lucide-react';
import { HintPanel } from '../components/HintPanel';
import { TreeCanvas } from '../components/TreeCanvas';
import {
  annotateTree,
  balanceAVLAuto,
  cloneTree,
  countNodes,
  findNode,
  getTreeValues,
  rotateLeft,
  rotateLR,
  rotateRight,
  rotateRL,
  validateAnswer,
} from '../core/bst';
import { generateAVLHints, generateUnbalancedBST, randomSeedString } from '../core/generators';
import { formatDuration } from '../core/storage';
import type {
  Difficulty,
  ErrorNotebookEntry,
  ExerciseAttempt,
  RotationStep,
  TreeNode,
  ValidationResult,
} from '../core/types';

interface AVLChallengeModuleProps {
  initialSeed?: string;
  onRecordAttempt: (attempt: Omit<ExerciseAttempt, 'id' | 'timestamp'>) => void;
  onRecordError: (entry: Omit<ErrorNotebookEntry, 'id' | 'timestamp' | 'resolved'>) => void;
  onUpdateDraft: (label: string, seed: string) => void;
}

const DIFF_INFO: Record<Difficulty, { label: string; range: string; desc: string }> = {
  easy: { label: 'Easy', range: '5–7 node', desc: 'Một vùng mất cân bằng đơn giản' },
  medium: { label: 'Medium', range: '8–12 node', desc: 'Có thể cần phép xoay kép LR/RL' },
  hard: { label: 'Hard', range: '13–18 node', desc: 'Nhiều node mất cân bằng' },
  expert: { label: 'Expert', range: '19–30 node', desc: 'Đa vùng mất cân bằng, nhiều bước xử lý' },
};

export function AVLChallengeModule({
  initialSeed,
  onRecordAttempt,
  onRecordError,
  onUpdateDraft,
}: AVLChallengeModuleProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [seedInput, setSeedInput] = useState(initialSeed || '');
  const [challenge, setChallenge] = useState(() =>
    generateUnbalancedBST('medium', initialSeed || randomSeedString('AVL-M'))
  );

  const [history, setHistory] = useState<Array<TreeNode | null>>([cloneTree(challenge.tree)]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [actionLog, setActionLog] = useState<string[]>([]);
  const [selectedValue, setSelectedValue] = useState<number | null>(null);
  const [recentRotationNodes, setRecentRotationNodes] = useState<number[]>([]);

  const [leftRotations, setLeftRotations] = useState(0);
  const [rightRotations, setRightRotations] = useState(0);
  const [undoCount, setUndoCount] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);

  // Test-mode visibility toggles (default OFF in test mode so solutions are not revealed)
  const [examBlindMode, setExamBlindMode] = useState(false);
  const [showBF, setShowBF] = useState(true);
  const [showHeight, setShowHeight] = useState(false);
  const [showWarnings, setShowWarnings] = useState(true);
  const [showHintPanel, setShowHintPanel] = useState(true);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [solved, setSolved] = useState(false);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [showReference, setShowReference] = useState(false);
  const [copiedSeed, setCopiedSeed] = useState(false);

  const currentTree = history[historyIndex];
  const initialValues = useMemo(() => getTreeValues(challenge.tree), [challenge.tree]);
  const annotations = useMemo(() => annotateTree(currentTree), [currentTree]);
  const selectedInfo = selectedValue !== null ? annotations.get(selectedValue) : undefined;
  const selectedNodeObj = selectedValue !== null ? findNode(currentTree, selectedValue) : null;
  const hints = useMemo(() => generateAVLHints(currentTree), [currentTree]);
  const referenceSolution = useMemo(() => balanceAVLAuto(challenge.tree), [challenge.tree]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    onUpdateDraft(`AVL Challenge · ${DIFF_INFO[difficulty].label}`, challenge.seed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenge.seed, difficulty]);

  useEffect(() => {
    if (solved) return;
    timerRef.current = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [solved, challenge.seed]);

  const loadNewChallenge = useCallback((diff: Difficulty, customSeed?: string) => {
    const nextSeed = customSeed?.trim() || randomSeedString(`AVL-${diff.toUpperCase().slice(0, 1)}`);
    const next = generateUnbalancedBST(diff, nextSeed);
    setDifficulty(diff);
    setChallenge(next);
    setSeedInput(next.seed);
    setHistory([cloneTree(next.tree)]);
    setHistoryIndex(0);
    setActionLog([]);
    setSelectedValue(null);
    setRecentRotationNodes([]);
    setLeftRotations(0);
    setRightRotations(0);
    setUndoCount(0);
    setHintLevel(0);
    setElapsedSec(0);
    setSolved(false);
    setValidation(null);
    setFeedbackError(null);
    setShowReference(false);
  }, []);

  const pushState = useCallback(
    (nextTree: TreeNode | null, logMsg: string, involved: number[]) => {
      setHistory((prev) => [...prev.slice(0, historyIndex + 1), cloneTree(nextTree)]);
      setHistoryIndex((idx) => idx + 1);
      setActionLog((prev) => [logMsg, ...prev]);
      setRecentRotationNodes(involved);
      setFeedbackError(null);
      setValidation(null);
      window.setTimeout(() => setRecentRotationNodes([]), 1200);
    },
    [historyIndex]
  );

  const handleRotate = useCallback(
    (kind: 'L' | 'R' | 'LR' | 'RL') => {
      if (selectedValue === null) {
        setFeedbackError('Hãy click chọn một node trên cây trước khi thực hiện phép xoay.');
        return;
      }
      const res =
        kind === 'L'
          ? rotateLeft(currentTree, selectedValue)
          : kind === 'R'
            ? rotateRight(currentTree, selectedValue)
            : kind === 'LR'
              ? rotateLR(currentTree, selectedValue)
              : rotateRL(currentTree, selectedValue);

      if (!res.changed) {
        setFeedbackError(res.error || 'Không thể thực hiện phép xoay này.');
        return;
      }

      if (kind === 'L') setLeftRotations((c) => c + 1);
      else if (kind === 'R') setRightRotations((c) => c + 1);
      else {
        setLeftRotations((c) => c + 1);
        setRightRotations((c) => c + 1);
      }

      pushState(res.root, res.description, res.involved);
    },
    [currentTree, selectedValue, pushState]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    setHistoryIndex((i) => i - 1);
    setUndoCount((c) => c + 1);
    setValidation(null);
    setFeedbackError(null);
  }, [historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    setHistoryIndex((i) => i + 1);
    setValidation(null);
    setFeedbackError(null);
  }, [historyIndex, history.length]);

  const handleReset = () => {
    setHistory([cloneTree(challenge.tree)]);
    setHistoryIndex(0);
    setActionLog([]);
    setSelectedValue(null);
    setLeftRotations(0);
    setRightRotations(0);
    setValidation(null);
    setFeedbackError(null);
    setSolved(false);
  };

  const handleCheck = useCallback(() => {
    const res = validateAnswer(currentTree, initialValues, { requireAVL: true });
    setValidation(res);
    if (res.valid) {
      if (!solved) {
        setSolved(true);
        const totalRot = leftRotations + rightRotations;
        onRecordAttempt({
          skill: 'avl-balance',
          module: 'avl-challenge',
          correct: true,
          score: Math.max(50, 100 - hintLevel * 12),
          durationSec: elapsedSec,
          hintsUsed: hintLevel,
          rotations: totalRot,
          undoCount,
          seed: challenge.seed,
          difficulty,
          summary: `Cân bằng thành công đề ${challenge.seed} (${challenge.nodeCount} node) với ${totalRot} phép xoay.`,
        });
      }
    } else {
      onRecordError({
        skill: 'avl-balance',
        module: 'avl-challenge',
        title: `AVL Challenge · ${challenge.seed}`,
        mistake: res.summary,
        correction: `Cần đưa mọi node về |BF| ≤ 1. Gợi ý tham khảo: ${referenceSolution.steps
          .slice(0, 3)
          .map((s: RotationStep) => `${s.type}(${s.pivot})`)
          .join(' → ')}`,
        seed: challenge.seed,
      });
    }
  }, [
    currentTree,
    initialValues,
    solved,
    leftRotations,
    rightRotations,
    hintLevel,
    elapsedSec,
    undoCount,
    challenge.seed,
    challenge.nodeCount,
    difficulty,
    onRecordAttempt,
    onRecordError,
    referenceSolution.steps,
  ]);

  // Keyboard shortcuts (ignored when typing inside inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (e.key === 'l' || e.key === 'L') {
        handleRotate('L');
      } else if (e.key === 'r' || e.key === 'R') {
        handleRotate('R');
      } else if (e.key === 'Enter') {
        handleCheck();
      } else if (e.key === 'Escape') {
        setSelectedValue(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRotate, handleUndo, handleRedo, handleCheck]);

  const copySeed = () => {
    navigator.clipboard?.writeText(challenge.seed).catch(() => {});
    setCopiedSeed(true);
    window.setTimeout(() => setCopiedSeed(false), 1500);
  };

  const toggleBlindMode = () => {
    const next = !examBlindMode;
    setExamBlindMode(next);
    if (next) {
      setShowBF(false);
      setShowHeight(false);
      setShowWarnings(false);
      setShowHintPanel(false);
    } else {
      setShowBF(true);
      setShowWarnings(true);
      setShowHintPanel(true);
    }
  };

  const balancedValues = useMemo(() => {
    if (!solved) return [];
    return getTreeValues(currentTree);
  }, [solved, currentTree]);

  return (
    <div className="space-y-4">
      {/* Top difficulty & seed toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['easy', 'medium', 'hard', 'expert'] as Difficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => loadNewChallenge(d)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                difficulty === d
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {DIFF_INFO[d].label} ({DIFF_INFO[d].range})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 dark:border-slate-700 dark:bg-slate-800/80">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Seed:</span>
            <input
              type="text"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              placeholder={challenge.seed}
              className="w-28 bg-transparent font-mono text-xs text-slate-900 outline-none dark:text-slate-100"
            />
            <button
              type="button"
              onClick={copySeed}
              title="Sao chép seed"
              className="rounded p-1 text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => loadNewChallenge(difficulty, seedInput)}
              className="rounded bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
            >
              Tải
            </button>
          </div>
          {copiedSeed && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400">Đã sao chép</span>
          )}
          <button
            type="button"
            onClick={() => loadNewChallenge(difficulty)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-700 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Sinh đề mới
          </button>
        </div>
      </div>

      {/* 3-pane AVL Lab layout */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[260px_1fr_300px]">
        {/* Left pane: Problem metadata & visibility controls */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              <span>{challenge.seed}</span>
              <span className="mx-1.5">·</span>
              <span>{DIFF_INFO[difficulty].label}</span>
            </div>
            <h2 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
              Cân bằng cây BST thành AVL
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Phân tích chiều cao và hệ số cân bằng BF, sau đó tự chọn node và thực hiện các phép xoay để mọi node đều có |BF| ≤ 1.
            </p>

            <dl className="mt-4 space-y-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Số node</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {countNodes(currentTree)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Thời gian</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatDuration(elapsedSec)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Phép xoay L / R</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {leftRotations}L · {rightRotations}R
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Hoàn tác</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {undoCount}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">Hiển thị hỗ trợ</span>
              <button
                type="button"
                onClick={toggleBlindMode}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                  examBlindMode
                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {examBlindMode ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                {examBlindMode ? 'Chế độ thi' : 'Tự luyện'}
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <label className="flex cursor-pointer items-center justify-between text-slate-700 dark:text-slate-300">
                <span>Hiện Balance Factor (BF)</span>
                <input type="checkbox" checked={showBF} onChange={(e) => setShowBF(e.target.checked)} className="accent-blue-600" />
              </label>
              <label className="flex cursor-pointer items-center justify-between text-slate-700 dark:text-slate-300">
                <span>Hiện chiều cao (h)</span>
                <input type="checkbox" checked={showHeight} onChange={(e) => setShowHeight(e.target.checked)} className="accent-blue-600" />
              </label>
              <label className="flex cursor-pointer items-center justify-between text-slate-700 dark:text-slate-300">
                <span>Cảnh báo node mất cân bằng</span>
                <input type="checkbox" checked={showWarnings} onChange={(e) => setShowWarnings(e.target.checked)} className="accent-blue-600" />
              </label>
              <label className="flex cursor-pointer items-center justify-between text-slate-700 dark:text-slate-300">
                <span>Hiện bảng gợi ý</span>
                <input type="checkbox" checked={showHintPanel} onChange={(e) => setShowHintPanel(e.target.checked)} className="accent-blue-600" />
              </label>
            </div>
          </div>

          {showHintPanel && (
            <HintPanel
              hints={hints}
              unlockedLevel={hintLevel}
              onUnlockNext={() => setHintLevel((l) => Math.min(4, l + 1))}
            />
          )}
        </div>

        {/* Center pane: Interactive Tree Canvas */}
        <div className="flex flex-col gap-3">
          <TreeCanvas
            root={currentTree}
            selectedValue={selectedValue}
            onSelectNode={(v) => {
              setSelectedValue((prev) => (prev === v ? null : v));
              setFeedbackError(null);
            }}
            rotationValues={recentRotationNodes}
            validValues={balancedValues}
            showBF={showBF}
            showHeight={showHeight}
            showImbalanceColors={showWarnings}
            minHeight={500}
            showLegend
            className="flex-1"
          />

          {feedbackError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{feedbackError}</span>
            </div>
          )}

          {validation && (
            <div
              className={`rounded-xl border p-4 text-xs ${
                validation.valid
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                  : 'border-red-500/40 bg-red-500/10 text-red-800 dark:text-red-200'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                {validation.valid ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
                <span>{validation.valid ? 'Hoàn thành! Cây đã đạt chuẩn AVL.' : 'Cây chưa đạt chuẩn AVL'}</span>
              </div>
              <p className="mt-1.5 leading-relaxed">{validation.summary}</p>

              {validation.valid && (
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-emerald-500/20 pt-3 sm:grid-cols-4">
                  <div>
                    <div className="text-[11px] opacity-75">Tổng phép xoay</div>
                    <div className="font-mono text-sm font-semibold tabular-nums">{leftRotations + rightRotations}</div>
                  </div>
                  <div>
                    <div className="text-[11px] opacity-75">Thời gian</div>
                    <div className="font-mono text-sm font-semibold tabular-nums">{formatDuration(elapsedSec)}</div>
                  </div>
                  <div>
                    <div className="text-[11px] opacity-75">Gợi ý / Hoàn tác</div>
                    <div className="font-mono text-sm font-semibold tabular-nums">
                      {hintLevel} / {undoCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] opacity-75">Tham khảo</div>
                    <div className="font-mono text-sm font-semibold tabular-nums">
                      {referenceSolution.steps.length} bước
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowReference((v) => !v)}
                  className="rounded-lg border border-current/25 px-3 py-1.5 font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                >
                  {showReference ? 'Ẩn lời giải tham khảo' : 'Xem một phương án tham khảo'}
                </button>
                {validation.valid && (
                  <button
                    type="button"
                    onClick={() => loadNewChallenge(difficulty)}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-500"
                  >
                    Thử đề tiếp theo
                  </button>
                )}
              </div>
            </div>
          )}

          {showReference && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Phương án tham khảo ({referenceSolution.steps.length} phép xoay đơn)
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Phương án hợp lệ, không khẳng định là số phép xoay tối thiểu tuyệt đối.
                </span>
              </div>
              <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {referenceSolution.steps.map((st, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-mono font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                      {idx + 1}.
                    </span>
                    <span>{st.description}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Right pane: Selected Node Inspector, Rotation Controls & History */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Node đang chọn</h3>
            {selectedInfo && selectedNodeObj ? (
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Giá trị</dt>
                  <dd className="font-mono text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                    {selectedInfo.value}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Con trái</dt>
                  <dd className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {selectedNodeObj.left?.value ?? 'NULL'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Con phải</dt>
                  <dd className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {selectedNodeObj.right?.value ?? 'NULL'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Chiều cao h</dt>
                  <dd className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {examBlindMode && !showHeight ? 'Ẩn' : selectedInfo.height}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Balance Factor</dt>
                  <dd
                    className={`font-mono font-semibold tabular-nums ${
                      examBlindMode && !showBF
                        ? 'text-slate-400'
                        : selectedInfo.imbalanced
                          ? 'text-red-500'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {examBlindMode && !showBF
                      ? 'Ẩn'
                      : `${selectedInfo.bf > 0 ? `+${selectedInfo.bf}` : selectedInfo.bf}`}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Click vào một node trên cây để xem thông tin và chọn tâm xoay.
              </p>
            )}
          </div>

          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Công cụ xoay cây</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleRotate('L')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-violet-500 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Xoay Trái (L)
              </button>
              <button
                type="button"
                onClick={() => handleRotate('R')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-violet-500 whitespace-nowrap"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Xoay Phải (R)
              </button>
              <button
                type="button"
                onClick={() => handleRotate('LR')}
                className="rounded-lg border border-violet-500/40 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-700 transition-colors hover:bg-violet-500/20 dark:text-violet-300"
              >
                Xoay kép LR
              </button>
              <button
                type="button"
                onClick={() => handleRotate('RL')}
                className="rounded-lg border border-violet-500/40 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-700 transition-colors hover:bg-violet-500/20 dark:text-violet-300"
              >
                Xoay kép RL
              </button>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={historyIndex <= 0}
                onClick={handleUndo}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Undo
              </button>
              <button
                type="button"
                disabled={historyIndex >= history.length - 1}
                onClick={handleRedo}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Redo2 className="h-3.5 w-3.5" />
                Redo
              </button>
              <button
                type="button"
                onClick={handleReset}
                title="Đặt lại cây ban đầu"
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleCheck}
              className="mt-1 w-full rounded-lg bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
            >
              Kiểm tra kết quả (Enter)
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <History className="h-3.5 w-3.5 text-slate-400" />
              <span>Lịch sử thao tác ({actionLog.length})</span>
            </div>
            {actionLog.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">Chưa có phép xoay nào được thực hiện.</p>
            ) : (
              <ul className="max-h-48 space-y-1.5 overflow-y-auto text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                {actionLog.map((msg, i) => (
                  <li key={i} className="border-b border-slate-100 pb-1.5 last:border-none dark:border-slate-800">
                    {msg}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
