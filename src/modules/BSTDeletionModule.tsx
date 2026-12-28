import { useMemo, useState } from 'react';
import { CheckCircle2, Shuffle, XCircle } from 'lucide-react';
import { TreeCanvas } from '../components/TreeCanvas';
import {
  cloneTree,
  deleteBST,
  deleteBSTWithSteps,
  findMaxNode,
  findMinNode,
  findNode,
} from '../core/bst';
import { type DeletionScenario, generateDeletionChallenge } from '../core/generators';
import type { DeleteMethod, ErrorNotebookEntry, ExerciseAttempt, TreeNode } from '../core/types';

interface BSTDeletionModuleProps {
  onRecordAttempt: (attempt: Omit<ExerciseAttempt, 'id' | 'timestamp'>) => void;
  onRecordError: (entry: Omit<ErrorNotebookEntry, 'id' | 'timestamp' | 'resolved'>) => void;
}

const CATEGORIES: Array<{ id: DeletionScenario['category']; label: string }> = [
  { id: 'leaf', label: 'Node lá' },
  { id: 'one-child', label: '1 cây con' },
  { id: 'two-children', label: '2 cây con' },
  { id: 'root', label: 'Node gốc' },
  { id: 'large-two-children', label: '2 cây con lớn' },
  { id: 'consecutive', label: 'Xóa liên tiếp' },
  { id: 'not-found', label: 'Không tồn tại' },
];

export function BSTDeletionModule({ onRecordAttempt, onRecordError }: BSTDeletionModuleProps) {
  const [category, setCategory] = useState<DeletionScenario['category']>('two-children');
  const [scenario, setScenario] = useState(() => generateDeletionChallenge('two-children'));
  const [currTree, setCurrTree] = useState<TreeNode | null>(() => cloneTree(scenario.tree));
  const [idx, setIdx] = useState(0);
  const [method, setMethod] = useState<DeleteMethod>('successor');
  const [pickedReplacement, setPickedReplacement] = useState<number | null>(null);
  const [caseGuess, setCaseGuess] = useState<'leaf' | 'one-child' | 'two-children' | 'not-found' | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [done, setDone] = useState(false);
  const [startTime, setStartTime] = useState(() => Date.now());

  const targetVal = scenario.targets[idx];
  const targetNode = useMemo(
    () => (targetVal !== undefined ? findNode(currTree, targetVal) : null),
    [currTree, targetVal]
  );

  const validReplacements = useMemo(() => {
    if (!targetNode || !targetNode.left || !targetNode.right) return null;
    return {
      successor: findMinNode(targetNode.right)?.value ?? null,
      predecessor: findMaxNode(targetNode.left)?.value ?? null,
    };
  }, [targetNode]);

  const actualCase: 'leaf' | 'one-child' | 'two-children' | 'not-found' = !targetNode
    ? 'not-found'
    : !targetNode.left && !targetNode.right
      ? 'leaf'
      : !targetNode.left || !targetNode.right
        ? 'one-child'
        : 'two-children';

  const loadScenario = (cat: DeletionScenario['category']) => {
    const next = generateDeletionChallenge(cat);
    setCategory(cat);
    setScenario(next);
    setCurrTree(cloneTree(next.tree));
    setIdx(0);
    setPickedReplacement(null);
    setCaseGuess(null);
    setFeedback(null);
    setDone(false);
    setStartTime(Date.now());
  };

  const handleConfirmDelete = () => {
    if (done || targetVal === undefined) return;
    const dur = Math.max(1, Math.round((Date.now() - startTime) / 1000));

    if (caseGuess !== actualCase) {
      setFeedback({
        ok: false,
        text: `Phân loại trường hợp chưa chính xác. Hãy kiểm tra lại xem node ${targetVal} có tồn tại và có bao nhiêu cây con.`,
      });
      onRecordError({
        skill: 'bst-delete',
        module: 'bst-delete',
        title: `BST Delete · ${targetVal}`,
        mistake: `Chọn trường hợp ${caseGuess || 'chưa chọn'}`,
        correction: `Node ${targetVal} thuộc trường hợp: ${actualCase}.`,
        seed: scenario.seed,
      });
      return;
    }

    if (actualCase === 'two-children' && validReplacements) {
      const expectedPick = method === 'successor' ? validReplacements.successor : validReplacements.predecessor;
      // Accept either successor or predecessor if student chose the exact node matching their method!
      const matchesOther =
        pickedReplacement === validReplacements.successor ||
        pickedReplacement === validReplacements.predecessor;

      if (!matchesOther || pickedReplacement === null) {
        setFeedback({
          ok: false,
          text: `Chưa đúng node thay thế! Bạn có thể chọn Inorder Successor (nhỏ nhất cây con phải) hoặc Inorder Predecessor (lớn nhất cây con trái).`,
        });
        onRecordError({
          skill: 'bst-delete',
          module: 'bst-delete',
          title: `BST Delete (2 con) · ${targetVal}`,
          mistake: `Chọn node thay thế ${pickedReplacement ?? 'chưa chọn'}`,
          correction: `Hợp lệ: Successor = ${validReplacements.successor} hoặc Predecessor = ${validReplacements.predecessor}.`,
          seed: scenario.seed,
        });
        return;
      }

      const usedMethod: DeleteMethod =
        pickedReplacement === validReplacements.successor ? 'successor' : 'predecessor';
      const trace = deleteBSTWithSteps(currTree, targetVal, usedMethod);
      setCurrTree(trace.root);
      setFeedback({
        ok: true,
        text:
          pickedReplacement === expectedPick
            ? `Chính xác! ${trace.message}`
            : `Hợp lệ! Bạn đã dùng ${usedMethod === 'successor' ? 'Inorder Successor' : 'Inorder Predecessor'} (${pickedReplacement}). ${trace.message}`,
      });
    } else {
      const next = deleteBST(currTree, targetVal, method);
      const trace = deleteBSTWithSteps(currTree, targetVal, method);
      setCurrTree(next);
      setFeedback({ ok: true, text: `Chính xác! ${trace.message}` });
    }

    setPickedReplacement(null);
    setCaseGuess(null);

    if (idx + 1 >= scenario.targets.length) {
      setDone(true);
      onRecordAttempt({
        skill: 'bst-delete',
        module: 'bst-delete',
        correct: true,
        score: 100,
        durationSec: dur,
        hintsUsed: 0,
        seed: scenario.seed,
        summary: `Xóa node BST [${scenario.targets.join(', ')}] (${category}).`,
      });
    } else {
      setIdx((i) => i + 1);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => loadScenario(c.id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                category === c.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => loadScenario(category)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          <Shuffle className="h-3.5 w-3.5" />
          Sinh đề mới
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <TreeCanvas
            root={currTree}
            targetValues={!done && targetNode ? [targetVal] : []}
            selectedValue={pickedReplacement}
            onSelectNode={(v) => {
              if (actualCase === 'two-children' && !done) {
                setPickedReplacement(v);
              }
            }}
            minHeight={450}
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
              Cần xóa: {scenario.targets.join(' → ')} · Không tự cân bằng AVL
            </div>
            {done ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  Đã hoàn thành xóa BST!
                </h3>
                <button
                  type="button"
                  onClick={() => loadScenario(category)}
                  className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  Luyện đề khác
                </button>
              </div>
            ) : (
              <>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Xóa node: <span className="font-mono text-violet-600 dark:text-violet-400">{targetVal}</span>
                </h3>
                <div>
                  <div className="mb-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                    1. Xác định trường hợp xóa
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    {[
                      { id: 'leaf', label: 'Node lá' },
                      { id: 'one-child', label: 'Có 1 cây con' },
                      { id: 'two-children', label: 'Có 2 cây con' },
                      { id: 'not-found', label: 'Không tồn tại' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCaseGuess(opt.id as typeof actualCase)}
                        className={`rounded-lg border py-1.5 font-medium ${
                          caseGuess === opt.id
                            ? 'border-blue-500 bg-blue-500/15 text-blue-700 dark:text-blue-300'
                            : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {caseGuess === 'two-children' && (
                  <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      2. Chọn phương pháp (cả hai đều được chấp nhận)
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setMethod('successor')}
                        className={`rounded-lg border py-1.5 font-medium ${
                          method === 'successor'
                            ? 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                            : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        Inorder Successor
                      </button>
                      <button
                        type="button"
                        onClick={() => setMethod('predecessor')}
                        className={`rounded-lg border py-1.5 font-medium ${
                          method === 'predecessor'
                            ? 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                            : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        Inorder Predecessor
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Click trực tiếp node thay thế trên cây. Đang chọn:{' '}
                      <strong className="font-mono text-amber-600 dark:text-amber-400">
                        {pickedReplacement ?? 'chưa chọn'}
                      </strong>
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  Xác nhận xóa node {targetVal}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
