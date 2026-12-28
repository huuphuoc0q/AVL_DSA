import { Lightbulb } from 'lucide-react';
import type { HintSet } from '../core/types';

interface HintPanelProps {
  hints: HintSet;
  unlockedLevel: number;
  onUnlockNext: () => void;
  disabled?: boolean;
}

const LEVEL_TITLES = [
  'Cấp 1 — Quy tắc cần dùng',
  'Cấp 2 — Khu vực cần kiểm tra',
  'Cấp 3 — Node mất cân bằng',
  'Cấp 4 — Phép xoay và lời giải tham khảo',
];

export function HintPanel({ hints, unlockedLevel, onUnlockNext, disabled = false }: HintPanelProps) {
  const texts = [hints.level1, hints.level2, hints.level3, hints.level4];

  return (
    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Lightbulb className="h-4 w-4 text-amber-500" />
          <span>Gợi ý thông minh</span>
        </div>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {unlockedLevel}/4
        </span>
      </div>

      {unlockedLevel > 0 ? (
        <div className="space-y-2">
          {texts.slice(0, unlockedLevel).map((txt, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-2.5 text-xs leading-relaxed text-slate-800 dark:text-slate-200"
            >
              <div className="mb-1 font-semibold text-amber-700 dark:text-amber-300">
                {LEVEL_TITLES[idx]}
              </div>
              <p>{txt}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Gợi ý mở từng cấp để bạn tự tư duy trước khi xem lời giải. Số lần dùng gợi ý sẽ được ghi nhận.
        </p>
      )}

      {unlockedLevel < 4 && (
        <button
          type="button"
          disabled={disabled}
          onClick={onUnlockNext}
          className="w-full rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-500/20 disabled:opacity-50 dark:text-amber-300"
        >
          {unlockedLevel === 0 ? 'Mở gợi ý cấp 1' : `Mở gợi ý cấp ${unlockedLevel + 1}`}
        </button>
      )}
    </div>
  );
}
