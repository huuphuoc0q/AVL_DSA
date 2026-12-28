import {
  annotateTree,
  balanceAVLAuto,
  buildBSTFromOrder,
  cloneTree,
  deleteAVLWithSteps,
  deleteBST,
  findImbalancedNodes,
  getTreeValues,
  insertBST,
  preorder,
  validateAVL,
} from './bst';
import type { Difficulty, ExamData, HintSet, ImbalanceCase, TreeNode } from './types';

/** Simple deterministic seeded PRNG (mulberry32) */
export function hashSeed(seed: string): number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h >>> 0) || 1;
}

export function createRng(seed: string): () => number {
  let a = hashSeed(seed);
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeedString(prefix = 'AVL'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${out}`;
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function uniqueValues(rng: () => number, count: number, min = 5, max = 99): number[] {
  const set = new Set<number>();
  let guard = 0;
  while (set.size < count && guard < 1000) {
    guard += 1;
    set.add(randInt(rng, min, max));
  }
  return Array.from(set);
}

export function generateRandomBST(count: number, seed = randomSeedString('BST')): { tree: TreeNode; order: number[]; seed: string } {
  const rng = createRng(seed);
  const vals = uniqueValues(rng, Math.max(1, count), 5, 99);
  const tree = buildBSTFromOrder(vals)!;
  return { tree, order: vals, seed };
}

export function generateRandomAVL(count: number, seed = randomSeedString('AVL')): { tree: TreeNode; values: number[]; seed: string } {
  const rng = createRng(seed);
  const vals = uniqueValues(rng, Math.max(1, count), 5, 99);
  let root: TreeNode | null = null;
  for (const v of vals) {
    root = insertBST(root, v);
    root = balanceAVLAuto(root).tree;
  }
  return { tree: root!, values: vals, seed };
}

export function difficultyNodeRange(diff: Difficulty): [number, number] {
  switch (diff) {
    case 'easy':
      return [5, 7];
    case 'medium':
      return [8, 12];
    case 'hard':
      return [13, 18];
    case 'expert':
      return [19, 30];
  }
}

/**
 * Generates an unbalanced BST with guaranteed:
 * - No duplicates
 * - Valid BST property
 * - Initially NOT AVL (at least 1 imbalanced node; more for harder tiers)
 * - Solvable with verified reference sequence
 */
export function generateUnbalancedBST(
  difficulty: Difficulty,
  seed = randomSeedString(`AVL-${difficulty.toUpperCase().slice(0, 1)}`)
): { tree: TreeNode; nodeCount: number; seed: string; imbalanceCount: number; referenceStepsCount: number } {
  const [minN, maxN] = difficultyNodeRange(difficulty);
  const baseRng = createRng(seed);
  const targetCount = randInt(baseRng, minN, maxN);
  const minVal = targetCount > 20 ? 10 : 5;
  const maxVal = targetCount > 20 ? 120 : 99;

  for (let attempt = 0; attempt < 80; attempt++) {
    const attemptRng = createRng(`${seed}-${attempt}`);
    const pool = uniqueValues(attemptRng, targetCount, minVal, maxVal);
    // Bias insertion order slightly so imbalances naturally occur for every difficulty
    let order = [...pool];
    if (difficulty === 'easy') {
      const sorted = [...pool].sort((a, b) => a - b);
      // Create a mild chain on one side
      if (attempt % 2 === 0) order = [sorted[2] ?? sorted[0], sorted[1] ?? sorted[0], sorted[0], ...sorted.slice(3)];
      else order = [sorted[0], sorted[1], sorted[2], ...sorted.slice(3).reverse()];
    } else if (difficulty === 'medium' && attempt > 10) {
      // Mix sorted clusters to trigger LR / RL double rotations
      const sorted = [...pool].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      order = [sorted[mid], sorted[mid - 2] ?? sorted[0], sorted[mid - 1] ?? sorted[0], ...sorted.slice(mid + 1), ...sorted.slice(0, Math.max(0, mid - 2))];
    } else if (difficulty === 'expert' && attempt > 12) {
      const sorted = [...pool].sort((a, b) => a - b);
      order = sorted.filter((_, idx) => idx % 3 === 0).concat(sorted.filter((_, idx) => idx % 3 === 1)).concat(sorted.filter((_, idx) => idx % 3 === 2).reverse());
    }

    const tree = buildBSTFromOrder(order)!;
    const imbalanced = findImbalancedNodes(tree);
    const needMin = difficulty === 'expert' ? 3 : difficulty === 'hard' ? 2 : 1;

    if (imbalanced.length >= needMin) {
      const solved = balanceAVLAuto(tree);
      if (solved.tree && validateAVL(solved.tree).valid && solved.steps.length >= 1) {
        return {
          tree,
          nodeCount: targetCount,
          seed,
          imbalanceCount: imbalanced.length,
          referenceStepsCount: solved.steps.length,
        };
      }
    }
  }

  // Deterministic fallback guaranteed unbalanced
  const sorted = uniqueValues(baseRng, targetCount, minVal, maxVal).sort((a, b) => a - b);
  const tree = buildBSTFromOrder(sorted)!;
  const solved = balanceAVLAuto(tree);
  return {
    tree,
    nodeCount: targetCount,
    seed,
    imbalanceCount: findImbalancedNodes(tree).length,
    referenceStepsCount: solved.steps.length,
  };
}

/** Generate targeted single/double rotation challenge (LL, RR, LR, RL) */
export function generateRotationChallenge(
  targetCase: NonNullable<ImbalanceCase>,
  seed = randomSeedString(`ROT-${targetCase}`)
): { tree: TreeNode; pivotValue: number; targetCase: NonNullable<ImbalanceCase>; seed: string } {
  const rng = createRng(seed);
  const base = randInt(rng, 25, 65);
  const gap1 = randInt(rng, 8, 16);
  const gap2 = randInt(rng, 4, Math.max(4, gap1 - 2));

  let order: number[] = [];
  if (targetCase === 'LL') {
    order = [base, base - gap1, base - gap1 - gap2];
    if (rng() > 0.35) order.push(base + randInt(rng, 8, 18));
    if (rng() > 0.45) order.push(base - gap1 + Math.max(2, Math.floor(gap2 / 2)));
    if (rng() > 0.5) order.push(base - gap1 - gap2 - randInt(rng, 2, 7));
  } else if (targetCase === 'RR') {
    order = [base, base + gap1, base + gap1 + gap2];
    if (rng() > 0.35) order.push(base - randInt(rng, 8, 18));
    if (rng() > 0.45) order.push(base + gap1 - Math.max(2, Math.floor(gap2 / 2)));
    if (rng() > 0.5) order.push(base + gap1 + gap2 + randInt(rng, 2, 7));
  } else if (targetCase === 'LR') {
    order = [base, base - gap1, base - gap1 + gap2];
    if (rng() > 0.35) order.push(base + randInt(rng, 8, 18));
    if (rng() > 0.45) order.push(base - gap1 - randInt(rng, 3, 9));
    if (rng() > 0.5) order.push(base - gap1 + gap2 - 1);
  } else {
    order = [base, base + gap1, base + gap1 - gap2];
    if (rng() > 0.35) order.push(base - randInt(rng, 8, 18));
    if (rng() > 0.45) order.push(base + gap1 + randInt(rng, 3, 9));
    if (rng() > 0.5) order.push(base + gap1 - gap2 + 1);
  }

  const dedup = Array.from(new Set(order));
  const tree = buildBSTFromOrder(dedup)!;
  const ann = annotateTree(tree);
  let pivotValue = base;
  ann.forEach((info) => {
    if (info.imbalanced && info.imbalanceCase === targetCase) {
      pivotValue = info.value;
    }
  });

  // Fallback exact 3-5 node canonical shape if extra random node changed case
  if (ann.get(pivotValue)?.imbalanceCase !== targetCase) {
    const clean =
      targetCase === 'LL'
        ? [50, 30, 20, 65, 35, 10]
        : targetCase === 'RR'
          ? [30, 50, 60, 15, 45, 70]
          : targetCase === 'LR'
            ? [50, 25, 38, 70, 15, 32]
            : [30, 60, 45, 15, 75, 50];
    return {
      tree: buildBSTFromOrder(clean)!,
      pivotValue: clean[0],
      targetCase,
      seed,
    };
  }

  return { tree, pivotValue, targetCase, seed };
}

export interface DeletionScenario {
  tree: TreeNode;
  targets: number[];
  category: 'leaf' | 'one-child' | 'two-children' | 'root' | 'large-two-children' | 'consecutive' | 'not-found';
  seed: string;
}

export function generateDeletionChallenge(
  category: DeletionScenario['category'],
  seed = randomSeedString('DEL')
): DeletionScenario {
  const rng = createRng(seed);
  const count = category === 'large-two-children' ? randInt(rng, 11, 14) : category === 'consecutive' ? randInt(rng, 9, 12) : randInt(rng, 7, 10);
  const { tree } = generateRandomBST(count, seed);
  const vals = getTreeValues(tree);

  const leaves: number[] = [];
  const oneChild: number[] = [];
  const twoChild: number[] = [];

  function classify(n: TreeNode | null) {
    if (!n) return;
    if (!n.left && !n.right) leaves.push(n.value);
    else if (!n.left || !n.right) oneChild.push(n.value);
    else twoChild.push(n.value);
    classify(n.left);
    classify(n.right);
  }
  classify(tree);

  if (category === 'leaf' && leaves.length) {
    return { tree, targets: [leaves[Math.floor(rng() * leaves.length)]], category, seed };
  }
  if (category === 'one-child' && oneChild.length) {
    return { tree, targets: [oneChild[Math.floor(rng() * oneChild.length)]], category, seed };
  }
  if (category === 'two-children' && twoChild.length) {
    return { tree, targets: [twoChild[Math.floor(rng() * twoChild.length)]], category, seed };
  }
  if (category === 'large-two-children' && twoChild.length) {
    return { tree, targets: [tree.value], category, seed };
  }
  if (category === 'root') {
    return { tree, targets: [tree.value], category, seed };
  }
  if (category === 'not-found') {
    let missing = randInt(rng, 1, 99);
    const set = new Set(vals);
    while (set.has(missing)) missing += 1;
    return { tree, targets: [missing], category, seed };
  }
  if (category === 'consecutive') {
    const picked = [twoChild[0] ?? vals[0], leaves[0] ?? vals[1], oneChild[0] ?? vals[2]].filter(
      (v, idx, arr) => v !== undefined && arr.indexOf(v) === idx
    );
    return { tree, targets: picked.slice(0, 3), category, seed };
  }

  return { tree, targets: [vals[0]], category, seed };
}

export interface AVLOperationItem {
  op: 'INSERT' | 'DELETE';
  value: number;
}

export function generateAVLOperationsSequence(seed = randomSeedString('OP')): {
  initialTree: TreeNode;
  operations: AVLOperationItem[];
  seed: string;
} {
  const rng = createRng(seed);
  const initialCount = randInt(rng, 8, 11);
  const { tree: initialTree } = generateRandomAVL(initialCount, seed);
  let simTree: TreeNode | null = cloneTree(initialTree);
  const operations: AVLOperationItem[] = [];

  for (let i = 0; i < 4; i++) {
    const currVals = getTreeValues(simTree);
    const shouldInsert = i === 0 || (i === 1 && rng() > 0.35) || currVals.length < 5;
    if (shouldInsert) {
      const existing = new Set(currVals);
      let v = randInt(rng, 4, 98);
      let guard = 0;
      while (existing.has(v) && guard < 100) {
        v = randInt(rng, 4, 98);
        guard += 1;
      }
      operations.push({ op: 'INSERT', value: v });
      simTree = balanceAVLAuto(insertBST(simTree, v)).tree;
    } else {
      const v = currVals[Math.floor(rng() * currVals.length)];
      operations.push({ op: 'DELETE', value: v });
      simTree = deleteAVLWithSteps(simTree, v).finalTree;
    }
  }

  return { initialTree, operations, seed };
}

/** Mandatory sample exam from specification Section XVIII */
export function getSampleExam(): ExamData {
  const nlr = [41, 20, 11, 29, 32, 65, 50, 91, 72, 99];
  const initialTree = buildBSTFromOrder(nlr);
  const insertValues = [40, 35];
  let afterInsert = cloneTree(initialTree);
  for (const v of insertValues) afterInsert = insertBST(afterInsert, v);

  const balanced = balanceAVLAuto(afterInsert);
  const deleteValues = [50, 29];

  let currAVL = cloneTree(balanced.tree);
  let currBST = cloneTree(balanced.tree);
  const avlDeleteSteps: ExamData['avlDeleteSteps'] = [];

  for (const v of deleteValues) {
    const step = deleteAVLWithSteps(currAVL, v, 'successor');
    avlDeleteSteps.push({
      value: v,
      treeAfterDelete: step.afterDelete,
      rotations: step.rotations,
      finalTree: step.finalTree,
    });
    currAVL = step.finalTree;
    currBST = deleteBST(currBST, v, 'successor');
  }

  return {
    id: 'exam-sample-mandatory',
    seed: 'SAMPLE-41-20',
    isSample: true,
    title: 'Đề thi mẫu chuẩn — Câu 2 (3 điểm)',
    nlr,
    initialTree,
    insertValues,
    afterInsertTree: afterInsert,
    balancedTree: balanced.tree,
    balanceSteps: balanced.steps,
    deleteValues,
    afterDeleteAVL: currAVL,
    afterDeleteBST: currBST,
    avlDeleteSteps,
  };
}

/** Dynamic random university exam generator matching Section XII */
export function generateExam(seed = randomSeedString('EXAM')): ExamData {
  if (seed === 'SAMPLE-41-20') return getSampleExam();

  for (let attempt = 0; attempt < 50; attempt++) {
    const rng = createRng(`${seed}-${attempt}`);
    const count = randInt(rng, 8, 13);
    const vals = uniqueValues(rng, count, 8, 96);
    const initialTree = buildBSTFromOrder(vals)!;
    const nlr = preorder(initialTree);
    const existing = new Set(vals);

    const insertValues: number[] = [];
    let guard = 0;
    while (insertValues.length < 2 && guard < 100) {
      const candidate = randInt(rng, 5, 98);
      if (!existing.has(candidate) && !insertValues.includes(candidate)) {
        insertValues.push(candidate);
      }
      guard += 1;
    }

    let afterInsert: TreeNode | null = cloneTree(initialTree);
    for (const v of insertValues) afterInsert = insertBST(afterInsert, v);

    if (findImbalancedNodes(afterInsert).length === 0) continue;

    const balanced = balanceAVLAuto(afterInsert);
    if (!balanced.tree || !validateAVL(balanced.tree).valid) continue;

    const balancedVals = getTreeValues(balanced.tree);
    // Prefer picking at least one node with 2 children if available
    const twoChild: number[] = [];
    const others: number[] = [];
    function scan(n: TreeNode | null) {
      if (!n) return;
      if (n.left && n.right) twoChild.push(n.value);
      else others.push(n.value);
      scan(n.left);
      scan(n.right);
    }
    scan(balanced.tree);

    const deleteValues: number[] = [];
    if (twoChild.length) deleteValues.push(twoChild[Math.floor(rng() * twoChild.length)]);
    for (const v of [...others, ...twoChild, ...balancedVals]) {
      if (deleteValues.length >= 2) break;
      if (!deleteValues.includes(v)) deleteValues.push(v);
    }

    let currAVL = cloneTree(balanced.tree);
    let currBST = cloneTree(balanced.tree);
    const avlDeleteSteps: ExamData['avlDeleteSteps'] = [];
    for (const v of deleteValues) {
      const step = deleteAVLWithSteps(currAVL, v, 'successor');
      avlDeleteSteps.push({
        value: v,
        treeAfterDelete: step.afterDelete,
        rotations: step.rotations,
        finalTree: step.finalTree,
      });
      currAVL = step.finalTree;
      currBST = deleteBST(currBST, v, 'successor');
    }

    return {
      id: `exam-${seed}`,
      seed,
      isSample: false,
      title: `Đề thi mô phỏng — ${seed}`,
      nlr,
      initialTree,
      insertValues,
      afterInsertTree: afterInsert,
      balancedTree: balanced.tree,
      balanceSteps: balanced.steps,
      deleteValues,
      afterDeleteAVL: currAVL,
      afterDeleteBST: currBST,
      avlDeleteSteps,
    };
  }

  return getSampleExam();
}

/** 4-level graduated hint engine for AVL balancing */
export function generateAVLHints(tree: TreeNode | null): HintSet {
  const ann = annotateTree(tree);
  const imbalanced: number[] = [];
  ann.forEach((i) => {
    if (i.imbalanced) imbalanced.push(i.value);
  });

  if (imbalanced.length === 0) {
    return {
      level1: 'Nhắc quy tắc: Một cây BST là AVL khi mọi node đều có |BF| ≤ 1.',
      level2: 'Kiểm tra lại toàn bộ cây: có vẻ không còn nhánh nào bị lệch.',
      level3: 'Không có node mất cân bằng nào được phát hiện.',
      level4: 'Cây đã cân bằng AVL! Bạn có thể nhấn "Kiểm tra kết quả" để hoàn thành.',
    };
  }

  const solver = balanceAVLAuto(tree);
  const firstStep = solver.steps[0];
  const deepPivot = firstStep?.pivot ?? imbalanced[0];
  const info = ann.get(deepPivot);
  const kase = info?.imbalanceCase ?? 'LL';
  const sideText = info && info.bf > 1 ? 'cây con trái cao hơn cây con phải' : 'cây con phải cao hơn cây con trái';
  const actionGuide =
    kase === 'LL'
      ? `Thực hiện xoay phải (Rotate Right) tại node ${deepPivot}.`
      : kase === 'RR'
        ? `Thực hiện xoay trái (Rotate Left) tại node ${deepPivot}.`
        : kase === 'LR'
          ? `Bước 1: Xoay trái (L) tại con trái của ${deepPivot}. Bước 2: Xoay phải (R) tại ${deepPivot}.`
          : `Bước 1: Xoay phải (R) tại con phải của ${deepPivot}. Bước 2: Xoay trái (L) tại ${deepPivot}.`;

  const stepList = solver.steps.slice(0, 4).map((s, idx) => `${idx + 1}. ${s.type} tại ${s.pivot}`).join(' → ');

  return {
    level1: 'Quy tắc: Tính h(∅) = -1, h(lá) = 0, BF = h(trái) − h(phải). Xử lý node mất cân bằng sâu nhất (|BF| ≥ 2) trước.',
    level2: `Khu vực cần kiểm tra: Quan sát nhánh có ${sideText} xung quanh các node có thể mất cân bằng (${imbalanced.length} node cần lưu ý).`,
    level3: `Node mất cân bằng ưu tiên: ${deepPivot} (BF = ${info?.bf ?? '?'}, dạng ${kase}).`,
    level4: `${actionGuide} Chuỗi gợi ý tham khảo: ${stepList}${solver.steps.length > 4 ? ` ... (${solver.steps.length} bước)` : ''}.`,
  };
}
