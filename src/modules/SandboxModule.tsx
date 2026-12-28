import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileJson,
  Play,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { TreeCanvas, type TreeCanvasHandle } from '../components/TreeCanvas';
import {
  balanceAVLAuto,
  buildBSTFromOrder,
  cloneTree,
  deleteBST,
  inorder,
  insertAVLWithSteps,
  insertBST,
  levelOrder,
  postorder,
  preorder,
  rotateLeft,
  rotateRight,
  searchBST,
  validateAVL,
} from '../core/bst';
import { runAlgorithmTestSuite, type TestCaseResult } from '../core/tests';
import type { SavedTree, TreeNode } from '../core/types';

interface SandboxModuleProps {
  savedTrees: SavedTree[];
  onSaveTree: (tree: SavedTree) => void;
  onDeleteSavedTree: (id: string) => void;
}

export function SandboxModule({ savedTrees, onSaveTree, onDeleteSavedTree }: SandboxModuleProps) {
  const [seqInput, setSeqInput] = useState('41, 20, 11, 29, 32, 65, 50, 91, 72, 99');
  const [tree, setTree] = useState<TreeNode | null>(() =>
    buildBSTFromOrder([41, 20, 11, 29, 32, 65, 50, 91, 72, 99])
  );
  const [treeMode, setTreeMode] = useState<'bst' | 'avl'>('bst');
  const [workMode, setWorkMode] = useState<'manual' | 'visual'>('visual');
  const [opVal, setOpVal] = useState('');
  const [selectedValue, setSelectedValue] = useState<number | null>(null);
  const [showBF, setShowBF] = useState(true);
  const [showHeight, setShowHeight] = useState(true);
  const [pathHighlight, setPathHighlight] = useState<number[]>([]);
  const [explanation, setExplanation] = useState<string>('Nhập dãy số hoặc thao tác trực tiếp để khám phá cây BST/AVL.');
  const [saveName, setSaveName] = useState('');
  const [testResults, setTestResults] = useState<TestCaseResult[] | null>(null);
  const canvasRef = useRef<TreeCanvasHandle>(null);

  const parseSeq = (str: string) =>
    Array.from(
      new Set(
        str
          .split(/[\s,;]+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .map(Number)
          .filter((n) => !Number.isNaN(n))
      )
    );

  const handleBuildFromSeq = () => {
    const vals = parseSeq(seqInput);
    if (vals.length === 0) return;
    let built: TreeNode | null = null;
    for (const v of vals) {
      built = insertBST(built, v);
      if (treeMode === 'avl') built = balanceAVLAuto(built).tree;
    }
    setTree(built);
    setSelectedValue(null);
    setPathHighlight([]);
    setExplanation(
      `Đã dựng cây ${treeMode.toUpperCase()} gồm ${vals.length} node theo thứ tự chèn: ${vals.join(', ')}.`
    );
  };

  const handleInsert = () => {
    const v = Number(opVal);
    if (Number.isNaN(v) || opVal.trim() === '') return;
    if (treeMode === 'avl' && workMode === 'visual') {
      const res = insertAVLWithSteps(tree, v);
      setTree(res.finalTree);
      setExplanation(
        res.rotations.length > 0
          ? `Thêm ${v} và tự cân bằng AVL với ${res.rotations.length} phép xoay: ${res.rotations.map((r) => `${r.type}(${r.pivot})`).join(' → ')}.`
          : `Đã thêm ${v}, cây vẫn giữ tính chất AVL.`
      );
    } else {
      setTree(insertBST(tree, v));
      setExplanation(`Đã thêm ${v} theo quy tắc BST.`);
    }
    setOpVal('');
  };

  const handleDelete = () => {
    const v = opVal.trim() !== '' ? Number(opVal) : selectedValue;
    if (v === null || Number.isNaN(v)) return;
    let next = deleteBST(tree, v, 'successor');
    if (treeMode === 'avl' && workMode === 'visual') {
      const bal = balanceAVLAuto(next);
      next = bal.tree;
      setExplanation(`Đã xóa ${v} và tự cân bằng (${bal.steps.length} phép xoay).`);
    } else {
      setExplanation(`Đã xóa ${v} theo BST (không tự cân bằng).`);
    }
    setTree(next);
    setSelectedValue(null);
    setOpVal('');
  };

  const handleSearch = () => {
    const v = Number(opVal);
    if (Number.isNaN(v) || opVal.trim() === '') return;
    const res = searchBST(tree, v);
    const seq = res.steps.filter((s) => s.comparison !== 'not-found').map((s) => s.value);
    setPathHighlight(seq);
    setExplanation(res.steps.map((s) => s.message).join(' '));
  };

  const handleAutoBalance = () => {
    const res = balanceAVLAuto(tree);
    setTree(res.tree);
    setExplanation(
      res.steps.length === 0
        ? 'Cây đã cân bằng AVL sẵn.'
        : `Tự động cân bằng hoàn tất sau ${res.steps.length} bước: ${res.steps.map((s) => `${s.type}(${s.pivot})`).join(' → ')}.`
    );
  };

  const handleRotate = (dir: 'L' | 'R') => {
    if (selectedValue === null) {
      setExplanation('Click chọn một node trên cây trước khi xoay.');
      return;
    }
    const r = dir === 'L' ? rotateLeft(tree, selectedValue) : rotateRight(tree, selectedValue);
    if (!r.changed) {
      setExplanation(r.error || 'Không thể xoay.');
      return;
    }
    setTree(r.root);
    setExplanation(r.description);
  };

  const handleRunTraversal = (kind: 'nlr' | 'lnr' | 'lrn' | 'lvl') => {
    const seq =
      kind === 'nlr'
        ? preorder(tree)
        : kind === 'lnr'
          ? inorder(tree)
          : kind === 'lrn'
            ? postorder(tree)
            : levelOrder(tree);
    const label = kind === 'nlr' ? 'NLR' : kind === 'lnr' ? 'LNR' : kind === 'lrn' ? 'LRN' : 'Level Order';
    setExplanation(`Thứ tự duyệt ${label}: ${seq.join(', ')}`);
    setPathHighlight([]);
    seq.forEach((_, idx) => {
      window.setTimeout(() => setPathHighlight(seq.slice(0, idx + 1)), idx * 320);
    });
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(tree, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'phuoc-ds-lab-tree.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as TreeNode | null;
        setTree(parsed);
        setExplanation('Đã nhập cấu trúc cây từ tệp JSON.');
      } catch {
        setExplanation('Tệp JSON không hợp lệ.');
      }
    };
    reader.readAsText(file);
  };

  const avlCheck = validateAVL(tree);

  return (
    <div className="space-y-4">
      {/* Sequence input bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
        <input
          type="text"
          value={seqInput}
          onChange={(e) => setSeqInput(e.target.value)}
          placeholder="Nhập dãy số, ví dụ: 41, 20, 11, 29..."
          className="min-w-[220px] flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        <button
          type="button"
          onClick={handleBuildFromSeq}
          className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
        >
          Dựng cây
        </button>
        <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs dark:border-slate-700">
          <button
            type="button"
            onClick={() => setTreeMode('bst')}
            className={`rounded-md px-2.5 py-1 font-medium ${treeMode === 'bst' ? 'bg-slate-900 text-white dark:bg-blue-600' : 'text-slate-600 dark:text-slate-400'}`}
          >
            BST
          </button>
          <button
            type="button"
            onClick={() => setTreeMode('avl')}
            className={`rounded-md px-2.5 py-1 font-medium ${treeMode === 'avl' ? 'bg-slate-900 text-white dark:bg-blue-600' : 'text-slate-600 dark:text-slate-400'}`}
          >
            AVL
          </button>
        </div>
        <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs dark:border-slate-700">
          <button
            type="button"
            onClick={() => setWorkMode('manual')}
            className={`rounded-md px-2.5 py-1 font-medium ${workMode === 'manual' ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-400'}`}
          >
            Manual
          </button>
          <button
            type="button"
            onClick={() => setWorkMode('visual')}
            className={`rounded-md px-2.5 py-1 font-medium ${workMode === 'visual' ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-400'}`}
          >
            Visualization
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <TreeCanvas
            ref={canvasRef}
            root={tree}
            selectedValue={selectedValue}
            onSelectNode={(v) => setSelectedValue((p) => (p === v ? null : v))}
            highlightPath={pathHighlight}
            showBF={showBF}
            showHeight={showHeight}
            showImbalanceColors
            minHeight={470}
            showLegend
          />

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
            <span className="mr-2 font-semibold text-slate-900 dark:text-white">
              Trạng thái: {avlCheck.valid ? 'AVL hợp lệ' : `Chưa cân bằng (${avlCheck.imbalancedNodes.join(', ')})`}
            </span>
            <span className="text-slate-400">·</span>
            <span className="ml-2">{explanation}</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="font-semibold text-slate-900 dark:text-white">Thao tác node</h3>
            <div className="flex gap-2">
              <input
                type="number"
                value={opVal}
                onChange={(e) => setOpVal(e.target.value)}
                placeholder="Giá trị"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={handleInsert}
                className="rounded-lg bg-emerald-600 py-1.5 font-medium text-white hover:bg-emerald-500"
              >
                Thêm
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-lg bg-red-600 py-1.5 font-medium text-white hover:bg-red-500"
              >
                Xóa
              </button>
              <button
                type="button"
                onClick={handleSearch}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 py-1.5 font-medium text-white hover:bg-blue-500"
              >
                <Search className="h-3.5 w-3.5" />
                Tìm
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleRotate('L')}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-violet-600 py-1.5 font-medium text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Xoay Trái
              </button>
              <button
                type="button"
                onClick={() => handleRotate('R')}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-violet-600 py-1.5 font-medium text-white"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Xoay Phải
              </button>
            </div>
            <button
              type="button"
              onClick={handleAutoBalance}
              className="w-full rounded-lg border border-violet-500/40 bg-violet-500/10 py-1.5 font-medium text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
            >
              Tự động cân bằng (Xem thuật toán mẫu)
            </button>

            <div className="flex items-center gap-4 pt-1 text-slate-600 dark:text-slate-300">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" checked={showBF} onChange={(e) => setShowBF(e.target.checked)} className="accent-blue-600" />
                Hiện BF
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" checked={showHeight} onChange={(e) => setShowHeight(e.target.checked)} className="accent-blue-600" />
                Hiện h
              </label>
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="mb-1.5 font-semibold text-slate-900 dark:text-white">Duyệt cây có hoạt ảnh</div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['nlr', 'lnr', 'lrn', 'lvl'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleRunTraversal(k)}
                    className="rounded-lg border border-slate-200 py-1 font-mono text-[11px] font-semibold uppercase hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    {k === 'lvl' ? 'LVL' : k}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="font-semibold text-slate-900 dark:text-white">Lưu &amp; xuất dữ liệu</h3>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="Tên cây muốn lưu"
                className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={() => {
                  onSaveTree({
                    id: `tree-${Date.now()}`,
                    name: saveName.trim() || `Cây ${savedTrees.length + 1}`,
                    tree: cloneTree(tree),
                    createdAt: Date.now(),
                  });
                  setSaveName('');
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs text-white dark:bg-blue-600"
              >
                <Save className="h-3.5 w-3.5" />
                Lưu
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => canvasRef.current?.exportSVG()}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 dark:border-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Xuất SVG
              </button>
              <button
                type="button"
                onClick={() => canvasRef.current?.exportPNG()}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 dark:border-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Xuất PNG
              </button>
              <button
                type="button"
                onClick={handleExportJSON}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 dark:border-slate-700"
              >
                <FileJson className="h-3.5 w-3.5" />
                Xuất JSON
              </button>
              <label className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 dark:border-slate-700">
                <Upload className="h-3.5 w-3.5" />
                Nhập JSON
                <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
              </label>
            </div>

            {savedTrees.length > 0 && (
              <div className="space-y-1 border-t border-slate-200 pt-2 dark:border-slate-800">
                {savedTrees.map((st) => (
                  <div key={st.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setTree(cloneTree(st.tree))}
                      className="truncate text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {st.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedTree(st.id)}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mandatory Algorithm Verification Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Kiểm thử thuật toán bắt buộc (Deterministic Test Suite)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Xác minh cây rỗng, 1 node, lệch trái/phải, 4 phép xoay, xóa 2 con, cân bằng liên tiếp và đề thi mẫu chuẩn.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTestResults(runAlgorithmTestSuite())}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-700 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Play className="h-3.5 w-3.5" />
            Chạy 8 bài kiểm thử
          </button>
        </div>

        {testResults && (
          <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
            {testResults.map((t) => (
              <div
                key={t.name}
                className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
              >
                {t.passed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                )}
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">{t.name}</div>
                  <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{t.detail}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
