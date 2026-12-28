import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Maximize2, Minimize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { computeTreeLayout } from '../core/layout';
import type { InsertionSlot, TreeNode } from '../core/types';

export interface BFInputValue {
  h: string;
  bf: string;
}

export interface TreeCanvasHandle {
  exportSVG: (filename?: string) => void;
  exportPNG: (filename?: string) => void;
  resetView: () => void;
}

export interface TreeCanvasProps {
  root: TreeNode | null;
  selectedValue?: number | null;
  onSelectNode?: (value: number) => void;
  validValues?: number[];
  rotationValues?: number[];
  highlightPath?: number[];
  targetValues?: number[];
  showBF?: boolean;
  showHeight?: boolean;
  showImbalanceColors?: boolean;
  showSlots?: boolean;
  onClickSlot?: (slot: InsertionSlot) => void;
  onClickEmptyRoot?: () => void;
  emptyLabel?: string;
  bfInputs?: Record<number, BFInputValue>;
  onChangeBFInput?: (value: number, field: 'h' | 'bf', val: string) => void;
  bfCheckResults?: Record<number, { hOk: boolean; bfOk: boolean }>;
  compact?: boolean;
  minHeight?: number;
  showToolbar?: boolean;
  showLegend?: boolean;
  className?: string;
  selectedImbalancedSet?: Set<number>;
  badgeTextByNode?: Record<number, string>;
}

export const TreeCanvas = React.forwardRef<TreeCanvasHandle, TreeCanvasProps>(function TreeCanvas(
  {
    root,
    selectedValue = null,
    onSelectNode,
    validValues = [],
    rotationValues = [],
    highlightPath = [],
    targetValues = [],
    showBF = false,
    showHeight = false,
    showImbalanceColors = false,
    showSlots = false,
    onClickSlot,
    onClickEmptyRoot,
    emptyLabel = 'Cây đang rỗng',
    bfInputs,
    onChangeBFInput,
    bfCheckResults,
    compact = false,
    minHeight = 360,
    showToolbar = true,
    showLegend = false,
    className = '',
    selectedImbalancedSet,
    badgeTextByNode,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);

  const layout = useMemo(
    () => computeTreeLayout(root, { includeSlots: showSlots, compact }),
    [root, showSlots, compact]
  );

  const validSet = useMemo(() => new Set(validValues), [validValues]);
  const rotationSet = useMemo(() => new Set(rotationValues), [rotationValues]);
  const pathSet = useMemo(() => new Set(highlightPath), [highlightPath]);
  const targetSet = useMemo(() => new Set(targetValues), [targetValues]);

  // Fit tree cleanly into container whenever root node count changes noticeably
  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const exportSVG = useCallback(
    (filename = 'phuoc-ds-lab-tree.svg') => {
      if (!svgRef.current) return;
      const clone = svgRef.current.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const serializer = new XMLSerializer();
      const source = serializer.serializeToString(clone);
      const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    },
    []
  );

  const exportPNG = useCallback(
    (filename = 'phuoc-ds-lab-tree.png') => {
      if (!svgRef.current) return;
      const clone = svgRef.current.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const serializer = new XMLSerializer();
      const source = serializer.serializeToString(clone);
      const img = new Image();
      const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      img.onload = () => {
        const scale = 2;
        const canvas = document.createElement('canvas');
        canvas.width = layout.width * scale;
        canvas.height = layout.height * scale;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = document.documentElement.classList.contains('dark') ? '#0F172A' : '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const pngUrl = canvas.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = filename;
          a.click();
        }
        URL.revokeObjectURL(url);
      };
      img.src = url;
    },
    [layout.width, layout.height]
  );

  useImperativeHandle(ref, () => ({ exportSVG, exportPNG, resetView }), [exportSVG, exportPNG, resetView]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('[data-node-interactive="true"]')) {
      return;
    }
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setPan({
      x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y),
    });
  };

  const handlePointerUp = () => setIsDragging(false);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!showToolbar) return;
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((z) => Math.max(0.45, Math.min(2.4, Number((z + delta).toFixed(2)))));
    }
  };

  const r = layout.nodeRadius;

  const getNodeColors = (value: number, imbalanced: boolean) => {
    const isSelected = selectedValue === value;
    const isMarkedImb = selectedImbalancedSet?.has(value);
    const isRotation = rotationSet.has(value);
    const isValid = validSet.has(value);
    const isTarget = targetSet.has(value);
    const isPath = pathSet.has(value);

    // Semantic palette: Blue normal, Green valid, Red imbalanced, Amber selected, Purple rotation
    if (isSelected) {
      return {
        fill: '#D97706',
        stroke: '#FDE68A',
        text: '#FFFFFF',
        ring: 'rgba(245, 158, 11, 0.35)',
        stateTag: 'Chọn',
      };
    }
    if (isRotation) {
      return {
        fill: '#7C3AED',
        stroke: '#DDD6FE',
        text: '#FFFFFF',
        ring: 'rgba(139, 92, 246, 0.3)',
        stateTag: 'Xoay',
      };
    }
    if (isMarkedImb || (showImbalanceColors && imbalanced)) {
      return {
        fill: '#DC2626',
        stroke: '#FECACA',
        text: '#FFFFFF',
        ring: 'rgba(239, 68, 68, 0.28)',
        stateTag: 'Lệch',
      };
    }
    if (isValid) {
      return {
        fill: '#16A34A',
        stroke: '#BBF7D0',
        text: '#FFFFFF',
        ring: 'rgba(34, 197, 94, 0.25)',
        stateTag: 'Hợp lệ',
      };
    }
    if (isTarget) {
      return {
        fill: '#7C3AED',
        stroke: '#C4B5FD',
        text: '#FFFFFF',
        ring: 'rgba(124, 58, 237, 0.28)',
        stateTag: 'Mục tiêu',
      };
    }
    if (isPath) {
      return {
        fill: '#0284C7',
        stroke: '#BAE6FD',
        text: '#FFFFFF',
        ring: 'rgba(14, 165, 233, 0.28)',
        stateTag: 'Đi qua',
      };
    }
    return {
      fill: '#2563EB',
      stroke: '#93C5FD',
      text: '#FFFFFF',
      ring: 'none',
      stateTag: '',
    };
  };

  return (
    <div
      ref={containerRef}
      className={`relative flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A] ${
        isFullscreen ? 'h-screen w-screen rounded-none' : ''
      } ${className}`}
      style={{ minHeight: isFullscreen ? '100vh' : minHeight }}
    >
      {/* Subtle coordinate grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(148, 163, 184, 0.45) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {showToolbar && (
        <div className="no-print absolute right-3 top-3 z-10 flex items-center gap-1 rounded-lg border border-slate-200 bg-white/90 p-1 backdrop-blur dark:border-slate-700/80 dark:bg-slate-900/90">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
            title="Thu nhỏ"
            className="rounded p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[44px] text-center font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.15).toFixed(2))))}
            title="Phóng to"
            className="rounded p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            title="Đặt lại góc nhìn"
            className="rounded p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            className="rounded p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      )}

      {showLegend && (
        <div className="no-print absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white/90 px-3 py-1.5 text-xs text-slate-600 backdrop-blur dark:border-slate-700/80 dark:bg-slate-900/90 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-600" />
            Bình thường
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-600" />
            Đang chọn
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-violet-600" />
            Xoay / Mục tiêu
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-600" />
            Mất cân bằng
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Hợp lệ
          </span>
        </div>
      )}

      <div
        className={`relative flex flex-1 items-center justify-center overflow-hidden ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
      >
        {!root ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">{emptyLabel}</p>
            {onClickEmptyRoot && (
              <button
                type="button"
                onClick={onClickEmptyRoot}
                className="rounded-lg border border-dashed border-blue-500 bg-blue-500/10 px-5 py-2.5 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-500/20 dark:text-blue-400"
              >
                + Đặt làm node gốc (Root)
              </button>
            )}
          </div>
        ) : (
          <div
            className="flex h-full w-full items-center justify-center transition-transform duration-75"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            <svg
              ref={svgRef}
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              className="h-full max-h-full w-full max-w-full select-none"
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Edges between parent and existing children */}
              <g>
                {layout.nodes
                  .filter((n) => n.parentX !== null && n.parentY !== null)
                  .map((n) => {
                    const edgeHighlighted =
                      pathSet.has(n.value) && n.parentValue !== null && pathSet.has(n.parentValue);
                    const edgeRotation =
                      rotationSet.has(n.value) &&
                      n.parentValue !== null &&
                      rotationSet.has(n.parentValue);
                    return (
                      <motion.line
                        key={`edge-${n.id}`}
                        initial={false}
                        animate={{
                          x1: n.parentX!,
                          y1: n.parentY!,
                          x2: n.x,
                          y2: n.y,
                        }}
                        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                        stroke={
                          edgeRotation
                            ? '#8B5CF6'
                            : edgeHighlighted
                              ? '#0EA5E9'
                              : '#64748B'
                        }
                        strokeWidth={edgeRotation || edgeHighlighted ? 3 : 2}
                        strokeOpacity={edgeRotation || edgeHighlighted ? 0.95 : 0.65}
                      />
                    );
                  })}
              </g>

              {/* Edges & interactive empty insertion slots */}
              {showSlots && (
                <g>
                  {layout.slots.map((slot) => (
                    <g
                      key={slot.key}
                      data-node-interactive="true"
                      onClick={() => onClickSlot?.(slot)}
                      className="cursor-pointer group"
                    >
                      <line
                        x1={slot.parentX}
                        y1={slot.parentY}
                        x2={slot.x}
                        y2={slot.y}
                        stroke="#64748B"
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                        strokeOpacity={0.55}
                      />
                      <circle
                        cx={slot.x}
                        cy={slot.y}
                        r={16}
                        fill="rgba(59, 130, 246, 0.08)"
                        stroke="#3B82F6"
                        strokeWidth={1.5}
                        strokeDasharray="3 3"
                        className="transition-all group-hover:fill-blue-500/25 group-hover:stroke-blue-400"
                      />
                      <text
                        x={slot.x}
                        y={slot.y + 4}
                        textAnchor="middle"
                        fontSize={12}
                        fontFamily="IBM Plex Mono, monospace"
                        fontWeight={600}
                        className="fill-blue-600 dark:fill-blue-300"
                      >
                        {slot.side === 'left' ? 'L' : 'R'}
                      </text>
                    </g>
                  ))}
                </g>
              )}

              {/* Nodes */}
              <g>
                {layout.nodes.map((n) => {
                  const colors = getNodeColors(n.value, n.annotation.imbalanced);
                  const bf = n.annotation.bf;
                  const h = n.annotation.height;
                  const bfCheck = bfCheckResults?.[n.value];
                  const customBadge = badgeTextByNode?.[n.value];
                  const interactive = Boolean(onSelectNode);

                  return (
                    <motion.g
                      key={`node-${n.id}`}
                      data-node-interactive={interactive ? 'true' : undefined}
                      initial={false}
                      animate={{ x: n.x, y: n.y }}
                      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                      onClick={() => onSelectNode?.(n.value)}
                      className={interactive ? 'cursor-pointer' : undefined}
                    >
                      {colors.ring !== 'none' && (
                        <circle
                          cx={0}
                          cy={0}
                          r={r + 7}
                          fill={colors.ring}
                        />
                      )}
                      <circle
                        cx={0}
                        cy={0}
                        r={r}
                        fill={colors.fill}
                        stroke={colors.stroke}
                        strokeWidth={selectedValue === n.value ? 3 : 2}
                      />
                      <text
                        x={0}
                        y={5}
                        textAnchor="middle"
                        fontSize={compact ? 12 : r < 22 ? 12 : 14}
                        fontWeight={700}
                        fontFamily="IBM Plex Mono, monospace"
                        fill={colors.text}
                      >
                        {n.value}
                      </text>

                      {/* Side BF / Height annotation */}
                      {(showBF || showHeight) && !bfInputs && (
                        <g transform={`translate(${r + 6}, ${-r + 4})`}>
                          <rect
                            x={0}
                            y={-9}
                            width={showBF && showHeight ? 72 : 44}
                            height={18}
                            rx={4}
                            fill={
                              showImbalanceColors && n.annotation.imbalanced
                                ? '#7F1D1D'
                                : 'rgba(15, 23, 42, 0.86)'
                            }
                            stroke={
                              showImbalanceColors && n.annotation.imbalanced
                                ? '#EF4444'
                                : 'rgba(148, 163, 184, 0.4)'
                            }
                            strokeWidth={1}
                          />
                          <text
                            x={6}
                            y={4}
                            fontSize={10}
                            fontWeight={600}
                            fontFamily="IBM Plex Mono, monospace"
                            fill={
                              showImbalanceColors && n.annotation.imbalanced
                                ? '#FCA5A5'
                                : '#E2E8F0'
                            }
                          >
                            {showBF ? `BF:${bf > 0 ? `+${bf}` : bf}` : ''}
                            {showBF && showHeight ? ' ' : ''}
                            {showHeight ? `h:${h}` : ''}
                          </text>
                        </g>
                      )}

                      {/* Custom badge label (e.g., LL/RR/LR/RL) */}
                      {customBadge && (
                        <g transform={`translate(${-r - 4}, ${-r + 2})`}>
                          <rect
                            x={-26}
                            y={-10}
                            width={26}
                            height={17}
                            rx={4}
                            fill="#7C3AED"
                          />
                          <text
                            x={-13}
                            y={2}
                            textAnchor="middle"
                            fontSize={10}
                            fontWeight={700}
                            fontFamily="IBM Plex Mono, monospace"
                            fill="#FFFFFF"
                          >
                            {customBadge}
                          </text>
                        </g>
                      )}

                      {/* Explicit imbalance warning triangle for color-blind accessibility */}
                      {showImbalanceColors && n.annotation.imbalanced && !customBadge && (
                        <g transform={`translate(${-r - 4}, ${-r + 2})`}>
                          <rect
                            x={-20}
                            y={-9}
                            width={20}
                            height={16}
                            rx={4}
                            fill="#991B1B"
                            stroke="#FCA5A5"
                            strokeWidth={1}
                          />
                          <text
                            x={-10}
                            y={3}
                            textAnchor="middle"
                            fontSize={10}
                            fontWeight={700}
                            fill="#FFFFFF"
                          >
                            !
                          </text>
                        </g>
                      )}

                      {/* Inline Balance Factor & Height inputs for Module 06 */}
                      {bfInputs && onChangeBFInput && (
                        <foreignObject
                          x={r + 4}
                          y={-22}
                          width={74}
                          height={44}
                          data-node-interactive="true"
                        >
                          <div className="flex flex-col gap-0.5 rounded border border-slate-300 bg-white/95 p-0.5 text-[10px] shadow-sm dark:border-slate-600 dark:bg-slate-900/95">
                            <label className="flex items-center justify-between gap-0.5">
                              <span className="font-mono text-[9px] text-slate-500 dark:text-slate-400">h</span>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={bfInputs[n.value]?.h ?? ''}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => onChangeBFInput(n.value, 'h', e.target.value)}
                                placeholder="?"
                                className={`w-9 rounded border px-1 py-0 text-center font-mono text-[10px] outline-none ${
                                  bfCheck
                                    ? bfCheck.hOk
                                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                      : 'border-red-500 bg-red-500/15 text-red-700 dark:text-red-300'
                                    : 'border-slate-300 bg-slate-50 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
                                }`}
                              />
                            </label>
                            <label className="flex items-center justify-between gap-0.5">
                              <span className="font-mono text-[9px] text-slate-500 dark:text-slate-400">BF</span>
                              <input
                                type="text"
                                inputMode="text"
                                value={bfInputs[n.value]?.bf ?? ''}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => onChangeBFInput(n.value, 'bf', e.target.value)}
                                placeholder="?"
                                className={`w-9 rounded border px-1 py-0 text-center font-mono text-[10px] outline-none ${
                                  bfCheck
                                    ? bfCheck.bfOk
                                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                      : 'border-red-500 bg-red-500/15 text-red-700 dark:text-red-300'
                                    : 'border-slate-300 bg-slate-50 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
                                }`}
                              />
                            </label>
                          </div>
                        </foreignObject>
                      )}
                    </motion.g>
                  );
                })}
              </g>
            </svg>
          </div>
        )}
      </div>
    </div>
  );
});
