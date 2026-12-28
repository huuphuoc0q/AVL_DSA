import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, RotateCw, Trash2 } from 'lucide-react';
import { formatDuration, getSkillStats } from '../core/storage';
import type { ModuleId, UserProgress } from '../core/types';

interface AnalyticsModuleProps {
  progress: UserProgress;
  onRetryModule: (module: ModuleId, seed?: string) => void;
  onResolveError: (id: string) => void;
  onClearHistory: () => void;
}

export function AnalyticsModule({
  progress,
  onRetryModule,
  onResolveError,
  onClearHistory,
}: AnalyticsModuleProps) {
  const skillStats = getSkillStats(progress.attempts);
  const progressSeries = [...progress.attempts]
    .slice(0, 20)
    .reverse()
    .map((a, idx) => ({
      step: `#${idx + 1}`,
      score: a.score,
      time: a.durationSec,
    }));

  const weakSkills = skillStats
    .filter((s) => s.total > 0 && s.accuracy < 80)
    .sort((a, b) => a.accuracy - b.accuracy);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="mb-1 font-display text-base font-semibold text-slate-900 dark:text-white">
            Tỷ lệ chính xác theo 12 kỹ năng (%)
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Dựa trên toàn bộ lịch sử bài tập đã lưu trên trình duyệt (LocalStorage).
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillStats} margin={{ top: 8, right: 8, left: -16, bottom: 28 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis
                  dataKey="short"
                  angle={-30}
                  textAnchor="end"
                  tick={{ fontSize: 10, fill: '#94A3B8' }}
                  interval={0}
                />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#F1F5F9',
                  }}
                />
                <Bar dataKey="accuracy" name="Chính xác (%)" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="mb-1 font-display text-base font-semibold text-slate-900 dark:text-white">
            Biểu đồ tiến độ điểm số (20 bài gần nhất)
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Theo dõi sự cải thiện qua từng lượt luyện tập.
          </p>
          {progressSeries.length === 0 ? (
            <div className="flex h-72 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
              Hoàn thành bài tập đầu tiên để hiển thị biểu đồ tiến độ.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progressSeries} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="step" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #334155',
                      borderRadius: 8,
                      fontSize: 12,
                      color: '#F1F5F9',
                    }}
                  />
                  <Line type="monotone" dataKey="score" name="Điểm (%)" stroke="#10B981" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Avg time table + Recommendations */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Error Notebook — Sổ tay lỗi sai ({progress.errorNotebook.filter((e) => !e.resolved).length} chưa khắc phục)
            </h2>
          </div>
          {progress.errorNotebook.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Chưa có lỗi sai nào được ghi nhận. Khi bạn trả lời sai ở các module thực hành, hệ thống sẽ tự lưu tại đây để luyện tập lại.
            </p>
          ) : (
            <div className="space-y-2.5">
              {progress.errorNotebook.slice(0, 30).map((entry) => (
                <div
                  key={entry.id}
                  className={`flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3.5 text-xs ${
                    entry.resolved
                      ? 'border-emerald-500/25 bg-emerald-500/5 opacity-75'
                      : 'border-red-500/25 bg-red-500/5'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {entry.title}
                      {entry.seed && (
                        <span className="ml-2 font-mono text-[11px] font-normal text-slate-500">
                          {entry.seed}
                        </span>
                      )}
                    </div>
                    <div className="text-red-600 dark:text-red-400">Lỗi: {entry.mistake}</div>
                    <div className="text-slate-600 dark:text-slate-300">Sửa: {entry.correction}</div>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onRetryModule(entry.module, entry.seed)}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-blue-500"
                    >
                      <RotateCw className="h-3 w-3" />
                      Luyện lại
                    </button>
                    {!entry.resolved && (
                      <button
                        type="button"
                        onClick={() => onResolveError(entry.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Đã hiểu
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Đề xuất bài tập theo điểm yếu
            </h3>
            {weakSkills.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Hiện chưa phát hiện kỹ năng yếu. Tiếp tục luyện thêm đề Hard / Expert trong AVL Challenge.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {weakSkills.map((s) => (
                  <li key={s.skill} className="flex items-center justify-between gap-2">
                    <span className="text-slate-700 dark:text-slate-300">
                      {s.label} ({s.accuracy}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => onRetryModule(s.module)}
                      className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Luyện
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="mb-2 font-display text-sm font-semibold text-slate-900 dark:text-white">
              Thời gian làm trung bình
            </h3>
            <div className="space-y-1.5 text-xs">
              {skillStats
                .filter((s) => s.total > 0)
                .map((s) => (
                  <div key={s.skill} className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">{s.label}</span>
                    <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatDuration(s.avgSec)}
                    </span>
                  </div>
                ))}
              {skillStats.every((s) => s.total === 0) && (
                <p className="text-slate-500 dark:text-slate-400">Chưa có dữ liệu.</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
            <h3 className="mb-2 font-display text-sm font-semibold text-slate-900 dark:text-white">
              Lịch sử thi mô phỏng ({progress.examResults.length})
            </h3>
            {progress.examResults.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">Chưa có bài thi nào được nộp.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {progress.examResults.slice(0, 6).map((ex) => (
                  <li key={ex.id} className="border-b border-slate-100 pb-2 last:border-none dark:border-slate-800">
                    <div className="flex justify-between font-semibold">
                      <span className="truncate text-slate-800 dark:text-slate-200">{ex.seed}</span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {ex.score3}/3 ({ex.score10})
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      a:{ex.partScores.a} · b:{ex.partScores.b} · c:{ex.partScores.c} · d:{ex.partScores.d}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-500/30 py-2 text-xs font-medium text-red-600 hover:bg-red-500/10 dark:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Xóa toàn bộ lịch sử học tập
          </button>
        </div>
      </div>
    </div>
  );
}
