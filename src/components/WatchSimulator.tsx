import React, { useRef, useState } from 'react';
import { AngleMode, EvalResult } from '../engine/mathEngine';
import { PHYSICAL_CONSTANTS } from '../engine/constants';

export type WatchTab = 'basic' | 'sci' | 'history' | 'constants';

export interface HistoryItem {
  expr: string;
  result: string;
  ts: number;
}

export interface WatchSimulatorProps {
  activeTab: WatchTab;
  onSwitchTab: (tab: WatchTab) => void;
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
  onDigit: (d: string) => void;
  onDecimal: () => void;
  onOperator: (op: string) => void;
  onAppend: (token: string) => void;
  onFunction: (fnToken: string) => void;
  onInsertConstant: (symbol: string) => void;
  onPickConstant: (symbol: string) => void;
  onInsertEE: () => void;
  onSquare: () => void;
  onReciprocal: () => void;
  onSmartParen: () => void;
  onToggleSign: () => void;
  onBackspace: () => void;
  onClearAll: () => void;
  onEvaluate: () => void;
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
  return 27;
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
  onSwitchTab,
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
  onDigit,
  onDecimal,
  onOperator,
  onAppend,
  onFunction,
  onInsertConstant,
  onPickConstant,
  onInsertEE,
  onSquare,
  onReciprocal,
  onSmartParen,
  onToggleSign,
  onBackspace,
  onClearAll,
  onEvaluate,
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
    e.preventDefault();
    const dir = e.deltaY > 0 ? 1 : -1;
    setCrownAngle((prev) => prev + dir * 24);
    const idx = TABS.indexOf(activeTab);
    const nextIdx = Math.max(0, Math.min(TABS.length - 1, idx + dir));
    if (nextIdx !== idx) {
      onSwitchTab(TABS[nextIdx]);
    }
  };

  const btnBase =
    'flex items-center justify-center rounded-[22px] h-[44px] font-bold select-none cursor-pointer transition-transform duration-100 active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-amber-400';
  const btnNum = `${btnBase} bg-[#1c212b] text-white hover:bg-[#262d3a] active:bg-[#2f3848]`;
  const btnUtil = `${btnBase} bg-[#272f3d] text-slate-200 hover:bg-[#323c4e] active:bg-[#3d485c]`;
  const btnOp = `${btnBase} bg-[#d97706] text-white hover:bg-[#e5850c] active:bg-[#f59e0b]`;
  const btnEq = `${btnBase} bg-[#f59e0b] text-black hover:bg-[#fbbf24] active:bg-[#fcd34d]`;
  const btnAc = `${btnBase} bg-[#991b1b] text-red-200 hover:bg-[#b91c1c] active:bg-[#dc2626]`;
  const btnSci = `${btnBase} bg-[#112433] text-sky-400 hover:bg-[#173145] active:bg-[#1a3a52]`;
  const btnMode = `${btnBase} bg-[#1e293b] text-amber-400 hover:bg-[#28364d]`;
  const btnConst = `${btnBase} bg-[#1d263b] text-cyan-200 hover:bg-[#25314d] active:bg-[#2c3a57]`;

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
        {/* Top & bottom watch lugs (subtle brushed titanium hardware geometry) */}
        <div
          aria-hidden="true"
          className="absolute -top-[18px] left-1/2 -translate-x-1/2 w-[164px] h-[34px] rounded-t-[20px] bg-gradient-to-b from-[#2b313d] to-[#171b24] border-x border-t border-[#3b4354]/60"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-[18px] left-1/2 -translate-x-1/2 w-[164px] h-[34px] rounded-b-[20px] bg-gradient-to-t from-[#2b313d] to-[#171b24] border-x border-b border-[#3b4354]/60"
        />

        {/* Upper Digital Crown (click -> Basic tab, wheel -> cycle tabs) */}
        <button
          type="button"
          title="Корона (клик: Основен екран · скрол: смяна на режим)"
          onClick={() => onSwitchTab('basic')}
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

        {/* Lower Side Hardware Button (click -> Scientific tab) */}
        <button
          type="button"
          title="Долен бутон (клик: Научен режим)"
          onClick={() => onSwitchTab('sci')}
          className="absolute right-[14px] top-[324px] w-[16px] h-[54px] rounded-r-[8px] bg-gradient-to-b from-[#3b4354] via-[#232833] to-[#343c4b] border border-[#515c70]/60 cursor-pointer hover:brightness-115 active:translate-x-[-2px] transition-transform"
        />

        {/* Outer Titanium Bezel (516x516) */}
        <div className="relative w-[516px] h-[516px] rounded-full bg-gradient-to-br from-[#353d4d] via-[#181c24] to-[#272d3a] p-[16px] border border-[#4a5468]/50 flex items-center justify-center">
          {/* Inner dark chamfer bezel with subtle minute markers */}
          <div className="relative w-[484px] h-[484px] rounded-full bg-[#090b10] border border-[#283040] flex items-center justify-center">
            {/* Minute Index SVG ring */}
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
              className="relative w-[466px] h-[466px] rounded-full bg-[#000000] overflow-hidden flex flex-col items-center pt-[20px] touch-pan-y"
              style={{ boxSizing: 'border-box' }}
            >
              {/* Safe-zone calibration overlay (optional toggle) */}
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
                  <line
                    x1="233"
                    y1="0"
                    x2="233"
                    y2="16"
                    stroke="#38bdf8"
                    strokeWidth="1"
                  />
                  <line
                    x1="233"
                    y1="450"
                    x2="233"
                    y2="466"
                    stroke="#38bdf8"
                    strokeWidth="1"
                  />
                </svg>
              )}

              {/* TOP STATUS BAR (y: 20..46, w: 196px) */}
              <div className="w-[196px] h-[26px] flex flex-row justify-between items-center mb-[4px] shrink-0">
                <button
                  type="button"
                  onClick={onToggleAngleMode}
                  className="w-[58px] h-[24px] rounded-[12px] bg-[#161b26] hover:bg-[#1f2636] flex items-center justify-center cursor-pointer"
                >
                  <span className="font-mono text-[13px] font-bold text-[#38bdf8] leading-none">
                    {angleMode}
                  </span>
                </button>

                <div className="w-[34px] h-[24px] flex items-center justify-center">
                  {hasMemory && (
                    <span className="w-[30px] h-[24px] rounded-[12px] bg-[#3b2808] text-[#fbbf24] font-mono text-[13px] font-bold flex items-center justify-center leading-none">
                      M
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onToggleHaptics}
                  className="w-[58px] h-[24px] rounded-[12px] bg-[#161b26] hover:bg-[#1f2636] flex items-center justify-center cursor-pointer"
                >
                  <span
                    className={`font-mono text-[12px] font-bold leading-none ${
                      hapticsEnabled ? 'text-[#34d399]' : 'text-[#64748b]'
                    }`}
                  >
                    {hapticsEnabled ? 'ВИБ' : 'ТИХ'}
                  </span>
                </button>
              </div>

              {/* DISPLAY AREA (y: 50..128, w: 344px) */}
              <div className="w-[344px] h-[78px] flex flex-col justify-end items-end px-[8px] mb-[6px] shrink-0">
                <div className="w-[320px] h-[32px] flex items-center justify-end overflow-hidden">
                  <span
                    className="font-mono tabular-nums text-[#e2e8f0] text-right whitespace-nowrap overflow-hidden text-ellipsis max-w-full leading-tight"
                    style={{ fontSize: `${exprFontSize}px` }}
                    title={expression || '0'}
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
                    title={errorText || displayPreview}
                  >
                    {errorText ? errorText : displayPreview || '\u00A0'}
                  </span>
                </div>
              </div>

              {/* MODE SWITCHER TABS (y: 134..168, w: 372px) */}
              <div className="w-[372px] h-[34px] bg-[#12161f] rounded-[17px] px-[4px] flex flex-row justify-between items-center mb-[8px] shrink-0">
                {(
                  [
                    { id: 'basic', label: '123' },
                    { id: 'sci', label: 'f(x)' },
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

              {/* TAB 1: BASIC KEYPAD */}
              {activeTab === 'basic' && (
                <div className="w-[466px] h-[248px] flex flex-col items-center">
                  {/* Row 1: 404px (5 x 75px) */}
                  <div className="w-[404px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={onClearAll} className={`${btnAc} w-[75px] text-[19px]`}>
                      AC
                    </button>
                    <button type="button" onClick={onBackspace} className={`${btnUtil} w-[75px] text-[20px]`}>
                      ⌫
                    </button>
                    <button type="button" onClick={onSmartParen} className={`${btnUtil} w-[75px] text-[19px]`}>
                      ( )
                    </button>
                    <button type="button" onClick={() => onAppend('%')} className={`${btnUtil} w-[75px] text-[20px]`}>
                      %
                    </button>
                    <button type="button" onClick={() => onOperator('÷')} className={`${btnOp} w-[75px] text-[24px]`}>
                      ÷
                    </button>
                  </div>

                  {/* Row 2: 412px (4 x 97px) */}
                  <div className="w-[412px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onDigit('7')} className={`${btnNum} w-[97px] text-[24px] font-mono`}>
                      7
                    </button>
                    <button type="button" onClick={() => onDigit('8')} className={`${btnNum} w-[97px] text-[24px] font-mono`}>
                      8
                    </button>
                    <button type="button" onClick={() => onDigit('9')} className={`${btnNum} w-[97px] text-[24px] font-mono`}>
                      9
                    </button>
                    <button type="button" onClick={() => onOperator('×')} className={`${btnOp} w-[97px] text-[24px]`}>
                      ×
                    </button>
                  </div>

                  {/* Row 3: 388px (4 x 91px) */}
                  <div className="w-[388px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onDigit('4')} className={`${btnNum} w-[91px] text-[24px] font-mono`}>
                      4
                    </button>
                    <button type="button" onClick={() => onDigit('5')} className={`${btnNum} w-[91px] text-[24px] font-mono`}>
                      5
                    </button>
                    <button type="button" onClick={() => onDigit('6')} className={`${btnNum} w-[91px] text-[24px] font-mono`}>
                      6
                    </button>
                    <button type="button" onClick={() => onOperator('-')} className={`${btnOp} w-[91px] text-[26px]`}>
                      −
                    </button>
                  </div>

                  {/* Row 4: 340px (4 x 79px) */}
                  <div className="w-[340px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onDigit('1')} className={`${btnNum} w-[79px] text-[24px] font-mono`}>
                      1
                    </button>
                    <button type="button" onClick={() => onDigit('2')} className={`${btnNum} w-[79px] text-[24px] font-mono`}>
                      2
                    </button>
                    <button type="button" onClick={() => onDigit('3')} className={`${btnNum} w-[79px] text-[24px] font-mono`}>
                      3
                    </button>
                    <button type="button" onClick={() => onOperator('+')} className={`${btnOp} w-[79px] text-[24px]`}>
                      +
                    </button>
                  </div>

                  {/* Row 5: 252px (tapered for bottom circular bezel clearance) */}
                  <div className="w-[252px] h-[44px] flex flex-row justify-between items-center">
                    <button type="button" onClick={onToggleSign} className={`${btnUtil} w-[57px] text-[21px]`}>
                      ±
                    </button>
                    <button type="button" onClick={() => onDigit('0')} className={`${btnNum} w-[57px] text-[23px] font-mono`}>
                      0
                    </button>
                    <button type="button" onClick={onDecimal} className={`${btnNum} w-[57px] text-[25px] font-mono`}>
                      .
                    </button>
                    <button type="button" onClick={onEvaluate} className={`${btnEq} w-[63px] text-[26px]`}>
                      =
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: SCIENTIFIC KEYPAD */}
              {activeTab === 'sci' && (
                <div className="w-[466px] h-[248px] flex flex-col items-center">
                  {/* Row 1: 404px (5 x 75px) */}
                  <div className="w-[404px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onFunction('sin(')} className={`${btnSci} w-[75px] text-[17px]`}>
                      sin
                    </button>
                    <button type="button" onClick={() => onFunction('cos(')} className={`${btnSci} w-[75px] text-[17px]`}>
                      cos
                    </button>
                    <button type="button" onClick={() => onFunction('tan(')} className={`${btnSci} w-[75px] text-[17px]`}>
                      tan
                    </button>
                    <button type="button" onClick={onToggleAngleMode} className={`${btnMode} w-[75px] text-[15px] font-mono`}>
                      {angleMode}
                    </button>
                    <button type="button" onClick={onBackspace} className={`${btnUtil} w-[75px] text-[19px]`}>
                      ⌫
                    </button>
                  </div>

                  {/* Row 2: 412px (5 x 77px) */}
                  <div className="w-[412px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onFunction('asin(')} className={`${btnSci} w-[77px] text-[16px]`}>
                      asin
                    </button>
                    <button type="button" onClick={() => onFunction('acos(')} className={`${btnSci} w-[77px] text-[16px]`}>
                      acos
                    </button>
                    <button type="button" onClick={() => onFunction('atan(')} className={`${btnSci} w-[77px] text-[16px]`}>
                      atan
                    </button>
                    <button type="button" onClick={() => onFunction('ln(')} className={`${btnSci} w-[77px] text-[17px]`}>
                      ln
                    </button>
                    <button type="button" onClick={() => onFunction('log(')} className={`${btnSci} w-[77px] text-[16px]`}>
                      log₁₀
                    </button>
                  </div>

                  {/* Row 3: 388px (5 x 72px) */}
                  <div className="w-[388px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onOperator('^')} className={`${btnSci} w-[72px] text-[17px]`}>
                      xʸ
                    </button>
                    <button type="button" onClick={onSquare} className={`${btnSci} w-[72px] text-[18px]`}>
                      x²
                    </button>
                    <button type="button" onClick={() => onFunction('√(')} className={`${btnSci} w-[72px] text-[20px]`}>
                      √
                    </button>
                    <button type="button" onClick={onReciprocal} className={`${btnSci} w-[72px] text-[16px]`}>
                      1/x
                    </button>
                    <button type="button" onClick={() => onAppend('!')} className={`${btnSci} w-[72px] text-[18px]`}>
                      n!
                    </button>
                  </div>

                  {/* Row 4: 340px (5 x 63px) */}
                  <div className="w-[340px] h-[44px] flex flex-row justify-between items-center mb-[5px]">
                    <button type="button" onClick={() => onFunction('abs(')} className={`${btnSci} w-[63px] text-[17px]`}>
                      |x|
                    </button>
                    <button type="button" onClick={() => onInsertConstant('π')} className={`${btnConst} w-[63px] text-[20px]`}>
                      π
                    </button>
                    <button type="button" onClick={() => onInsertConstant('e')} className={`${btnConst} w-[63px] text-[19px]`}>
                      e
                    </button>
                    <button type="button" onClick={onInsertEE} className={`${btnSci} w-[63px] text-[16px] font-mono`}>
                      EE
                    </button>
                    <button type="button" onClick={() => onAppend('(')} className={`${btnUtil} w-[63px] text-[20px]`}>
                      (
                    </button>
                  </div>

                  {/* Row 5: 252px (3 wide buttons) */}
                  <div className="w-[252px] h-[44px] flex flex-row justify-between items-center">
                    <button type="button" onClick={() => onAppend(')')} className={`${btnUtil} w-[76px] text-[20px]`}>
                      )
                    </button>
                    <button type="button" onClick={onClearAll} className={`${btnAc} w-[76px] text-[18px]`}>
                      AC
                    </button>
                    <button type="button" onClick={onEvaluate} className={`${btnEq} w-[84px] text-[24px]`}>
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
