import { ArrowRight, PlayCircle } from 'lucide-react';
import { formatDuration, getSkillStats } from '../core/storage';
import type { CompetencyLevel, ModuleId, UserProgress } from '../core/types';

interface DashboardModuleProps {
  progress: UserProgress;
  onNavigate: (module: ModuleId, seed?: string) => void;
}

const LEVELS: Array<{ level: CompetencyLevel; desc: string; color: string }> = [
  { level: 'FOUNDATION', desc: 'Kiến thức và thao tác BST cơ bản', color: 'text-blue-600 dark:text-blue-400' },
  { level: 'DEVELOPMENT', desc: 'Thêm, xóa node và tính BF', color: 'text-amber-600 dark:text-amber-400' },
  { level: 'ADVANCED', desc: 'Các phép xoay và cân bằng AVL', color: 'text-violet-600 dark:text-violet-400' },
  { level: 'MASTERY', desc: 'Bài tập tổng hợp và thi mô phỏng', color: 'text-emerald-600 dark:text-emerald-400' },
];

export function DashboardModule({ progress, onNavigate }: DashboardModuleProps) {
  const totalAttempts = progress.attempts.length;
  const correctAttempts = progress.attempts.filter((a) => a.correct).length;
  const accuracy = totalAttempts ? Math.round((correctAttempts / totalAttempts) * 100) : 0;
  const avgScore = totalAttempts
    ? Math.round(progress.attempts.reduce((s, a) => s + a.score, 0) / totalAttempts)
    : 0;
  const examCount = progress.examResults.length;
  const avgExam10 = examCount
    ? (progress.examResults.reduce((s, e) => s + e.score10, 0) / examCount).toFixed(1)
    : '—';

  const skillStats = getSkillStats(progress.attempts);
  const weakSkills = skillStats
    .filter((s) => s.total > 0 && s.accuracy < 80)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 4);

  const levelMastery = (level: CompetencyLevel) => {
    const subset = skillStats.filter((s) => s.level === level);
    if (subset.length === 0) return 0;
    const practiced = subset.filter((s) => s.total > 0);
    if (practiced.length === 0) return 0;
    return Math.round(practiced.reduce((sum, s) => sum + s.accuracy, 0) / subset.length);
  };

  return (
    <div className="space-y-6">
      {/* Hero overview banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="max-w-2xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Binary Search Tree &amp; AVL Tree · Phòng thực hành tương tác
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            PHUOC DATA STRUCTURES LAB
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Hệ thống sinh đề không giới hạn giúp bạn tự thao tác, kiểm tra, phân tích lỗi sai và thành thạo BST cùng cây cân bằng AVL trước kỳ thi học phần.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {progress.activeDraft && (
            <button
              type="button"
              onClick={() => onNavigate(progress.activeDraft!.module, progress.activeDraft?.seed)}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
            >
              <PlayCircle className="h-4 w-4" />
              Tiếp tục: {progress.activeDraft.label}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('avl-challenge')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
          >
            Vào AVL Challenge
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        {[
          { label: 'Bài tập đã làm', val: String(totalAttempts) },
          { label: 'Tỷ lệ chính xác', val: totalAttempts ? `${accuracy}%` : '—' },
          { label: 'Thời gian luyện', val: formatDuration(progress.totalPracticeSec) },
          { label: 'Chuỗi ngày học', val: `${progress.streakDays} ngày` },
          { label: 'Đề thi hoàn thành', val: String(examCount) },
          { label: 'Điểm TB (Bài / Thi)', val: `${totalAttempts ? avgScore : '—'} / ${avgExam10}` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</div>
            <div className="mt-1.5 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
              {kpi.val}
            </div>
          </div>
        ))}
      </div>

      {/* Four Competency Levels */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
        <h2 className="mb-4 font-display text-base font-semibold text-slate-900 dark:text-white">
          Bốn cấp độ năng lực
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {LEVELS.map((lv) => {
            const pct = levelMastery(lv.level);
            return (
              <div
                key={lv.level}
                className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-mono font-bold ${lv.color}`}>{lv.level}</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    {pct}%
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{lv.desc}</p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Skill Mastery + Recommended Review */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Mức độ thành thạo từng kỹ năng
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Xem phân tích chi tiết
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-medium">Kỹ năng</th>
                  <th className="py-2 pr-3 text-right font-medium">Số bài</th>
                  <th className="py-2 pr-3 text-right font-medium">Chính xác</th>
                  <th className="py-2 text-right font-medium">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {skillStats.map((st) => (
                  <tr key={st.skill} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="py-2 pr-3 font-medium text-slate-800 dark:text-slate-200">
                      {st.label}
                    </td>
                    <td className="py-2 pr-3 text-right font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                      {st.total}
                    </td>
                    <td className="py-2 pr-3 text-right font-mono font-semibold tabular-nums">
                      <span
                        className={
                          st.total === 0
                            ? 'text-slate-400'
                            : st.accuracy >= 80
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : st.accuracy >= 50
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-red-500'
                        }
                      >
                        {st.total === 0 ? '—' : `${st.accuracy}%`}
                      </span>
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate(st.module)}
                        className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Luyện tập
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Đề xuất ôn tập
            </h2>
            {weakSkills.length > 0 ? (
              <ul className="mt-3 space-y-2.5 text-xs">
                {weakSkills.map((ws) => (
                  <li
                    key={ws.skill}
                    className="flex items-center justify-between gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{ws.label}</div>
                      <div className="font-mono text-[11px] text-red-500 tabular-nums">
                        Độ chính xác: {ws.accuracy}% ({ws.correct}/{ws.total})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(ws.module)}
                      className="rounded-lg bg-slate-900 px-2.5 py-1.5 font-medium text-white dark:bg-blue-600 whitespace-nowrap"
                    >
                      Ôn lại
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <p>Bắt đầu lộ trình luyện tập chuẩn bằng ba module trọng tâm:</p>
                <div className="space-y-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('traversal')}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span>1. Dựng BST từ NLR mẫu</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('avl-challenge')}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span>2. Cân bằng cây AVL ngẫu nhiên</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('exam')}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span>3. Thi thử Câu 2 (3 điểm)</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Lỗi gần đây trong Sổ tay lỗi sai
            </h2>
            {progress.errorNotebook.filter((e) => !e.resolved).length === 0 ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Chưa có lỗi sai nào cần khắc phục.
              </p>
            ) : (
              <ul className="mt-2.5 space-y-2 text-xs">
                {progress.errorNotebook
                  .filter((e) => !e.resolved)
                  .slice(0, 3)
                  .map((err) => (
                    <li
                      key={err.id}
                      className="border-b border-slate-100 pb-2 last:border-none dark:border-slate-800"
                    >
                      <div className="font-medium text-slate-800 dark:text-slate-200">{err.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{err.mistake}</div>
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
