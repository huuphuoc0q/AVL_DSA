import { useMemo, useState } from 'react';
import { CheckCircle2, Play, Shuffle, XCircle } from 'lucide-react';
import { TreeCanvas } from '../components/TreeCanvas';
import { attachNodeAtSlot, cloneTree, getTreeValues, insertBSTWithSteps } from '../core/bst';
import { createRng, generateRandomBST, randomSeedString } from '../core/generators';
import type { ErrorNotebookEntry, ExerciseAttempt, InsertionSlot, TreeNode } from '../core/types';

interface BSTInsertionModuleProps {
  onRecordAttempt: (attempt: Omit<ExerciseAttempt, 'id' | 'timestamp'>) => void;
  onRecordError: (entry: Omit<ErrorNotebookEntry, 'id' | 'timestamp' | 'resolved'>) => void;
}

function makeScenario(seed = randomSeedString('INS')) {
  const { tree } = generateRandomBST(9, seed);
  const rng = createRng(`${seed}-queue`);
  const existing = new Set(getTreeValues(tree));
  const queue: number[] = [];
  let guard = 0;
  while (queue.length < 3 && guard < 100) {
    const v = Math.floor(rng() * 90) + 6;
    if (!existing.has(v) && !queue.includes(v)) {
      queue.push(v);
      existing.add(v);
    }
    guard += 1;
  }
  return { initialTree: tree, queue, seed };
}

export function BSTInsertionModule({ onRecordAttempt, onRecordError }: BSTInsertionModuleProps) {
  const [scenario, setScenario] = useState(() => makeScenario());
  const [currTree, setCurrTree] = useState<TreeNode | null>(() => cloneTree(scenario.initialTree));
  const [idx, setIdx] = useState(0);
  const [animatePath, setAnimatePath] = useState(true);
  const [pathNodes, setPathNodes] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState<string[]>([]);
  const [totalComparisons, setTotalComparisons] = useState(0);
  const [lastTrace, setLastTrace] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [done, setDone] = useState(false);
  const [startTime, setStartTime] = useState(() => Date.now());

  const currentVal = scenario.queue[idx];
  const expected = useMemo(
    () => (currentVal !== undefined ? insertBSTWithSteps(currTree, currentVal) : null),
    [currTree, currentVal]
  );

  const resetNew = () => {
    const next = makeScenario();
    setScenario(next);
    setCurrTree(cloneTree(next.initialTree));
    setIdx(0);
    setPathNodes([]);
    setMistakes([]);
    setTotalComparisons(0);
    setLastTrace([]);
    setFeedback(null);
    setDone(false);
    setStartTime(Date.now());
  };

  const previewPath = () => {
    if (!expected) return;
    const seq = expected.steps.filter((s) => s.comparison !== 'insert-left' && s.comparison !== 'insert-right').map((s) => s.value);
    setPathNodes([]);
    seq.forEach((v, i) => {
      window.setTimeout(() => {
        setPathNodes(seq.slice(0, i + 1));
      }, i * 420);
    });
  };

  const handleClickSlot = (slot: InsertionSlot) => {
    if (done || !expected || currentVal === undefined) return;
    if (slot.parentValue === expected.parentValue && slot.side === expected.side) {
      const nextTree = attachNodeAtSlot(currTree, slot.parentValue, slot.side, currentVal);
      const comps = expected.steps.filter((s) => s.comparison === 'less' || s.comparison === 'greater').length;
      setTotalComparisons((c) => c + comps);
      setLastTrace(expected.steps.map((s) => s.message));
      setCurrTree(nextTree);
      setPathNodes(animatePath ? expected.steps.map((s) => s.value) : []);
      setFeedback({
        ok: true,
        text: `Chính xác! Đã chèn ${currentVal} vào con ${slot.side === 'left' ? 'trái' : 'phải'} của ${slot.parentValue} (${comps} lần so sánh). Cây không tự cân bằng.`,
      });

      if (idx + 1 >= scenario.queue.length) {
        setDone(true);
        const dur = Math.max(1, Math.round((Date.now() - startTime) / 1000));
        const okAll = mistakes.length === 0;
        onRecordAttempt({
          skill: 'bst-insert',
          module: 'bst-insert',
          correct: okAll,
          score: Math.max(40, 100 - mistakes.length * 20),
          durationSec: dur,
          hintsUsed: 0,
          seed: scenario.seed,
          summary: `Thêm lần lượt [${scenario.queue.join(', ')}] vào BST (${mistakes.length} lỗi).`,
        });
      } else {
        setIdx((i) => i + 1);
      }
    } else {
      const msg = `Chèn ${currentVal} vào con ${slot.side === 'left' ? 'trái' : 'phải'} của ${slot.parentValue} không đúng. Vị trí đúng là con ${expected.side === 'left' ? 'trái' : 'phải'} của ${expected.parentValue}.`;
      setMistakes((m) => [...m, msg]);
      setFeedback({ ok: false, text: `Chưa đúng! Hãy so sánh ${currentVal} từ node gốc ${currTree?.value} đi xuống.` });
      onRecordError({
        skill: 'bst-insert',
        module: 'bst-insert',
        title: `BST Insert · ${currentVal}`,
        mistake: `Chọn con ${slot.side === 'left' ? 'trái' : 'phải'} của ${slot.parentValue}`,
        correction: `Đúng là con ${expected.side === 'left' ? 'trái' : 'phải'} của ${expected.parentValue}.`,
        seed: scenario.seed,
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">Danh sách cần thêm:</span>
          {scenario.queue.map((v, i) => (
            <span
              key={v}
              className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${
                i < idx || done
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : i === idx
                    ? 'border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-200'
                    : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {v}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <input
              type="checkbox"
              checked={animatePath}
              onChange={(e) => setAnimatePath(e.target.checked)}
              className="accent-blue-600"
            />
            Hoạt ảnh đường đi
          </label>
          <button
            type="button"
            onClick={resetNew}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Bài mới
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_310px]">
        <div className="space-y-3">
          <TreeCanvas
            root={currTree}
            highlightPath={animatePath ? pathNodes : []}
            showSlots={!done}
            onClickSlot={handleClickSlot}
            minHeight={450}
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
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {done ? 'Hoàn thành bài tập thêm node' : `Thêm giá trị: ${currentVal}`}
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {done
                ? `Bạn đã thêm đủ ${scenario.queue.length} node theo đúng tính chất BST (không tự cân bằng AVL).`
                : `Click vào ô trống L (trái) hoặc R (phải) đúng vị trí cần gắn node ${currentVal}.`}
            </p>
            {!done && animatePath && (
              <button
                type="button"
                onClick={previewPath}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-500/10 py-2 text-xs font-medium text-blue-700 hover:bg-blue-500/20 dark:text-blue-300"
              >
                <Play className="h-3.5 w-3.5" />
                Chạy gợi ý đường đi tìm kiếm
              </button>
            )}
            <dl className="space-y-1.5 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Số lần so sánh</dt>
                <dd className="font-mono font-semibold tabular-nums">{totalComparisons}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Số lỗi sai</dt>
                <dd className="font-mono font-semibold text-red-500 tabular-nums">{mistakes.length}</dd>
              </div>
            </dl>
          </div>

          {lastTrace.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900/70">
              <div className="mb-2 font-semibold text-slate-900 dark:text-slate-100">Đường đi thuật toán vừa thực hiện</div>
              <ol className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                {lastTrace.map((t, i) => (
                  <li key={i}>{i + 1}. {t}</li>
                ))}
              </ol>
            </div>
          )}

          {mistakes.length > 0 && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-xs">
              <div className="mb-1.5 font-semibold text-red-600 dark:text-red-400">Lỗi sai đã gặp</div>
              <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                {mistakes.map((m, i) => (
                  <li key={i}>• {m}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {done && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h4 className="mb-2 text-xs font-semibold text-slate-900 dark:text-slate-100">Cây trước khi thêm</h4>
            <TreeCanvas root={scenario.initialTree} compact minHeight={260} showToolbar={false} />
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h4 className="mb-2 text-xs font-semibold text-slate-900 dark:text-slate-100">Cây sau khi thêm</h4>
            <TreeCanvas root={currTree} compact minHeight={260} showToolbar={false} validValues={scenario.queue} />
          </div>
        </div>
      )}
    </div>
  );
}
