import type {
  DeleteMethod,
  ImbalanceCase,
  NodeAnnotation,
  RotationResult,
  RotationStep,
  SearchStep,
  TreeNode,
  ValidationResult,
} from './types';

let nodeCounter = 0;

export function makeNodeId(value: number): string {
  nodeCounter += 1;
  return `n-${value}-${nodeCounter}`;
}

export function createNode(value: number, left: TreeNode | null = null, right: TreeNode | null = null): TreeNode {
  return {
    id: `n-${value}`,
    value,
    left,
    right,
    height: Math.max(calculateHeight(left), calculateHeight(right)) + 1,
  };
}

export function cloneTree(root: TreeNode | null): TreeNode | null {
  if (!root) return null;
  return {
    id: root.id || `n-${root.value}`,
    value: root.value,
    left: cloneTree(root.left),
    right: cloneTree(root.right),
    height: root.height,
  };
}

/**
 * Convention:
 * - Empty tree height = -1
 * - Leaf node height = 0
 * - h(node) = 1 + max(h(left), h(right))
 */
export function calculateHeight(node: TreeNode | null): number {
  if (!node) return -1;
  return 1 + Math.max(calculateHeight(node.left), calculateHeight(node.right));
}

export function refreshHeights(node: TreeNode | null): number {
  if (!node) return -1;
  const lh = refreshHeights(node.left);
  const rh = refreshHeights(node.right);
  node.height = 1 + Math.max(lh, rh);
  return node.height;
}

/**
 * Convention: BF(node) = h(left) - h(right)
 */
export function calculateBalanceFactor(node: TreeNode | null): number {
  if (!node) return 0;
  return calculateHeight(node.left) - calculateHeight(node.right);
}

export function detectImbalanceCase(node: TreeNode | null): ImbalanceCase {
  if (!node) return null;
  const bf = calculateBalanceFactor(node);
  if (bf > 1) {
    const leftBF = calculateBalanceFactor(node.left);
    // For deletion, leftBF === 0 is also resolved by a single Right rotation (LL)
    return leftBF >= 0 ? 'LL' : 'LR';
  }
  if (bf < -1) {
    const rightBF = calculateBalanceFactor(node.right);
    // For deletion, rightBF === 0 is also resolved by a single Left rotation (RR)
    return rightBF <= 0 ? 'RR' : 'RL';
  }
  return null;
}

export function annotateTree(root: TreeNode | null): Map<number, NodeAnnotation> {
  const map = new Map<number, NodeAnnotation>();

  function dfs(node: TreeNode | null, parent: number | null, side: 'root' | 'left' | 'right'): number {
    if (!node) return -1;
    const lh = dfs(node.left, node.value, 'left');
    const rh = dfs(node.right, node.value, 'right');
    const h = 1 + Math.max(lh, rh);
    const bf = lh - rh;
    let imbalanceCase: ImbalanceCase = null;
    if (bf > 1) {
      const leftInfo = node.left ? map.get(node.left.value) : null;
      imbalanceCase = (leftInfo?.bf ?? 0) >= 0 ? 'LL' : 'LR';
    } else if (bf < -1) {
      const rightInfo = node.right ? map.get(node.right.value) : null;
      imbalanceCase = (rightInfo?.bf ?? 0) <= 0 ? 'RR' : 'RL';
    }
    map.set(node.value, {
      value: node.value,
      height: h,
      leftHeight: lh,
      rightHeight: rh,
      bf,
      imbalanced: Math.abs(bf) > 1,
      imbalanceCase,
      parent,
      side,
    });
    return h;
  }

  dfs(root, null, 'root');
  return map;
}

export function countNodes(root: TreeNode | null): number {
  if (!root) return 0;
  return 1 + countNodes(root.left) + countNodes(root.right);
}

export function findNode(root: TreeNode | null, value: number): TreeNode | null {
  let curr = root;
  while (curr) {
    if (value === curr.value) return curr;
    curr = value < curr.value ? curr.left : curr.right;
  }
  return null;
}

export function findMinNode(node: TreeNode | null): TreeNode | null {
  if (!node) return null;
  let curr = node;
  while (curr.left) curr = curr.left;
  return curr;
}

export function findMaxNode(node: TreeNode | null): TreeNode | null {
  if (!node) return null;
  let curr = node;
  while (curr.right) curr = curr.right;
  return curr;
}

export function searchBST(root: TreeNode | null, value: number): { found: boolean; node: TreeNode | null; steps: SearchStep[] } {
  const steps: SearchStep[] = [];
  let curr = root;
  while (curr) {
    if (value === curr.value) {
      steps.push({ value: curr.value, comparison: 'equal', message: `Tìm thấy ${value} tại node ${curr.value}.` });
      return { found: true, node: curr, steps };
    }
    if (value < curr.value) {
      steps.push({ value: curr.value, comparison: 'less', message: `${value} < ${curr.value} → đi sang nhánh trái.` });
      curr = curr.left;
    } else {
      steps.push({ value: curr.value, comparison: 'greater', message: `${value} > ${curr.value} → đi sang nhánh phải.` });
      curr = curr.right;
    }
  }
  steps.push({ value, comparison: 'not-found', message: `Không tìm thấy giá trị ${value} trong cây.` });
  return { found: false, node: null, steps };
}

export function insertBST(root: TreeNode | null, value: number): TreeNode {
  if (!root) {
    return createNode(value);
  }
  const cloned = cloneTree(root)!;
  function insertRec(node: TreeNode): TreeNode {
    if (value < node.value) {
      if (node.left) insertRec(node.left);
      else node.left = createNode(value);
    } else if (value > node.value) {
      if (node.right) insertRec(node.right);
      else node.right = createNode(value);
    }
    node.height = 1 + Math.max(calculateHeight(node.left), calculateHeight(node.right));
    return node;
  }
  return insertRec(cloned);
}

export function insertBSTWithSteps(
  root: TreeNode | null,
  value: number
): { root: TreeNode; steps: SearchStep[]; parentValue: number | null; side: 'root' | 'left' | 'right'; inserted: boolean } {
  if (!root) {
    return {
      root: createNode(value),
      steps: [{ value, comparison: 'insert-left', message: `Cây rỗng → đặt ${value} làm node gốc.` }],
      parentValue: null,
      side: 'root',
      inserted: true,
    };
  }
  const steps: SearchStep[] = [];
  const cloned = cloneTree(root)!;
  let curr: TreeNode | null = cloned;
  let parentValue: number | null = null;
  let side: 'root' | 'left' | 'right' = 'root';
  let inserted = false;

  while (curr) {
    if (value === curr.value) {
      steps.push({ value: curr.value, comparison: 'equal', message: `Giá trị ${value} đã tồn tại, bỏ qua.` });
      break;
    }
    if (value < curr.value) {
      steps.push({ value: curr.value, comparison: 'less', message: `${value} < ${curr.value} → đi sang trái.` });
      if (!curr.left) {
        curr.left = createNode(value);
        parentValue = curr.value;
        side = 'left';
        inserted = true;
        steps.push({ value: curr.value, comparison: 'insert-left', message: `Vị trí con trái của ${curr.value} trống → gắn ${value}.` });
        break;
      }
      curr = curr.left;
    } else {
      steps.push({ value: curr.value, comparison: 'greater', message: `${value} > ${curr.value} → đi sang phải.` });
      if (!curr.right) {
        curr.right = createNode(value);
        parentValue = curr.value;
        side = 'right';
        inserted = true;
        steps.push({ value: curr.value, comparison: 'insert-right', message: `Vị trí con phải của ${curr.value} trống → gắn ${value}.` });
        break;
      }
      curr = curr.right;
    }
  }
  refreshHeights(cloned);
  return { root: cloned, steps, parentValue, side, inserted };
}

export function deleteBST(root: TreeNode | null, value: number, method: DeleteMethod = 'successor'): TreeNode | null {
  const cloned = cloneTree(root);

  function delRec(node: TreeNode | null, key: number): TreeNode | null {
    if (!node) return null;
    if (key < node.value) {
      node.left = delRec(node.left, key);
    } else if (key > node.value) {
      node.right = delRec(node.right, key);
    } else {
      if (!node.left) return node.right;
      if (!node.right) return node.left;
      if (method === 'successor') {
        const succ = findMinNode(node.right)!;
        node.value = succ.value;
        node.id = `n-${succ.value}`;
        node.right = delRec(node.right, succ.value);
      } else {
        const pred = findMaxNode(node.left)!;
        node.value = pred.value;
        node.id = `n-${pred.value}`;
        node.left = delRec(node.left, pred.value);
      }
    }
    node.height = 1 + Math.max(calculateHeight(node.left), calculateHeight(node.right));
    return node;
  }

  return delRec(cloned, value);
}

export interface DeleteTrace {
  root: TreeNode | null;
  found: boolean;
  caseType: 'not-found' | 'leaf' | 'one-child' | 'two-children';
  replacementValue: number | null;
  methodUsed: DeleteMethod;
  path: number[];
  message: string;
}

export function deleteBSTWithSteps(root: TreeNode | null, value: number, method: DeleteMethod = 'successor'): DeleteTrace {
  const path: number[] = [];
  let curr = root;
  while (curr) {
    path.push(curr.value);
    if (value === curr.value) break;
    curr = value < curr.value ? curr.left : curr.right;
  }
  if (!curr) {
    return {
      root: cloneTree(root),
      found: false,
      caseType: 'not-found',
      replacementValue: null,
      methodUsed: method,
      path,
      message: `Không tìm thấy node ${value} trong cây. Cấu trúc cây giữ nguyên.`,
    };
  }
  let caseType: DeleteTrace['caseType'] = 'leaf';
  let replacementValue: number | null = null;
  let message = '';
  if (!curr.left && !curr.right) {
    caseType = 'leaf';
    message = `Node ${value} là node lá → xóa trực tiếp.`;
  } else if (!curr.left || !curr.right) {
    caseType = 'one-child';
    const child = curr.left || curr.right;
    replacementValue = child!.value;
    message = `Node ${value} có 1 con (${replacementValue}) → nối trực tiếp node cha tới ${replacementValue}.`;
  } else {
    caseType = 'two-children';
    if (method === 'successor') {
      replacementValue = findMinNode(curr.right)!.value;
      message = `Node ${value} có 2 con → thay bằng Inorder Successor ${replacementValue} (nhỏ nhất cây con phải) rồi xóa ${replacementValue} ở cây con phải.`;
    } else {
      replacementValue = findMaxNode(curr.left)!.value;
      message = `Node ${value} có 2 con → thay bằng Inorder Predecessor ${replacementValue} (lớn nhất cây con trái) rồi xóa ${replacementValue} ở cây con trái.`;
    }
  }
  const nextRoot = deleteBST(root, value, method);
  return {
    root: nextRoot,
    found: true,
    caseType,
    replacementValue,
    methodUsed: method,
    path,
    message,
  };
}

/** Core primitive: Left rotation on subtree rooted at y */
function rotateLeftNode(y: TreeNode): TreeNode {
  const x = y.right!;
  const T2 = x.left;
  x.left = y;
  y.right = T2;
  y.height = 1 + Math.max(calculateHeight(y.left), calculateHeight(y.right));
  x.height = 1 + Math.max(calculateHeight(x.left), calculateHeight(x.right));
  return x;
}

/** Core primitive: Right rotation on subtree rooted at x */
function rotateRightNode(x: TreeNode): TreeNode {
  const y = x.left!;
  const T2 = y.right;
  y.right = x;
  x.left = T2;
  x.height = 1 + Math.max(calculateHeight(x.left), calculateHeight(x.right));
  y.height = 1 + Math.max(calculateHeight(y.left), calculateHeight(y.right));
  return y;
}

export function rotateLeft(root: TreeNode | null, pivotValue: number): RotationResult {
  if (!root) {
    return { root: null, changed: false, pivot: pivotValue, type: 'L', involved: [], description: '', error: 'Cây đang rỗng.' };
  }
  const cloned = cloneTree(root)!;
  let changed = false;
  let involved: number[] = [];
  let error: string | undefined;
  let description = '';

  function apply(node: TreeNode | null): TreeNode | null {
    if (!node) return null;
    if (node.value === pivotValue) {
      if (!node.right) {
        error = `Không thể xoay trái tại node ${pivotValue} vì không có con phải.`;
        return node;
      }
      const rightVal = node.right.value;
      const t2Val = node.right.left?.value;
      involved = [node.value, rightVal, ...(t2Val !== undefined ? [t2Val] : [])];
      description =
        t2Val !== undefined
          ? `Xoay trái tại ${pivotValue}: ${rightVal} lên làm gốc cây con, ${pivotValue} thành con trái của ${rightVal}, cây con (${t2Val}) chuyển thành con phải của ${pivotValue}.`
          : `Xoay trái tại ${pivotValue}: ${rightVal} lên làm gốc cây con, ${pivotValue} thành con trái của ${rightVal}.`;
      changed = true;
      return rotateLeftNode(node);
    }
    if (pivotValue < node.value) node.left = apply(node.left);
    else node.right = apply(node.right);
    node.height = 1 + Math.max(calculateHeight(node.left), calculateHeight(node.right));
    return node;
  }

  const next = apply(cloned);
  if (!changed && !error) error = `Không tìm thấy node ${pivotValue}.`;
  return { root: next, changed, pivot: pivotValue, type: 'L', involved, description, error };
}

export function rotateRight(root: TreeNode | null, pivotValue: number): RotationResult {
  if (!root) {
    return { root: null, changed: false, pivot: pivotValue, type: 'R', involved: [], description: '', error: 'Cây đang rỗng.' };
  }
  const cloned = cloneTree(root)!;
  let changed = false;
  let involved: number[] = [];
  let error: string | undefined;
  let description = '';

  function apply(node: TreeNode | null): TreeNode | null {
    if (!node) return null;
    if (node.value === pivotValue) {
      if (!node.left) {
        error = `Không thể xoay phải tại node ${pivotValue} vì không có con trái.`;
        return node;
      }
      const leftVal = node.left.value;
      const t2Val = node.left.right?.value;
      involved = [node.value, leftVal, ...(t2Val !== undefined ? [t2Val] : [])];
      description =
        t2Val !== undefined
          ? `Xoay phải tại ${pivotValue}: ${leftVal} lên làm gốc cây con, ${pivotValue} thành con phải của ${leftVal}, cây con (${t2Val}) chuyển thành con trái của ${pivotValue}.`
          : `Xoay phải tại ${pivotValue}: ${leftVal} lên làm gốc cây con, ${pivotValue} thành con phải của ${leftVal}.`;
      changed = true;
      return rotateRightNode(node);
    }
    if (pivotValue < node.value) node.left = apply(node.left);
    else node.right = apply(node.right);
    node.height = 1 + Math.max(calculateHeight(node.left), calculateHeight(node.right));
    return node;
  }

  const next = apply(cloned);
  if (!changed && !error) error = `Không tìm thấy node ${pivotValue}.`;
  return { root: next, changed, pivot: pivotValue, type: 'R', involved, description, error };
}

export function rotateLR(root: TreeNode | null, pivotValue: number): RotationResult {
  const target = findNode(root, pivotValue);
  if (!target || !target.left || !target.left.right) {
    return {
      root: cloneTree(root),
      changed: false,
      pivot: pivotValue,
      type: 'LR',
      involved: [],
      description: '',
      error: `Không thể xoay LR tại ${pivotValue} (cần có con trái và cháu trái-phải).`,
    };
  }
  const leftVal = target.left.value;
  const step1 = rotateLeft(root, leftVal);
  if (!step1.changed) return { ...step1, type: 'LR' };
  const step2 = rotateRight(step1.root, pivotValue);
  const involved = Array.from(new Set([...step1.involved, ...step2.involved]));
  return {
    root: step2.root,
    changed: step2.changed,
    pivot: pivotValue,
    type: 'LR',
    involved,
    description: `Xoay LR tại ${pivotValue}: (1) Xoay trái tại ${leftVal} → (2) Xoay phải tại ${pivotValue}.`,
    error: step2.error,
  };
}

export function rotateRL(root: TreeNode | null, pivotValue: number): RotationResult {
  const target = findNode(root, pivotValue);
  if (!target || !target.right || !target.right.left) {
    return {
      root: cloneTree(root),
      changed: false,
      pivot: pivotValue,
      type: 'RL',
      involved: [],
      description: '',
      error: `Không thể xoay RL tại ${pivotValue} (cần có con phải và cháu phải-trái).`,
    };
  }
  const rightVal = target.right.value;
  const step1 = rotateRight(root, rightVal);
  if (!step1.changed) return { ...step1, type: 'RL' };
  const step2 = rotateLeft(step1.root, pivotValue);
  const involved = Array.from(new Set([...step1.involved, ...step2.involved]));
  return {
    root: step2.root,
    changed: step2.changed,
    pivot: pivotValue,
    type: 'RL',
    involved,
    description: `Xoay RL tại ${pivotValue}: (1) Xoay phải tại ${rightVal} → (2) Xoay trái tại ${pivotValue}.`,
    error: step2.error,
  };
}

/* Traversals */
export function preorder(root: TreeNode | null): number[] {
  const res: number[] = [];
  function dfs(n: TreeNode | null) {
    if (!n) return;
    res.push(n.value);
    dfs(n.left);
    dfs(n.right);
  }
  dfs(root);
  return res;
}

export function inorder(root: TreeNode | null): number[] {
  const res: number[] = [];
  function dfs(n: TreeNode | null) {
    if (!n) return;
    dfs(n.left);
    res.push(n.value);
    dfs(n.right);
  }
  dfs(root);
  return res;
}

export function postorder(root: TreeNode | null): number[] {
  const res: number[] = [];
  function dfs(n: TreeNode | null) {
    if (!n) return;
    dfs(n.left);
    dfs(n.right);
    res.push(n.value);
  }
  dfs(root);
  return res;
}

export function levelOrder(root: TreeNode | null): number[] {
  if (!root) return [];
  const res: number[] = [];
  const queue: TreeNode[] = [root];
  while (queue.length) {
    const curr = queue.shift()!;
    res.push(curr.value);
    if (curr.left) queue.push(curr.left);
    if (curr.right) queue.push(curr.right);
  }
  return res;
}

export function buildBSTFromOrder(values: number[]): TreeNode | null {
  let root: TreeNode | null = null;
  for (const v of values) {
    root = insertBST(root, v);
  }
  return root;
}

export function buildBSTFromPostorder(values: number[]): TreeNode | null {
  if (values.length === 0) return null;
  let root: TreeNode | null = null;
  for (let i = values.length - 1; i >= 0; i--) {
    root = insertBST(root, values[i]);
  }
  return root;
}

export function detectCycle(root: TreeNode | null): boolean {
  const visited = new Set<TreeNode>();
  function dfs(node: TreeNode | null): boolean {
    if (!node) return false;
    if (visited.has(node)) return true;
    visited.add(node);
    return dfs(node.left) || dfs(node.right);
  }
  return dfs(root);
}

export function getTreeValues(root: TreeNode | null): number[] {
  const out: number[] = [];
  const visited = new Set<TreeNode>();
  function dfs(node: TreeNode | null) {
    if (!node || visited.has(node)) return;
    visited.add(node);
    out.push(node.value);
    dfs(node.left);
    dfs(node.right);
  }
  dfs(root);
  return out;
}

export function findImbalancedNodes(root: TreeNode | null): number[] {
  const map = annotateTree(root);
  const res: number[] = [];
  map.forEach((info) => {
    if (info.imbalanced) res.push(info.value);
  });
  return res;
}

export function validateBST(root: TreeNode | null): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (detectCycle(root)) {
    errors.push('Phát hiện chu trình trong cấu trúc cây.');
    return { valid: false, errors };
  }
  const seen = new Set<number>();
  function check(node: TreeNode | null, min: number, max: number) {
    if (!node) return;
    if (seen.has(node.value)) {
      errors.push(`Giá trị trùng lặp: ${node.value}.`);
    }
    seen.add(node.value);
    if (node.value <= min || node.value >= max) {
      errors.push(`Node ${node.value} vi phạm tính chất BST (khoảng hợp lệ: (${min === -Infinity ? '-∞' : min}, ${max === Infinity ? '+∞' : max})).`);
    }
    check(node.left, min, node.value);
    check(node.right, node.value, max);
  }
  check(root, -Infinity, Infinity);
  return { valid: errors.length === 0, errors };
}

export function validateAVL(root: TreeNode | null): { valid: boolean; imbalancedNodes: number[]; bstErrors: string[] } {
  const bst = validateBST(root);
  const imbalancedNodes = bst.valid ? findImbalancedNodes(root) : [];
  return {
    valid: bst.valid && imbalancedNodes.length === 0,
    imbalancedNodes,
    bstErrors: bst.errors,
  };
}

export function treesEqual(a: TreeNode | null, b: TreeNode | null): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  if (a.value !== b.value) return false;
  return treesEqual(a.left, b.left) && treesEqual(a.right, b.right);
}

/**
 * Flexible answer validator: checks BST property, AVL balance (when required),
 * cycle freedom, no duplicates, and exact value set preservation.
 */
export function validateAnswer(
  candidate: TreeNode | null,
  expectedValues: number[],
  options: { requireAVL?: boolean } = {}
): ValidationResult {
  const { requireAVL = true } = options;
  const noCycles = !detectCycle(candidate);
  const values = noCycles ? getTreeValues(candidate) : [];
  const countMap = new Map<number, number>();
  for (const v of values) countMap.set(v, (countMap.get(v) || 0) + 1);
  const duplicateValues = Array.from(countMap.entries())
    .filter(([, c]) => c > 1)
    .map(([v]) => v);

  const expectedSet = new Set(expectedValues);
  const actualSet = new Set(values);
  const missingValues = expectedValues.filter((v) => !actualSet.has(v));
  const extraValues = Array.from(actualSet).filter((v) => !expectedSet.has(v));
  const sameValues = missingValues.length === 0 && extraValues.length === 0 && duplicateValues.length === 0;

  const bstCheck = validateBST(candidate);
  const imbalancedNodes = noCycles ? findImbalancedNodes(candidate) : [];
  const isAVL = bstCheck.valid && imbalancedNodes.length === 0;

  const valid = noCycles && bstCheck.valid && sameValues && (!requireAVL || isAVL);

  let summary = '';
  if (valid) {
    summary = requireAVL
      ? 'Hợp lệ! Cây thỏa mãn tính chất BST, bảo toàn đầy đủ tập giá trị và tất cả node đều có |BF| ≤ 1.'
      : 'Hợp lệ! Cây thỏa mãn tính chất BST và bảo toàn đầy đủ tập giá trị.';
  } else if (!noCycles) {
    summary = 'Cấu trúc cây bị chu trình.';
  } else if (!sameValues) {
    const parts: string[] = [];
    if (missingValues.length) parts.push(`thiếu ${missingValues.join(', ')}`);
    if (extraValues.length) parts.push(`dư ${extraValues.join(', ')}`);
    if (duplicateValues.length) parts.push(`trùng ${duplicateValues.join(', ')}`);
    summary = `Tập giá trị chưa khớp (${parts.join('; ')}).`;
  } else if (!bstCheck.valid) {
    summary = bstCheck.errors[0] || 'Cây vi phạm tính chất BST.';
  } else if (requireAVL && !isAVL) {
    summary = `Cây vẫn còn node mất cân bằng: ${imbalancedNodes.join(', ')}.`;
  }

  return {
    valid,
    isBST: bstCheck.valid,
    isAVL,
    noCycles,
    sameValues,
    missingValues,
    extraValues,
    duplicateValues,
    imbalancedNodes,
    bstErrors: bstCheck.errors,
    summary,
  };
}

/**
 * Deterministic reference solver: repeatedly locates the deepest imbalanced node
 * (post-order bottom-up) and applies the exact single/double AVL rotation until
 * the entire tree satisfies |BF| <= 1.
 * Note: Produces a valid reference sequence (does not claim global minimum rotations).
 */
export function balanceAVLAuto(root: TreeNode | null): { tree: TreeNode | null; steps: RotationStep[] } {
  let curr = cloneTree(root);
  const steps: RotationStep[] = [];
  let guard = 0;

  while (guard < 200) {
    guard += 1;
    const ann = annotateTree(curr);

    // Find deepest imbalanced node (post-order traversal order)
    let deepestPivot: number | null = null;
    let deepestCase: ImbalanceCase = null;
    function findDeepest(node: TreeNode | null): boolean {
      if (!node) return false;
      if (findDeepest(node.left)) return true;
      if (findDeepest(node.right)) return true;
      const info = ann.get(node.value);
      if (info && info.imbalanced) {
        deepestPivot = node.value;
        deepestCase = info.imbalanceCase;
        return true;
      }
      return false;
    }

    if (!findDeepest(curr) || deepestPivot === null || !deepestCase) break;

    const pivot: number = deepestPivot;
    const kase: NonNullable<ImbalanceCase> = deepestCase;
    const targetNode = findNode(curr, pivot)!;

    if (kase === 'LL') {
      const before = cloneTree(curr);
      const r = rotateRight(curr, pivot);
      curr = r.root;
      steps.push({
        type: 'R',
        pivot,
        involved: r.involved,
        description: `Trường hợp LL tại node ${pivot} (BF=${ann.get(pivot)?.bf}). ${r.description}`,
        beforeTree: before,
        afterTree: cloneTree(curr),
      });
    } else if (kase === 'RR') {
      const before = cloneTree(curr);
      const r = rotateLeft(curr, pivot);
      curr = r.root;
      steps.push({
        type: 'L',
        pivot,
        involved: r.involved,
        description: `Trường hợp RR tại node ${pivot} (BF=${ann.get(pivot)?.bf}). ${r.description}`,
        beforeTree: before,
        afterTree: cloneTree(curr),
      });
    } else if (kase === 'LR') {
      const leftVal = targetNode.left!.value;
      const before1 = cloneTree(curr);
      const r1 = rotateLeft(curr, leftVal);
      curr = r1.root;
      steps.push({
        type: 'L',
        pivot: leftVal,
        involved: r1.involved,
        description: `Trường hợp LR tại node ${pivot} — Bước 1/2: ${r1.description}`,
        beforeTree: before1,
        afterTree: cloneTree(curr),
      });
      const before2 = cloneTree(curr);
      const r2 = rotateRight(curr, pivot);
      curr = r2.root;
      steps.push({
        type: 'R',
        pivot,
        involved: r2.involved,
        description: `Trường hợp LR tại node ${pivot} — Bước 2/2: ${r2.description}`,
        beforeTree: before2,
        afterTree: cloneTree(curr),
      });
    } else if (kase === 'RL') {
      const rightVal = targetNode.right!.value;
      const before1 = cloneTree(curr);
      const r1 = rotateRight(curr, rightVal);
      curr = r1.root;
      steps.push({
        type: 'R',
        pivot: rightVal,
        involved: r1.involved,
        description: `Trường hợp RL tại node ${pivot} — Bước 1/2: ${r1.description}`,
        beforeTree: before1,
        afterTree: cloneTree(curr),
      });
      const before2 = cloneTree(curr);
      const r2 = rotateLeft(curr, pivot);
      curr = r2.root;
      steps.push({
        type: 'L',
        pivot,
        involved: r2.involved,
        description: `Trường hợp RL tại node ${pivot} — Bước 2/2: ${r2.description}`,
        beforeTree: before2,
        afterTree: cloneTree(curr),
      });
    }
  }

  return { tree: curr, steps };
}

export function insertAVLWithSteps(root: TreeNode | null, value: number): {
  afterInsert: TreeNode | null;
  finalTree: TreeNode | null;
  rotations: RotationStep[];
} {
  const afterInsert = insertBST(root, value);
  const balanced = balanceAVLAuto(afterInsert);
  return { afterInsert, finalTree: balanced.tree, rotations: balanced.steps };
}

export function deleteAVLWithSteps(root: TreeNode | null, value: number, method: DeleteMethod = 'successor'): {
  afterDelete: TreeNode | null;
  finalTree: TreeNode | null;
  rotations: RotationStep[];
} {
  const afterDelete = deleteBST(root, value, method);
  const balanced = balanceAVLAuto(afterDelete);
  return { afterDelete, finalTree: balanced.tree, rotations: balanced.steps };
}

/** Insert a value at an explicit parent + side slot for interactive builders */
export function attachNodeAtSlot(root: TreeNode | null, parentValue: number | null, side: 'root' | 'left' | 'right', value: number): TreeNode | null {
  if (side === 'root' || !root || parentValue === null) {
    return createNode(value);
  }
  const cloned = cloneTree(root)!;
  const parent = findNode(cloned, parentValue);
  if (!parent) return cloned;
  if (side === 'left' && !parent.left) parent.left = createNode(value);
  if (side === 'right' && !parent.right) parent.right = createNode(value);
  refreshHeights(cloned);
  return cloned;
}

export function removeSubtreeByValue(root: TreeNode | null, value: number): TreeNode | null {
  if (!root) return null;
  if (root.value === value) return null;
  const cloned = cloneTree(root)!;
  function prune(node: TreeNode): void {
    if (node.left && node.left.value === value) {
      node.left = null;
      return;
    }
    if (node.right && node.right.value === value) {
      node.right = null;
      return;
    }
    if (node.left) prune(node.left);
    if (node.right) prune(node.right);
  }
  prune(cloned);
  refreshHeights(cloned);
  return cloned;
}
