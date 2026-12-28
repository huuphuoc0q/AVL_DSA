import { useMemo, useState } from 'react';
import { CheckCircle2, Shuffle, XCircle } from 'lucide-react';
import { type BFInputValue, TreeCanvas } from '../components/TreeCanvas';
import { annotateTree, getTreeValues } from '../core/bst';
import { generateRandomBST } from '../core/generators';
import type { ErrorNotebookEntry, ExerciseAttempt, ImbalanceCase } from '../core/types';

interface BalanceFactorModuleProps {
  onRecordAttempt: (attempt: Omit<ExerciseAttempt, 'id' | 'timestamp'>) => void;
  onRecordError: (entry: Omit<ErrorNotebookEntry, 'id' | 'timestamp' | 'resolved'>) => void;
}

export function BalanceFactorModule({ onRecordAttempt, onRecordError }: BalanceFactorModuleProps) {
  const [mode, setMode] = useState<'full' | 'single'>('full');
  const [nodeCount, setNodeCount] = useState(9);
  const [data, setData] = useState(() => generateRandomBST(9));
  const [inputs, setInputs] = useState<Record<number, BFInputValue>>({});
  const [markedImbalanced, setMarkedImbalanced] = useState<Set<number>>(new Set());
  const [isAVLGuess, setIsAVLGuess] = useState<boolean | null>(null);
  const [caseGuess, setCaseGuess] = useState<ImbalanceCase>(null);
  const [checked, setChecked] = useState(false);
  const [checkResults, setCheckResults] = useState<Record<number, { hOk: boolean; bfOk: boolean }> | undefined>(undefined);
  const [startTime, setStartTime] = useState(() => Date.now());
  const [summary, setSummary] = useState<{ ok: boolean; text: string } | null>(null);

  const annotations = useMemo(() => annotateTree(data.tree), [data.tree]);
  const allValues = useMemo(() => getTreeValues(data.tree), [data.tree]);
  const actualImbalanced = useMemo(() => {
    const arr: number[] = [];
    annotations.forEach((info) => {
      if (info.imbalanced) arr.push(info.value);
    });
    return arr;
  }, [annotations]);

  const targetNodeValue = useMemo(() => {
    if (actualImbalanced.length > 0) return actualImbalanced[0];
    return data.tree.value;
  }, [actualImbalanced, data.tree.value]);

  const targetAnnotation = annotations.get(targetNodeValue)!;

  const generateNew = (count = nodeCount) => {
    const next = generateRandomBST(count);
    setData(next);
    setInputs({});
    setMarkedImbalanced(new Set());
    setIsAVLGuess(null);
    setCaseGuess(null);
    setChecked(false);
    setCheckResults(undefined);
    setSummary(null);
    setStartTime(Date.now());
  };

  const handleToggleImbalanced = (val: number) => {
    if (checked) return;
    setMarkedImbalanced((prev) => {
      const next = new Set(prev);
      if (next.has(val)) next.delete(val);
      else next.add(val);
      return next;
    });
  };

  const handleChangeInput = (val: number, field: 'h' | 'bf', txt: string) => {
    setInputs((prev) => ({
      ...prev,
      [val]: { h: prev[val]?.h ?? '', bf: prev[val]?.bf ?? '', [field]: txt },
    }));
  };

  const handleCheck = () => {
    const dur = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    if (mode === 'single') {
      const entry = inputs[targetNodeValue] ?? { h: '', bf: '' };
      const hOk = parseInt(entry.h, 10) === targetAnnotation.height;
      const bfOk = parseInt(entry.bf.replace('+', ''), 10) === targetAnnotation.bf;
      const caseOk = !targetAnnotation.imbalanced || caseGuess === targetAnnotation.imbalanceCase;
      setCheckResults({ [targetNodeValue]: { hOk, bfOk } });
      setChecked(true);
      const ok = hOk && bfOk && caseOk;
      setSummary({
        ok,
        text: ok
          ? `Chính xác tại node ${targetNodeValue}: h = ${targetAnnotation.height}, BF = ${targetAnnotation.bf}${targetAnnotation.imbalanceCase ? `, dạng ${targetAnnotation.imbalanceCase}` : ''}.`
          : `Đáp án tại node ${targetNodeValue}: h = ${targetAnnotation.height}, BF = ${targetAnnotation.bf}${targetAnnotation.imbalanceCase ? `, dạng ${targetAnnotation.imbalanceCase}` : ''}.`,
      });
      onRecordAttempt({
        skill: 'balance-factor',
        module: 'balance-factor',
        correct: ok,
        score: ok ? 100 : (hOk ? 35 : 0) + (bfOk ? 40 : 0),
        durationSec: dur,
        hintsUsed: 0,
        seed: data.seed,
        summary: `Tính h & BF tại node ${targetNodeValue} (${ok ? 'đúng' : 'sai'}).`,
      });
      if (!ok) {
        onRecordError({
          skill: 'balance-factor',
          module: 'balance-factor',
          title: `BF tại node ${targetNodeValue}`,
          mistake: `Nhập h=${entry.h || '?'}, BF=${entry.bf || '?'}, dạng=${caseGuess || 'chưa chọn'}`,
          correction: `Đúng là h=${targetAnnotation.height}, BF=${targetAnnotation.bf}${targetAnnotation.imbalanceCase ? `, dạng ${targetAnnotation.imbalanceCase}` : ''}.`,
          seed: data.seed,
        });
      }
      return;
    }

    // Full tree check
    const results: Record<number, { hOk: boolean; bfOk: boolean }> = {};
    let rightCount = 0;
    for (const v of allValues) {
      const ann = annotations.get(v)!;
      const entry = inputs[v] ?? { h: '', bf: '' };
      const hOk = parseInt(entry.h, 10) === ann.height;
      const bfOk = parseInt(entry.bf.replace('+', ''), 10) === ann.bf;
      results[v] = { hOk, bfOk };
      if (hOk) rightCount += 1;
      if (bfOk) rightCount += 1;
    }
    const maxScore = allValues.length * 2;
    const actualIsAVL = actualImbalanced.length === 0;
    const avlOk = isAVLGuess === actualIsAVL;
    const imbSetOk =
      markedImbalanced.size === actualImbalanced.length &&
      actualImbalanced.every((v) => markedImbalanced.has(v));
    const caseOk = actualImbalanced.length === 0 || caseGuess === targetAnnotation.imbalanceCase;
    const allOk = rightCount === maxScore && avlOk && imbSetOk && caseOk;

    setCheckResults(results);
    setChecked(true);
    setSummary({
      ok: allOk,
      text: `Đúng ${rightCount}/${maxScore} ô (h & BF). Nhận diện AVL: ${avlOk ? 'Đúng' : 'Sai'}. Chọn node mất cân bằng: ${imbSetOk ? 'Đúng' : `Cần chọn [${actualImbalanced.join(', ') || 'không có'}]`}.`,
    });

    onRecordAttempt({
      skill: 'balance-factor',
      module: 'balance-factor',
      correct: allOk,
      score: Math.round((rightCount / Math.max(1, maxScore)) * 80 + (avlOk ? 10 : 0) + (imbSetOk ? 10 : 0)),
      durationSec: dur,
      hintsUsed: 0,
      seed: data.seed,
      summary: `Tính BF toàn cây ${allValues.length} node (${rightCount}/${maxScore} ô đúng).`,
    });
    if (!allOk) {
      onRecordError({
        skill: 'balance-factor',
        module: 'balance-factor',
        title: `Balance Factor · ${data.seed}`,
        mistake: `Đúng ${rightCount}/${maxScore} ô, chọn thiếu/sai node mất cân bằng.`,
        correction: `Node mất cân bằng thực tế: [${actualImbalanced.join(', ') || 'Không có (cây là AVL)'}].`,
        seed: data.seed,
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => { setMode('full'); generateNew(nodeCount); }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              mode === 'full' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Toàn bộ cây
          </button>
          <button
            type="button"
            onClick={() => { setMode('single'); generateNew(nodeCount); }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              mode === 'single' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Chỉ 1 node chỉ định
          </button>
          <div className="flex items-center gap-2 pl-2 text-xs text-slate-600 dark:text-slate-300">
            <span>Số node: {nodeCount}</span>
            <input
              type="range"
              min={5}
              max={20}
              value={nodeCount}
              onChange={(e) => setNodeCount(Number(e.target.value))}
              className="w-24 accent-blue-600"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => generateNew(nodeCount)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          <Shuffle className="h-3.5 w-3.5" />
          Sinh cây mới
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_300px]">
        <div className="space-y-3">
          <TreeCanvas
            root={data.tree}
            targetValues={mode === 'single' ? [targetNodeValue] : []}
            selectedImbalancedSet={mode === 'full' ? markedImbalanced : undefined}
            onSelectNode={mode === 'full' ? handleToggleImbalanced : undefined}
            bfInputs={mode === 'full' ? inputs : undefined}
            onChangeBFInput={mode === 'full' ? handleChangeInput : undefined}
            bfCheckResults={checkResults}
            showBF={checked}
            showHeight={checked}
            showImbalanceColors={checked}
            minHeight={480}
          />
          {summary && (
            <div
              className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs ${
                summary.ok
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                  : 'border-red-500/40 bg-red-500/10 text-red-800 dark:text-red-200'
              }`}
            >
              {summary.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /> : <XCircle className="h-4 w-4 shrink-0 text-red-500" />}
              <span>{summary.text}</span>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Quy ước chiều cao &amp; BF
            </h3>
            <ul className="space-y-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">
              <li>h(rỗng) = -1</li>
              <li>h(node lá) = 0</li>
              <li>h(n) = 1 + max(h(L), h(R))</li>
              <li>BF(n) = h(L) − h(R)</li>
            </ul>

            {mode === 'single' ? (
              <div className="space-y-2.5 border-t border-slate-200 pt-3 dark:border-slate-800">
                <div className="text-xs font-semibold text-violet-600 dark:text-violet-400">
                  Tính tại node {targetNodeValue}:
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs text-slate-600 dark:text-slate-300">
                    Chiều cao h
                    <input
                      type="text"
                      value={inputs[targetNodeValue]?.h ?? ''}
                      onChange={(e) => handleChangeInput(targetNodeValue, 'h', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>
                  <label className="text-xs text-slate-600 dark:text-slate-300">
                    Hệ số BF
                    <input
                      type="text"
                      value={inputs[targetNodeValue]?.bf ?? ''}
                      onChange={(e) => handleChangeInput(targetNodeValue, 'bf', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="space-y-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
                <p className="text-slate-600 dark:text-slate-400">
                  Nhập trực tiếp <strong>h</strong> và <strong>BF</strong> cạnh mỗi node, rồi click chọn tất cả các node mất cân bằng.
                </p>
                <div className="font-mono text-[11px] text-red-500">
                  Đã đánh dấu: {markedImbalanced.size > 0 ? Array.from(markedImbalanced).join(', ') : 'chưa có'}
                </div>
                <div className="pt-1">
                  <div className="mb-1.5 font-medium text-slate-700 dark:text-slate-300">Cây có phải AVL không?</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAVLGuess(true)}
                      className={`rounded-lg border py-1.5 font-medium ${
                        isAVLGuess === true
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      Có (AVL)
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAVLGuess(false)}
                      className={`rounded-lg border py-1.5 font-medium ${
                        isAVLGuess === false
                          ? 'border-red-500 bg-red-500/20 text-red-700 dark:text-red-300'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      Không
                    </button>
                  </div>
                </div>
              </div>
            )}

            {actualImbalanced.length > 0 && (
              <div className="space-y-1.5 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
                <div className="font-medium text-slate-700 dark:text-slate-300">
                  Trường hợp tại node {targetNodeValue}:
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['LL', 'RR', 'LR', 'RL'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setCaseGuess(k)}
                      className={`rounded-lg border py-1 font-mono font-semibold ${
                        caseGuess === k
                          ? 'border-violet-500 bg-violet-500/20 text-violet-700 dark:text-violet-300'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleCheck}
              className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Kiểm tra đáp án
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
