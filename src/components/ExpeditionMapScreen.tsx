import React, { useMemo, useState } from 'react';
import { Flame, Compass, ShieldAlert, Skull, Swords, Check } from 'lucide-react';
import { ENEMY_DEFINITIONS } from '../game/data/enemies';
import { getMapNodeTypeMeta, getSelectableNodeIds } from '../game/expeditionMap';
import type { MapNode, MapNodeType, RunState } from '../game/types';
import { ExpeditionTopBar } from './RelicBadge';

interface ExpeditionMapScreenProps {
  run: RunState;
  muted: boolean;
  onSelectNode: (nodeId: string) => void;
  onOpenDeck: () => void;
  onOpenRules: () => void;
  onToggleMute: () => void;
  onBackToTitle: () => void;
}

const LAYER_TITLES = [
  '极北哨口',
  '浅雪隘道',
  '冰崖分岔',
  '霜原初探',
  '古道裂谷',
  '冻湖遗迹',
  '风雪营地',
  '冰原腹地',
  '断翼长廊',
  '终战营火',
  '神选之桥',
];

function getNodeCoords(
  layer: number,
  row: number,
  totalLayers: number
): { xPct: number; yPct: number } {
  const denom = Math.max(1, totalLayers - 1);
  const xPct = 4.6 + (layer / denom) * 90.8;
  const yPct = row === 0 ? 22 : row === 1 ? 50 : 78;
  return { xPct, yPct };
}

const NodeTypeIcon: React.FC<{ type: MapNodeType; className?: string }> = ({
  type,
  className = 'w-5 h-5',
}) => {
  switch (type) {
    case 'battle':
      return <Swords className={className} />;
    case 'elite':
      return <ShieldAlert className={className} />;
    case 'bonfire':
      return <Flame className={className} />;
    case 'event':
      return <Compass className={className} />;
    case 'boss':
      return <Skull className={className} />;
  }
};

export const ExpeditionMapScreen: React.FC<ExpeditionMapScreenProps> = ({
  run,
  muted,
  onSelectNode,
  onOpenDeck,
  onOpenRules,
  onToggleMute,
  onBackToTitle,
}) => {
  const { map } = run;
  const selectableIds = useMemo(() => new Set(getSelectableNodeIds(map)), [map]);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const nodeById = useMemo(() => {
    const m = new Map<string, MapNode>();
    for (const n of map.nodes) m.set(n.id, n);
    return m;
  }, [map.nodes]);

  const edges = useMemo(() => {
    const list: Array<{
      id: string;
      from: MapNode;
      to: MapNode;
      state: 'traversed' | 'available' | 'locked';
    }> = [];
    for (const from of map.nodes) {
      for (const targetId of from.nextIds) {
        const to = nodeById.get(targetId);
        if (!to) continue;
        const fromVisited = map.visitedNodeIds.includes(from.id);
        const toVisited = map.visitedNodeIds.includes(to.id);
        let state: 'traversed' | 'available' | 'locked' = 'locked';
        if (fromVisited && toVisited) {
          state = 'traversed';
        } else if (from.id === map.currentNodeId && selectableIds.has(to.id)) {
          state = 'available';
        } else if (map.currentNodeId === null && from.layer === 0) {
          state = 'locked';
        }
        list.push({ id: `${from.id}-${to.id}`, from, to, state });
      }
    }
    return list;
  }, [map.currentNodeId, map.nodes, map.visitedNodeIds, nodeById, selectableIds]);

  const inspectedNode =
    (hoveredNodeId ? nodeById.get(hoveredNodeId) : undefined) ??
    map.nodes.find((n) => selectableIds.has(n.id)) ??
    map.nodes[0];

  const completedCount = map.nodes.filter((n) => n.completed).length;
  const layerHeaders = LAYER_TITLES.slice(0, map.totalLayers);

  return (
    <div
      data-testid="expedition-map-screen"
      className="h-[100dvh] w-full flex flex-col bg-[#070a0f] text-[#dde6f0] overflow-hidden"
    >
      <ExpeditionTopBar
        run={run}
        locationLabel={`路线抉择 · 已推进 ${completedCount} / ${map.totalLayers} 层`}
        muted={muted}
        onOpenDeck={onOpenDeck}
        onOpenRules={onOpenRules}
        onToggleMute={onToggleMute}
        onBackToTitle={onBackToTitle}
      />

      {/* MAIN BRANCHING MAP STAGE */}
      <main className="relative flex-1 min-h-0 flex flex-col justify-between px-3 sm:px-6 landscape-phone:px-3 safe-px py-3 sm:py-5 landscape-phone:py-1.5 overflow-hidden bg-[radial-gradient(ellipse_at_top,_rgba(29,48,74,0.34),_rgba(7,10,15,0.96)_68%)]">
        {/* Subtle Chapter Header & Legend */}
        <div className="max-w-[1380px] w-full mx-auto flex flex-wrap items-end justify-between gap-2 sm:gap-4 landscape-phone:gap-2 shrink-0">
          <div className="flex items-baseline gap-2.5 landscape-phone:flex-row flex-col">
            <div className="text-[11px] sm:text-xs landscape-phone:text-[10px] tracking-[0.16em] sm:tracking-[0.2em] text-[#D4AF6A] font-semibold">
              {map.chapterTitle}
            </div>
            <h1 className="mt-0.5 sm:mt-1 landscape-phone:mt-0 font-display text-xl sm:text-2xl md:text-3xl landscape-phone:text-base font-bold tracking-[0.08em] sm:tracking-[0.1em] text-[#eef4fa]">
              北境远征路线图
            </h1>
            <p className="hidden sm:block landscape-phone:hidden mt-1 text-xs text-[#8ba0b8]">
              {map.currentNodeId === null
                ? '从最左侧起点择路启程：穿越 11 层冻土分叉，直抵神选之桥。'
                : '选择与当前营地相连的下一处金色高亮节点继续推进。'}
            </p>
          </div>

          {/* Clean unboxed inline legend */}
          <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1 text-[11px] sm:text-xs landscape-phone:text-[10px] text-[#9eb4cc]">
            <span className="flex items-center gap-1">
              <Swords className="w-3.5 h-3.5 text-[#CBD5E1]" />
              遭遇战
            </span>
            <span className="flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-[#F8D46B]" />
              精英
            </span>
            <span className="flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[#FB923C]" />
              篝火
            </span>
            <span className="flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-[#7DD3FC]" />
              奇遇
            </span>
            <span className="flex items-center gap-1">
              <Skull className="w-3.5 h-3.5 text-[#F87171]" />
              首领
            </span>
          </div>
        </div>

        {/* Mobile Swipe Hint */}
        <div className="md:hidden landscape-phone:hidden text-center text-[11px] text-[#7f94ad] mt-1.5 shrink-0">
          ← 左右滑动地图查看完整 11 层路线 · 点击金色节点启程 →
        </div>

        {/* BRANCHING DAG CANVAS */}
        <div className="relative max-w-[1380px] w-full flex-1 min-h-[240px] sm:min-h-[360px] landscape-phone:min-h-0 mx-auto my-2 sm:my-4 landscape-phone:my-1.5 border border-[#1e2c40] bg-[#0a0f18]/85 overflow-x-auto overflow-y-hidden">
          <div className="relative w-full h-full min-w-[1120px] sm:min-w-[1180px]">
            {/* Layer Column Guides & Top Labels */}
            <div
              className="absolute inset-x-0 top-0 h-9 border-b border-[#182334] grid pointer-events-none"
              style={{ gridTemplateColumns: `repeat(${map.totalLayers}, minmax(0, 1fr))` }}
            >
              {layerHeaders.map((title, idx) => (
                <div
                  key={title}
                  className="flex items-center justify-center gap-1 text-[10px] text-[#6d829c] border-r last:border-r-0 border-[#141e2e] px-1 truncate"
                >
                  <span className="font-mono-num text-[#4e637d]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="truncate">{title}</span>
                </div>
              ))}
            </div>

            {/* SVG Path Connections */}
            <svg
              viewBox="0 0 1200 500"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {edges.map((edge) => {
                const p1 = getNodeCoords(edge.from.layer, edge.from.row, map.totalLayers);
                const p2 = getNodeCoords(edge.to.layer, edge.to.row, map.totalLayers);
                const x1 = p1.xPct * 12;
                const y1 = (p1.yPct * 0.86 + 10) * 5;
                const x2 = p2.xPct * 12;
                const y2 = (p2.yPct * 0.86 + 10) * 5;
                const midX = (x1 + x2) / 2;
                const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;

                const stroke =
                  edge.state === 'traversed'
                    ? '#D4AF6A'
                    : edge.state === 'available'
                      ? '#F8D46B'
                      : '#24354c';
                const strokeWidth = edge.state === 'locked' ? 1.8 : 2.8;
                const dash = edge.state === 'available' ? '7 5' : undefined;

                return (
                  <path
                    key={edge.id}
                    d={d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                    strokeDasharray={dash}
                    opacity={edge.state === 'locked' ? 0.65 : 0.95}
                  />
                );
              })}
            </svg>

            {/* Interactive Map Nodes */}
            {map.nodes.map((node) => {
              const { xPct, yPct } = getNodeCoords(node.layer, node.row, map.totalLayers);
              const adjustedYPct = yPct * 0.86 + 10;
              const meta = getMapNodeTypeMeta(node.type);
              const selectable = selectableIds.has(node.id);
              const isCurrent = map.currentNodeId === node.id;
              const isBoss = node.type === 'boss';

              return (
                <button
                  key={node.id}
                  type="button"
                  data-testid={`map-node-${node.id}`}
                  data-node-type={node.type}
                  data-selectable={selectable ? 'true' : 'false'}
                  disabled={!selectable}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onFocus={() => setHoveredNodeId(node.id)}
                  onClick={() => {
                    if (selectable) onSelectNode(node.id);
                  }}
                  style={{
                    left: `${xPct}%`,
                    top: `${adjustedYPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  aria-label={`${meta.tag}：${node.label}${selectable ? '（可前往）' : node.completed ? '（已完成）' : '（未解锁）'}`}
                  className={`absolute group flex flex-col items-center focus-visible:outline-2 focus-visible:outline-[#7DD3FC] transition-transform duration-150 ${
                    selectable
                      ? 'cursor-pointer hover:scale-105 z-20'
                      : 'cursor-default z-10'
                  }`}
                >
                  <div
                    className={`relative flex items-center justify-center border transition-colors ${
                      isBoss ? 'w-14 h-14' : 'w-10 h-10'
                    } ${
                      node.completed
                        ? 'bg-[#121c29] border-[#D4AF6A]/60 text-[#D4AF6A]'
                        : selectable
                          ? 'bg-[#162236] border-[#F8D46B] ring-2 ring-[#F8D46B]/45 text-[#eef4fa] shadow-[0_0_24px_rgba(248,212,107,0.22)]'
                          : isCurrent
                            ? 'bg-[#1a2639] border-[#7DD3FC] text-[#e0f2fe]'
                            : 'bg-[#0c121c] border-[#25354b] text-[#5e748f]'
                    }`}
                  >
                    {node.completed ? (
                      <Check className="w-4 h-4 text-[#D4AF6A]" />
                    ) : (
                      <span style={{ color: selectable || isBoss ? meta.color : undefined }}>
                        <NodeTypeIcon
                          type={node.type}
                          className={isBoss ? 'w-6 h-6' : 'w-4 h-4'}
                        />
                      </span>
                    )}
                  </div>

                  <span
                    className={`mt-1 px-1 py-0.5 text-[10px] font-medium whitespace-nowrap bg-[#080d15]/92 border max-w-[118px] truncate ${
                      selectable
                        ? 'border-[#D4AF6A]/70 text-[#F8D46B] font-semibold'
                        : node.completed
                          ? 'border-[#25354b] text-[#8ba0b8]'
                          : 'border-transparent text-[#6f849d]'
                    }`}
                  >
                    {node.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* BOTTOM INSPECTOR STRIP */}
        {inspectedNode && (() => {
          const enemyDef = inspectedNode.enemyId
            ? ENEMY_DEFINITIONS[inspectedNode.enemyId]
            : null;
          return (
            <div className="max-w-[1380px] w-full mx-auto bg-[#0c121c] border border-[#253449] px-3 sm:px-5 landscape-phone:px-3 py-2.5 sm:py-3 landscape-phone:py-1.5 flex flex-col sm:flex-row landscape-phone:flex-row sm:items-center landscape-phone:items-center justify-between gap-2.5 sm:gap-4 landscape-phone:gap-2 shrink-0">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div
                  className="w-8 h-8 sm:w-9 sm:h-9 landscape-phone:w-7 landscape-phone:h-7 flex items-center justify-center bg-[#121a28] border border-[#2f415a] shrink-0"
                  style={{ color: getMapNodeTypeMeta(inspectedNode.type).color }}
                >
                  <NodeTypeIcon type={inspectedNode.type} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs landscape-phone:text-[11px]">
                    <span
                      className="font-semibold"
                      style={{ color: getMapNodeTypeMeta(inspectedNode.type).color }}
                    >
                      {getMapNodeTypeMeta(inspectedNode.type).tag}
                    </span>
                    <span aria-hidden="true" className="text-[#4a607a]">
                      ·
                    </span>
                    <span className="font-display text-sm landscape-phone:text-xs font-bold text-[#eef4fa]">
                      {inspectedNode.label}
                    </span>
                    <span aria-hidden="true" className="text-[#4a607a]">
                      ·
                    </span>
                    <span className="text-[#8ba0b8] font-mono-num">
                      第 {inspectedNode.layer + 1} 层
                    </span>
                    {enemyDef && (
                      <>
                        <span aria-hidden="true" className="text-[#4a607a]">
                          ·
                        </span>
                        <span className="text-[#F8D46B] font-semibold">
                          机制：{enemyDef.traitTitle}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-[11px] sm:text-xs landscape-phone:text-[10px] text-[#9eb4cc] mt-0.5 line-clamp-1 sm:line-clamp-none landscape-phone:line-clamp-1">
                    {enemyDef ? enemyDef.traitSummary : inspectedNode.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto landscape-phone:w-auto">
                {selectableIds.has(inspectedNode.id) ? (
                  <button
                    type="button"
                    data-testid="enter-selected-node-btn"
                    onClick={() => onSelectNode(inspectedNode.id)}
                    className="w-full sm:w-auto landscape-phone:w-auto min-h-[42px] landscape-phone:min-h-[32px] px-5 landscape-phone:px-3.5 py-2 landscape-phone:py-1 bg-[#D4AF6A] hover:bg-[#e5c27f] text-[#090d14] font-semibold text-xs tracking-wider cursor-pointer whitespace-nowrap"
                  >
                    前往「{inspectedNode.label}」→
                  </button>
                ) : (
                  <span className="text-xs text-[#6f849d]">
                    {inspectedNode.completed ? '该节点已探索完成' : '需先推进前置连线节点'}
                  </span>
                )}
              </div>
            </div>
          );
        })()}
      </main>
    </div>
  );
};
