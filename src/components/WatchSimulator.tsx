import React, { useRef, useState } from 'react';
import { AngleMode, EvalResult } from '../engine/mathEngine';
import { PHYSICAL_CONSTANTS } from '../engine/constants';
import { CROWN_KEYS } from '../engine/crownKeys';

export type WatchTab = 'basic' | 'sci' | 'history' | 'constants';

export interface HistoryItem {
  expr: string;
  result: string;
  ts: number;
}

export interface WatchSimulatorProps {
  activeTab: WatchTab;
  selectedIndex: number;
  crownDebug: string;
  onSwitchTab: (tab: WatchTab) => void;
  onToggleSciMode: () => void;
  onCrownStep: (delta: number) => void;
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

const TABS: WatchTab[] = ['basic', 'sci', 'history', 'constants'];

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
  if (len > 11) return 28;
  return 36;
}

export const WatchSimulator: React.FC<WatchSimulatorProps> = ({
  activeTab,
  selectedIndex,
  crownDebug,
  onSwitchTab,
  onToggleSciMode,
  onCrownStep,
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
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const [crownAngle, setCrownAngle] = useState(0);

  const exprFontSize = getExprFontSize(expression);
  const resultFontSize = getResultFontSize(errorText, displayPreview);

  const selectedKey = CROWN_KEYS[selectedIndex];
  const selectedLabel = selectedKey
    ? selectedKey.action === 'angle'
      ? angleMode
      : selectedKey.label
    : '';

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    dragStartRef.current = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      const idx = TABS.indexOf(activeTab);
      if (dx < 0 && idx < TABS.length - 1) {
        onSwitchTab(TABS[idx + 1]);
      } else if (dx > 0 && idx > 0) {
        onSwitchTab(TABS[idx - 1]);
      }
    }
  };

  const handleCrownWheel = (e: React.WheelEvent) => {
    // Allow natural list scrolling inside history/constants lists unless scrolling directly on the crown
    const target = e.target as HTMLElement | null;
    const insideScrollableList = Boolean(target && target.closest('.watch-scroll'));
    if (insideScrollableList && !(e.currentTarget as HTMLElement).dataset.crown) {
      return;
    }
    e.preventDefault();
    const dir = e.deltaY > 0 ? 1 : -1;
    setCrownAngle((prev) => prev + dir * 24);
    onCrownStep(dir);
  };

  const btnBase =
    'flex items-center justify-center rounded-[22px] h-[44px] font-bold select-none cursor-pointer transition-transform duration-100 active:scale-[0.94]';
  const selectedCls = '!border-[3px] !border-white !bg-[#0284c7] !text-white';
  const withSelected = (base: string, idx: number) =>
    `${base} ${selectedIndex === idx ? selectedCls : ''}`;

  const btnNum = `${btnBase} bg-[#1c212b] text-white hover:bg-[#262d3a]`;
  const btnUtil = `${btnBase} bg-[#272f3d] text-slate-200 hover:bg-[#323c4e]`;
  const btnOp = `${btnBase} bg-[#d97706] text-white hover:bg-[#e5850c]`;
  const btnEq = `${btnBase} bg-[#f59e0b] text-black hover:bg-[#fbbf24]`;
  const btnAc = `${btnBase} bg-[#991b1b] text-red-200 hover:bg-[#b91c1c]`;
  const btnSci = `${btnBase} bg-[#112433] text-sky-400 hover:bg-[#173145]`;
  const btnMode = `${btnBase} bg-[#1e293b] text-amber-400 hover:bg-[#28364d]`;
  const btnConst = `${btnBase} bg-[#1d263b] text-cyan-200 hover:bg-[#25314d]`;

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

        {/* Upper Digital Crown: Scroll rotates cursor ONLY; Click confirms/inputs highlighted key */}
        <button
          type="button"
          data-crown="true"
          title="Дигитална корона: скрол мести курсора · клик въвежда избрания бутон"
          onClick={onConfirmSelected}
          onWheel={handleCrownWheel}
          className="absolute right-[10px] top-[148px] w-[22px] h-[64px] rounded-r-[10px] bg-gradient-to-b from-[#4c5566] via-[#2b313e] to-[#464f60] border border-[#5f6b80]/60 cursor-pointer hover:brightness-115 active:translate-x-[-2px] transition-transform flex flex-col justify-evenly items-center py-1.5"
        >
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <span
              key={n}
              className="w-[14px] h-[2px] rounded-full bg-[#12161f]/80"
              style={{ opacity: ((n + Math.abs(Math.floor(crownAngle / 24))) % 2) === 0 ? 0.9 : 0.45 }}
            />
          ))}
        </button>

        {/* Lower Side Hardware Button (toggles Sci/log mode in simulator) */}
        <button
          type="button"
          title="Долен бутон: превключва Sci/log режим"
          onClick={onToggleSciMode}
          className="absolute right-[14px] top-[324px] w-[16px] h-[54px] rounded-r-[8px] bg-gradient-to-b from-[#3b4354] via-[#232833] to-[#343c4b] border border-[#515c70]/60 cursor-pointer hover:brightness-115 active:translate-x-[-2px] transition-transform"
        />

        {/* Outer Titanium Bezel (516x516) */}
        <div className="relative w-[516px] h-[516px] rounded-full bg-gradient-to-br from-[#353d4d] via-[#181c24] to-[#272d3a] p-[16px] border border-[#4a5468]/50 flex items-center justify-center">
          {/* Inner dark chamfer bezel */}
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
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onWheel={handleCrownWheel}
              className="relative w-[466px] h-[466px] rounded-full bg-[#000000] overflow-hidden flex flex-col items-center pt-[10px] touch-pan-y"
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

              {/* Crown Debug Indicator (y: 10..25) */}
              <div className="w-[140px] h-[15px] flex items-center justify-center mb-[2px] shrink-0">
                <span className="font-mono text-[11px] font-bold text-[#64748b] leading-none">
                  {crownDebug}
                </span>
              </div>

              {/* TOP STATUS & PROMINENT Sci/log + OK BAR (y: 27..53, w: 214px) */}
              <div className="w-[214px] h-[26px] flex flex-row justify-between items-center mb-[3px] shrink-0">
                <button
                  type="button"
                  onClick={onToggleAngleMode}
                  className="w-[56px] h-[24px] rounded-[12px] bg-[#161b26] hover:bg-[#1f2636] flex items-center justify-center cursor-pointer"
                >
                  <span className="font-mono text-[13px] font-bold text-[#38bdf8] leading-none">
                    {angleMode}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSciMode}
                  className={`w-[88px] h-[24px] rounded-[12px] border flex items-center justify-center cursor-pointer transition-colors ${
                    activeTab === 'sci'
                      ? 'bg-[#38bdf8] border-white text-black'
                      : 'bg-[#112433] border-[#38bdf8] text-[#38bdf8] hover:bg-[#18344a]'
                  }`}
                >
                  <span className="text-[13px] font-bold leading-none whitespace-nowrap">
                    {activeTab === 'sci' ? '123' : 'Sci/log'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onConfirmSelected}
                  title={`Натисни избрания с короната бутон (${selectedLabel})`}
                  className="w-[56px] h-[24px] rounded-[12px] bg-[#f59e0b] hover:bg-[#fbbf24] flex items-center justify-center cursor-pointer"
                >
                  <span className="text-[13px] font-bold text-black leading-none">
                    OK
                  </span>
                </button>
              </div>

              {/* DISPLAY AREA: Tap anywhere here to input the Crown-selected button */}
              <button
                type="button"
                onClick={onConfirmSelected}
                title={`Кликнете дисплея, за да натиснете избрания бутон: ${selectedLabel}`}
                className="w-[344px] h-[72px] flex flex-col justify-end items-end px-[8px] mb-[5px] shrink-0 cursor-pointer rounded-lg hover:bg-white/[0.03] transition-colors text-right"
              >
                <div className="w-[328px] h-[30px] flex flex-row items-center justify-between overflow-hidden">
                  <div className="h-[24px] rounded-[12px] bg-[#112433] border border-[#38bdf8] px-[8px] flex flex-row items-center mr-[8px] shrink-0">
                    {hasMemory && (
                      <span className="font-mono text-[12px] font-bold text-[#fbbf24] mr-1">
                        M
                      </span>
                    )}
                    <span className="font-mono text-[12px] font-bold text-[#38bdf8] whitespace-nowrap">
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
                <div className="w-[336px] h-[44px] flex items-center justify-end overflow-hidden">
                  <span
                    className={`font-mono tabular-nums font-bold text-right whitespace-nowrap overflow-hidden text-ellipsis max-w-full leading-tight ${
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
              </button>

              {/* MODE SWITCHER TABS */}
              <div className="w-[372px] h-[34px] bg-[#12161f] rounded-[17px] px-[4px] flex flex-row justify-between items-center mb-[8px] shrink-0">
                {(
                  [
                    { id: 'basic', label: '123' },
                    { id: 'sci', label: 'Sci/log' },
                    { id: 'history', label: 'M/Ист' },
                    { id: 'constants', label: 'Конст' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSwitchTab(tab.id)}
                    className={`w-[88px] h-[28px] rounded-[14px] text-[14px] font-bold flex items-center justify-center whitespace-nowrap cursor-pointer transition-colors duration-150 ${
                      activeTab === tab.id
                        ? 'bg-[#f59e0b] text-black'
                        : 'bg-transparent text-[#94a3b8] hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: BASIC KEYPAD (Crown indices 0..20) */}
              {activeTab === 'basic' && (
                <div className="w-[466px] h-[248px] flex flex-col items-center">
                  <div className="w-[404px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onPressKey(0)} className={withSelected(`${btnAc} w-[75px] text-[19px]`, 0)}>
                      AC
                    </button>
                    <button type="button" onClick={() => onPressKey(1)} className={withSelected(`${btnUtil} w-[75px] text-[20px]`, 1)}>
                      ⌫
                    </button>
                    <button type="button" onClick={() => onPressKey(2)} className={withSelected(`${btnUtil} w-[75px] text-[19px]`, 2)}>
                      ( )
                    </button>
                    <button type="button" onClick={() => onPressKey(3)} className={withSelected(`${btnUtil} w-[75px] text-[20px]`, 3)}>
                      %
                    </button>
                    <button type="button" onClick={() => onPressKey(4)} className={withSelected(`${btnOp} w-[75px] text-[24px]`, 4)}>
                      ÷
                    </button>
                  </div>

                  <div className="w-[412px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onPressKey(5)} className={withSelected(`${btnNum} w-[97px] text-[24px] font-mono`, 5)}>
                      7
                    </button>
                    <button type="button" onClick={() => onPressKey(6)} className={withSelected(`${btnNum} w-[97px] text-[24px] font-mono`, 6)}>
                      8
                    </button>
                    <button type="button" onClick={() => onPressKey(7)} className={withSelected(`${btnNum} w-[97px] text-[24px] font-mono`, 7)}>
                      9
                    </button>
                    <button type="button" onClick={() => onPressKey(8)} className={withSelected(`${btnOp} w-[97px] text-[24px]`, 8)}>
                      ×
                    </button>
                  </div>

                  <div className="w-[388px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onPressKey(9)} className={withSelected(`${btnNum} w-[91px] text-[24px] font-mono`, 9)}>
                      4
                    </button>
                    <button type="button" onClick={() => onPressKey(10)} className={withSelected(`${btnNum} w-[91px] text-[24px] font-mono`, 10)}>
                      5
                    </button>
                    <button type="button" onClick={() => onPressKey(11)} className={withSelected(`${btnNum} w-[91px] text-[24px] font-mono`, 11)}>
                      6
                    </button>
                    <button type="button" onClick={() => onPressKey(12)} className={withSelected(`${btnOp} w-[91px] text-[26px]`, 12)}>
                      −
                    </button>
                  </div>

                  <div className="w-[340px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onPressKey(13)} className={withSelected(`${btnNum} w-[79px] text-[24px] font-mono`, 13)}>
                      1
                    </button>
                    <button type="button" onClick={() => onPressKey(14)} className={withSelected(`${btnNum} w-[79px] text-[24px] font-mono`, 14)}>
                      2
                    </button>
                    <button type="button" onClick={() => onPressKey(15)} className={withSelected(`${btnNum} w-[79px] text-[24px] font-mono`, 15)}>
                      3
                    </button>
                    <button type="button" onClick={() => onPressKey(16)} className={withSelected(`${btnOp} w-[79px] text-[24px]`, 16)}>
                      +
                    </button>
                  </div>

                  <div className="w-[252px] h-[44px] flex flex-row justify-between items-center">
                    <button type="button" onClick={() => onPressKey(17)} className={withSelected(`${btnUtil} w-[57px] text-[21px]`, 17)}>
                      ±
                    </button>
                    <button type="button" onClick={() => onPressKey(18)} className={withSelected(`${btnNum} w-[57px] text-[23px] font-mono`, 18)}>
                      0
                    </button>
                    <button type="button" onClick={() => onPressKey(19)} className={withSelected(`${btnNum} w-[57px] text-[25px] font-mono`, 19)}>
                      .
                    </button>
                    <button type="button" onClick={() => onPressKey(20)} className={withSelected(`${btnEq} w-[63px] text-[26px]`, 20)}>
                      =
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: SCIENTIFIC KEYPAD (Crown indices 21..43) */}
              {activeTab === 'sci' && (
                <div className="w-[466px] h-[248px] flex flex-col items-center">
                  <div className="w-[404px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onPressKey(21)} className={withSelected(`${btnSci} w-[75px] text-[17px]`, 21)}>
                      sin
                    </button>
                    <button type="button" onClick={() => onPressKey(22)} className={withSelected(`${btnSci} w-[75px] text-[17px]`, 22)}>
                      cos
                    </button>
                    <button type="button" onClick={() => onPressKey(23)} className={withSelected(`${btnSci} w-[75px] text-[17px]`, 23)}>
                      tan
                    </button>
                    <button type="button" onClick={() => onPressKey(24)} className={withSelected(`${btnMode} w-[75px] text-[15px] font-mono`, 24)}>
                      {angleMode}
                    </button>
                    <button type="button" onClick={() => onPressKey(25)} className={withSelected(`${btnUtil} w-[75px] text-[19px]`, 25)}>
                      ⌫
                    </button>
                  </div>

                  <div className="w-[412px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onPressKey(26)} className={withSelected(`${btnSci} w-[77px] text-[16px]`, 26)}>
                      asin
                    </button>
                    <button type="button" onClick={() => onPressKey(27)} className={withSelected(`${btnSci} w-[77px] text-[16px]`, 27)}>
                      acos
                    </button>
                    <button type="button" onClick={() => onPressKey(28)} className={withSelected(`${btnSci} w-[77px] text-[16px]`, 28)}>
                      atan
                    </button>
                    <button type="button" onClick={() => onPressKey(29)} className={withSelected(`${btnSci} w-[77px] text-[17px]`, 29)}>
                      ln
                    </button>
                    <button type="button" onClick={() => onPressKey(30)} className={withSelected(`${btnSci} w-[77px] text-[16px]`, 30)}>
                      log
                    </button>
                  </div>

                  <div className="w-[388px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onPressKey(31)} className={withSelected(`${btnSci} w-[72px] text-[17px]`, 31)}>
                      xʸ
                    </button>
                    <button type="button" onClick={() => onPressKey(32)} className={withSelected(`${btnSci} w-[72px] text-[18px]`, 32)}>
                      x²
                    </button>
                    <button type="button" onClick={() => onPressKey(33)} className={withSelected(`${btnSci} w-[72px] text-[20px]`, 33)}>
                      √
                    </button>
                    <button type="button" onClick={() => onPressKey(34)} className={withSelected(`${btnSci} w-[72px] text-[16px]`, 34)}>
                      1/x
                    </button>
                    <button type="button" onClick={() => onPressKey(35)} className={withSelected(`${btnSci} w-[72px] text-[18px]`, 35)}>
                      n!
                    </button>
                  </div>

                  <div className="w-[340px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onPressKey(36)} className={withSelected(`${btnSci} w-[63px] text-[17px]`, 36)}>
                      |x|
                    </button>
                    <button type="button" onClick={() => onPressKey(37)} className={withSelected(`${btnConst} w-[63px] text-[20px]`, 37)}>
                      π
                    </button>
                    <button type="button" onClick={() => onPressKey(38)} className={withSelected(`${btnConst} w-[63px] text-[19px]`, 38)}>
                      e
                    </button>
                    <button type="button" onClick={() => onPressKey(39)} className={withSelected(`${btnSci} w-[63px] text-[16px] font-mono`, 39)}>
                      EE
                    </button>
                    <button type="button" onClick={() => onPressKey(40)} className={withSelected(`${btnUtil} w-[63px] text-[20px]`, 40)}>
                      (
                    </button>
                  </div>

                  <div className="w-[252px] h-[44px] flex flex-row justify-between items-center">
                    <button type="button" onClick={() => onPressKey(41)} className={withSelected(`${btnUtil} w-[76px] text-[20px]`, 41)}>
                      )
                    </button>
                    <button type="button" onClick={() => onPressKey(42)} className={withSelected(`${btnAc} w-[76px] text-[18px]`, 42)}>
                      AC
                    </button>
                    <button type="button" onClick={() => onPressKey(43)} className={withSelected(`${btnEq} w-[84px] text-[24px]`, 43)}>
                      =
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: MEMORY & HISTORY */}
              {activeTab === 'history' && (
                <div className="w-[396px] h-[246px] flex flex-col items-center">
                  <div className="w-[396px] h-[40px] flex flex-row justify-between items-center mb-[6px]">
                    <button type="button" onClick={onMemoryClear} className={`${btnAc} w-[93px] !h-[40px] !rounded-[20px] text-[17px]`}>
                      MC
                    </button>
                    <button type="button" onClick={onMemoryRecall} className={`${btnConst} w-[93px] !h-[40px] !rounded-[20px] text-[17px]`}>
                      MR
                    </button>
                    <button type="button" onClick={onMemoryAdd} className={`${btnOp} w-[93px] !h-[40px] !rounded-[20px] text-[17px]`}>
                      M+
                    </button>
                    <button type="button" onClick={onMemorySub} className={`${btnOp} w-[93px] !h-[40px] !rounded-[20px] text-[17px]`}>
                      M−
                    </button>
                  </div>

                  <div className="w-[356px] h-[30px] flex flex-row justify-between items-center mb-[6px]">
                    <span className="font-mono tabular-nums text-[15px] font-bold text-[#fbbf24] truncate max-w-[248px]">
                      M = {memoryDisplay}
                    </span>
                    {history.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearHistory}
                        className="w-[84px] h-[28px] rounded-[14px] bg-[#291418] hover:bg-[#3f1d24] text-[#f87171] text-[13px] font-bold cursor-pointer"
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
                    <div className="w-[344px] h-[158px] overflow-y-auto watch-scroll pr-[2px] flex flex-col gap-[6px]">
                      {history.map((item) => (
                        <div
                          key={`${item.ts}-${item.expr}`}
                          className="w-full min-h-[54px] bg-[#12161f] hover:bg-[#19202e] rounded-[14px] pl-[12px] pr-[8px] flex flex-row justify-between items-center shrink-0"
                        >
                          <button
                            type="button"
                            onClick={() => onUseHistoryResult(item.result)}
                            className="w-[244px] h-[48px] flex flex-col justify-center items-start text-left cursor-pointer overflow-hidden"
                            title="Вмъкни резултата"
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
                            className="w-[66px] h-[32px] rounded-[16px] bg-[#1e293b] hover:bg-[#2a3952] text-[#38bdf8] text-[12px] font-bold cursor-pointer shrink-0"
                            title="Зареди целия израз"
                          >
                            Израз
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: PHYSICAL CONSTANTS & HAPTICS */}
              {activeTab === 'constants' && (
                <div className="w-[396px] h-[246px] flex flex-col items-center">
                  <div className="w-[368px] h-[38px] flex flex-row justify-between items-center mb-[8px]">
                    <button
                      type="button"
                      onClick={onToggleHaptics}
                      className={`w-[178px] h-[36px] rounded-[18px] text-[14px] font-bold cursor-pointer ${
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
                      className="w-[178px] h-[36px] rounded-[18px] bg-[#171c26] hover:bg-[#202736] text-[#cbd5e1] text-[14px] font-bold cursor-pointer"
                    >
                      Ъгъл: {angleMode}
                    </button>
                  </div>

                  <div className="w-[348px] h-[192px] overflow-y-auto watch-scroll pr-[2px] flex flex-col gap-[6px]">
                    {PHYSICAL_CONSTANTS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onPickConstant(c.insertToken)}
                        className="w-full min-h-[52px] bg-[#12161f] hover:bg-[#1a2230] rounded-[14px] px-[10px] flex flex-row items-center text-left cursor-pointer shrink-0 transition-colors"
                      >
                        <div className="w-[46px] h-[38px] rounded-[12px] bg-[#1b2838] flex items-center justify-center mr-[10px] shrink-0">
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
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
