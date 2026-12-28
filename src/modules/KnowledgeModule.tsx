import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { TreeCanvas } from '../components/TreeCanvas';
import {
  buildBSTFromOrder,
  inorder,
  levelOrder,
  postorder,
  preorder,
  rotateLeft,
  rotateRight,
} from '../core/bst';
import type { TreeNode } from '../core/types';

type Tab = 'bst' | 'traversal' | 'avl' | 'rotations';

const ROTATION_DEMOS = {
  LL: {
    title: 'LL — Xoay phải (Right Rotation)',
    desc: 'Khi BF(x) = +2 và BF(x.left) ≥ 0 (bao gồm trường hợp = 0 khi xóa trên AVL). Đưa y = x.left lên thay x, cây con T2 chuyển sang làm con trái của x.',
    initial: [40, 25, 15, 55, 30, 10],
    steps: [
      { label: 'Trạng thái mất cân bằng (LL tại 40)', apply: (t: TreeNode | null) => t },
      { label: 'Xoay phải tại node 40 → 25 lên gốc, 30 sang trái của 40', apply: (t: TreeNode | null) => rotateRight(t, 40).root },
    ],
  },
  RR: {
    title: 'RR — Xoay trái (Left Rotation)',
    desc: 'Khi BF(x) = -2 và BF(x.right) ≤ 0 (bao gồm trường hợp = 0 khi xóa trên AVL). Đưa y = x.right lên thay x, cây con T2 chuyển sang làm con phải của x.',
    initial: [25, 15, 40, 35, 55, 65],
    steps: [
      { label: 'Trạng thái mất cân bằng (RR tại 25)', apply: (t: TreeNode | null) => t },
      { label: 'Xoay trái tại node 25 → 40 lên gốc, 35 sang phải của 25', apply: (t: TreeNode | null) => rotateLeft(t, 25).root },
    ],
  },
  LR: {
    title: 'LR — Xoay trái con trái, rồi xoay phải node mất cân bằng',
    desc: 'Khi BF(x) = +2 và BF(x.left) = -1. Bước 1 xoay trái tại x.left để chuyển thành LL. Bước 2 xoay phải tại x.',
    initial: [50, 25, 65, 15, 35, 30],
    steps: [
      { label: 'Ban đầu: mất cân bằng LR tại node 50', apply: (t: TreeNode | null) => t },
      { label: 'Bước 1: Xoay trái tại con trái (25) → biến thành dạng LL', apply: (t: TreeNode | null) => rotateLeft(t, 25).root },
      {
        label: 'Bước 2: Xoay phải tại node 50 → cây cân bằng AVL',
        apply: (t: TreeNode | null) => rotateRight(rotateLeft(t, 25).root, 50).root,
      },
    ],
  },
  RL: {
    title: 'RL — Xoay phải con phải, rồi xoay trái node mất cân bằng',
    desc: 'Khi BF(x) = -2 và BF(x.right) = +1. Bước 1 xoay phải tại x.right để chuyển thành RR. Bước 2 xoay trái tại x.',
    initial: [25, 15, 55, 40, 70, 45],
    steps: [
      { label: 'Ban đầu: mất cân bằng RL tại node 25', apply: (t: TreeNode | null) => t },
      { label: 'Bước 1: Xoay phải tại con phải (55) → biến thành dạng RR', apply: (t: TreeNode | null) => rotateRight(t, 55).root },
      {
        label: 'Bước 2: Xoay trái tại node 25 → cây cân bằng AVL',
        apply: (t: TreeNode | null) => rotateLeft(rotateRight(t, 55).root, 25).root,
      },
    ],
  },
} as const;

export function KnowledgeModule() {
  const [tab, setTab] = useState<Tab>('bst');
  const demoTree = useMemo(() => buildBSTFromOrder([41, 20, 11, 29, 32, 65, 50, 91, 72, 99]), []);

  // Traversal animation state
  const [travType, setTravType] = useState<'nlr' | 'lnr' | 'lrn' | 'lvl'>('nlr');
  const [travStep, setTravStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);

  const travOrder = useMemo(() => {
    if (travType === 'nlr') return preorder(demoTree);
    if (travType === 'lnr') return inorder(demoTree);
    if (travType === 'lrn') return postorder(demoTree);
    return levelOrder(demoTree);
  }, [demoTree, travType]);

  useEffect(() => {
    if (!playing) return;
    timerRef.current = window.setInterval(() => {
      setTravStep((s) => {
        if (s + 1 >= travOrder.length) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 600);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [playing, travOrder.length]);

  // Rotation interactive demo state
  const [rotKey, setRotKey] = useState<keyof typeof ROTATION_DEMOS>('LR');
  const [rotStepIdx, setRotStepIdx] = useState(0);
  const rotDemo = ROTATION_DEMOS[rotKey];
  const rotBaseTree = useMemo(() => buildBSTFromOrder([...rotDemo.initial]), [rotDemo.initial]);
  const rotCurrentTree = useMemo(
    () => rotDemo.steps[rotStepIdx].apply(rotBaseTree),
    [rotDemo, rotStepIdx, rotBaseTree]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900/70">
        {[
          { id: 'bst', label: '1. Cây nhị phân tìm kiếm (BST)' },
          { id: 'traversal', label: '2. Các thứ tự duyệt cây' },
          { id: 'avl', label: '3. Quy ước & Tính chất AVL' },
          { id: 'rotations', label: '4. Phép xoay LL / RR / LR / RL' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as Tab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap ${
              tab === t.id
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'bst' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-sm dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Định nghĩa &amp; Tính chất BST
            </h3>
            <p className="leading-relaxed text-slate-600 dark:text-slate-300">
              Cây nhị phân tìm kiếm (Binary Search Tree — BST) là cây nhị phân trong đó tại mọi node <code className="font-mono text-blue-500">x</code>:
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <li>• Mọi khóa ở cây con trái của <code className="font-mono">x</code> đều <strong>nhỏ hơn</strong> <code className="font-mono">x.value</code>.</li>
              <li>• Mọi khóa ở cây con phải của <code className="font-mono">x</code> đều <strong>lớn hơn</strong> <code className="font-mono">x.value</code>.</li>
              <li>• Hai cây con trái và phải cũng là những cây BST (không trùng khóa).</li>
            </ul>
            <h4 className="pt-2 text-sm font-semibold text-slate-900 dark:text-white">Độ phức tạp thuật toán</h4>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-700">
                  <th className="py-2">Thao tác</th>
                  <th className="py-2">Trung bình / AVL</th>
                  <th className="py-2">Xấu nhất (cây lệch)</th>
                </tr>
              </thead>
              <tbody className="font-mono text-slate-700 dark:text-slate-300">
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  <td className="py-2 font-sans">Tìm kiếm (Search)</td>
                  <td className="py-2">O(log n)</td>
                  <td className="py-2">O(n)</td>
                </tr>
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  <td className="py-2 font-sans">Thêm (Insert)</td>
                  <td className="py-2">O(log n)</td>
                  <td className="py-2">O(n)</td>
                </tr>
                <tr>
                  <td className="py-2 font-sans">Xóa (Delete)</td>
                  <td className="py-2">O(log n)</td>
                  <td className="py-2">O(n)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <TreeCanvas root={demoTree} minHeight={360} />
        </div>
      )}

      {tab === 'traversal' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'nlr', label: 'NLR — Preorder' },
                { id: 'lnr', label: 'LNR — Inorder' },
                { id: 'lrn', label: 'LRN — Postorder' },
                { id: 'lvl', label: 'Level Order' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTravType(t.id as typeof travType);
                    setTravStep(-1);
                    setPlaying(false);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    travType === t.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (travStep >= travOrder.length - 1) setTravStep(-1);
                  setPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? 'Tạm dừng' : 'Chạy hoạt ảnh'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setTravStep(-1);
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <TreeCanvas
            root={demoTree}
            highlightPath={travStep >= 0 ? travOrder.slice(0, travStep + 1) : []}
            selectedValue={travStep >= 0 ? travOrder[travStep] : null}
            minHeight={380}
          />

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <span className="mr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">Thứ tự xuất:</span>
            {travOrder.map((v, i) => (
              <span
                key={v}
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${
                  i === travStep
                    ? 'bg-amber-500 text-white'
                    : i < travStep
                      ? 'bg-blue-600/20 text-blue-700 dark:text-blue-300'
                      : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                }`}
              >
                {v}
              </span>
            ))}
          </div>
        </div>
      )}

      {tab === 'avl' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs leading-relaxed dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Quy ước thống nhất trong toàn hệ thống
            </h3>
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
              <div>h(cây rỗng) = -1</div>
              <div>h(node lá) = 0</div>
              <div>h(node) = 1 + max(h(left), h(right))</div>
              <div>BF(node) = h(left) − h(right)</div>
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              Một cây là <strong>AVL hợp lệ</strong> khi đồng thời thỏa mãn tính chất BST và mọi node trên cây đều có{' '}
              <code className="font-mono font-semibold text-emerald-500">|BF| ≤ 1</code> (tức BF ∈ {'{-1, 0, +1}'}).
            </p>
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-slate-700 dark:text-slate-200">
              <strong>Lưu ý quan trọng khi xóa trên cây AVL (con có BF = 0):</strong>
              <ul className="mt-1.5 space-y-1">
                <li>• Nếu <code className="font-mono">BF(x) = +2</code> và <code className="font-mono">BF(x.left) = 0</code> → Xử lý như <strong>LL</strong> (xoay phải tại x).</li>
                <li>• Nếu <code className="font-mono">BF(x) = -2</code> và <code className="font-mono">BF(x.right) = 0</code> → Xử lý như <strong>RR</strong> (xoay trái tại x).</li>
              </ul>
            </div>
          </div>

          <TreeCanvas root={demoTree} showBF showHeight showImbalanceColors minHeight={360} />
        </div>
      )}

      {tab === 'rotations' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex gap-1.5">
              {(['LL', 'RR', 'LR', 'RL'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setRotKey(k);
                    setRotStepIdx(0);
                  }}
                  className={`rounded-lg px-4 py-1.5 font-mono text-xs font-semibold ${
                    rotKey === k
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              {rotDemo.steps.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setRotStepIdx(idx)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    rotStepIdx === idx
                      ? 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  Bước {idx}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
            <TreeCanvas root={rotCurrentTree} showBF showHeight showImbalanceColors minHeight={400} />
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 text-xs leading-relaxed dark:border-slate-800 dark:bg-slate-900/70">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">{rotDemo.title}</h3>
              <p className="text-slate-600 dark:text-slate-300">{rotDemo.desc}</p>
              <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <div className="font-semibold text-violet-600 dark:text-violet-400">
                  {rotDemo.steps[rotStepIdx].label}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRotStepIdx((i) => (i + 1) % rotDemo.steps.length)}
                className="w-full rounded-lg bg-violet-600 py-2 font-semibold text-white hover:bg-violet-500"
              >
                {rotStepIdx + 1 < rotDemo.steps.length ? 'Chuyển bước tiếp theo →' : 'Quay lại trạng thái đầu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
