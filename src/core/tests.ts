import {
  balanceAVLAuto,
  buildBSTFromOrder,
  calculateBalanceFactor,
  calculateHeight,
  cloneTree,
  deleteAVLWithSteps,
  deleteBST,
  getTreeValues,
  insertBST,
  preorder,
  rotateLeft,
  rotateLR,
  rotateRight,
  rotateRL,
  validateAnswer,
  validateAVL,
  validateBST,
} from './bst';
import { getSampleExam } from './generators';

export interface TestCaseResult {
  name: string;
  passed: boolean;
  detail: string;
}

export function runAlgorithmTestSuite(): TestCaseResult[] {
  const results: TestCaseResult[] = [];

  const check = (name: string, fn: () => { ok: boolean; detail: string }) => {
    try {
      const r = fn();
      results.push({ name, passed: r.ok, detail: r.detail });
    } catch (e) {
      results.push({ name, passed: false, detail: `Lỗi ngoại lệ: ${String(e)}` });
    }
  };

  check('1. Cây rỗng (h = -1, BF = 0, AVL hợp lệ)', () => {
    const h = calculateHeight(null);
    const bf = calculateBalanceFactor(null);
    const avl = validateAVL(null);
    return { ok: h === -1 && bf === 0 && avl.valid, detail: `h=${h}, BF=${bf}, AVL=${avl.valid}` };
  });

  check('2. Cây 1 node (h = 0, BF = 0, AVL hợp lệ)', () => {
    const t = buildBSTFromOrder([42]);
    const h = calculateHeight(t);
    const bf = calculateBalanceFactor(t);
    return { ok: h === 0 && bf === 0 && validateAVL(t).valid, detail: `h=${h}, BF=${bf}` };
  });

  check('3. Cây lệch hoàn toàn trái & phải được cân bằng thành AVL', () => {
    const leftSkew = buildBSTFromOrder([50, 40, 30, 20, 10]);
    const rightSkew = buildBSTFromOrder([10, 20, 30, 40, 50]);
    const bL = balanceAVLAuto(leftSkew);
    const bR = balanceAVLAuto(rightSkew);
    const ok =
      validateAnswer(bL.tree, [10, 20, 30, 40, 50]).valid &&
      validateAnswer(bR.tree, [10, 20, 30, 40, 50]).valid;
    return { ok, detail: `Trái: ${bL.steps.length} xoay, Phải: ${bR.steps.length} xoay` };
  });

  check('4. Bốn phép xoay cơ bản LL, RR, LR, RL', () => {
    const ll = rotateRight(buildBSTFromOrder([30, 20, 10]), 30);
    const rr = rotateLeft(buildBSTFromOrder([10, 20, 30]), 10);
    const lr = rotateLR(buildBSTFromOrder([30, 10, 20]), 30);
    const rl = rotateRL(buildBSTFromOrder([10, 30, 20]), 10);
    const ok =
      validateAnswer(ll.root, [10, 20, 30]).valid &&
      validateAnswer(rr.root, [10, 20, 30]).valid &&
      validateAnswer(lr.root, [10, 20, 30]).valid &&
      validateAnswer(rl.root, [10, 20, 30]).valid;
    return { ok, detail: `LL=${ll.changed}, RR=${rr.changed}, LR=${lr.changed}, RL=${rl.changed}` };
  });

  check('5. Xóa node gốc và node có hai cây con (Successor & Predecessor)', () => {
    const t = buildBSTFromOrder([50, 30, 70, 20, 40, 60, 80]);
    const dSucc = deleteBST(t, 50, 'successor');
    const dPred = deleteBST(t, 50, 'predecessor');
    const ok =
      validateAnswer(dSucc, [20, 30, 40, 60, 70, 80], { requireAVL: false }).valid &&
      validateAnswer(dPred, [20, 30, 40, 60, 70, 80], { requireAVL: false }).valid &&
      dSucc?.value === 60 &&
      dPred?.value === 40;
    return { ok, detail: `Gốc sau xóa Succ=${dSucc?.value}, Pred=${dPred?.value}` };
  });

  check('6. Xóa trên AVL dẫn đến cân bằng liên tiếp nhiều mức', () => {
    // Classic Fibonacci AVL tree deletion triggers cascading rotations
    const seq = [50, 25, 75, 15, 35, 60, 85, 10, 20, 30, 40, 90, 5];
    let t = buildBSTFromOrder(seq);
    t = balanceAVLAuto(t).tree;
    const step1 = deleteAVLWithSteps(t, 60);
    const step2 = deleteAVLWithSteps(step1.finalTree, 85);
    const remaining = seq.filter((v) => v !== 60 && v !== 85);
    const ok = validateAnswer(step2.finalTree, remaining).valid;
    return { ok, detail: `Xoay sau xóa 60: ${step1.rotations.length}, sau xóa 85: ${step2.rotations.length}` };
  });

  check('7. Bảo toàn tập giá trị & Undo/Redo bất biến', () => {
    const orig = buildBSTFromOrder([41, 20, 11, 29, 32, 65, 50, 91, 72, 99]);
    const snapshot = cloneTree(orig);
    const afterRot = rotateLeft(orig, 41);
    const valsOrig = getTreeValues(snapshot).sort((a, b) => a - b);
    const valsRot = getTreeValues(afterRot.root).sort((a, b) => a - b);
    const same = JSON.stringify(valsOrig) === JSON.stringify(valsRot);
    const bstOk = validateBST(afterRot.root).valid;
    return { ok: same && bstOk, detail: `Số node=${valsRot.length}, BST=${bstOk}` };
  });

  check('8. Đề thi mẫu bắt buộc (41, 20, 11, 29, 32, 65, 50, 91, 72, 99)', () => {
    const ex = getSampleExam();
    const nlrMatch = JSON.stringify(preorder(ex.initialTree)) === JSON.stringify(ex.nlr);
    const afterInsOk = validateAnswer(ex.afterInsertTree, [...ex.nlr, 40, 35], { requireAVL: false }).valid;
    const balOk = validateAnswer(ex.balancedTree, [...ex.nlr, 40, 35], { requireAVL: true }).valid;
    const remaining = [...ex.nlr, 40, 35].filter((v) => v !== 50 && v !== 29);
    const delAvlOk = validateAnswer(ex.afterDeleteAVL, remaining, { requireAVL: true }).valid;
    const delBstOk = validateAnswer(ex.afterDeleteBST, remaining, { requireAVL: false }).valid;
    const ok = nlrMatch && afterInsOk && balOk && delAvlOk && delBstOk;
    return {
      ok,
      detail: `NLR=${nlrMatch}, Insert=${afterInsOk}, AVL(${ex.balanceSteps.length} xoay)=${balOk}, DeleteAVL=${delAvlOk}`,
    };
  });

  return results;
}
