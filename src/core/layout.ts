import { annotateTree } from './bst';
import type { InsertionSlot, PositionedNode, TreeNode } from './types';

export interface TreeLayoutResult {
  nodes: PositionedNode[];
  slots: InsertionSlot[];
  width: number;
  height: number;
  nodeRadius: number;
}

/**
 * Collision-free inorder-rank tree layout engine.
 * Every node receives a unique horizontal slot based on its inorder index,
 * guaranteeing that edges and nodes never overlap regardless of skew or size.
 */
export function computeTreeLayout(
  root: TreeNode | null,
  options: { includeSlots?: boolean; compact?: boolean } = {}
): TreeLayoutResult {
  if (!root) {
    return {
      nodes: [],
      slots: [],
      width: 600,
      height: 300,
      nodeRadius: options.compact ? 20 : 25,
    };
  }

  const { includeSlots = false, compact = false } = options;
  const annotations = annotateTree(root);

  // Count nodes to dynamically adjust spacing so large (19-30) trees stay crisp
  let total = 0;
  let maxDepth = 0;
  function measure(n: TreeNode | null, depth: number) {
    if (!n) return;
    total += 1;
    if (depth > maxDepth) maxDepth = depth;
    measure(n.left, depth + 1);
    measure(n.right, depth + 1);
  }
  measure(root, 0);

  const nodeRadius = compact ? 19 : total > 20 ? 21 : total > 14 ? 23 : 26;
  const xStep = compact ? 48 : total > 20 ? 52 : total > 12 ? 62 : includeSlots ? 76 : 72;
  const yStep = compact ? 66 : total > 20 ? 78 : 88;
  const padX = compact ? 52 : 76;
  const padY = compact ? 48 : 66;

  // Assign inorder X index for nodes (and empty slots when enabled)
  let xCursor = 0;
  const nodes: PositionedNode[] = [];
  const slots: InsertionSlot[] = [];

  function assign(
    node: TreeNode | null,
    depth: number,
    parentPos: { x: number; y: number; value: number } | null,
    side: 'root' | 'left' | 'right'
  ): { x: number; y: number } | null {
    if (!node) {
      if (includeSlots && parentPos && side !== 'root') {
        const sx = padX + xCursor * xStep;
        const sy = padY + depth * yStep;
        xCursor += 0.68;
        slots.push({
          key: `slot-${parentPos.value}-${side}`,
          parentValue: parentPos.value,
          side,
          x: sx,
          y: sy,
          parentX: parentPos.x,
          parentY: parentPos.y,
        });
      }
      return null;
    }

    const leftPlaceholder = node.left ? null : null;
    void leftPlaceholder;

    // Reserve left child slot if needed before placing current node
    const tempY = padY + depth * yStep;
    let leftSlotIndex: number | null = null;
    if (!node.left && includeSlots) {
      leftSlotIndex = slots.length;
      slots.push({
        key: `slot-${node.value}-left`,
        parentValue: node.value,
        side: 'left',
        x: padX + xCursor * xStep,
        y: padY + (depth + 1) * yStep,
        parentX: 0,
        parentY: tempY,
      });
      xCursor += 0.58;
    } else if (node.left) {
      assign(node.left, depth + 1, { x: 0, y: tempY, value: node.value }, 'left');
    }

    const myX = padX + xCursor * xStep;
    const myY = tempY;
    xCursor += 1;

    if (leftSlotIndex !== null) {
      slots[leftSlotIndex].parentX = myX;
      slots[leftSlotIndex].parentY = myY;
    }

    const ann = annotations.get(node.value)!;
    const entry: PositionedNode = {
      id: node.id || `n-${node.value}`,
      value: node.value,
      x: myX,
      y: myY,
      parentX: parentPos?.x ?? null,
      parentY: parentPos?.y ?? null,
      parentValue: parentPos?.value ?? null,
      side,
      depth,
      annotation: ann,
    };
    nodes.push(entry);

    if (!node.right && includeSlots) {
      const rx = padX + xCursor * xStep;
      const ry = padY + (depth + 1) * yStep;
      xCursor += 0.58;
      slots.push({
        key: `slot-${node.value}-right`,
        parentValue: node.value,
        side: 'right',
        x: rx,
        y: ry,
        parentX: myX,
        parentY: myY,
      });
    } else if (node.right) {
      assign(node.right, depth + 1, { x: myX, y: myY, value: node.value }, 'right');
    }

    return { x: myX, y: myY };
  }

  assign(root, 0, null, 'root');

  // Fix parentX/parentY links after all node positions are finalized
  const byValue = new Map<number, PositionedNode>();
  for (const n of nodes) byValue.set(n.value, n);
  for (const n of nodes) {
    if (n.parentValue !== null) {
      const p = byValue.get(n.parentValue);
      if (p) {
        n.parentX = p.x;
        n.parentY = p.y;
      }
    }
  }
  for (const s of slots) {
    const p = byValue.get(s.parentValue);
    if (p) {
      s.parentX = p.x;
      s.parentY = p.y;
    }
  }

  const maxX = Math.max(
    ...nodes.map((n) => n.x),
    ...slots.map((s) => s.x),
    200
  );
  const maxY = Math.max(
    ...nodes.map((n) => n.y),
    ...slots.map((s) => s.y),
    120
  );

  return {
    nodes: nodes.sort((a, b) => a.depth - b.depth || a.x - b.x),
    slots,
    width: Math.max(compact ? 380 : 640, maxX + padX),
    height: Math.max(compact ? 220 : 320, maxY + padY),
    nodeRadius,
  };
}
