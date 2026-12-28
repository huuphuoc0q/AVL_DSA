import { useMemo, useState } from 'react';
import { CheckCircle2, Shuffle, Trash2, Undo2, XCircle } from 'lucide-react';
import { TreeCanvas } from '../components/TreeCanvas';
import {
  attachNodeAtSlot,
  buildBSTFromOrder,
  buildBSTFromPostorder,
  cloneTree,
  getTreeValues,
  inorder,
  levelOrder,
  postorder,
  preorder,
  removeSubtreeByValue,
  treesEqual,
  validateBST,
} from '../core/bst';
import { generateRandomBST } from '../core/generators';
import type { ErrorNotebookEntry, ExerciseAttempt, InsertionSlot, TreeNode } from '../core/types';

interface TreeTraversalModuleProps {
  onRecordAttempt: (attempt: Omit<ExerciseAttempt, 'id' | 'timestamp'>) => void;
  onRecordError: (entry: Omit<ErrorNotebookEntry, 'id' | 'timestamp' | 'resolved'>) => void;
}

type Mode = 'build-nlr' | 'build-lrn' | 'find-orders';

export function TreeTraversalModule({ onRecordAttempt, onRecordError }: TreeTraversalModuleProps) {
  const [mode, setMode] = useState<Mode>('build-nlr');
  const [targetData, setTargetData] = useState(() => generateRandomBST(9));
  const [userTree, setUserTree] = useState<TreeNode | null>(null);
  const [history, setHistory] = useState<Array<TreeNode | null>>([]);
  const [selectedBankVal, setSelectedBankVal] = useState<number | null>(null);
  const [selectedNodeVal, setSelectedNodeVal] = useState<number | null>(null);

  const [inNLR, setInNLR] = useState('');
  const [inLNR, setInLNR] = useState('');
  const [inLRN, setInLRN] = useState('');
  const [inLevel, setInLevel] = useState('');

  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [startTime, setStartTime] = useState(() => Date.now());

  const nlrSeq = useMemo(() => preorder(targetData.tree), [targetData.tree]);
  const lnrSeq = useMemo(() => inorder(targetData.tree), [targetData.tree]);
  const lrnSeq = useMemo(() => postorder(targetData.tree), [targetData.tree]);
  const lvlSeq = useMemo(() => levelOrder(targetData.tree), [targetData.tree]);

  const activeSequence = mode === 'build-lrn' ? lrnSeq : nlrSeq;
  const placedValues = useMemo(() => new Set(getTreeValues(userTree)), [userTree]);
  const remainingBank = useMemo(
    () => activeSequence.filter((v) => !placedValues.has(v)),
    [activeSequence, placedValues]
  );

  const nextNewProblem = (nextMode: Mode = mode, sample = false) => {
    setMode(nextMode);
    if (sample) {
      const sampleOrder = [41, 20, 11, 29, 32, 65, 50, 91, 72, 99];
      setTargetData({
        tree: buildBSTFromOrder(sampleOrder)!,
        order: sampleOrder,
        seed: 'SAMPLE-NLR',
      });
    } else {
      setTargetData(generateRandomBST(nextMode === 'find-orders' ? 8 : 9));
    }
    setUserTree(null);
    setHistory([]);
    setSelectedBankVal(null);
    setSelectedNodeVal(null);
    setInNLR('');
    setInLNR('');
    setInLRN('');
    setInLevel('');
    setFeedback(null);
    setShowAnswer(false);
    setStartTime(Date.now());
  };

  const pushUserTree = (next: TreeNode | null) => {
    setHistory((h) => [...h, cloneTree(userTree)]);
    setUserTree(next);
    setFeedback(null);
  };

  const handleSetRoot = () => {
    const val = selectedBankVal ?? remainingBank[0];
    if (val === undefined) return;
    pushUserTree(attachNodeAtSlot(null, null, 'root', val));
    setSelectedBankVal(null);
  };

  const handleClickSlot = (slot: InsertionSlot) => {
    const val = selectedBankVal ?? remainingBank[0];
    if (val === undefined) return;
    const next = attachNodeAtSlot(userTree, slot.parentValue, slot.side, val);
    pushUserTree(next);
    setSelectedBankVal(null);
  };

  const handleRemoveSelected = () => {
    if (selectedNodeVal === null) return;
    pushUserTree(removeSubtreeByValue(userTree, selectedNodeVal));
    setSelectedNodeVal(null);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setUserTree(prev);
    setFeedback(null);
  };

  const parseNums = (str: string) =>
    str
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number)
      .filter((n) => !Number.isNaN(n));

  const handleCheck = () => {
    const dur = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    if (mode === 'find-orders') {
      const okNLR = JSON.stringify(parseNums(inNLR)) === JSON.stringify(nlrSeq);
      const okLNR = JSON.stringify(parseNums(inLNR)) === JSON.stringify(lnrSeq);
      const okLRN = JSON.stringify(parseNums(inLRN)) === JSON.stringify(lrnSeq);
      const okLvl = JSON.stringify(parseNums(inLevel)) === JSON.stringify(lvlSeq);
      const scoreCount = [okNLR, okLNR, okLRN, okLvl].filter(Boolean).length;
      const allOk = scoreCount === 4;
      setFeedback({
        ok: allOk,
        text: `Đúng ${scoreCount}/4 thứ tự duyệt — NLR: ${okNLR ? 'Đúng' : 'Sai'}, LNR: ${okLNR ? 'Đúng' : 'Sai'}, LRN: ${okLRN ? 'Đúng' : 'Sai'}, Level Order: ${okLvl ? 'Đúng' : 'Sai'}.`,
      });
      onRecordAttempt({
        skill: 'traversal',
        module: 'traversal',
        correct: allOk,
        score: scoreCount * 25,
        durationSec: dur,
        hintsUsed: 0,
        seed: targetData.seed,
        summary: `Tìm thứ tự duyệt cây (${scoreCount}/4 đúng).`,
      });
      if (!allOk) {
        onRecordError({
          skill: 'traversal',
          module: 'traversal',
          title: `Duyệt cây · ${targetData.seed}`,
          mistake: `Sai thứ tự: ${[!okNLR && 'NLR', !okLNR && 'LNR', !okLRN && 'LRN', !okLvl && 'Level'].filter(Boolean).join(', ')}.`,
          correction: `NLR: ${nlrSeq.join(', ')} | LNR: ${lnrSeq.join(', ')} | LRN: ${lrnSeq.join(', ')}`,
          seed: targetData.seed,
        });
      }
      return;
    }

    const bstCheck = validateBST(userTree);
    const expectedTree = mode === 'build-nlr' ? buildBSTFromOrder(nlrSeq) : buildBSTFromPostorder(lrnSeq);
    const seqMatch =
      mode === 'build-nlr'
        ? JSON.stringify(preorder(userTree)) === JSON.stringify(nlrSeq)
        : JSON.stringify(postorder(userTree)) === JSON.stringify(lrnSeq);
    const exactMatch = treesEqual(userTree, expectedTree);
    const ok = bstCheck.valid && seqMatch && exactMatch;

    setFeedback({
      ok,
      text: ok
        ? `Chính xác! Cây BST dựng từ ${mode === 'build-nlr' ? 'NLR' : 'LRN'} hoàn toàn trùng khớp cấu trúc và tính chất.`
        : !bstCheck.valid
          ? bstCheck.errors[0]
          : remainingBank.length > 0
            ? `Bạn chưa đặt hết các node (còn lại: ${remainingBank.join(', ')}).`
            : `Thứ tự ${mode === 'build-nlr' ? 'NLR' : 'LRN'} của cây bạn vẽ là [${(mode === 'build-nlr' ? preorder(userTree) : postorder(userTree)).join(', ')}], chưa khớp đề bài.`,
    });

    onRecordAttempt({
      skill: 'build-nlr',
      module: 'traversal',
      correct: ok,
      score: ok ? 100 : 30,
      durationSec: dur,
      hintsUsed: 0,
      seed: targetData.seed,
      summary: `Dựng BST từ ${mode === 'build-nlr' ? 'NLR' : 'LRN'} (${ok ? 'đúng' : 'chưa đúng'}).`,
    });

    if (!ok) {
      onRecordError({
        skill: 'build-nlr',
        module: 'traversal',
        title: `Dựng BST từ ${mode === 'build-nlr' ? 'NLR' : 'LRN'} · ${targetData.seed}`,
        mistake: !bstCheck.valid ? bstCheck.errors[0] : 'Sai vị trí nhánh con trái/phải.',
        correction: `Chuỗi đúng: ${activeSequence.join(', ')}. Nhấn "Xem cây đáp án" để đối chiếu.`,
        seed: targetData.seed,
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'build-nlr', label: 'Dựng BST từ NLR' },
            { id: 'build-lrn', label: 'Dựng BST từ LRN' },
            { id: 'find-orders', label: 'Tìm thứ tự duyệt' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => nextNewProblem(tab.id as Mode)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                mode === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {mode === 'build-nlr' && (
            <button
              type="button"
              onClick={() => nextNewProblem('build-nlr', true)}
              className="rounded-lg border border-blue-500/40 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-500/20 dark:text-blue-300 whitespace-nowrap"
            >
              Dùng đề mẫu (41, 20, ...)
            </button>
          )}
          <button
            type="button"
            onClick={() => nextNewProblem(mode)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Đề mới
          </button>
        </div>
      </div>

      {mode === 'find-orders' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
          <TreeCanvas root={targetData.tree} minHeight={440} />
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Nhập các thứ tự duyệt (cách nhau bằng dấu phẩy hoặc khoảng trắng)
            </h3>
            {[
              { label: 'NLR (Preorder)', val: inNLR, set: setInNLR, ans: nlrSeq },
              { label: 'LNR (Inorder)', val: inLNR, set: setInLNR, ans: lnrSeq },
              { label: 'LRN (Postorder)', val: inLRN, set: setInLRN, ans: lrnSeq },
              { label: 'Level Order', val: inLevel, set: setInLevel, ans: lvlSeq },
            ].map((f) => (
              <label key={f.label} className="block text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">{f.label}</span>
                <input
                  type="text"
                  value={f.val}
                  onChange={(e) => f.set(e.target.value)}
                  placeholder="Ví dụ: 41, 20, 11, ..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                {showAnswer && (
                  <div className="mt-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                    Đáp án: {f.ans.join(', ')}
                  </div>
                )}
              </label>
            ))}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={handleCheck}
                className="flex-1 rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Kiểm tra
              </button>
              <button
                type="button"
                onClick={() => setShowAnswer((v) => !v)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                {showAnswer ? 'Ẩn' : 'Đáp án'}
              </button>
            </div>
            {feedback && (
              <div
                className={`rounded-lg border p-3 text-xs ${
                  feedback.ok
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Dựng cây BST từ thứ tự {mode === 'build-nlr' ? 'NLR (Preorder)' : 'LRN (Postorder)'}
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-white">
                  {activeSequence.join(', ')}
                </div>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Lưu ý: LNR đơn lẻ không đủ để xác định duy nhất một BST.
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
              <span className="mr-1 text-xs text-slate-500 dark:text-slate-400">Chọn giá trị để gắn:</span>
              {remainingBank.length === 0 ? (
                <span className="text-xs text-emerald-600 dark:text-emerald-400">Đã đặt hết tất cả node!</span>
              ) : (
                remainingBank.map((v) => {
                  const active = (selectedBankVal ?? remainingBank[0]) === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSelectedBankVal(v)}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                        active
                          ? 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {v}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <TreeCanvas
            root={userTree}
            selectedValue={selectedNodeVal}
            onSelectNode={(v) => setSelectedNodeVal((prev) => (prev === v ? null : v))}
            showSlots={remainingBank.length > 0}
            onClickSlot={handleClickSlot}
            onClickEmptyRoot={handleSetRoot}
            emptyLabel="Vùng vẽ trống — hãy chọn giá trị từ danh sách trên và đặt làm node gốc."
            minHeight={440}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={history.length === 0}
                onClick={handleUndo}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Hoàn tác
              </button>
              <button
                type="button"
                disabled={selectedNodeVal === null}
                onClick={handleRemoveSelected}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 disabled:opacity-40 dark:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa node đã chọn
              </button>
              <button
                type="button"
                onClick={() => pushUserTree(null)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                Xóa trắng
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAnswer((v) => !v)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                {showAnswer ? 'Ẩn cây đáp án' : 'Xem cây đáp án'}
              </button>
              <button
                type="button"
                onClick={handleCheck}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Kiểm tra kết quả
              </button>
            </div>
          </div>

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

          {showAnswer && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
              <h4 className="mb-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                Cây BST tham khảo đúng ({targetData.seed})
              </h4>
              <TreeCanvas root={targetData.tree} compact minHeight={260} showToolbar={false} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
