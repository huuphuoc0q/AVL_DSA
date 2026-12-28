import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, RotateCw, Shuffle, Undo2, XCircle } from 'lucide-react';
import { TreeCanvas } from '../components/TreeCanvas';
import {
  annotateTree,
  attachNodeAtSlot,
  cloneTree,
  deleteBST,
  findImbalancedNodes,
  getTreeValues,
  insertBSTWithSteps,
  rotateLeft,
  rotateRight,
  validateAnswer,
} from '../core/bst';
import { generateAVLOperationsSequence } from '../core/generators';
import type { DeleteMethod, ErrorNotebookEntry, ExerciseAttempt, InsertionSlot, TreeNode } from '../core/types';

interface AVLOperationsModuleProps {
  onRecordAttempt: (attempt: Omit<ExerciseAttempt, 'id' | 'timestamp'>) => void;
  onRecordError: (entry: Omit<ErrorNotebookEntry, 'id' | 'timestamp' | 'resolved'>) => void;
}

export function AVLOperationsModule({ onRecordAttempt, onRecordError }: AVLOperationsModuleProps) {
  const [scenario, setScenario] = useState(() => generateAVLOperationsSequence());
  const [opIndex, setOpIndex] = useState(0);
  const [phase, setPhase] = useState<'bst' | 'balance' | 'done'>('bst');
  const [tree, setTree] = useState<TreeNode | null>(() => cloneTree(scenario.initialTree));
  const [history, setHistory] = useState<Array<TreeNode | null>>([cloneTree(scenario.initialTree)]);
  const [selectedValue, setSelectedValue] = useState<number | null>(null);
  const [deleteMethod, setDeleteMethod] = useState<DeleteMethod>('successor');
  const [recentNodes, setRecentNodes] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [startTime, setStartTime] = useState(() => Date.now());
  const [mistakes, setMistakes] = useState(0);

  const currentOp = scenario.operations[opIndex];
  const expectedAfterOp = useMemo(() => {
    const baseVals = getTreeValues(tree);
    if (!currentOp) return baseVals;
    if (phase === 'balance') return baseVals;
    if (currentOp.op === 'INSERT') return [...baseVals, currentOp.value];
    return baseVals.filter((v) => v !== currentOp.value);
  }, [tree, currentOp, phase]);

  const imbalancedCount = useMemo(() => findImbalancedNodes(tree).length, [tree]);
  const annotations = useMemo(() => annotateTree(tree), [tree]);

  const newScenario = () => {
    const next = generateAVLOperationsSequence();
    setScenario(next);
    setOpIndex(0);
    setPhase('bst');
    setTree(cloneTree(next.initialTree));
    setHistory([cloneTree(next.initialTree)]);
    setSelectedValue(null);
    setFeedback(null);
    setStartTime(Date.now());
    setMistakes(0);
  };

  const pushTree = (next: TreeNode | null) => {
    setHistory((h) => [...h, cloneTree(tree)]);
    setTree(next);
  };

  const handleInsertSlot = (slot: InsertionSlot) => {
    if (phase !== 'bst' || !currentOp || currentOp.op !== 'INSERT') return;
    const expected = insertBSTWithSteps(tree, currentOp.value);
    if (slot.parentValue === expected.parentValue && slot.side === expected.side) {
      const next = attachNodeAtSlot(tree, slot.parentValue, slot.side, currentOp.value);
      pushTree(next);
      const imb = findImbalancedNodes(next);
      if (imb.length > 0) {
        setPhase('balance');
        setFeedback({
          ok: true,
          text: `Chèn đúng ${currentOp.value}! Phát hiện ${imb.length} node mất cân bằng (${imb.join(', ')}). Hãy tự xoay để khôi phục AVL.`,
        });
      } else {
        setFeedback({ ok: true, text: `Chèn đúng ${currentOp.value}! Cây vẫn cân bằng AVL — chuyển thao tác kế tiếp.` });
        advanceOp();
      }
    } else {
      setMistakes((m) => m + 1);
      setFeedback({
        ok: false,
        text: `Vị trí con ${slot.side === 'left' ? 'trái' : 'phải'} của ${slot.parentValue} chưa đúng cho giá trị ${currentOp.value}.`,
      });
    }
  };

  const handleApplyBSTDelete = () => {
    if (phase !== 'bst' || !currentOp || currentOp.op !== 'DELETE') return;
    const next = deleteBST(tree, currentOp.value, deleteMethod);
    pushTree(next);
    const imb = findImbalancedNodes(next);
    if (imb.length > 0) {
      setPhase('balance');
      setFeedback({
        ok: true,
        text: `Đã xóa ${currentOp.value} theo ${deleteMethod === 'successor' ? 'Successor' : 'Predecessor'}. Có ${imb.length} node mất cân bằng (${imb.join(', ')}). Hãy tự xoay khôi phục AVL!`,
      });
    } else {
      setFeedback({ ok: true, text: `Đã xóa ${currentOp.value}, cây vẫn cân bằng AVL.` });
      advanceOp();
    }
  };

  const handleRotate = (dir: 'L' | 'R') => {
    if (selectedValue === null) {
      setFeedback({ ok: false, text: 'Hãy click chọn một node làm tâm xoay trước.' });
      return;
    }
    const r = dir === 'L' ? rotateLeft(tree, selectedValue) : rotateRight(tree, selectedValue);
    if (!r.changed) {
      setFeedback({ ok: false, text: r.error || 'Không thể xoay.' });
      return;
    }
    pushTree(r.root);
    setRecentNodes(r.involved);
    window.setTimeout(() => setRecentNodes([]), 900);
    setFeedback({ ok: true, text: r.description });
  };

  const advanceOp = () => {
    if (opIndex + 1 >= scenario.operations.length) {
      setPhase('done');
      const dur = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      onRecordAttempt({
        skill: 'avl-operations',
        module: 'avl-operations',
        correct: mistakes === 0,
        score: Math.max(40, 100 - mistakes * 15),
        durationSec: dur,
        hintsUsed: 0,
        seed: scenario.seed,
        summary: `Hoàn thành chuỗi ${scenario.operations.length} thao tác AVL (${mistakes} lần nhầm).`,
      });
    } else {
      setOpIndex((i) => i + 1);
      setPhase('bst');
      setSelectedValue(null);
    }
  };

  const handleConfirmAVL = () => {
    const check = validateAnswer(tree, expectedAfterOp, { requireAVL: true });
    if (check.valid) {
      setFeedback({ ok: true, text: `Đã khôi phục tính chất AVL sau thao tác ${currentOp.op}(${currentOp.value})!` });
      advanceOp();
    } else {
      setMistakes((m) => m + 1);
      setFeedback({ ok: false, text: check.summary });
      onRecordError({
        skill: 'avl-operations',
        module: 'avl-operations',
        title: `AVL Ops · ${currentOp.op}(${currentOp.value})`,
        mistake: check.summary,
        correction: 'Kiểm tra lại BF của từng node trên đường đi về gốc và xoay LL/RR/LR/RL phù hợp.',
        seed: scenario.seed,
      });
    }
  };

  const handleUndo = () => {
    if (history.length <= 1) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setTree(prev);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center gap-2">
          {scenario.operations.map((op, i) => (
            <span
              key={i}
              className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-medium ${
                i < opIndex || phase === 'done'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : i === opIndex
                    ? 'border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-200'
                    : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {op.op}({op.value})
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={newScenario}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          <Shuffle className="h-3.5 w-3.5" />
          Sinh chuỗi mới
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <TreeCanvas
            root={tree}
            selectedValue={selectedValue}
            onSelectNode={(v) => setSelectedValue((p) => (p === v ? null : v))}
            rotationValues={recentNodes}
            targetValues={phase === 'bst' && currentOp?.op === 'DELETE' ? [currentOp.value] : []}
            showSlots={phase === 'bst' && currentOp?.op === 'INSERT'}
            onClickSlot={handleInsertSlot}
            showBF
            showHeight
            showImbalanceColors={phase === 'balance' || phase === 'done'}
            minHeight={460}
            showLegend
          />

          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs ${
                feedback.ok
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                  : 'border-red-500/40 bg-red-500/10 text-red-800 dark:text-red-200'
              }`}
            >
              {feedback.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /> : <XCircle className="h-4 w-4 shrink-0 text-red-500" />}
              <span>{feedback.text}</span>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Mã bài: {scenario.seed}
            </div>
            {phase === 'done' ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  Hoàn thành chuỗi thao tác AVL!
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Cây hiện tại đã hợp lệ AVL sau toàn bộ thao tác chèn và xóa. Số lần thao tác sai: {mistakes}.
                </p>
                <button
                  type="button"
                  onClick={newScenario}
                  className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  Luyện chuỗi mới
                </button>
              </div>
            ) : (
              <>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Thao tác {opIndex + 1}/{scenario.operations.length}:{' '}
                  <span className="font-mono text-amber-600 dark:text-amber-400">
                    {currentOp.op}({currentOp.value})
                  </span>
                </h3>

                {phase === 'bst' ? (
                  currentOp.op === 'INSERT' ? (
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Bước 1: Click trực tiếp vào ô trống <strong>L</strong> hoặc <strong>R</strong> trên cây để chèn node{' '}
                      <strong className="font-mono">{currentOp.value}</strong> theo quy tắc BST. Hệ thống không tự xoay.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        Bước 1: Chọn phương pháp thay thế (nếu node có 2 con) rồi thực hiện xóa BST node{' '}
                        <strong className="font-mono">{currentOp.value}</strong>.
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDeleteMethod('successor')}
                          className={`rounded-lg border py-1.5 text-[11px] font-medium ${
                            deleteMethod === 'successor'
                              ? 'border-blue-500 bg-blue-500/15 text-blue-700 dark:text-blue-300'
                              : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                          }`}
                        >
                          Successor
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteMethod('predecessor')}
                          className={`rounded-lg border py-1.5 text-[11px] font-medium ${
                            deleteMethod === 'predecessor'
                              ? 'border-blue-500 bg-blue-500/15 text-blue-700 dark:text-blue-300'
                              : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                          }`}
                        >
                          Predecessor
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyBSTDelete}
                        className="w-full rounded-lg bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                      >
                        Thực hiện xóa BST({currentOp.value})
                      </button>
                    </div>
                  )
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Bước 2: Còn <strong className="font-mono text-red-500">{imbalancedCount}</strong> node mất cân bằng.
                      Chọn node và tự xoay trái/phải cho đến khi mọi |BF| ≤ 1.
                    </p>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Node đang chọn:{' '}
                      <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                        {selectedValue !== null ? `${selectedValue} (BF ${annotations.get(selectedValue)?.bf ?? 0})` : 'Chưa chọn'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleRotate('L')}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-violet-600 py-2 text-xs font-medium text-white hover:bg-violet-500"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Xoay Trái
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRotate('R')}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-violet-600 py-2 text-xs font-medium text-white hover:bg-violet-500"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        Xoay Phải
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleUndo}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        Undo
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmAVL}
                        className="flex-1 rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        Xác nhận đã cân bằng
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
