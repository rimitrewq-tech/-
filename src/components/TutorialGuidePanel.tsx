import React, { useState } from 'react';
import { Check, ChevronDown, ChevronRight, ChevronUp, RotateCcw, SkipForward } from 'lucide-react';
import {
  TUTORIAL_LESSONS,
  type TutorialLessonResult,
  type TutorialLiveStatus,
} from '../game/tutorial';

interface TutorialGuidePanelProps {
  lessonIndex: number;
  liveStatus: TutorialLiveStatus;
  isExecuting: boolean;
  onSelectLesson: (index: number) => void;
  onRetryLesson: () => void;
  onExitTutorial: () => void;
}

export const TutorialGuidePanel: React.FC<TutorialGuidePanelProps> = ({
  lessonIndex,
  liveStatus,
  isExecuting,
  onSelectLesson,
  onRetryLesson,
  onExitTutorial,
}) => {
  const [mobileCollapsed, setMobileCollapsed] = useState(false);
  const spec = TUTORIAL_LESSONS[lessonIndex] ?? TUTORIAL_LESSONS[0];

  return (
    <aside
      aria-label="新手教程指引"
      data-testid="tutorial-guide-panel"
      className={`absolute top-1.5 left-2 right-2 sm:right-auto sm:top-3 sm:left-4 landscape-phone:top-1 landscape-phone:left-2 landscape-phone:right-auto z-10 sm:w-[410px] sm:max-w-[calc(100%-390px)] landscape-phone:w-[300px] landscape-phone:max-w-[44vw] max-h-[68%] sm:max-h-none landscape-phone:max-h-[92%] overflow-y-auto bg-[#090e17]/94 border border-[#3a4d66] shadow-xl transition-opacity duration-200 ${
        isExecuting ? 'opacity-70 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Header Row: Clean unboxed metadata + compact controls */}
      <div className="px-2.5 sm:px-3.5 landscape-phone:px-2.5 py-1.5 sm:py-2 landscape-phone:py-1 border-b border-[#243144] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="font-mono-num text-[11px] sm:text-xs landscape-phone:text-[10px] font-semibold text-[#D4AF6A] whitespace-nowrap shrink-0">
            试炼 {lessonIndex + 1}/{TUTORIAL_LESSONS.length}
          </span>
          <span aria-hidden="true" className="text-[#4a607a]">
            ·
          </span>
          <h2 className="font-display text-xs sm:text-sm landscape-phone:text-[11px] font-bold text-[#eef4fa] truncate">
            {spec.title}
          </h2>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileCollapsed((prev) => !prev)}
            aria-label={mobileCollapsed ? '展开教程指引' : '收起教程指引'}
            className="sm:hidden landscape-phone:flex px-1.5 py-0.5 text-[11px] bg-[#121a28] border border-[#2c3c52] text-[#F8D46B] items-center gap-0.5 cursor-pointer"
          >
            {mobileCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            data-testid="tutorial-reset-btn"
            onClick={onRetryLesson}
            title="重置本课"
            className="px-1.5 sm:px-2 py-0.5 text-[11px] landscape-phone:text-[10px] bg-[#121a28] hover:bg-[#1c283d] border border-[#2c3c52] text-[#a8bacf] hover:text-[#eef4fa] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            重置
          </button>
          <button
            type="button"
            data-testid="tutorial-skip-btn"
            onClick={onExitTutorial}
            title="跳过教程进入正式游戏"
            className="px-1.5 sm:px-2 py-0.5 text-[11px] landscape-phone:text-[10px] bg-[#121a28] hover:bg-[#1c283d] border border-[#2c3c52] text-[#a8bacf] hover:text-[#eef4fa] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <SkipForward className="w-3 h-3" />
            跳过
          </button>
        </div>
      </div>

      {/* Lesson Switcher Tabs & Body (collapsible on mobile & landscape phone) */}
      <div className={mobileCollapsed ? 'hidden sm:block landscape-phone:hidden' : 'block'}>
      <div className="px-2.5 sm:px-3.5 landscape-phone:px-2 py-1 sm:py-1.5 landscape-phone:py-0.5 border-b border-[#1c2738] bg-[#0b111c] flex items-center gap-1">
        {TUTORIAL_LESSONS.map((lesson, idx) => {
          const isCurrent = idx === lessonIndex;
          const isBefore = idx < lessonIndex;
          return (
            <button
              key={lesson.id}
              type="button"
              data-testid={`tutorial-tab-${idx + 1}`}
              onClick={() => onSelectLesson(idx)}
              className={`flex-1 py-1 landscape-phone:py-0.5 text-[10px] sm:text-[11px] landscape-phone:text-[9px] font-medium text-center transition-colors cursor-pointer whitespace-nowrap truncate border ${
                isCurrent
                  ? 'bg-[#1a2638] border-[#D4AF6A] text-[#F8D46B]'
                  : isBefore
                    ? 'bg-[#0f1724] border-[#293a52] text-[#9eb4cc] hover:text-[#eef4fa]'
                    : 'bg-transparent border-[#1e2a3b] text-[#6d829c] hover:text-[#cbd5e1]'
              }`}
            >
              {idx + 1}. {lesson.tabLabel}
            </button>
          );
        })}
      </div>

      {/* Concept Summary & Live Action Prompt */}
      <div className="px-2.5 sm:px-3.5 landscape-phone:px-2.5 py-2 sm:py-2.5 landscape-phone:py-1.5 space-y-1.5 sm:space-y-2 landscape-phone:space-y-1">
        <p className="hidden sm:block landscape-phone:hidden text-xs leading-relaxed text-[#a8bacf]">{spec.conceptSummary}</p>

        {/* Live Step Checklist */}
        <ol className="space-y-1 landscape-phone:space-y-0.5 pt-0.5">
          {liveStatus.steps.map((step, idx) => {
            const isActive = idx === liveStatus.activeStepIndex && !step.completed;
            return (
              <li
                key={step.id}
                className={`text-xs flex items-start gap-2 leading-snug ${
                  step.completed
                    ? 'text-[#7f94ad] line-through'
                    : isActive
                      ? 'text-[#F8D46B] font-semibold'
                      : 'text-[#9eb4cc]'
                }`}
              >
                <span className="mt-0.5 w-3.5 h-3.5 shrink-0 flex items-center justify-center font-mono-num text-[11px]">
                  {step.completed ? (
                    <Check className="w-3.5 h-3.5 text-[#6ee7b7]" />
                  ) : (
                    <span>{idx + 1}.</span>
                  )}
                </span>
                <span>{step.label}</span>
              </li>
            );
          })}
        </ol>

        {/* Current Actionable Nudge */}
        <div
          data-testid="tutorial-live-prompt"
          className="pt-1.5 sm:pt-2 border-t border-[#1e2a3b] text-[11px] sm:text-xs text-[#e8eff7] leading-relaxed"
        >
          {liveStatus.prompt}
        </div>
      </div>
      </div>
    </aside>
  );
};

interface TutorialResultModalProps {
  lessonIndex: number;
  result: TutorialLessonResult;
  onNextLesson: () => void;
  onRetryLesson: () => void;
  onStartExpedition: () => void;
  onRestartTutorial: () => void;
  onBackToTitle: () => void;
}

export const TutorialResultModal: React.FC<TutorialResultModalProps> = ({
  lessonIndex,
  result,
  onNextLesson,
  onRetryLesson,
  onStartExpedition,
  onRestartTutorial,
  onBackToTitle,
}) => {
  const isFinalLesson = lessonIndex >= TUTORIAL_LESSONS.length - 1;
  const isGraduated = result.passed && isFinalLesson;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={result.headline}
      data-testid="tutorial-result-modal"
      className="fixed inset-0 z-50 bg-[#05080e]/82 flex items-center justify-center p-3 sm:p-4 landscape-phone:p-2"
    >
      <div className="w-full max-w-[480px] landscape-phone:max-w-[540px] bg-[#0d131d] border border-[#445975] p-5 sm:p-6 landscape-phone:p-3.5 text-center shadow-2xl max-h-[90dvh] landscape-phone:max-h-[95dvh] overflow-y-auto">
        <div className="font-mono-num text-xs landscape-phone:text-[11px] tracking-[0.16em] text-[#8ba0b8]">
          新手试炼 · 第 {lessonIndex + 1}/{TUTORIAL_LESSONS.length} 课
        </div>
        <h2
          className={`mt-1.5 landscape-phone:mt-1 font-display text-2xl landscape-phone:text-lg font-bold tracking-[0.1em] ${
            result.passed ? 'text-[#D4AF6A]' : 'text-[#f87171]'
          }`}
        >
          {result.headline}
        </h2>
        <p className="mt-3 landscape-phone:mt-1.5 text-sm landscape-phone:text-xs leading-relaxed text-[#c3d2e3]">{result.takeaway}</p>

        {isGraduated && (
          <div className="mt-5 landscape-phone:mt-2.5 grid grid-cols-2 gap-2 border-y border-[#243144] py-3.5 landscape-phone:py-2 text-left text-xs landscape-phone:text-[11px] text-[#b7c7d9]">
            <div>01. 四拍同步与元素附魔</div>
            <div>02. 翻滚绕背与蓄力锁向</div>
            <div>03. 完美弹反与破防处决</div>
            <div>04. 独立元素瓶与远程落雷</div>
          </div>
        )}

        <div className="mt-6 landscape-phone:mt-3 flex flex-col landscape-phone:flex-row gap-2.5 landscape-phone:gap-2">
          {isGraduated ? (
            <>
              <button
                type="button"
                data-testid="tutorial-start-expedition-btn"
                onClick={onStartExpedition}
                className="w-full py-3 bg-[#D4AF6A] hover:bg-[#e1be7c] text-[#090d14] font-semibold text-sm tracking-[0.12em] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>开启北境远征</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-testid="tutorial-restart-all-btn"
                onClick={onRestartTutorial}
                className="w-full py-2.5 bg-[#162030] hover:bg-[#1f2c42] border border-[#334761] text-[#dde6f0] font-medium text-sm cursor-pointer"
              >
                从头重练试炼
              </button>
              <button
                type="button"
                onClick={onBackToTitle}
                className="w-full py-2 text-xs text-[#8ba0b8] hover:text-[#eef4fa] cursor-pointer"
              >
                返回标题
              </button>
            </>
          ) : result.passed ? (
            <>
              <button
                type="button"
                data-testid="tutorial-next-lesson-btn"
                onClick={onNextLesson}
                className="w-full py-3 bg-[#D4AF6A] hover:bg-[#e1be7c] text-[#090d14] font-semibold text-sm tracking-[0.12em] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>进入第 {lessonIndex + 2} 课</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-testid="tutorial-retry-lesson-btn"
                onClick={onRetryLesson}
                className="w-full py-2.5 bg-[#162030] hover:bg-[#1f2c42] border border-[#334761] text-[#dde6f0] font-medium text-sm cursor-pointer"
              >
                再练本课
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                data-testid="tutorial-retry-lesson-btn"
                onClick={onRetryLesson}
                className="w-full py-3 bg-[#D4AF6A] hover:bg-[#e1be7c] text-[#090d14] font-semibold text-sm tracking-[0.12em] cursor-pointer"
              >
                重练本课
              </button>
              {lessonIndex < TUTORIAL_LESSONS.length - 1 && (
                <button
                  type="button"
                  onClick={onNextLesson}
                  className="w-full py-2 text-xs text-[#8ba0b8] hover:text-[#eef4fa] cursor-pointer"
                >
                  跳过至第 {lessonIndex + 2} 课
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
