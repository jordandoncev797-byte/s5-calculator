import React, { useEffect, useRef, useState } from 'react';
import { AngleMode, EvalResult } from '../engine/mathEngine';
import { PHYSICAL_CONSTANTS } from '../engine/constants';
import { CROWN_KEYS, KEY_ROW_HEIGHT, SCI_START_INDEX } from '../engine/crownKeys';

export type WatchView = 'calc' | 'history' | 'constants';

export interface HistoryItem {
  expr: string;
  result: string;
  ts: number;
}

export interface WatchSimulatorProps {
  activeView: WatchView;
  selectedIndex: number;
  scrollDebug: string;
  onSetView: (view: WatchView) => void;
  onSelectIndexFromScroll: (index: number, scrollY: number) => void;
  onCrownStep: (delta: number) => void;
  onJumpToIndex: (index: number) => void;
  onConfirmSelected: () => void;
  onPressKey: (index: number) => void;
  expression: string;
  displayPreview: string;
  errorText: string;
  isResultFinal: boolean;
  angleMode: AngleMode;
  hapticsEnabled: boolean;
  hasMemory: boolean;
  memoryDisplay: string;
  history: HistoryItem[];
  showSafeZone: boolean;
  scale: number;
  hapticPulseKey: number;
  programmaticScrollSignal: number;
  onPickConstant: (symbol: string) => void;
  onToggleAngleMode: () => void;
  onToggleHaptics: () => void;
  onMemoryClear: () => void;
  onMemoryRecall: () => void;
  onMemoryAdd: () => void;
  onMemorySub: () => void;
  onUseHistoryResult: (res: string) => void;
  onUseHistoryExpr: (expr: string) => void;
  onClearHistory: () => void;
  lastEval?: EvalResult | null;
}

function getExprFontSize(expr: string): number {
  const len = (expr || '0').length;
  if (len > 24) return 18;
  if (len > 16) return 22;
  return 26;
}

function getResultFontSize(errorText: string, displayPreview: string): number {
  const text = errorText || displayPreview || '';
  const len = text.length;
  if (errorText) {
    return len > 18 ? 19 : 22;
  }
  if (len > 16) return 22;
  if (len > 11) return 27;
  return 34;
}

export const WatchSimulator: React.FC<WatchSimulatorProps> = ({
  activeView,
  selectedIndex,
  scrollDebug,
  onSetView,
  onSelectIndexFromScroll,
  onCrownStep,
  onJumpToIndex,
  onConfirmSelected,
  onPressKey,
  expression,
  displayPreview,
  errorText,
  isResultFinal,
  angleMode,
  hapticsEnabled,
  hasMemory,
  memoryDisplay,
  history,
  showSafeZone,
  scale,
  hapticPulseKey,
  programmaticScrollSignal,
  onPickConstant,
  onToggleAngleMode,
  onToggleHaptics,
  onMemoryClear,
  onMemoryRecall,
  onMemoryAdd,
  onMemorySub,
  onUseHistoryResult,
  onUseHistoryExpr,
  onClearHistory,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const isProgrammaticRef = useRef(false);
  const [crownAngle, setCrownAngle] = useState(0);

  const exprFontSize = getExprFontSize(expression);
  const resultFontSize = getResultFontSize(errorText, displayPreview);
  const selectedKey = CROWN_KEYS[selectedIndex];
  const selectedLabel = selectedKey ? selectedKey.label : '';
  const isSciSection = selectedIndex >= SCI_START_INDEX;

  // Sync native scroll position whenever programmatic jump/step happens
  useEffect(() => {
    if (activeView !== 'calc' || !scrollRef.current) return;
    isProgrammaticRef.current = true;
    scrollRef.current.scrollTo({
      top: selectedIndex * KEY_ROW_HEIGHT,
      behavior: 'smooth',
    });
    const timer = window.setTimeout(() => {
      isProgrammaticRef.current = false;
    }, 220);
    return () => window.clearTimeout(timer);
  }, [programmaticScrollSignal, activeView]);

  const handleNativeScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (isProgrammaticRef.current) return;
    const sy = e.currentTarget.scrollTop;
    const nextIdx = Math.max(
      0,
      Math.min(CROWN_KEYS.length - 1, Math.round(sy / KEY_ROW_HEIGHT))
    );
    onSelectIndexFromScroll(nextIdx, sy);
  };

  const handleCrownWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const dir = e.deltaY > 0 ? 1 : -1;
    setCrownAngle((prev) => prev + dir * 24);
    onCrownStep(dir);
  };

  const handleToggleSciJump = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeView !== 'calc') {
      onSetView('calc');
      onJumpToIndex(SCI_START_INDEX);
      return;
    }
    onJumpToIndex(isSciSection ? 0 : SCI_START_INDEX);
  };

  const handleToggleExtraView = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSetView(activeView === 'calc' ? 'history' : 'calc');
  };

  const handleAngleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleAngleMode();
  };

  const kindBg: Record<string, string> = {
    num: 'bg-[#161b24]',
    op: 'bg-[#452306]',
    eq: 'bg-[#d97706]',
    ac: 'bg-[#5c1215]',
    util: 'bg-[#1f2633]',
    sci: 'bg-[#0d2130]',
    const: 'bg-[#172038]',
  };

  const kindLabelColor: Record<string, string> = {
    num: 'text-white',
    op: 'text-[#fbbf24]',
    eq: 'text-black',
    ac: 'text-[#fecaca]',
    util: 'text-[#e2e8f0]',
    sci: 'text-[#38bdf8]',
    const: 'text-[#a5f3fc]',
  };

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{
        width: `${Math.round(540 * scale)}px`,
        height: `${Math.round(540 * scale)}px`,
      }}
    >
      <div
        key={hapticsEnabled ? hapticPulseKey : 0}
        className={`relative flex items-center justify-center origin-center ${
          hapticsEnabled && hapticPulseKey > 0 ? 'animate-haptic' : ''
        }`}
        style={{
          width: '540px',
          height: '540px',
          transform: `scale(${scale})`,
        }}
      >
        {/* Top & bottom watch lugs */}
        <div
          aria-hidden="true"
          className="absolute -top-[18px] left-1/2 -translate-x-1/2 w-[164px] h-[34px] rounded-t-[20px] bg-gradient-to-b from-[#2b313d] to-[#171b24] border-x border-t border-[#3b4354]/60"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-[18px] left-1/2 -translate-x-1/2 w-[164px] h-[34px] rounded-b-[20px] bg-gradient-to-t from-[#2b313d] to-[#171b24] border-x border-b border-[#3b4354]/60"
        />

        {/* Upper Digital Crown: Scroll rotates the native scroll keypad */}
        <button
          type="button"
          title="Дигитална корона: скрол върти списъка с бутони · клик въвежда избрания бутон"
          onClick={onConfirmSelected}
          onWheel={handleCrownWheel}
          className="absolute right-[10px] top-[148px] w-[22px] h-[64px] rounded-r-[10px] bg-gradient-to-b from-[#4c5566] via-[#2b313e] to-[#464f60] border border-[#5f6b80]/60 cursor-ns-resize hover:brightness-115 active:translate-x-[-2px] transition-transform flex flex-col justify-evenly items-center py-1.5"
        >
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <span
              key={n}
              className="w-[14px] h-[2px] rounded-full bg-[#12161f]/80"
              style={{ opacity: ((n + Math.abs(Math.floor(crownAngle / 24))) % 2) === 0 ? 0.9 : 0.45 }}
            />
          ))}
        </button>

        {/* Lower Side Button: Quick jump between 0-9 and Sci/log */}
        <button
          type="button"
          title="Долен бутон: скок между 0-9 и Sci/log"
          onClick={handleToggleSciJump}
          className="absolute right-[14px] top-[324px] w-[16px] h-[54px] rounded-r-[8px] bg-gradient-to-b from-[#3b4354] via-[#232833] to-[#343c4b] border border-[#515c70]/60 cursor-pointer hover:brightness-115 active:translate-x-[-2px] transition-transform"
        />

        {/* Outer Titanium Bezel (516x516) */}
        <div className="relative w-[516px] h-[516px] rounded-full bg-gradient-to-br from-[#353d4d] via-[#181c24] to-[#272d3a] p-[16px] border border-[#4a5468]/50 flex items-center justify-center">
          <div className="relative w-[484px] h-[484px] rounded-full bg-[#090b10] border border-[#283040] flex items-center justify-center">
            <svg
              aria-hidden="true"
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 484 484"
            >
              {Array.from({ length: 60 }).map((_, idx) => {
                const angle = (idx * 6 * Math.PI) / 180;
                const isMajor = idx % 5 === 0;
                const rOuter = 240;
                const rInner = isMajor ? 234.5 : 237;
                const x1 = 242 + rInner * Math.cos(angle);
                const y1 = 242 + rInner * Math.sin(angle);
                const x2 = 242 + rOuter * Math.cos(angle);
                const y2 = 242 + rOuter * Math.sin(angle);
                return (
                  <line
                    key={idx}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isMajor ? '#64748b' : '#334155'}
                    strokeWidth={isMajor ? 1.5 : 1}
                    strokeOpacity={isMajor ? 0.55 : 0.3}
                  />
                );
              })}
            </svg>

            {/* EXACT 466x466 px CIRCULAR AMOLED SCREEN */}
            <div
              className="relative w-[466px] h-[466px] rounded-full bg-[#000000] overflow-hidden flex flex-col items-center"
              style={{ boxSizing: 'border-box' }}
            >
              {showSafeZone && (
                <svg
                  aria-hidden="true"
                  className="absolute inset-0 w-[466px] h-[466px] pointer-events-none z-30"
                  viewBox="0 0 466 466"
                >
                  <circle
                    cx="233"
                    cy="233"
                    r="232"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                    strokeOpacity="0.85"
                  />
                  <circle
                    cx="233"
                    cy="233"
                    r="221"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.2"
                    strokeDasharray="6 4"
                    strokeOpacity="0.9"
                  />
                </svg>
              )}

              {/* FIXED TOP DISPLAY (height: 150px) — Tap anywhere here to input keys[selectedIndex] */}
              <div
                role="button"
                tabIndex={0}
                onClick={onConfirmSelected}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onConfirmSelected();
                  }
                }}
                title={`Кликнете горния дисплей, за да въведете избрания бутон: ${selectedLabel}`}
                className="w-[466px] h-[150px] bg-[#05070c] border-b border-[#1e293b] flex flex-col items-center justify-end pt-[22px] pb-[8px] shrink-0 cursor-pointer hover:bg-[#090d16] transition-colors"
              >
                {/* Top Quick Control Strip */}
                <div className="w-[236px] h-[28px] flex flex-row justify-between items-center mb-[8px]">
                  <button
                    type="button"
                    onClick={handleAngleClick}
                    className="w-[60px] h-[26px] rounded-[13px] bg-[#161b26] hover:bg-[#1f2636] flex items-center justify-center cursor-pointer"
                  >
                    <span className="font-mono text-[13px] font-bold text-[#38bdf8] leading-none">
                      {angleMode}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleSciJump}
                    className={`w-[88px] h-[26px] rounded-[13px] border flex items-center justify-center cursor-pointer transition-colors ${
                      isSciSection
                        ? 'bg-[#38bdf8] border-white text-black'
                        : 'bg-[#112433] border-[#38bdf8] text-[#38bdf8] hover:bg-[#18344a]'
                    }`}
                  >
                    <span className="text-[13px] font-bold leading-none whitespace-nowrap">
                      {isSciSection ? '0-9' : 'Sci/log'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleExtraView}
                    className={`w-[72px] h-[26px] rounded-[13px] flex items-center justify-center cursor-pointer transition-colors ${
                      activeView !== 'calc'
                        ? 'bg-[#f59e0b] text-black'
                        : 'bg-[#1b2230] text-[#cbd5e1] hover:bg-[#252f42]'
                    }`}
                  >
                    <span className="text-[13px] font-bold leading-none whitespace-nowrap">
                      {activeView === 'calc' ? 'M/Ист' : 'Калк'}
                    </span>
                  </button>
                </div>

                {/* Active Cursor Pill + Expression */}
                <div className="w-[344px] h-[36px] flex flex-row justify-between items-center mb-[4px] overflow-hidden">
                  <div className="h-[28px] rounded-[14px] bg-[#0284c7] border border-white px-[10px] flex flex-row items-center mr-[8px] shrink-0">
                    {hasMemory && (
                      <span className="font-mono text-[13px] font-bold text-[#fde047] mr-1">
                        M
                      </span>
                    )}
                    <span className="font-mono text-[14px] font-bold text-white whitespace-nowrap">
                      ▶ {selectedLabel}
                    </span>
                  </div>
                  <span
                    className="flex-1 font-mono tabular-nums text-[#e2e8f0] text-right whitespace-nowrap overflow-hidden text-ellipsis leading-tight"
                    style={{ fontSize: `${exprFontSize}px` }}
                  >
                    {expression || '0'}
                  </span>
                </div>

                {/* Scroll Debug + Live Result */}
                <div className="w-[376px] h-[42px] flex flex-row justify-between items-center overflow-hidden">
                  <span className="font-mono text-[12px] font-bold text-[#475569] shrink-0 mr-2">
                    {scrollDebug}
                  </span>
                  <span
                    className={`flex-1 font-mono tabular-nums font-bold text-right whitespace-nowrap overflow-hidden text-ellipsis leading-tight ${
                      errorText
                        ? 'text-[#f87171]'
                        : isResultFinal
                        ? 'text-white'
                        : 'text-[#94a3b8]'
                    }`}
                    style={{ fontSize: `${resultFontSize}px` }}
                  >
                    {errorText ? errorText : displayPreview || '\u00A0'}
                  </span>
                </div>
              </div>

              {/* NATIVE SCROLLABLE KEYPAD (height: 316px, 39 rows * 64px + spacers = 2748px) */}
              {activeView === 'calc' && (
                <div
                  ref={scrollRef}
                  onScroll={handleNativeScroll}
                  className="w-[466px] h-[316px] bg-[#000000] overflow-y-auto watch-scroll"
                >
                  <div className="w-full flex flex-col items-center">
                    {/* Top spacer (64px) aligns key 0 in center band */}
                    <div className="w-full h-[64px] shrink-0" />

                    {CROWN_KEYS.map((item, idx) => {
                      const isSel = selectedIndex === idx;
                      return (
                        <div
                          key={item.id}
                          className="w-full h-[64px] flex items-center justify-center shrink-0"
                        >
                          <button
                            type="button"
                            onClick={() => onPressKey(idx)}
                            className={`w-[266px] h-[54px] rounded-[27px] px-[22px] flex flex-row justify-between items-center cursor-pointer transition-transform duration-100 active:scale-[0.96] ${
                              isSel
                                ? 'bg-[#0284c7] border-[3px] border-white'
                                : `${kindBg[item.kind]} border-2 border-transparent hover:brightness-115`
                            }`}
                          >
                            <span
                              className={`font-mono text-[25px] font-bold leading-none ${
                                isSel ? 'text-white' : kindLabelColor[item.kind]
                              }`}
                            >
                              {item.label}
                            </span>
                            <span
                              className={`text-[14px] leading-none ${
                                isSel ? 'text-[#e0f2fe] font-bold' : 'text-[#94a3b8]'
                              }`}
                            >
                              {item.hint}
                            </span>
                          </button>
                        </div>
                      );
                    })}

                    {/* Bottom spacer (188px) lets last key scroll cleanly into center slot */}
                    <div className="w-full h-[188px] shrink-0" />
                  </div>
                </div>
              )}

              {/* SECONDARY VIEW: MEMORY, HISTORY & CONSTANTS */}
              {activeView !== 'calc' && (
                <div className="w-[466px] h-[316px] flex flex-col items-center pt-[10px]">
                  <div className="w-[320px] h-[36px] flex flex-row justify-between items-center mb-[10px] shrink-0">
                    <button
                      type="button"
                      onClick={() => onSetView('history')}
                      className={`w-[154px] h-[34px] rounded-[17px] text-[14px] font-bold cursor-pointer ${
                        activeView === 'history'
                          ? 'bg-[#f59e0b] text-black'
                          : 'bg-[#141924] text-[#94a3b8]'
                      }`}
                    >
                      M / История
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetView('constants')}
                      className={`w-[154px] h-[34px] rounded-[17px] text-[14px] font-bold cursor-pointer ${
                        activeView === 'constants'
                          ? 'bg-[#f59e0b] text-black'
                          : 'bg-[#141924] text-[#94a3b8]'
                      }`}
                    >
                      Константи
                    </button>
                  </div>

                  {activeView === 'history' && (
                    <div className="w-[376px] h-[256px] flex flex-col items-center">
                      <div className="w-[376px] h-[40px] flex flex-row justify-between items-center mb-[8px]">
                        <button type="button" onClick={onMemoryClear} className="w-[88px] h-[38px] rounded-[19px] bg-[#991b1b] text-[#fecaca] text-[17px] font-bold cursor-pointer">
                          MC
                        </button>
                        <button type="button" onClick={onMemoryRecall} className="w-[88px] h-[38px] rounded-[19px] bg-[#1d263b] text-[#a5f3fc] text-[17px] font-bold cursor-pointer">
                          MR
                        </button>
                        <button type="button" onClick={onMemoryAdd} className="w-[88px] h-[38px] rounded-[19px] bg-[#d97706] text-white text-[17px] font-bold cursor-pointer">
                          M+
                        </button>
                        <button type="button" onClick={onMemorySub} className="w-[88px] h-[38px] rounded-[19px] bg-[#d97706] text-white text-[17px] font-bold cursor-pointer">
                          M−
                        </button>
                      </div>

                      <div className="w-[348px] h-[30px] flex flex-row justify-between items-center mb-[6px]">
                        <span className="font-mono tabular-nums text-[15px] font-bold text-[#fbbf24] truncate max-w-[240px]">
                          M = {memoryDisplay}
                        </span>
                        {history.length > 0 && (
                          <button
                            type="button"
                            onClick={onClearHistory}
                            className="w-[84px] h-[28px] rounded-[14px] bg-[#291418] text-[#f87171] text-[13px] font-bold cursor-pointer"
                          >
                            Изчисти
                          </button>
                        )}
                      </div>

                      {history.length === 0 ? (
                        <div className="w-[300px] h-[140px] flex flex-col justify-center items-center text-center">
                          <span className="text-[#94a3b8] text-[17px] mb-[4px]">Няма запазена история</span>
                          <span className="text-[#64748b] text-[13px]">Последните 30 сметки се пазят тук</span>
                        </div>
                      ) : (
                        <div className="w-[340px] h-[170px] overflow-y-auto watch-scroll flex flex-col items-center gap-[6px]">
                          {history.map((item) => (
                            <div
                              key={`${item.ts}-${item.expr}`}
                              className="w-[332px] min-h-[54px] bg-[#12161f] rounded-[14px] pl-[12px] pr-[8px] flex flex-row justify-between items-center shrink-0"
                            >
                              <button
                                type="button"
                                onClick={() => onUseHistoryResult(item.result)}
                                className="w-[236px] h-[48px] flex flex-col justify-center items-start text-left cursor-pointer overflow-hidden"
                              >
                                <span className="font-mono text-[13px] text-[#94a3b8] truncate w-full">
                                  {item.expr}
                                </span>
                                <span className="font-mono tabular-nums text-[17px] font-bold text-white truncate w-full">
                                  = {item.result}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onUseHistoryExpr(item.expr)}
                                className="w-[66px] h-[32px] rounded-[16px] bg-[#1e293b] text-[#38bdf8] text-[12px] font-bold cursor-pointer shrink-0"
                              >
                                Израз
                              </button>
                            </div>
                          ))}
                          <div className="w-full h-[48px] shrink-0" />
                        </div>
                      )}
                    </div>
                  )}

                  {activeView === 'constants' && (
                    <div className="w-[376px] h-[256px] flex flex-col items-center">
                      <div className="w-[356px] h-[38px] flex flex-row justify-between items-center mb-[8px]">
                        <button
                          type="button"
                          onClick={onToggleHaptics}
                          className={`w-[172px] h-[36px] rounded-[18px] text-[14px] font-bold cursor-pointer ${
                            hapticsEnabled
                              ? 'bg-[#0f2922] text-[#34d399]'
                              : 'bg-[#171c26] text-[#cbd5e1]'
                          }`}
                        >
                          {hapticsEnabled ? 'Вибрация: ВКЛ' : 'Вибрация: ИЗКЛ'}
                        </button>
                        <button
                          type="button"
                          onClick={onToggleAngleMode}
                          className="w-[172px] h-[36px] rounded-[18px] bg-[#171c26] text-[#cbd5e1] text-[14px] font-bold cursor-pointer"
                        >
                          Ъгъл: {angleMode}
                        </button>
                      </div>

                      <div className="w-[340px] h-[204px] overflow-y-auto watch-scroll flex flex-col items-center gap-[6px]">
                        {PHYSICAL_CONSTANTS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => onPickConstant(c.insertToken)}
                            className="w-[332px] min-h-[52px] bg-[#12161f] hover:bg-[#1a2230] rounded-[14px] px-[10px] flex flex-row items-center text-left cursor-pointer shrink-0"
                          >
                            <div className="w-[46px] h-[36px] rounded-[12px] bg-[#1b2838] flex items-center justify-center mr-[10px] shrink-0">
                              <span className="font-mono text-[19px] font-bold text-[#38bdf8]">
                                {c.symbol}
                              </span>
                            </div>
                            <div className="flex flex-col justify-center overflow-hidden">
                              <span className="text-[14px] font-bold text-[#e2e8f0] truncate">
                                {c.nameBg}
                              </span>
                              <span className="font-mono tabular-nums text-[13px] text-[#fbbf24] truncate">
                                {c.displayValue} {c.unit}
                              </span>
                            </div>
                          </button>
                        ))}
                        <div className="w-full h-[48px] shrink-0" />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
