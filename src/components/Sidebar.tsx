import {
  Activity,
  BookOpen,
  Compass,
  FlaskConical,
  GitBranch,
  GraduationCap,
  Layers,
  LayoutDashboard,
  MinusCircle,
  PlusCircle,
  RefreshCw,
  Scale,
  Sliders,
  X,
} from 'lucide-react';
import type { ModuleId } from '../core/types';

export interface NavItem {
  id: ModuleId;
  num: string;
  label: string;
  sub: string;
  icon: typeof LayoutDashboard;
  group: 'overview' | 'bst' | 'avl' | 'assessment';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', num: '01', label: 'Dashboard', sub: 'Tổng quan học tập', icon: LayoutDashboard, group: 'overview' },
  { id: 'knowledge', num: '02', label: 'Knowledge', sub: 'Kiến thức trọng tâm', icon: BookOpen, group: 'overview' },
  { id: 'traversal', num: '03', label: 'Tree Traversal', sub: 'Duyệt và dựng cây', icon: GitBranch, group: 'bst' },
  { id: 'bst-insert', num: '04', label: 'BST Insertion', sub: 'Thêm node', icon: PlusCircle, group: 'bst' },
  { id: 'bst-delete', num: '05', label: 'BST Deletion', sub: 'Xóa node', icon: MinusCircle, group: 'bst' },
  { id: 'balance-factor', num: '06', label: 'Balance Factor', sub: 'Hệ số cân bằng', icon: Scale, group: 'bst' },
  { id: 'avl-rotation', num: '07', label: 'AVL Rotation', sub: 'Luyện phép xoay', icon: RefreshCw, group: 'avl' },
  { id: 'avl-challenge', num: '08', label: 'AVL Challenge', sub: 'Cân bằng cây ngẫu nhiên', icon: Compass, group: 'avl' },
  { id: 'avl-operations', num: '09', label: 'AVL Operations', sub: 'Thêm và xóa AVL', icon: Layers, group: 'avl' },
  { id: 'exam', num: '10', label: 'Exam Simulation', sub: 'Thi mô phỏng', icon: GraduationCap, group: 'assessment' },
  { id: 'sandbox', num: '11', label: 'Sandbox', sub: 'Thực hành tự do', icon: FlaskConical, group: 'assessment' },
  { id: 'analytics', num: '12', label: 'Analytics', sub: 'Phân tích & Sổ tay lỗi', icon: Activity, group: 'assessment' },
];

const GROUPS: Array<{ key: NavItem['group']; label: string }> = [
  { key: 'overview', label: 'Tổng quan & Lý thuyết' },
  { key: 'bst', label: 'Cây BST & Hệ số BF' },
  { key: 'avl', label: 'Cân bằng AVL' },
  { key: 'assessment', label: 'Thi thử & Phân tích' },
];

interface SidebarProps {
  active: ModuleId;
  onSelect: (id: ModuleId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  unresolvedErrors: number;
}

export function Sidebar({ active, onSelect, mobileOpen, onCloseMobile, unresolvedErrors }: SidebarProps) {
  const renderNav = () => (
    <div className="flex h-full flex-col bg-white dark:bg-[#0D1426]">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800/80">
        <button
          type="button"
          onClick={() => {
            onSelect('dashboard');
            onCloseMobile();
          }}
          className="flex flex-col text-left"
        >
          <span className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            PHUOC DS LAB
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
            BST &amp; AVL Interactive
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          aria-label="Đóng menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {GROUPS.map((group) => (
          <div key={group.key}>
            <div className="mb-1.5 px-2.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.group === group.key).map((item) => {
                const Icon = item.icon;
                const isActive = active === item.id;
                const isHero = item.id === 'avl-challenge';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelect(item.id);
                      onCloseMobile();
                    }}
                    className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                      isActive
                        ? 'bg-blue-600/12 text-blue-700 dark:bg-blue-500/18 dark:text-blue-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? 'text-blue-600 dark:text-blue-400'
                          : isHero
                            ? 'text-violet-500 dark:text-violet-400'
                            : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] font-medium whitespace-nowrap">
                          {item.num}. {item.label}
                        </span>
                        {item.id === 'analytics' && unresolvedErrors > 0 && (
                          <span className="font-mono text-[11px] font-semibold text-red-500 dark:text-red-400 tabular-nums">
                            {unresolvedErrors}
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                        {item.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-slate-200 px-4 py-3 text-[11px] text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <Sliders className="h-3.5 w-3.5 shrink-0" />
          <span className="font-mono">L / R / Ctrl+Z / Enter / Esc</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden h-screen w-[256px] shrink-0 border-r border-slate-200 lg:sticky lg:top-0 lg:block dark:border-slate-800/80">
        {renderNav()}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={onCloseMobile} />
          <aside className="relative z-10 h-full w-[272px] border-r border-slate-200 dark:border-slate-800">
            {renderNav()}
          </aside>
        </div>
      )}
    </>
  );
}
