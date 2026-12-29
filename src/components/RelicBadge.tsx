import React, { useEffect, useRef, useState } from 'react';
import { HelpCircle, Layers, LogOut, Volume2, VolumeX, X } from 'lucide-react';
import { getRelicDisplayForHero, RELIC_DEFINITIONS, RELIC_RARITY_META } from '../game/relics';
import type { HeroId, RelicIconKey, RelicId, RunState } from '../game/types';
import { FullscreenToggleButton } from './OrientationPrompt';

export const RelicIconSvg: React.FC<{ iconKey: RelicIconKey; className?: string }> = ({
  iconKey,
  className = 'w-4 h-4',
}) => {
  switch (iconKey) {
    case 'ember':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 2.5C13.8 6.2 17.5 8.5 17.5 13.2C17.5 16.9 15 19.8 12 21.5C9 19.8 6.5 16.9 6.5 13.2C6.5 10.6 7.9 8.7 9.4 7.1C9.2 9 10.2 10.2 11.1 10.8C10.5 8 11 5.1 12 2.5Z"
            fill="#F26B4E"
            fillOpacity="0.28"
            stroke="#F26B4E"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M12 12.2C13.3 13.7 14 15 14 16.4C14 17.8 13.1 18.9 12 19.6C10.9 18.9 10 17.8 10 16.4C10 15 10.7 13.7 12 12.2Z"
            fill="#F8D46B"
          />
        </svg>
      );
    case 'frost_shield':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3L19 6.2V12.1C19 16.4 16 19.6 12 21.2C8 19.6 5 16.4 5 12.1V6.2L12 3Z"
            fill="#7DD3FC"
            fillOpacity="0.22"
            stroke="#7DD3FC"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M12 7V17M8.5 10.5L15.5 13.5M15.5 10.5L8.5 13.5" stroke="#E0F2FE" strokeWidth="1.3" />
        </svg>
      );
    case 'wind_chime':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3V6M7 14.5C7 10.8 8.9 7.5 12 7.5C15.1 7.5 17 10.8 17 14.5L18.5 17H5.5L7 14.5Z"
            fill="#6CE0B3"
            fillOpacity="0.22"
            stroke="#6CE0B3"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M10.5 19.5C11 20.4 13 20.4 13.5 19.5" stroke="#D4AF6A" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'shard':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 2.5L17.5 9.2L14.8 21.2L6.5 13.4L12 2.5Z"
            fill="#93C5FD"
            fillOpacity="0.24"
            stroke="#BAE6FD"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M12 2.5L11.5 13.5L14.8 21.2" stroke="#F8D46B" strokeWidth="1.3" />
        </svg>
      );
    case 'chalice':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M6.5 4.5H17.5V8.5C17.5 11.7 15.1 14 12 14C8.9 14 6.5 11.7 6.5 8.5V4.5Z"
            fill="#D4AF6A"
            fillOpacity="0.25"
            stroke="#D4AF6A"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M12 14V19.5M8.5 19.5H15.5" stroke="#D4AF6A" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'seal':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <polygon
            points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5"
            fill="#F5C451"
            fillOpacity="0.2"
            stroke="#F5C451"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M13 7L9.5 12.5H13L11 17" stroke="#FEF08A" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'blade':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M18.5 4.5L9.5 13.5L7.5 11.5L16.5 2.5L19.5 3.5L18.5 4.5Z" fill="#CBD5E1" fillOpacity="0.28" stroke="#E2E8F0" strokeWidth="1.6" />
          <path d="M6 12L12 18M5 19L8.5 15.5" stroke="#D4AF6A" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'boots':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M8 4H13V13L18.5 15.5V19H6.5V13L8 4Z" fill="#7DD3FC" fillOpacity="0.24" stroke="#7DD3FC" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M6.5 16.5H18.5" stroke="#D4AF6A" strokeWidth="1.5" />
        </svg>
      );
    case 'pendulum':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M6 4H18M12 4V14" stroke="#D4AF6A" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="12" cy="17" r="3.2" fill="#F8D46B" fillOpacity="0.3" stroke="#F8D46B" strokeWidth="1.7" />
          <path d="M16 14.5L18.5 16.5" stroke="#94A3B8" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'chain':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="9" width="7" height="6" rx="2.5" stroke="#CBD5E1" strokeWidth="1.7" />
          <rect x="13" y="9" width="7" height="6" rx="2.5" stroke="#CBD5E1" strokeWidth="1.7" />
          <path d="M9.5 12H14.5" stroke="#E05A47" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'gauntlet':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M7 11V6.5C7 5.7 7.7 5 8.5 5H15.5C16.3 5 17 5.7 17 6.5V13L15.5 19H8.5L7 14V11Z" fill="#F59E0B" fillOpacity="0.24" stroke="#F8D46B" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M9 11H15M9.5 15H14.5" stroke="#FDE68A" strokeWidth="1.4" />
        </svg>
      );
    case 'ring':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="13.5" r="6" fill="#6CE0B3" fillOpacity="0.18" stroke="#6CE0B3" strokeWidth="1.8" />
          <polygon points="12,3.5 14.8,7 12,9 9.2,7" fill="#D4AF6A" stroke="#FEF08A" strokeWidth="1.2" />
        </svg>
      );
    case 'stele':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M7 20L8.5 6L12 3L15.5 6L17 20H7Z" fill="#93C5FD" fillOpacity="0.22" stroke="#BAE6FD" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M5 10L8 12M19 10L16 12M5 15L8 16M19 15L16 16" stroke="#F87171" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'tearstone':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3C15.5 8 18 11.4 18 14.8C18 18.2 15.3 20.8 12 20.8C8.7 20.8 6 18.2 6 14.8C6 11.4 8.5 8 12 3Z" fill="#DC2626" fillOpacity="0.34" stroke="#F87171" strokeWidth="1.8" />
          <circle cx="10.5" cy="14" r="1.6" fill="#FECACA" />
        </svg>
      );
    case 'furnace':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="6" width="14" height="13" fill="#F97352" fillOpacity="0.22" stroke="#F97352" strokeWidth="1.7" />
          <path d="M9 19V13.5C9 11.8 10.3 10.5 12 10.5C13.7 10.5 15 11.8 15 13.5V19" stroke="#FDE68A" strokeWidth="1.7" />
          <path d="M8 6L10 3M16 6L14 3" stroke="#F5C451" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'metronome':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M6.5 20L10 4H14L17.5 20H6.5Z" fill="#7DD3FC" fillOpacity="0.18" stroke="#D4AF6A" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M12 17L16.5 7.5" stroke="#7DD3FC" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="15.2" cy="10.2" r="1.6" fill="#F8D46B" />
        </svg>
      );
    case 'origami':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <polygon points="12,3 20,10 12,21 4,10" fill="#A78BFA" fillOpacity="0.22" stroke="#C4B5FD" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M4 10H20M12 3V21" stroke="#DDD6FE" strokeWidth="1.2" />
        </svg>
      );
    case 'collapse':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" fill="#F5C451" fillOpacity="0.16" stroke="#F5C451" strokeWidth="1.6" strokeDasharray="3 2" />
          <circle cx="12" cy="12" r="3.2" fill="#F87171" stroke="#FEF08A" strokeWidth="1.3" />
        </svg>
      );
    case 'gourd':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M10.5 3.5H13.5V6C15.4 6.8 16 8.8 14.8 10.6C16.8 12 17.6 14.6 16.7 17C15.9 19.3 14 20.5 12 20.5C10 20.5 8.1 19.3 7.3 17C6.4 14.6 7.2 12 9.2 10.6C8 8.8 8.6 6.8 10.5 6V3.5Z" fill="#F97352" fillOpacity="0.26" stroke="#F97352" strokeWidth="1.7" />
          <path d="M9.5 11H14.5" stroke="#F8D46B" strokeWidth="1.6" />
        </svg>
      );
    case 'axe':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M6 19L17 5" stroke="#D4AF6A" strokeWidth="2" strokeLinecap="round" />
          <path d="M12.5 5.5C16.2 4.5 19.5 6.8 20 10.5C17.2 11.4 14.6 10.8 12.2 9.2L12.5 5.5Z" fill="#DC2626" fillOpacity="0.34" stroke="#F87171" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
      );
    case 'mirror':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="12" cy="10.5" rx="6" ry="7.5" fill="#7DD3FC" fillOpacity="0.22" stroke="#BAE6FD" strokeWidth="1.7" />
          <path d="M9.5 7.5L13.5 11.5M10.5 13L14.5 9" stroke="#E0F2FE" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M12 18V21.5M9.5 21.5H14.5" stroke="#D4AF6A" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'scabbard':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M18 4L6.5 15.5L4.5 19.5L8.5 17.5L20 6L18 4Z" fill="#94A3B8" fillOpacity="0.24" stroke="#CBD5E1" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M14.5 7.5L16.5 9.5M9.5 12.5L11.5 14.5" stroke="#D4AF6A" strokeWidth="1.5" />
        </svg>
      );
    case 'core':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <polygon points="12,3 19,8 17,18 12,21 7,18 5,8" fill="#38BDF8" fillOpacity="0.26" stroke="#7DD3FC" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M12 3L10.5 11.5L14 14L12 21" stroke="#F87171" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 20.5C12 20.5 4.5 15.5 4.5 9.5C4.5 6.8 6.5 5 9 5C10.5 5 11.5 5.8 12 6.8C12.5 5.8 13.5 5 15 5C17.5 5 19.5 6.8 19.5 9.5C19.5 15.5 12 20.5 12 20.5Z" fill="#DC2626" fillOpacity="0.3" stroke="#F87171" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M12 7L10.5 11.5L13.5 13.5L11.5 18.5" stroke="#FEF08A" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'dice':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4.5" y="4.5" width="15" height="15" rx="2.5" fill="#E2E8F0" fillOpacity="0.18" stroke="#E2E8F0" strokeWidth="1.7" />
          <circle cx="9" cy="9" r="1.2" fill="#F8D46B" />
          <circle cx="15" cy="9" r="1.2" fill="#F8D46B" />
          <circle cx="12" cy="12" r="1.2" fill="#F87171" />
          <circle cx="9" cy="15" r="1.2" fill="#F8D46B" />
          <circle cx="15" cy="15" r="1.2" fill="#F8D46B" />
        </svg>
      );
    case 'hourglass':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M6.5 3.5H17.5M6.5 20.5H17.5M8 3.5V7C8 9.2 10 11 12 12C14 11 16 9.2 16 7V3.5M8 20.5V17C8 14.8 10 13 12 12C14 13 16 14.8 16 17V20.5" fill="#F5C451" fillOpacity="0.18" stroke="#F8D46B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 12V16" stroke="#FEF08A" strokeWidth="1.4" strokeDasharray="2 2" />
        </svg>
      );
    case 'shadow':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M19 4L9 14L6 13L4 19L10 17L9 14" fill="#A78BFA" fillOpacity="0.28" stroke="#C4B5FD" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M13 4L19 4L19 10" stroke="#E9D5FF" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'flame':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 2.5C15.2 6.8 18 9.5 18 14C18 17.6 15.3 20.5 12 20.5C8.7 20.5 6 17.6 6 14C6 11.4 7.4 9.1 9.1 7.2C8.9 9.2 10.2 10.7 11.4 11.3C10.8 8.3 11.1 5.3 12 2.5Z" fill="#F59E0B" fillOpacity="0.34" stroke="#FCD34D" strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="12" cy="15.2" r="2.2" fill="#FFFBEB" />
        </svg>
      );
    case 'belt':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="12" cy="12" rx="8" ry="5.5" fill="#BE123C" fillOpacity="0.24" stroke="#F43F5E" strokeWidth="1.7" />
          <path d="M5 10L3.5 8M19 10L20.5 8M8 7L7 4.5M16 7L17 4.5M12 6.5V4M12 17.5V20" stroke="#FDA4AF" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'whip':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M5 19L9 15" stroke="#D4AF6A" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M9 15C11 11 16 12 17.5 8.5C18.8 5.5 15 3.5 12 6C9.8 7.8 11.5 10.5 14 10" stroke="#F43F5E" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="17.5" cy="8.5" r="1.3" fill="#FDA4AF" />
        </svg>
      );
    case 'reliquary':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M6 10L12 4.5L18 10V19H6V10Z" fill="#F59E0B" fillOpacity="0.22" stroke="#F59E0B" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M12 8.5V16M9.5 11.5H14.5" stroke="#FEF08A" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'cross_hammer':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 4V20M7 9.5H17" stroke="#34D399" strokeWidth="2" strokeLinecap="round" />
          <rect x="6" y="7" width="12" height="5" fill="#34D399" fillOpacity="0.2" stroke="#6EE7B7" strokeWidth="1.4" />
        </svg>
      );
    case 'thorn_crown':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="12" cy="13" rx="7.5" ry="4.5" fill="#9F1239" fillOpacity="0.28" stroke="#F43F5E" strokeWidth="1.7" />
          <path d="M6 10.5L4.5 6.5L8.5 9L12 4.5L15.5 9L19.5 6.5L18 10.5" stroke="#FDA4AF" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'crown':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 17.5L5.5 7.5L10 12L12 6.5L14 12L18.5 7.5L20 17.5H4Z"
            fill="#E05A47"
            fillOpacity="0.25"
            stroke="#F8D46B"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

interface RelicStripProps {
  relics: RelicId[];
  compact?: boolean;
  size?: 'xs' | 'sm' | 'md';
  heroId?: HeroId;
  testId?: string;
}

export const RelicStrip: React.FC<RelicStripProps> = ({
  relics,
  compact = false,
  size,
  heroId,
  testId = 'relic-strip',
}) => {
  const [pinnedId, setPinnedId] = useState<RelicId | null>(null);
  const [hoveredId, setHoveredId] = useState<RelicId | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const resolvedSize = size ?? (compact ? 'sm' : 'md');
  const activeId = pinnedId ?? hoveredId;

  useEffect(() => {
    if (!pinnedId) return;
    const handlePointerDown = (ev: PointerEvent) => {
      if (stripRef.current && !stripRef.current.contains(ev.target as Node)) {
        setPinnedId(null);
        setHoveredId(null);
      }
    };
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setPinnedId(null);
        setHoveredId(null);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [pinnedId]);

  if (relics.length === 0) {
    if (compact || resolvedSize === 'xs') return null;
    return (
      <span className="text-xs text-[#647892] whitespace-nowrap">
        遗物：尚未佩戴
      </span>
    );
  }

  const buttonSizeClass =
    resolvedSize === 'xs'
      ? 'w-[22px] h-[22px]'
      : resolvedSize === 'sm'
        ? 'w-6 h-6 sm:w-7 sm:h-7 landscape-phone:w-[22px] landscape-phone:h-[22px]'
        : 'w-8 h-8';

  const iconSizeClass =
    resolvedSize === 'xs'
      ? 'w-3 h-3'
      : resolvedSize === 'sm'
        ? 'w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3'
        : 'w-4 h-4';

  const gapClass = resolvedSize === 'xs' ? 'gap-1' : 'gap-1.5 landscape-phone:gap-1';

  const activeDef = activeId
    ? getRelicDisplayForHero(activeId, heroId ?? 'spellblade') ?? RELIC_DEFINITIONS[activeId]
    : null;
  const activeRarity = activeDef ? RELIC_RARITY_META[activeDef.rarity] : null;

  return (
    <div
      ref={stripRef}
      data-testid={testId}
      className={`relative flex items-center ${gapClass}`}
      aria-label={`已佩戴遗物 (${relics.length}件)`}
    >
      {!compact && resolvedSize === 'md' && (
        <span className="text-xs text-[#8ba0b8] whitespace-nowrap mr-0.5">遗物</span>
      )}
      {relics.map((id) => {
        const def = getRelicDisplayForHero(id, heroId ?? 'spellblade') ?? RELIC_DEFINITIONS[id];
        if (!def) return null;
        const isActive = activeId === id;

        return (
          <div
            key={id}
            className="relative shrink-0"
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') {
                setHoveredId(id);
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') {
                setHoveredId((prev) => (prev === id ? null : prev));
              }
            }}
          >
            <button
              type="button"
              data-testid={`relic-item-${id}`}
              aria-label={`${def.name}：${def.description}`}
              aria-expanded={isActive}
              onClick={(e) => {
                e.stopPropagation();
                setPinnedId((prev) => {
                  const next = prev === id ? null : id;
                  if (next === null) setHoveredId(null);
                  return next;
                });
              }}
              className={`flex items-center justify-center border transition-colors cursor-pointer ${buttonSizeClass} ${
                isActive
                  ? 'bg-[#192438] border-[#D4AF6A] shadow-[0_0_8px_rgba(212,175,106,0.3)]'
                  : 'bg-[#101724] border-[#2c3c52] hover:border-[#647d9e]'
              }`}
            >
              <RelicIconSvg iconKey={def.iconKey} className={iconSizeClass} />
            </button>

            {/* Desktop (>= lg and not landscape-phone) anchored hover popover */}
            {isActive && activeDef && activeRarity && (
              <div
                role="tooltip"
                className="hidden lg:block landscape-phone:hidden absolute left-1/2 -translate-x-1/2 top-full mt-2 z-[75] w-[264px] bg-[#0a101a] border border-[#445975] p-3 text-left shadow-2xl pointer-events-none"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#eef4fa]">
                    {activeDef.name}
                  </span>
                  <span className="text-[11px] shrink-0" style={{ color: activeRarity.color }}>
                    {activeRarity.label}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#cfdbe8]">
                  {activeDef.description}
                </p>
                {activeDef.drawback && (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#fca5a5] font-medium">
                    代价：{activeDef.drawback}
                  </p>
                )}
                <p className="mt-2 pt-1.5 border-t border-[#1e2a3c] text-[11px] italic text-[#7f94ad]">
                  {activeDef.flavor}
                </p>
              </div>
            )}
          </div>
        );
      })}

      {/* Mobile Portrait (< lg) & Landscape Phone fixed non-clipping detail card */}
      {activeId && activeDef && activeRarity && (
        <div
          role="tooltip"
          data-testid="mobile-relic-tooltip"
          className="lg:hidden landscape-phone:block fixed left-1/2 -translate-x-1/2 top-[46px] landscape-phone:top-[42px] z-[80] w-[min(320px,calc(100vw-20px))] bg-[#0a101a]/98 border border-[#D4AF6A]/80 p-3 landscape-phone:p-2.5 text-left shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 bg-[#101724] border border-[#3a4d66] flex items-center justify-center shrink-0">
                <RelicIconSvg iconKey={activeDef.iconKey} className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-sm landscape-phone:text-xs font-bold text-[#eef4fa] truncate">
                    {activeDef.name}
                  </span>
                  <span className="text-[10px] shrink-0" style={{ color: activeRarity.color }}>
                    {activeRarity.label}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              aria-label="关闭遗物详情"
              onClick={(e) => {
                e.stopPropagation();
                setPinnedId(null);
                setHoveredId(null);
              }}
              className="w-5 h-5 flex items-center justify-center text-[#8ba0b8] hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="mt-1.5 text-xs landscape-phone:text-[11px] leading-relaxed text-[#cfdbe8]">
            {activeDef.description}
          </p>
          {activeDef.drawback && (
            <p className="mt-1 text-[11px] landscape-phone:text-[10px] leading-snug text-[#fca5a5] font-medium">
              代价：{activeDef.drawback}
            </p>
          )}
          <p className="mt-1.5 pt-1.5 border-t border-[#1e2a3c] text-[10px] italic text-[#7f94ad]">
            {activeDef.flavor}
          </p>
        </div>
      )}
    </div>
  );
};

interface ExpeditionTopBarProps {
  run: RunState;
  locationLabel: string;
  muted: boolean;
  onOpenDeck: () => void;
  onOpenRules: () => void;
  onToggleMute: () => void;
  onBackToTitle: () => void;
}

export const ExpeditionTopBar: React.FC<ExpeditionTopBarProps> = ({
  run,
  locationLabel,
  muted,
  onOpenDeck,
  onOpenRules,
  onToggleMute,
  onBackToTitle,
}) => {
  const hpPct = Math.max(0, Math.min(100, (run.playerHp / run.playerMaxHp) * 100));
  const upgradedCount = run.masterDeck.filter((c) => c.upgraded).length;

  return (
    <header className="w-full bg-[#090d15] border-b border-[#243144] px-2.5 sm:px-5 landscape-phone:px-2.5 safe-px py-2 sm:py-3 landscape-phone:py-1 flex items-center justify-between gap-2 sm:gap-6 landscape-phone:gap-2 shrink-0">
      {/* LEFT: HERO VITALS + RELIC TRAY */}
      <div className="flex items-center gap-2 sm:gap-5 landscape-phone:gap-2 min-w-0 flex-1 sm:flex-initial">
        <div className="flex items-center gap-1.5 sm:gap-3 landscape-phone:gap-1.5 shrink-0">
          <div className="hidden sm:block landscape-phone:block font-display text-sm landscape-phone:text-xs font-bold text-[#eef4fa] tracking-wider whitespace-nowrap">
            {run.heroId === 'blood_nun' ? '血誓修女' : '魔剑士'}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="w-14 sm:w-24 landscape-phone:w-16 h-2 landscape-phone:h-1.5 bg-[#131b27] border border-[#2c3c52] overflow-hidden">
              <div
                className="h-full bg-[#c93f3b] transition-all duration-200"
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <span
              data-testid="expedition-hp"
              className="font-mono-num text-[11px] sm:text-xs landscape-phone:text-[10px] font-semibold text-[#eef4fa] whitespace-nowrap"
            >
              {run.playerHp}
              <span className="text-[#6f849d]">/{run.playerMaxHp}</span>
              <span className="hidden sm:inline landscape-phone:hidden text-[#6f849d]"> HP</span>
            </span>
          </div>
        </div>

        <span aria-hidden="true" className="text-[#243144] shrink-0">
          |
        </span>

        <div className="min-w-0 overflow-x-auto no-scrollbar">
          <RelicStrip relics={run.relics} heroId={run.heroId} compact />
        </div>
      </div>

      {/* CENTER: CHAPTER & CURRENT LOCATION */}
      <div className="hidden lg:flex landscape-phone:flex items-center gap-1.5 sm:gap-2 text-xs landscape-phone:text-[10px] text-[#9eb4cc] whitespace-nowrap min-w-0">
        <span className="font-display font-bold text-[#D4AF6A] tracking-wider landscape-phone:hidden">
          {run.map.chapterTitle}
        </span>
        <span aria-hidden="true" className="text-[#4a607a] landscape-phone:hidden">
          ·
        </span>
        <span className="truncate max-w-[220px]">{locationLabel}</span>
        {upgradedCount > 0 && (
          <>
            <span aria-hidden="true" className="text-[#4a607a] landscape-phone:hidden">
              ·
            </span>
            <span className="font-mono-num text-[#7DD3FC] landscape-phone:hidden">
              已强化 {upgradedCount} 张
            </span>
          </>
        )}
      </div>

      {/* RIGHT: UTILITY CONTROLS */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          type="button"
          data-testid="expedition-deck-btn"
          onClick={onOpenDeck}
          className="h-8 landscape-phone:h-6 px-2 sm:px-3 landscape-phone:px-1.5 bg-[#121925] hover:bg-[#1c2638] border border-[#2c3c52] text-[11px] sm:text-xs landscape-phone:text-[10px] text-[#cbd5e1] hover:text-white flex items-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Layers className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3 text-[#7DD3FC]" />
          <span className="font-mono-num">
            <span className="hidden sm:inline landscape-phone:hidden">牌库 </span>
            {run.masterDeck.length}
          </span>
        </button>
        <FullscreenToggleButton compact className="hidden landscape-phone:flex" />
        <button
          type="button"
          aria-label="查看战斗法则"
          title="查看战斗法则"
          onClick={onOpenRules}
          className="w-8 h-8 landscape-phone:w-6 landscape-phone:h-6 flex items-center justify-center bg-[#121925] hover:bg-[#1c2638] border border-[#2c3c52] text-[#a8bacf] hover:text-white cursor-pointer"
        >
          <HelpCircle className="w-4 h-4 landscape-phone:w-3 landscape-phone:h-3" />
        </button>
        <button
          type="button"
          aria-label={muted ? '取消静音 (M)' : '静音 (M)'}
          title={muted ? '取消静音 (M)' : '静音 (M)'}
          onClick={onToggleMute}
          className="w-8 h-8 landscape-phone:w-6 landscape-phone:h-6 flex items-center justify-center bg-[#121925] hover:bg-[#1c2638] border border-[#2c3c52] text-[#a8bacf] hover:text-white cursor-pointer"
        >
          {muted ? (
            <VolumeX className="w-4 h-4 landscape-phone:w-3 landscape-phone:h-3" />
          ) : (
            <Volume2 className="w-4 h-4 landscape-phone:w-3 landscape-phone:h-3" />
          )}
        </button>
        <button
          type="button"
          aria-label="返回标题"
          title="返回标题"
          onClick={onBackToTitle}
          className="h-8 landscape-phone:h-6 px-2 sm:px-2.5 landscape-phone:px-1.5 flex items-center gap-1 bg-[#121925] hover:bg-[#1c2638] border border-[#2c3c52] text-xs landscape-phone:text-[10px] text-[#9eb4cc] hover:text-white cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3" />
          <span className="hidden sm:inline landscape-phone:hidden">标题</span>
        </button>
      </div>
    </header>
  );
};
