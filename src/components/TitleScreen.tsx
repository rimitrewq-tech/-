import React, { useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';
import {
  buildGodotExportFiles,
  downloadAllGodotJsonFiles,
  triggerJsonDownload,
} from '../game/exportGodotJson';
import { OPENING_MONOLOGUE_STANZAS, WORLD_LORE_SUBTITLE } from '../game/lore';

const TITLE_BG_URL = '/src/assets/images/title_bg_1798268439215.jpg';

interface TitleScreenProps {
  onStartExpedition: () => void;
  onStartTutorial: () => void;
  onStartBossRush: () => void;
  onOpenRules: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStartExpedition,
  onStartTutorial,
  onStartBossRush,
  onOpenRules,
}) => {
  const [showExportPanel, setShowExportPanel] = useState(false);
  const [exportedNote, setExportedNote] = useState<string | null>(null);
  const exportFiles = useMemo(() => (showExportPanel ? buildGodotExportFiles() : []), [showExportPanel]);

  const handleDownloadAll = () => {
    downloadAllGodotJsonFiles();
    setExportedNote('已依次触发 5 个 JSON 下载（若浏览器拦截多文件，可点击下方单项下载）');
  };

  return (
    <main className="relative w-full h-[100dvh] overflow-y-auto landscape-phone:overflow-hidden overflow-x-hidden bg-[#070a0f] text-[#dde6f0]">
      {/* Illustrated Key-Art Backdrop with calm left negative space */}
      <img
        src={TITLE_BG_URL}
        alt="暴风雪中的极寒哥特断桥"
        referrerPolicy="no-referrer"
        className="fixed sm:absolute inset-0 w-full h-full object-cover object-center opacity-88"
      />

      {/* Measured atmospheric contrast scrim extending smoothly across expanded prologue zone */}
      <div
        className="fixed sm:absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(6, 9, 15, 0.96) 0%, rgba(7, 11, 18, 0.86) 54%, rgba(7, 11, 18, 0.34) 82%, rgba(6, 9, 15, 0.56) 100%)',
        }}
      />
      <div
        className="fixed sm:absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,9,15,0.22) 0%, rgba(6,9,15,0.0) 55%, rgba(6,9,15,0.88) 100%)',
        }}
      />

      {/* Desktop Left Composition / Landscape Phone Balanced 2-Column Composition */}
      <div className="relative z-10 min-h-full landscape-phone:h-full max-w-[1380px] mx-auto px-4 sm:px-8 md:px-14 landscape-phone:px-4 safe-px flex flex-col justify-between gap-4 landscape-phone:gap-2 py-5 sm:py-7 md:py-9 landscape-phone:py-3">
        <div className="hidden sm:block landscape-phone:hidden h-1" />

        <section className="max-w-[740px] landscape-phone:max-w-full w-full landscape-phone:flex-1 landscape-phone:min-h-0 flex flex-col landscape-phone:flex-row items-start landscape-phone:items-center landscape-phone:justify-between gap-4 sm:gap-5 landscape-phone:gap-5">
          {/* Left Column on Landscape Phone: Crest + Title + Action Buttons */}
          <div className="w-full landscape-phone:w-[46%] landscape-phone:shrink-0 flex flex-col items-start gap-4 sm:gap-5 landscape-phone:gap-3">
            {/* Custom Inline SVG Gothic Crest & Monumental Title Lockup */}
            <div className="flex items-center gap-3 sm:gap-4 landscape-phone:gap-2.5">
              <svg
                viewBox="0 0 76 76"
                fill="none"
                aria-hidden="true"
                className="w-11 h-11 sm:w-[62px] sm:h-[62px] landscape-phone:w-11 landscape-phone:h-11 shrink-0"
              >
                <path
                  d="M38 4L68 38L38 72L8 38L38 4Z"
                  stroke="#D4AF6A"
                  strokeWidth="1.5"
                  strokeOpacity="0.82"
                />
                <path
                  d="M38 11L61 38L38 65L15 38L38 11Z"
                  stroke="#7DD3FC"
                  strokeWidth="1"
                  strokeOpacity="0.48"
                />
                <path
                  d="M38 13V61M31 48H45M35 55H41"
                  stroke="#E2ECF5"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M23 38H53M28 28L38 38L48 28"
                  stroke="#7DD3FC"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div className="min-w-0">
                <h1 className="font-display text-3xl sm:text-4xl md:text-5xl landscape-phone:text-2xl font-bold tracking-[0.08em] text-[#eef4fa] leading-[1.1] [text-wrap:balance]">
                  霜陨剑契
                </h1>
                <p className="mt-1 sm:mt-1.5 landscape-phone:mt-0.5 text-[11px] sm:text-xs md:text-sm landscape-phone:text-[11px] font-medium tracking-[0.12em] sm:tracking-[0.18em] landscape-phone:tracking-[0.08em] text-[#9eb4cc]">
                  {WORLD_LORE_SUBTITLE}
                </p>
              </div>
            </div>

            {/* Poetic Opening Monologue (shown inline on Desktop & Portrait, moved to right col on Landscape Phone) */}
            <div
              data-testid="title-lore-box"
              className="landscape-phone:hidden w-full border-l-2 border-[#D4AF6A]/70 bg-[#0b111c]/82 border-y border-r border-y-[#243247]/75 border-r-[#243247]/75 px-4 py-3.5 sm:px-5 sm:py-4 md:px-6 md:py-5 backdrop-blur-[2px]"
            >
              <div className="space-y-2.5 sm:space-y-3 text-xs sm:text-[13px] md:text-[13.5px] leading-[1.65] sm:leading-[1.68] text-[#c7d5e5]">
                {OPENING_MONOLOGUE_STANZAS.map((stanza, sIdx) => (
                  <p
                    key={sIdx}
                    className={
                      sIdx === 0
                        ? 'text-[#e8eff7] font-medium tracking-wide'
                        : sIdx === OPENING_MONOLOGUE_STANZAS.length - 1
                          ? 'text-[#e5d4b3] tracking-wide'
                          : ''
                    }
                  >
                    {stanza.map((line, lIdx) => (
                      <React.Fragment key={lIdx}>
                        {line}
                        {lIdx < stanza.length - 1 && <br />}
                      </React.Fragment>
                    ))}
                  </p>
                ))}
              </div>
            </div>

            {/* Clean Action Triggers (2x2 on portrait & landscape-phone, inline row on desktop) */}
            <div className="w-full sm:w-auto landscape-phone:w-full grid grid-cols-2 sm:flex sm:flex-wrap landscape-phone:grid landscape-phone:grid-cols-2 items-center gap-2.5 sm:gap-3 landscape-phone:gap-2 pt-0.5">
              <button
                type="button"
                data-start="true"
                onClick={onStartExpedition}
                className="col-span-2 sm:col-span-1 landscape-phone:col-span-2 min-h-[46px] landscape-phone:min-h-[40px] px-8 landscape-phone:px-5 py-3 landscape-phone:py-2 bg-[#D4AF6A] hover:bg-[#e1be7c] active:translate-y-px text-[#090d14] font-semibold text-base landscape-phone:text-sm tracking-[0.12em] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7DD3FC]"
              >
                开始讨伐
              </button>
              <button
                type="button"
                data-testid="tutorial-btn"
                onClick={onStartTutorial}
                className="min-h-[44px] landscape-phone:min-h-[36px] px-4 sm:px-5 landscape-phone:px-3 py-2.5 sm:py-3 landscape-phone:py-1.5 bg-[#152233]/92 hover:bg-[#1e3148] border border-[#7DD3FC]/75 text-[#e0f2fe] font-semibold text-sm landscape-phone:text-xs tracking-[0.06em] sm:tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7DD3FC]"
              >
                新手教程
              </button>
              <button
                type="button"
                data-testid="boss-rush-btn"
                onClick={onStartBossRush}
                className="min-h-[44px] landscape-phone:min-h-[36px] px-4 sm:px-5 landscape-phone:px-3 py-2.5 sm:py-3 landscape-phone:py-1.5 bg-[#121925]/90 hover:bg-[#1a2436] border border-[#4a6280] text-[#dce7f3] font-medium text-sm landscape-phone:text-xs tracking-[0.06em] sm:tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7DD3FC]"
              >
                直面神选 Boss
              </button>
              <button
                type="button"
                onClick={onOpenRules}
                className="col-span-2 sm:col-span-1 landscape-phone:col-span-2 min-h-[42px] landscape-phone:min-h-[34px] px-5 landscape-phone:px-4 py-2.5 sm:py-3 landscape-phone:py-1.5 bg-[#0b111c]/70 hover:bg-[#141c2b]/80 border border-[#324359] text-[#a8bacf] hover:text-[#eef4fa] font-medium text-sm landscape-phone:text-xs tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7DD3FC]"
              >
                战斗法则
              </button>
            </div>
          </div>

          {/* Right Column on Landscape Phone: Condensed Scrollable Opening Monologue */}
          <div className="hidden landscape-phone:block flex-1 min-w-0 max-h-full overflow-y-auto border-l-2 border-[#D4AF6A]/70 bg-[#0b111c]/84 border-y border-r border-y-[#243247]/75 border-r-[#243247]/75 px-4 py-3">
            <div className="space-y-2 text-[11px] leading-[1.55] text-[#c7d5e5]">
              {OPENING_MONOLOGUE_STANZAS.map((stanza, sIdx) => (
                <p
                  key={sIdx}
                  className={
                    sIdx === 0
                      ? 'text-[#e8eff7] font-medium tracking-wide'
                      : sIdx === OPENING_MONOLOGUE_STANZAS.length - 1
                        ? 'text-[#e5d4b3] tracking-wide'
                        : ''
                  }
                >
                  {stanza.map((line, lIdx) => (
                    <React.Fragment key={lIdx}>
                      {line}
                      {lIdx < stanza.length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* Clean single-line borderless control hint + temporary Godot JSON exporter */}
        <footer className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs landscape-phone:text-[10px] tracking-wider text-[#7f94ad] leading-relaxed shrink-0">
          <span className="sm:whitespace-nowrap sm:overflow-hidden sm:text-ellipsis">
            点击排布 1~4 拍 · 滑动浏览手牌 · 逐拍结算推进战局
          </span>
          <button
            type="button"
            data-testid="godot-export-open-btn"
            onClick={() => {
              setShowExportPanel((v) => !v);
              setExportedNote(null);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0e1624]/85 hover:bg-[#172438] border border-[#344863] text-[#9eb4cc] hover:text-[#eef4fa] text-[11px] cursor-pointer transition-colors shrink-0"
          >
            <Download className="w-3 h-3 text-[#7DD3FC]" />
            <span>导出 Godot JSON（临时）</span>
          </button>
        </footer>
      </div>

      {/* Minimal Temporary Godot JSON Export Modal */}
      {showExportPanel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="导出 Godot JSON 数据包"
          data-testid="godot-export-modal"
          className="fixed inset-0 z-[75] bg-[#05080e]/82 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[440px] bg-[#0d131d] border border-[#3a4d66] p-4 sm:p-5 text-[#dde6f0] shadow-2xl">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#243144]">
              <h2 className="font-display text-base font-bold text-[#eef4fa] tracking-wider">
                导出 Godot 4 JSON 配置表
              </h2>
              <button
                type="button"
                aria-label="关闭导出面板"
                onClick={() => setShowExportPanel(false)}
                className="w-7 h-7 flex items-center justify-center text-[#9eb4cc] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              data-testid="godot-export-all-btn"
              onClick={handleDownloadAll}
              className="mt-3.5 w-full py-2.5 px-4 bg-[#D4AF6A] hover:bg-[#e1be7c] text-[#090d14] font-bold text-xs tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>一键下载全部 5 个 .json 文件</span>
            </button>

            {exportedNote && (
              <p className="mt-2 text-[11px] text-[#6ee7b7] leading-snug">{exportedNote}</p>
            )}

            <div className="mt-3 grid grid-cols-1 gap-1.5">
              {exportFiles.map((file) => (
                <button
                  key={file.filename}
                  type="button"
                  data-testid={`godot-export-file-${file.filename}`}
                  onClick={() => {
                    triggerJsonDownload(file);
                    setExportedNote(`已下载 ${file.filename}`);
                  }}
                  className="flex items-center justify-between px-3 py-2 bg-[#101826] hover:bg-[#182438] border border-[#28384f] text-xs cursor-pointer transition-colors"
                >
                  <span className="font-mono-num font-semibold text-[#e2e8f0]">
                    {file.filename}
                  </span>
                  <span className="text-[11px] text-[#8ba0b8]">
                    {file.label} · {file.count} 项 ↓
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
