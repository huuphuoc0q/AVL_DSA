import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Printer,
  RotateCcw,
  RotateCw,
  Shuffle,
  Trash2,
  Undo2,
  XCircle,
} from 'lucide-react';
import { TreeCanvas } from '../components/TreeCanvas';
import {
  attachNodeAtSlot,
  cloneTree,
  deleteBST,
  getTreeValues,
  preorder,
  removeSubtreeByValue,
  rotateLeft,
  rotateRight,
  treesEqual,
  validateAnswer,
  validateAVL,
  validateBST,
} from '../core/bst';
import { generateExam, getSampleExam } from '../core/generators';
import { formatDuration } from '../core/storage';
import type { DeleteMethod, ExamData, ExamResult, InsertionSlot, TreeNode } from '../core/types';

interface ExamSimulationModuleProps {
  onRecordExam: (result: Omit<ExamResult, 'id' | 'timestamp'>) => void;
  defaultSample?: boolean;
}

type ExamPart = 'a' | 'b' | 'c' | 'd';
type Phase = 'setup' | 'running' | 'report';

export function ExamSimulationModule({ onRecordExam, defaultSample = false }: ExamSimulationModuleProps) {
  const [phase, setPhase] = useState<Phase>('setup');
  const [exam, setExam] = useState<ExamData>(() => (defaultSample ? getSampleExam() : getSampleExam()));
  const [timeLimitMin, setTimeLimitMin] = useState<number>(20); // 0 = unlimited
  const [deleteMode, setDeleteMode] = useState<'avl' | 'bst'>('avl');
  const [activePart, setActivePart] = useState<ExamPart>('a');
  const [remainingSec, setRemainingSec] = useState(20 * 60);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Per-part student workspaces (strictly saved snapshots, no instant feedback during exam!)
  const [treeA, setTreeA] = useState<TreeNode | null>(null);
  const [treeB, setTreeB] = useState<TreeNode | null>(null);
  const [treeC, setTreeC] = useState<TreeNode | null>(null);
  const [treeD, setTreeD] = useState<TreeNode | null>(null);

  const [answerCIsAVL, setAnswerCIsAVL] = useState<'yes' | 'no' | null>(null);
  const [selectedBankA, setSelectedBankA] = useState<number | null>(null);
  const [selectedInsertIdxB, setSelectedInsertIdxB] = useState(0);
  const [selectedNode, setSelectedNode] = useState<number | null>(null);
  const [deleteMethodD, setDeleteMethodD] = useState<DeleteMethod>('successor');
  const [deletedSoFarD, setDeletedSoFarD] = useState<number[]>([]);
  const [rotationHistoryC, setRotationHistoryC] = useState<string[]>([]);
  const [rotationHistoryD, setRotationHistoryD] = useState<string[]>([]);
  const [historyC, setHistoryC] = useState<Array<TreeNode | null>>([]);
  const [historyD, setHistoryD] = useState<Array<TreeNode | null>>([]);
  const [gradeReport, setGradeReport] = useState<{
    partScores: { a: number; b: number; c: number; d: number };
    score3: number;
    score10: number;
    notes: { a: string; b: string; c: string; d: string };
    firstErrorPart: string | null;
  } | null>(null);

  useEffect(() => {
    if (phase !== 'running') return;
    const t = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
      if (timeLimitMin > 0) {
        setRemainingSec((r) => {
          if (r <= 1) {
            window.clearInterval(t);
            handleSubmit();
            return 0;
          }
          return r - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, timeLimitMin]);

  const startExam = (useSample: boolean) => {
    const nextExam = useSample ? getSampleExam() : generateExam();
    setExam(nextExam);
    setTreeA(null);
    setTreeB(null);
    setTreeC(null);
    setTreeD(null);
    setAnswerCIsAVL(null);
    setSelectedBankA(null);
    setSelectedInsertIdxB(0);
    setSelectedNode(null);
    setDeletedSoFarD([]);
    setRotationHistoryC([]);
    setRotationHistoryD([]);
    setHistoryC([]);
    setHistoryD([]);
    setActivePart('a');
    setElapsedSec(0);
    setRemainingSec(timeLimitMin > 0 ? timeLimitMin * 60 : 0);
    setGradeReport(null);
    setPhase('running');
  };

  // Sync tree snapshots smoothly when moving forward to next part
  const goToPart = (p: ExamPart) => {
    if (p === 'b' && !treeB && treeA) setTreeB(cloneTree(treeA));
    if (p === 'c' && !treeC) setTreeC(cloneTree(treeB ?? treeA));
    if (p === 'd' && !treeD) setTreeD(cloneTree(treeC ?? treeB ?? treeA));
    setSelectedNode(null);
    setActivePart(p);
  };

  const remainingBankA = useMemo(() => {
    const placed = new Set(getTreeValues(treeA));
    return exam.nlr.filter((v) => !placed.has(v));
  }, [treeA, exam.nlr]);

  const handleSlotA = (slot: InsertionSlot) => {
    const val = selectedBankA ?? remainingBankA[0];
    if (val === undefined) return;
    setTreeA(attachNodeAtSlot(treeA, slot.parentValue, slot.side, val));
    setSelectedBankA(null);
  };

  const handleSlotB = (slot: InsertionSlot) => {
    const val = exam.insertValues[selectedInsertIdxB];
    if (val === undefined) return;
    const base = treeB ?? cloneTree(treeA);
    setTreeB(attachNodeAtSlot(base, slot.parentValue, slot.side, val));
    if (selectedInsertIdxB + 1 < exam.insertValues.length) {
      setSelectedInsertIdxB((i) => i + 1);
    }
  };

  const handleRotatePart = (part: 'c' | 'd', dir: 'L' | 'R') => {
    if (selectedNode === null) return;
    const current = part === 'c' ? treeC : treeD;
    const r = dir === 'L' ? rotateLeft(current, selectedNode) : rotateRight(current, selectedNode);
    if (!r.changed) return;
    if (part === 'c') {
      setHistoryC((h) => [...h, cloneTree(current)]);
      setTreeC(r.root);
      setRotationHistoryC((log) => [...log, r.description]);
    } else {
      setHistoryD((h) => [...h, cloneTree(current)]);
      setTreeD(r.root);
      setRotationHistoryD((log) => [...log, r.description]);
    }
  };

  const handleDeleteD = (val: number) => {
    if (deletedSoFarD.includes(val)) return;
    const current = treeD ?? cloneTree(treeC ?? treeB ?? treeA);
    setHistoryD((h) => [...h, cloneTree(current)]);
    setTreeD(deleteBST(current, val, deleteMethodD));
    setDeletedSoFarD((d) => [...d, val]);
  };

  const handleSubmit = () => {
    // Independent & cascading grading
    const aBST = validateBST(treeA).valid;
    const aMatch = treesEqual(treeA, exam.initialTree);
    const aNLRMatch = JSON.stringify(preorder(treeA)) === JSON.stringify(exam.nlr);
    const scoreA = aBST && aMatch && aNLRMatch ? 1.0 : aBST && aNLRMatch ? 0.75 : aBST && getTreeValues(treeA).length >= 5 ? 0.25 : 0;
    const noteA =
      scoreA === 1
        ? 'Dựng chính xác toàn bộ cây BST từ thứ tự duyệt NLR.'
        : 'Cấu trúc cây ở câu a chưa khớp chính xác với thứ tự NLR đề bài.';

    const expectedAfterInsert = [...exam.nlr, ...exam.insertValues];
    const bRefMatch = treesEqual(treeB, exam.afterInsertTree);
    const bValCheck = validateAnswer(treeB, expectedAfterInsert, { requireAVL: false });
    const scoreB = bRefMatch ? 0.5 : bValCheck.valid ? 0.4 : validateBST(treeB).valid && getTreeValues(treeB).length === expectedAfterInsert.length ? 0.25 : 0;
    const noteB = bRefMatch
      ? 'Thêm đúng vị trí tất cả giá trị vào cây BST.'
      : scoreB > 0
        ? 'Tập giá trị đúng nhưng vị trí cây bị ảnh hưởng từ câu a hoặc chèn nhầm nhánh.'
        : 'Chưa chèn đủ hoặc sai vị trí node ở câu b.';

    const refIsAVL = validateAVL(exam.afterInsertTree).valid;
    const guessedCorrect = (answerCIsAVL === 'yes') === refIsAVL;
    const cCheck = validateAnswer(treeC, getTreeValues(treeB ?? exam.afterInsertTree), { requireAVL: true });
    let scoreC = 0;
    if (guessedCorrect) scoreC += 0.25;
    if (cCheck.valid) scoreC += 0.75;
    else if (validateBST(treeC).valid && cCheck.imbalancedNodes.length <= 1) scoreC += 0.35;
    scoreC = Math.min(1, Number(scoreC.toFixed(2)));
    const noteC =
      scoreC === 1
        ? 'Nhận xét chính xác và cân bằng cây đạt chuẩn AVL.'
        : !guessedCorrect
          ? `Nhận xét tính AVL chưa đúng (thực tế: ${refIsAVL ? 'là AVL' : 'chưa là AVL'}). ${cCheck.summary}`
          : cCheck.summary;

    const baseD = treeC ?? exam.balancedTree;
    const expectedD = getTreeValues(baseD).filter((v) => !exam.deleteValues.includes(v));
    const dCheck = validateAnswer(treeD, expectedD, { requireAVL: deleteMode === 'avl' });
    const scoreD = dCheck.valid
      ? 0.5
      : validateBST(treeD).valid && deletedSoFarD.length === exam.deleteValues.length
        ? 0.25
        : 0;
    const noteD = dCheck.valid
      ? `Xóa đúng các node theo quy ước ${deleteMode === 'avl' ? 'duy trì AVL' : 'BST thông thường'}.`
      : dCheck.summary;

    const score3 = Number((scoreA + scoreB + scoreC + scoreD).toFixed(2));
    const score10 = Number(((score3 / 3) * 10).toFixed(2));
    const firstErrorPart = scoreA < 1 ? 'a' : scoreB < 0.5 ? 'b' : scoreC < 1 ? 'c' : scoreD < 0.5 ? 'd' : null;

    setGradeReport({
      partScores: { a: scoreA, b: scoreB, c: scoreC, d: scoreD },
      score3,
      score10,
      notes: { a: noteA, b: noteB, c: noteC, d: noteD },
      firstErrorPart,
    });
    setPhase('report');

    onRecordExam({
      examId: exam.id,
      seed: exam.seed,
      title: exam.title,
      score3,
      score10,
      partScores: { a: scoreA, b: scoreB, c: scoreC, d: scoreD },
      durationSec: elapsedSec,
      deleteMode,
      summary: `Đạt ${score3}/3 (${score10}/10) — ${exam.isSample ? 'Đề mẫu chuẩn' : exam.seed}.`,
    });
  };

  if (phase === 'setup') {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Cấu trúc đề thi đại học · Câu 2 (3,0 điểm)
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
            Thi mô phỏng BST &amp; AVL
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Trong lúc thi, hệ thống ẩn hoàn toàn gợi ý, ẩn Balance Factor tự động, không tô màu node mất cân bằng và chỉ chấm điểm sau khi nộp bài.
          </p>

          <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
            <div><strong>a) (1,0 điểm):</strong> Dựng cây BST từ thứ tự duyệt NLR.</div>
            <div><strong>b) (0,5 điểm):</strong> Thêm lần lượt các giá trị được yêu cầu vào cây ở câu a.</div>
            <div><strong>c) (1,0 điểm):</strong> Xác định tính tự cân bằng và thực hiện từng bước cân bằng AVL.</div>
            <div><strong>d) (0,5 điểm):</strong> Xóa lần lượt các giá trị khỏi cây sau khi cân bằng.</div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">Thời gian làm bài</div>
              <div className="flex flex-wrap gap-1.5">
                {[10, 15, 20, 30, 0].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTimeLimitMin(m)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                      timeLimitMin === m
                        ? 'border-blue-500 bg-blue-500/15 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {m === 0 ? 'Không giới hạn' : `${m} phút`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">Quy ước câu d</div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setDeleteMode('avl')}
                  className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                    deleteMode === 'avl'
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  Duy trì AVL (mặc định)
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteMode('bst')}
                  className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                    deleteMode === 'bst'
                      ? 'border-blue-500 bg-blue-500/15 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  Xóa BST thường
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => startExam(true)}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              Làm đề thi mẫu chuẩn (41, 20, 11...)
            </button>
            <button
              type="button"
              onClick={() => startExam(false)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Shuffle className="h-4 w-4" />
              Sinh đề thi ngẫu nhiên
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'report' && gradeReport) {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Kết quả thi mô phỏng · {exam.seed} · Thời gian: {formatDuration(elapsedSec)}
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                {gradeReport.score3} / 3,0 điểm{' '}
                <span className="font-mono text-base font-medium text-blue-600 dark:text-blue-400">
                  (Quy đổi: {gradeReport.score10} / 10)
                </span>
              </h2>
              {gradeReport.firstErrorPart && (
                <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">
                  Vị trí bắt đầu mắc lỗi: Câu {gradeReport.firstErrorPart}. Hãy xem phân tích kéo theo bên dưới.
                </p>
              )}
            </div>
            <div className="no-print flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Printer className="h-4 w-4" />
                In / Xuất PDF
              </button>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                Thi đề khác
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-4">
            {[
              { key: 'a', title: 'Câu a — Dựng NLR', max: 1.0, val: gradeReport.partScores.a, note: gradeReport.notes.a },
              { key: 'b', title: 'Câu b — Thêm node', max: 0.5, val: gradeReport.partScores.b, note: gradeReport.notes.b },
              { key: 'c', title: 'Câu c — Cân bằng AVL', max: 1.0, val: gradeReport.partScores.c, note: gradeReport.notes.c },
              { key: 'd', title: 'Câu d — Xóa node', max: 0.5, val: gradeReport.partScores.d, note: gradeReport.notes.d },
            ].map((item) => {
              const perfect = item.val >= item.max;
              return (
                <div
                  key={item.key}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-white">
                    <span>{item.title}</span>
                    {perfect ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500" />
                    )}
                  </div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums">
                    {item.val} / {item.max}
                  </div>
                  <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-400">{item.note}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Side-by-side learner vs reference */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="mb-2 text-xs font-semibold text-slate-900 dark:text-white">
              Câu a — Đáp án tham khảo (NLR: {exam.nlr.join(', ')})
            </h3>
            <TreeCanvas root={exam.initialTree} compact minHeight={260} showToolbar={false} />
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="mb-2 text-xs font-semibold text-slate-900 dark:text-white">
              Câu a — Bài làm của bạn
            </h3>
            <TreeCanvas root={treeA} compact minHeight={260} showToolbar={false} />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="mb-2 text-xs font-semibold text-slate-900 dark:text-white">
              Câu c — Cây AVL tham khảo sau khi cân bằng
            </h3>
            <TreeCanvas root={exam.balancedTree} compact minHeight={260} showToolbar={false} showBF showImbalanceColors />
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="mb-2 text-xs font-semibold text-slate-900 dark:text-white">
              Câu c — Bài làm của bạn ({rotationHistoryC.length} phép xoay)
            </h3>
            <TreeCanvas root={treeC} compact minHeight={260} showToolbar={false} showBF showImbalanceColors />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="mb-2 text-xs font-semibold text-slate-900 dark:text-white">
              Câu d — Cây tham khảo sau khi xóa [{exam.deleteValues.join(', ')}] ({deleteMode.toUpperCase()})
            </h3>
            <TreeCanvas
              root={deleteMode === 'avl' ? exam.afterDeleteAVL : exam.afterDeleteBST}
              compact
              minHeight={260}
              showToolbar={false}
              showBF
            />
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="mb-2 text-xs font-semibold text-slate-900 dark:text-white">
              Câu d — Bài làm của bạn
            </h3>
            <TreeCanvas root={treeD} compact minHeight={260} showToolbar={false} showBF />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900/70">
          <h3 className="mb-2 font-semibold text-slate-900 dark:text-white">
            Trình tự cân bằng tham khảo câu c ({exam.balanceSteps.length} phép xoay)
          </h3>
          <ol className="space-y-1 text-slate-600 dark:text-slate-300">
            {exam.balanceSteps.map((s, i) => (
              <li key={i}>
                <span className="mr-1.5 font-mono font-semibold text-violet-600 dark:text-violet-400">{i + 1}.</span>
                {s.description}
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  // RUNNING EXAM (strictly blind — NO hints, NO BF, NO warning colors, NO instant grading)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'a', label: 'a) Dựng NLR (1,0đ)' },
            { id: 'b', label: 'b) Thêm node (0,5đ)' },
            { id: 'c', label: 'c) Cân bằng (1,0đ)' },
            { id: 'd', label: 'd) Xóa node (0,5đ)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => goToPart(tab.id as ExamPart)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                activePart === tab.id
                  ? 'bg-slate-900 text-white dark:bg-blue-600'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
            <Clock className="h-4 w-4 text-amber-500" />
            {timeLimitMin > 0 ? formatDuration(remainingSec) : formatDuration(elapsedSec)}
          </div>
          <button
            type="button"
            onClick={handleSubmit}
            className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            Nộp bài &amp; chấm điểm
          </button>
        </div>
      </div>

      {/* Part A */}
      {activePart === 'a' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900/70">
            <div className="font-semibold text-slate-900 dark:text-white">
              Câu a) Hãy vẽ cây nhị phân tìm kiếm sao cho khi duyệt NLR thu được dãy:
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-blue-600 dark:text-blue-400">
              {exam.nlr.join(', ')}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {remainingBankA.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSelectedBankA(v)}
                  className={`rounded border px-2.5 py-1 font-mono text-xs font-semibold ${
                    (selectedBankA ?? remainingBankA[0]) === v
                      ? 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <TreeCanvas
            root={treeA}
            selectedValue={selectedNode}
            onSelectNode={(v) => setSelectedNode((p) => (p === v ? null : v))}
            showSlots={remainingBankA.length > 0}
            onClickSlot={handleSlotA}
            onClickEmptyRoot={() => {
              const v = selectedBankA ?? remainingBankA[0];
              if (v !== undefined) setTreeA(attachNodeAtSlot(null, null, 'root', v));
            }}
            minHeight={440}
          />
          <div className="flex justify-between">
            <button
              type="button"
              disabled={selectedNode === null}
              onClick={() => {
                if (selectedNode !== null) setTreeA(removeSubtreeByValue(treeA, selectedNode));
                setSelectedNode(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-600 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa node đang chọn
            </button>
            <button
              type="button"
              onClick={() => goToPart('b')}
              className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-medium text-white"
            >
              Chuyển sang câu b →
            </button>
          </div>
        </div>
      )}

      {/* Part B */}
      {activePart === 'b' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900/70">
            <div className="font-semibold text-slate-900 dark:text-white">
              Câu b) Thêm lần lượt các giá trị sau vào cây câu a:
            </div>
            <div className="mt-2 flex gap-2">
              {exam.insertValues.map((v, i) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSelectedInsertIdxB(i)}
                  className={`rounded-lg border px-3 py-1 font-mono text-xs font-semibold ${
                    selectedInsertIdxB === i
                      ? 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  INSERT({v})
                </button>
              ))}
            </div>
          </div>
          <TreeCanvas
            root={treeB}
            showSlots
            onClickSlot={handleSlotB}
            minHeight={440}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => goToPart('c')}
              className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-medium text-white"
            >
              Chuyển sang câu c →
            </button>
          </div>
        </div>
      )}

      {/* Part C */}
      {activePart === 'c' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_300px]">
          <TreeCanvas
            root={treeC}
            selectedValue={selectedNode}
            onSelectNode={(v) => setSelectedNode((p) => (p === v ? null : v))}
            minHeight={460}
          />
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Câu c) Cây câu b có phải cây AVL không?
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAnswerCIsAVL('yes')}
                className={`rounded-lg border py-1.5 font-medium ${
                  answerCIsAVL === 'yes'
                    ? 'border-blue-500 bg-blue-500/15 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Có (AVL)
              </button>
              <button
                type="button"
                onClick={() => setAnswerCIsAVL('no')}
                className={`rounded-lg border py-1.5 font-medium ${
                  answerCIsAVL === 'no'
                    ? 'border-blue-500 bg-blue-500/15 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Không
              </button>
            </div>
            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="mb-2 text-slate-600 dark:text-slate-400">
                Chọn node ({selectedNode ?? 'chưa chọn'}) và thực hiện xoay (BF tự động đang ẩn trong chế độ thi):
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleRotatePart('c', 'L')}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-violet-600 py-2 font-medium text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Xoay Trái
                </button>
                <button
                  type="button"
                  onClick={() => handleRotatePart('c', 'R')}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-violet-600 py-2 font-medium text-white"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Xoay Phải
                </button>
              </div>
              <button
                type="button"
                disabled={historyC.length === 0}
                onClick={() => {
                  setTreeC(historyC[historyC.length - 1]);
                  setHistoryC((h) => h.slice(0, -1));
                }}
                className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 disabled:opacity-40 dark:border-slate-700"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Hoàn tác
              </button>
            </div>
            <button
              type="button"
              onClick={() => goToPart('d')}
              className="w-full rounded-lg bg-blue-600 py-2 font-medium text-white"
            >
              Chuyển sang câu d →
            </button>
          </div>
        </div>
      )}

      {/* Part D */}
      {activePart === 'd' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_300px]">
          <TreeCanvas
            root={treeD}
            selectedValue={selectedNode}
            onSelectNode={(v) => setSelectedNode((p) => (p === v ? null : v))}
            minHeight={460}
          />
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Câu d) Xóa lần lượt ({deleteMode === 'avl' ? 'duy trì AVL' : 'BST thông thường'})
            </h3>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setDeleteMethodD('successor')}
                className={`flex-1 rounded-lg border py-1 font-medium ${deleteMethodD === 'successor' ? 'border-blue-500 bg-blue-500/15' : 'border-slate-200 dark:border-slate-700'}`}
              >
                Successor
              </button>
              <button
                type="button"
                onClick={() => setDeleteMethodD('predecessor')}
                className={`flex-1 rounded-lg border py-1 font-medium ${deleteMethodD === 'predecessor' ? 'border-blue-500 bg-blue-500/15' : 'border-slate-200 dark:border-slate-700'}`}
              >
                Predecessor
              </button>
            </div>
            <div className="space-y-2">
              {exam.deleteValues.map((v) => (
                <button
                  key={v}
                  type="button"
                  disabled={deletedSoFarD.includes(v)}
                  onClick={() => handleDeleteD(v)}
                  className="w-full rounded-lg border border-red-500/40 bg-red-500/10 py-2 font-mono font-semibold text-red-700 disabled:opacity-40 dark:text-red-300"
                >
                  {deletedSoFarD.includes(v) ? `Đã xóa ${v}` : `DELETE(${v})`}
                </button>
              ))}
            </div>
            {deleteMode === 'avl' && (
              <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400">
                  Cân bằng lại nếu cần (node: {selectedNode ?? 'chưa chọn'}):
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRotatePart('d', 'L')}
                    className="rounded-lg bg-violet-600 py-2 font-medium text-white"
                  >
                    Xoay Trái
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRotatePart('d', 'R')}
                    className="rounded-lg bg-violet-600 py-2 font-medium text-white"
                  >
                    Xoay Phải
                  </button>
                </div>
              </div>
            )}
            <button
              type="button"
              disabled={historyD.length === 0}
              onClick={() => {
                setTreeD(historyD[historyD.length - 1]);
                setHistoryD((h) => h.slice(0, -1));
              }}
              className="w-full rounded-lg border border-slate-200 py-1.5 disabled:opacity-40 dark:border-slate-700"
            >
              Hoàn tác câu d
            </button>
            {rotationHistoryD.length > 0 && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Đã xoay {rotationHistoryD.length} lần trong câu d.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
