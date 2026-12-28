import { useEffect, useState } from 'react';
import { Menu, Moon, Sun } from 'lucide-react';
import { NAV_ITEMS, Sidebar } from './components/Sidebar';
import {
  addSavedTree,
  appendAttempt,
  appendErrorEntry,
  appendExamResult,
  getDefaultProgress,
  loadProgress,
  removeSavedTree,
  resolveErrorEntry,
  saveProgress,
  setActiveDraft,
} from './core/storage';
import type {
  ErrorNotebookEntry,
  ExamResult,
  ExerciseAttempt,
  ModuleId,
  SavedTree,
  UserProgress,
} from './core/types';
import { AnalyticsModule } from './modules/AnalyticsModule';
import { AVLChallengeModule } from './modules/AVLChallengeModule';
import { AVLOperationsModule } from './modules/AVLOperationsModule';
import { AVLRotationModule } from './modules/AVLRotationModule';
import { BalanceFactorModule } from './modules/BalanceFactorModule';
import { BSTDeletionModule } from './modules/BSTDeletionModule';
import { BSTInsertionModule } from './modules/BSTInsertionModule';
import { DashboardModule } from './modules/DashboardModule';
import { ExamSimulationModule } from './modules/ExamSimulationModule';
import { KnowledgeModule } from './modules/KnowledgeModule';
import { SandboxModule } from './modules/SandboxModule';
import { TreeTraversalModule } from './modules/TreeTraversalModule';

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [pendingSeed, setPendingSeed] = useState<string | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync Tailwind v4 class-based dark mode with persisted preference
  useEffect(() => {
    const rootEl = document.documentElement;
    if (progress.theme === 'dark') {
      rootEl.classList.add('dark');
    } else {
      rootEl.classList.remove('dark');
    }
  }, [progress.theme]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const handleToggleTheme = () => {
    setProgress((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleNavigate = (module: ModuleId, seed?: string) => {
    setPendingSeed(seed);
    setActiveModule(module);
  };

  const handleRecordAttempt = (attempt: Omit<ExerciseAttempt, 'id' | 'timestamp'>) => {
    setProgress((prev) => appendAttempt(prev, attempt));
  };

  const handleRecordError = (entry: Omit<ErrorNotebookEntry, 'id' | 'timestamp' | 'resolved'>) => {
    setProgress((prev) => appendErrorEntry(prev, entry));
  };

  const handleRecordExam = (result: Omit<ExamResult, 'id' | 'timestamp'>) => {
    setProgress((prev) => appendExamResult(prev, result));
  };

  const handleUpdateDraft = (label: string, seed: string) => {
    setProgress((prev) =>
      setActiveDraft(prev, {
        module: 'avl-challenge',
        label,
        seed,
        updatedAt: Date.now(),
      })
    );
  };

  const handleSaveTree = (tree: SavedTree) => {
    setProgress((prev) => addSavedTree(prev, tree));
  };

  const handleDeleteSavedTree = (id: string) => {
    setProgress((prev) => removeSavedTree(prev, id));
  };

  const handleResolveError = (id: string) => {
    setProgress((prev) => resolveErrorEntry(prev, id));
  };

  const handleClearHistory = () => {
    setProgress((prev) => ({
      ...getDefaultProgress(),
      theme: prev.theme,
    }));
  };

  const activeNav = NAV_ITEMS.find((i) => i.id === activeModule) ?? NAV_ITEMS[0];
  const unresolvedErrors = progress.errorNotebook.filter((e) => !e.resolved).length;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <Sidebar
        active={activeModule}
        onSelect={(id) => handleNavigate(id)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        unresolvedErrors={unresolvedErrors}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean single-row top header */}
        <header className="no-print sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:px-6 dark:border-slate-800/80 dark:bg-[#0B1120]/90">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Mở menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 truncate">
              <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {activeNav.num}. {activeNav.label}
              </span>
              <span className="mx-2 hidden text-slate-300 sm:inline dark:text-slate-700">/</span>
              <span className="hidden text-xs text-slate-500 sm:inline dark:text-slate-400">
                {activeNav.sub}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => handleNavigate('avl-challenge')}
              className="hidden rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 sm:inline-flex dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Luyện AVL ngay
            </button>
            <button
              type="button"
              onClick={handleToggleTheme}
              title={progress.theme === 'dark' ? 'Chuyển Light Mode' : 'Chuyển Dark Mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Đổi giao diện Sáng / Tối"
            >
              {progress.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          {activeModule === 'dashboard' && (
            <DashboardModule progress={progress} onNavigate={handleNavigate} />
          )}
          {activeModule === 'knowledge' && <KnowledgeModule />}
          {activeModule === 'traversal' && (
            <TreeTraversalModule
              onRecordAttempt={handleRecordAttempt}
              onRecordError={handleRecordError}
            />
          )}
          {activeModule === 'bst-insert' && (
            <BSTInsertionModule
              onRecordAttempt={handleRecordAttempt}
              onRecordError={handleRecordError}
            />
          )}
          {activeModule === 'bst-delete' && (
            <BSTDeletionModule
              onRecordAttempt={handleRecordAttempt}
              onRecordError={handleRecordError}
            />
          )}
          {activeModule === 'balance-factor' && (
            <BalanceFactorModule
              onRecordAttempt={handleRecordAttempt}
              onRecordError={handleRecordError}
            />
          )}
          {activeModule === 'avl-rotation' && (
            <AVLRotationModule
              onRecordAttempt={handleRecordAttempt}
              onRecordError={handleRecordError}
            />
          )}
          {activeModule === 'avl-challenge' && (
            <AVLChallengeModule
              key={pendingSeed ?? 'default-avl'}
              initialSeed={pendingSeed}
              onRecordAttempt={handleRecordAttempt}
              onRecordError={handleRecordError}
              onUpdateDraft={handleUpdateDraft}
            />
          )}
          {activeModule === 'avl-operations' && (
            <AVLOperationsModule
              onRecordAttempt={handleRecordAttempt}
              onRecordError={handleRecordError}
            />
          )}
          {activeModule === 'exam' && (
            <ExamSimulationModule onRecordExam={handleRecordExam} />
          )}
          {activeModule === 'sandbox' && (
            <SandboxModule
              savedTrees={progress.savedTrees}
              onSaveTree={handleSaveTree}
              onDeleteSavedTree={handleDeleteSavedTree}
            />
          )}
          {activeModule === 'analytics' && (
            <AnalyticsModule
              progress={progress}
              onRetryModule={handleNavigate}
              onResolveError={handleResolveError}
              onClearHistory={handleClearHistory}
            />
          )}
        </main>
      </div>
    </div>
  );
}
