export interface TreeNode {
  id: string;
  value: number;
  left: TreeNode | null;
  right: TreeNode | null;
  height?: number;
}

export type RotationType = 'LL' | 'RR' | 'LR' | 'RL' | 'L' | 'R';
export type ImbalanceCase = 'LL' | 'RR' | 'LR' | 'RL' | null;
export type DeleteMethod = 'successor' | 'predecessor';
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export type ModuleId =
  | 'dashboard'
  | 'knowledge'
  | 'traversal'
  | 'bst-insert'
  | 'bst-delete'
  | 'balance-factor'
  | 'avl-rotation'
  | 'avl-challenge'
  | 'avl-operations'
  | 'exam'
  | 'sandbox'
  | 'analytics';

export type SkillId =
  | 'build-nlr'
  | 'traversal'
  | 'bst-insert'
  | 'bst-delete'
  | 'height'
  | 'balance-factor'
  | 'rotate-ll'
  | 'rotate-rr'
  | 'rotate-lr'
  | 'rotate-rl'
  | 'avl-balance'
  | 'avl-operations';

export type CompetencyLevel = 'FOUNDATION' | 'DEVELOPMENT' | 'ADVANCED' | 'MASTERY';

export interface NodeAnnotation {
  value: number;
  height: number;
  leftHeight: number;
  rightHeight: number;
  bf: number;
  imbalanced: boolean;
  imbalanceCase: ImbalanceCase;
  parent: number | null;
  side: 'root' | 'left' | 'right';
}

export interface SearchStep {
  value: number;
  comparison: 'equal' | 'less' | 'greater' | 'insert-left' | 'insert-right' | 'not-found';
  message: string;
}

export interface RotationStep {
  type: RotationType;
  pivot: number;
  involved: number[];
  description: string;
  beforeTree: TreeNode | null;
  afterTree: TreeNode | null;
}

export interface RotationResult {
  root: TreeNode | null;
  changed: boolean;
  pivot: number;
  type: RotationType;
  involved: number[];
  description: string;
  error?: string;
}

export interface ValidationResult {
  valid: boolean;
  isBST: boolean;
  isAVL: boolean;
  noCycles: boolean;
  sameValues: boolean;
  missingValues: number[];
  extraValues: number[];
  duplicateValues: number[];
  imbalancedNodes: number[];
  bstErrors: string[];
  summary: string;
}

export interface ExerciseAttempt {
  id: string;
  skill: SkillId;
  module: ModuleId;
  correct: boolean;
  score: number; // 0..100
  durationSec: number;
  hintsUsed: number;
  rotations?: number;
  undoCount?: number;
  timestamp: number;
  seed?: string;
  difficulty?: Difficulty;
  summary: string;
}

export interface ErrorNotebookEntry {
  id: string;
  skill: SkillId;
  module: ModuleId;
  title: string;
  mistake: string;
  correction: string;
  seed?: string;
  payload?: Record<string, unknown>;
  timestamp: number;
  resolved: boolean;
}

export interface ExamData {
  id: string;
  seed: string;
  isSample: boolean;
  title: string;
  nlr: number[];
  initialTree: TreeNode | null;
  insertValues: number[];
  afterInsertTree: TreeNode | null;
  balancedTree: TreeNode | null;
  balanceSteps: RotationStep[];
  deleteValues: number[];
  afterDeleteAVL: TreeNode | null;
  afterDeleteBST: TreeNode | null;
  avlDeleteSteps: { value: number; treeAfterDelete: TreeNode | null; rotations: RotationStep[]; finalTree: TreeNode | null }[];
}

export interface ExamResult {
  id: string;
  examId: string;
  seed: string;
  title: string;
  score3: number;
  score10: number;
  partScores: { a: number; b: number; c: number; d: number };
  durationSec: number;
  timestamp: number;
  deleteMode: 'avl' | 'bst';
  summary: string;
}

export interface SavedTree {
  id: string;
  name: string;
  tree: TreeNode | null;
  createdAt: number;
  note?: string;
}

export interface ActiveDraft {
  module: ModuleId;
  label: string;
  seed?: string;
  updatedAt: number;
}

export interface UserProgress {
  attempts: ExerciseAttempt[];
  examResults: ExamResult[];
  errorNotebook: ErrorNotebookEntry[];
  savedTrees: SavedTree[];
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  totalPracticeSec: number;
  activeDraft: ActiveDraft | null;
  theme: 'dark' | 'light';
}

export interface HintSet {
  level1: string;
  level2: string;
  level3: string;
  level4: string;
}

export interface PositionedNode {
  id: string;
  value: number;
  x: number;
  y: number;
  parentX: number | null;
  parentY: number | null;
  parentValue: number | null;
  side: 'root' | 'left' | 'right';
  depth: number;
  annotation: NodeAnnotation;
}

export interface InsertionSlot {
  key: string;
  parentValue: number;
  side: 'left' | 'right';
  x: number;
  y: number;
  parentX: number;
  parentY: number;
}
