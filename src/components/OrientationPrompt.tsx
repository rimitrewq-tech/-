import React, { useCallback, useEffect, useState } from 'react';
import { Maximize2, Minimize2, Smartphone, X } from 'lucide-react';

/**
 * Safely toggles browser fullscreen mode (and optionally requests landscape lock on mobile).
 */
export function useFullscreenControl() {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    sync();
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  const toggleFullscreen = useCallback(async (lockLandscape = false) => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else {
        if (root.requestFullscreen) await root.requestFullscreen();
        else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
        if (lockLandscape) {
          const orient = screen.orientation as ScreenOrientation & {
            lock?: (o: string) => Promise<void>;
          };
          if (orient?.lock) {
            await orient.lock('landscape').catch(() => undefined);
          }
        }
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  return { isFullscreen, toggleFullscreen };
}

interface FullscreenToggleButtonProps {
  compact?: boolean;
  className?: string;
}

export const FullscreenToggleButton: React.FC<FullscreenToggleButtonProps> = ({
  compact = true,
  className = '',
}) => {
  const { isFullscreen, toggleFullscreen } = useFullscreenControl();

  return (
    <button
      type="button"
      tabIndex={-1}
      data-testid="fullscreen-toggle-btn"
      aria-label={isFullscreen ? '退出全屏' : '切换全屏横屏'}
      title={isFullscreen ? '退出全屏' : '全屏游玩'}
      onClick={(e) => {
        e.currentTarget.blur();
        void toggleFullscreen(true);
      }}
      className={`flex items-center justify-center bg-[#121925] hover:bg-[#1c2638] border border-[#2c3c52] text-[#a8bacf] hover:text-[#eef4fa] cursor-pointer shrink-0 ${
        compact ? 'w-6 h-6' : 'w-8 h-8'
      } ${className}`}
    >
      {isFullscreen ? (
        <Minimize2 className={compact ? 'w-3 h-3' : 'w-4 h-4'} />
      ) : (
        <Maximize2 className={compact ? 'w-3 h-3' : 'w-4 h-4'} />
      )}
    </button>
  );
};

/**
 * Non-blocking landscape recommendation overlay shown ONLY on portrait phones
 * (`max-width: 640px` and `orientation: portrait`). Players can dismiss it
 * immediately to continue in portrait mode, or tap to request fullscreen landscape.
 */
export const OrientationPrompt: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);
  const [rotateHint, setRotateHint] = useState<string | null>(null);
  const { toggleFullscreen } = useFullscreenControl();

  if (dismissed) return null;

  const handleRequestLandscape = async () => {
    const ok = await toggleFullscreen(true);
    if (!ok) {
      setRotateHint('请取消手机系统的“竖屏锁定”后横置屏幕即可自动切换');
    } else {
      setRotateHint('已请求全屏 · 若画面未旋转，请直接横置手机');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="横屏体验提示"
      data-testid="orientation-prompt"
      className="hidden portrait-phone:flex fixed inset-0 z-[70] bg-[#05080e]/92 items-center justify-center p-5"
    >
      <div className="relative w-full max-w-[340px] bg-[#0c121d] border border-[#445975] p-6 text-center shadow-2xl">
        <button
          type="button"
          aria-label="关闭横屏提示"
          onClick={() => setDismissed(true)}
          className="absolute top-2.5 right-2.5 w-8 h-8 flex items-center justify-center text-[#8ba0b8] hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mx-auto w-14 h-14 bg-[#121c2c] border border-[#D4AF6A]/65 flex items-center justify-center text-[#D4AF6A]">
          <Smartphone className="w-7 h-7 animate-rotate-hint" />
        </div>

        <h2 className="mt-4 font-display text-xl font-bold tracking-[0.12em] text-[#eef4fa]">
          建议横屏游玩
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#a8bacf]">
          横置手机可在一屏内完整展示 9 格极北战场、4 拍同步时间轴与全部手牌，招式详情与身位预览更清晰。
        </p>

        {rotateHint && (
          <p className="mt-2.5 px-2.5 py-1.5 bg-[#111b2b] border border-[#2d415c] text-[11px] text-[#7DD3FC] leading-snug">
            {rotateHint}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            data-testid="orientation-lock-btn"
            onClick={() => void handleRequestLandscape()}
            className="w-full min-h-[44px] py-2.5 bg-[#D4AF6A] hover:bg-[#e1be7c] text-[#090d14] font-bold text-sm tracking-wider cursor-pointer"
          >
            全屏并尝试切换横屏
          </button>
          <button
            type="button"
            data-testid="orientation-dismiss-btn"
            onClick={() => setDismissed(true)}
            className="w-full min-h-[42px] py-2 bg-[#121a28] hover:bg-[#1a2538] border border-[#2e4058] text-xs text-[#b8c8db] hover:text-white cursor-pointer"
          >
            继续竖屏游玩
          </button>
        </div>
      </div>
    </div>
  );
};
