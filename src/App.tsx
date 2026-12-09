import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CircleDashed,
  CornerDownLeft,
  RotateCcw,
  Vibrate,
  VolumeX,
} from 'lucide-react';
import {
  AngleMode,
  deleteLastToken,
  evaluateExpression,
  formatResult,
  toggleSign,
} from './engine/mathEngine';
import { CROWN_KEYS, KEY_ROW_HEIGHT, SCI_START_INDEX } from './engine/crownKeys';
import { HistoryItem, WatchSimulator, WatchView } from './components/WatchSimulator';
import { VelaCodeInspector } from './components/VelaCodeInspector';
import { FormulaTestSuite } from './components/FormulaTestSuite';
import { GithubRpkGuide } from './components/GithubRpkGuide';

type AppPage = 'simulator' | 'code' | 'tests' | 'github';

const STORAGE_HISTORY = 's5calc_history_v1';
const STORAGE_MEMORY = 's5calc_memory_v1';
const STORAGE_SETTINGS = 's5calc_settings_v1';
const MAX_HISTORY = 30;

const QUICK_PRESETS: Array<{ label: string; expr: string; mode?: AngleMode; desc: string }> = [
  { label: '0.1 + 0.2', expr: '0.1+0.2', desc: 'Float точност → 0.3' },
  { label: '3(4+5)+2π', expr: '3(4+5)+2π', desc: 'Имплицитно умножение' },
  { label: 'sin(30)+cos(60)', expr: 'sin(30)+cos(60)', mode: 'DEG', desc: 'Тригонометрия DEG → 1' },
  { label: '2^3^2', expr: '2^3^2', desc: 'Дясна асоциативност → 512' },
  { label: '5! + √(144)', expr: '5!+√(144)', desc: 'Факториел и корен → 132' },
  { label: 'h×c÷(500E-9)', expr: 'h×c÷(500E-9)', desc: 'Енергия на фотон 500 nm' },
  { label: 'tan(90)', expr: 'tan(90)', mode: 'DEG', desc: 'Тест асимптота (грешка)' },
  { label: 'asin(1.5)', expr: 'asin(1.5)', desc: 'Тест област [-1, 1]' },
];

export default function App() {
  const [page, setPage] = useState<AppPage>('simulator');
  const [activeView, setActiveView] = useState<WatchView>('calc');
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [scrollDebug, setScrollDebug] = useState<string>('Y:0');
  const [programmaticScrollSignal, setProgrammaticScrollSignal] = useState<number>(0);
  const [expression, setExpression] = useState<string>('');
  const [displayPreview, setDisplayPreview] = useState<string>('');
  const [errorText, setErrorText] = useState<string>('');
  const [isResultFinal, setIsResultFinal] = useState<boolean>(false);

  const [angleMode, setAngleMode] = useState<AngleMode>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.angleMode === 'RAD' || parsed.angleMode === 'DEG') {
          return parsed.angleMode;
        }
      }
    } catch {}
    return 'DEG';
  });

  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.hapticsEnabled === 'boolean') {
          return parsed.hapticsEnabled;
        }
      }
    } catch {}
    return true;
  });

  const [memoryValue, setMemoryValue] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_MEMORY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.value === 'number') return parsed.value;
      }
    } catch {}
    return 0;
  });

  const [hasMemory, setHasMemory] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_MEMORY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Boolean(parsed.hasMemory);
      }
    } catch {}
    return false;
  });

  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.slice(0, MAX_HISTORY);
      }
    } catch {}
    return [];
  });

  const [showSafeZone, setShowSafeZone] = useState<boolean>(false);
  const [scale, setScale] = useState<number>(1);
  const [hapticPulseKey, setHapticPulseKey] = useState<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY, JSON.stringify(history.slice(0, MAX_HISTORY)));
    } catch {}
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_MEMORY,
        JSON.stringify({ value: memoryValue, hasMemory })
      );
    } catch {}
  }, [memoryValue, hasMemory]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_SETTINGS,
        JSON.stringify({ angleMode, hapticsEnabled })
      );
    } catch {}
  }, [angleMode, hapticsEnabled]);

  const triggerHaptic = useCallback(() => {
    if (!hapticsEnabled) return;
    setHapticPulseKey((k) => k + 1);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch {}
    }
  }, [hapticsEnabled]);

  const recomputePreview = useCallback(
    (nextExpr: string, mode: AngleMode = angleMode) => {
      setErrorText('');
      if (!nextExpr) {
        setDisplayPreview('');
        return;
      }
      const res = evaluateExpression(nextExpr, mode);
      setDisplayPreview(res.ok ? res.formatted : '');
    },
    [angleMode]
  );

  const liveEval = useMemo(() => {
    if (!expression.trim()) return null;
    return evaluateExpression(expression, angleMode);
  }, [expression, angleMode]);

  const memoryDisplay = useMemo(() => formatResult(memoryValue), [memoryValue]);
  const selectedKey = CROWN_KEYS[selectedIndex];
  const selectedLabel = selectedKey ? selectedKey.label : '';

  const handleSelectIndexFromScroll = useCallback(
    (nextIdx: number, scrollY: number) => {
      setScrollDebug(`Y:${Math.round(scrollY)}`);
      setSelectedIndex((prev) => {
        if (prev !== nextIdx) {
          triggerHaptic();
        }
        return nextIdx;
      });
    },
    [triggerHaptic]
  );

  const handleJumpToIndex = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(CROWN_KEYS.length - 1, targetIdx));
      setSelectedIndex(clamped);
      setScrollDebug(`Y:${clamped * KEY_ROW_HEIGHT}`);
      setProgrammaticScrollSignal((s) => s + 1);
      triggerHaptic();
    },
    [triggerHaptic]
  );

  const handleCrownStep = useCallback(
    (delta: number) => {
      if (delta === 0) return;
      if (activeView !== 'calc') {
        setActiveView('calc');
      }
      const step = delta > 0 ? 1 : -1;
      setSelectedIndex((prev) => {
        const next = Math.max(0, Math.min(CROWN_KEYS.length - 1, prev + step));
        setScrollDebug(`Y:${next * KEY_ROW_HEIGHT}`);
        return next;
      });
      setProgrammaticScrollSignal((s) => s + 1);
      triggerHaptic();
    },
    [activeView, triggerHaptic]
  );

  const handleToggleAngleMode = useCallback(() => {
    triggerHaptic();
    setAngleMode((prev) => {
      const next: AngleMode = prev === 'DEG' ? 'RAD' : 'DEG';
      recomputePreview(expression, next);
      return next;
    });
  }, [expression, recomputePreview, triggerHaptic]);

  const handleToggleHaptics = useCallback(() => {
    setHapticsEnabled((prev) => {
      const next = !prev;
      if (next) setHapticPulseKey((k) => k + 1);
      return next;
    });
  }, []);

  const handleDigit = useCallback(
    (d: string) => {
      triggerHaptic();
      const next = isResultFinal ? d : expression + d;
      setIsResultFinal(false);
      setExpression(next);
      recomputePreview(next);
    },
    [expression, isResultFinal, recomputePreview, triggerHaptic]
  );

  const handleDecimal = useCallback(() => {
    triggerHaptic();
    if (isResultFinal) {
      setIsResultFinal(false);
      setExpression('0.');
      recomputePreview('0.');
      return;
    }
    const match = expression.match(/(\d*\.?\d*)$/);
    const currentNum = match ? match[0] : '';
    if (currentNum.includes('.')) return;
    const next = currentNum ? expression + '.' : expression + '0.';
    setExpression(next);
    recomputePreview(next);
  }, [expression, isResultFinal, recomputePreview, triggerHaptic]);

  const handleOperator = useCallback(
    (op: string) => {
      triggerHaptic();
      setErrorText('');
      if (isResultFinal) setIsResultFinal(false);
      if (!expression) {
        if (op === '-') {
          setExpression('-');
        }
        return;
      }
      const last = expression[expression.length - 1];
      let next = expression;
      if (last === 'E' && (op === '+' || op === '-')) {
        next = expression + op;
      } else if (/[+\-×÷^]/.test(last)) {
        if (op === '-' && (last === '×' || last === '÷' || last === '^')) {
          next = expression + '-';
        } else {
          next = expression.slice(0, -1) + op;
        }
      } else {
        next = expression + op;
      }
      setExpression(next);
      recomputePreview(next);
    },
    [expression, isResultFinal, recomputePreview, triggerHaptic]
  );

  const handleAppend = useCallback(
    (token: string) => {
      triggerHaptic();
      if (isResultFinal) setIsResultFinal(false);
      const next = expression + token;
      setExpression(next);
      recomputePreview(next);
    },
    [expression, isResultFinal, recomputePreview, triggerHaptic]
  );

  const handleFunction = useCallback(
    (fnToken: string) => {
      triggerHaptic();
      const next = isResultFinal
        ? `${fnToken}${expression})`
        : `${expression}${fnToken}`;
      setIsResultFinal(false);
      setExpression(next);
      recomputePreview(next);
    },
    [expression, isResultFinal, recomputePreview, triggerHaptic]
  );

  const handleInsertConstant = useCallback(
    (symbol: string) => {
      triggerHaptic();
      const next = isResultFinal ? symbol : expression + symbol;
      setIsResultFinal(false);
      setExpression(next);
      recomputePreview(next);
    },
    [expression, isResultFinal, recomputePreview, triggerHaptic]
  );

  const handlePickConstant = useCallback(
    (symbol: string) => {
      handleInsertConstant(symbol);
      setActiveView('calc');
    },
    [handleInsertConstant]
  );

  const handleInsertEE = useCallback(() => {
    triggerHaptic();
    if (isResultFinal) setIsResultFinal(false);
    const next = !expression || !/\d$/.test(expression) ? expression + '1E' : expression + 'E';
    setExpression(next);
  }, [expression, isResultFinal, triggerHaptic]);

  const handleSquare = useCallback(() => {
    triggerHaptic();
    if (!expression) return;
    setIsResultFinal(false);
    const next = expression + '^2';
    setExpression(next);
    recomputePreview(next);
  }, [expression, recomputePreview, triggerHaptic]);

  const handleReciprocal = useCallback(() => {
    triggerHaptic();
    setIsResultFinal(false);
    const next = !expression ? '1÷(' : `1÷(${expression})`;
    setExpression(next);
    recomputePreview(next);
  }, [expression, recomputePreview, triggerHaptic]);

  const handleToggleSign = useCallback(() => {
    triggerHaptic();
    setIsResultFinal(false);
    const next = toggleSign(expression);
    setExpression(next);
    recomputePreview(next);
  }, [expression, recomputePreview, triggerHaptic]);

  const handleBackspace = useCallback(() => {
    triggerHaptic();
    setIsResultFinal(false);
    setErrorText('');
    const next = deleteLastToken(expression);
    setExpression(next);
    recomputePreview(next);
  }, [expression, recomputePreview, triggerHaptic]);

  const handleClearAll = useCallback(() => {
    triggerHaptic();
    setExpression('');
    setDisplayPreview('');
    setErrorText('');
    setIsResultFinal(false);
  }, [triggerHaptic]);

  const handleEvaluate = useCallback(() => {
    triggerHaptic();
    if (!expression) return;
    const res = evaluateExpression(expression, angleMode);
    if (!res.ok) {
      setErrorText(res.error || 'Грешка');
      setIsResultFinal(false);
      return;
    }
    const entry: HistoryItem = {
      expr: expression,
      result: res.formatted,
      ts: Date.now(),
    };
    setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY));
    setExpression(res.formatted);
    setDisplayPreview(res.formatted);
    setErrorText('');
    setIsResultFinal(true);
  }, [angleMode, expression, triggerHaptic]);

  const executeKeyAt = useCallback(
    (index: number) => {
      const item = CROWN_KEYS[index];
      if (!item) return;

      switch (item.action) {
        case 'digit':
          if (item.arg) handleDigit(item.arg);
          break;
        case 'decimal':
          handleDecimal();
          break;
        case 'op':
          if (item.arg) handleOperator(item.arg);
          break;
        case 'append':
          if (item.arg) handleAppend(item.arg);
          break;
        case 'fn':
          if (item.arg) handleFunction(item.arg);
          break;
        case 'const':
          if (item.arg) handleInsertConstant(item.arg);
          break;
        case 'ee':
          handleInsertEE();
          break;
        case 'square':
          handleSquare();
          break;
        case 'reciprocal':
          handleReciprocal();
          break;
        case 'sign':
          handleToggleSign();
          break;
        case 'backspace':
          handleBackspace();
          break;
        case 'clear':
          handleClearAll();
          break;
        case 'eval':
          handleEvaluate();
          break;
      }
    },
    [
      handleAppend,
      handleBackspace,
      handleClearAll,
      handleDecimal,
      handleDigit,
      handleEvaluate,
      handleFunction,
      handleInsertConstant,
      handleInsertEE,
      handleOperator,
      handleReciprocal,
      handleSquare,
      handleToggleSign,
    ]
  );

  const handlePressKey = useCallback(
    (index: number) => {
      setSelectedIndex(index);
      executeKeyAt(index);
    },
    [executeKeyAt]
  );

  const handleConfirmSelected = useCallback(() => {
    executeKeyAt(selectedIndex);
  }, [executeKeyAt, selectedIndex]);

  const getCurrentNumeric = useCallback((): number | null => {
    if (!expression) return 0;
    const res = evaluateExpression(expression, angleMode);
    return res.ok && typeof res.value === 'number' ? res.value : null;
  }, [angleMode, expression]);

  const handleMemoryClear = useCallback(() => {
    triggerHaptic();
    setMemoryValue(0);
    setHasMemory(false);
  }, [triggerHaptic]);

  const handleMemoryRecall = useCallback(() => {
    triggerHaptic();
    if (!hasMemory) return;
    const valStr = formatResult(memoryValue);
    const next = isResultFinal || !expression ? valStr : expression + valStr;
    setIsResultFinal(false);
    setExpression(next);
    recomputePreview(next);
    setActiveView('calc');
  }, [expression, hasMemory, isResultFinal, memoryValue, recomputePreview, triggerHaptic]);

  const handleMemoryAdd = useCallback(() => {
    triggerHaptic();
    const val = getCurrentNumeric();
    if (val === null) return;
    setMemoryValue((prev) => prev + val);
    setHasMemory(true);
  }, [getCurrentNumeric, triggerHaptic]);

  const handleMemorySub = useCallback(() => {
    triggerHaptic();
    const val = getCurrentNumeric();
    if (val === null) return;
    setMemoryValue((prev) => prev - val);
    setHasMemory(true);
  }, [getCurrentNumeric, triggerHaptic]);

  const handleUseHistoryResult = useCallback(
    (resStr: string) => {
      triggerHaptic();
      const next = isResultFinal || !expression ? resStr : expression + resStr;
      setIsResultFinal(false);
      setExpression(next);
      recomputePreview(next);
      setActiveView('calc');
    },
    [expression, isResultFinal, recomputePreview, triggerHaptic]
  );

  const handleUseHistoryExpr = useCallback(
    (exprStr: string) => {
      triggerHaptic();
      setIsResultFinal(false);
      setExpression(exprStr);
      recomputePreview(exprStr);
      setActiveView('calc');
    },
    [recomputePreview, triggerHaptic]
  );

  const handleClearHistory = useCallback(() => {
    triggerHaptic();
    setHistory([]);
  }, [triggerHaptic]);

  const handleLoadAndEvaluatePreset = useCallback(
    (expr: string, mode?: AngleMode) => {
      const targetMode = mode ?? angleMode;
      if (mode && mode !== angleMode) {
        setAngleMode(mode);
      }
      setPage('simulator');
      setActiveView('calc');
      setExpression(expr);
      setIsResultFinal(false);
      const res = evaluateExpression(expr, targetMode);
      if (res.ok) {
        setDisplayPreview(res.formatted);
        setErrorText('');
      } else {
        setDisplayPreview('');
        setErrorText(res.error || 'Грешка');
      }
      triggerHaptic();
    },
    [angleMode, triggerHaptic]
  );

  // Keyboard support + Arrow keys to test vertical scroll crown navigation
  useEffect(() => {
    if (page !== 'simulator') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleCrownStep(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        handleCrownStep(-1);
      } else if (e.key === ' ') {
        e.preventDefault();
        handleConfirmSelected();
      } else if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        handleDecimal();
      } else if (e.key === '+') {
        e.preventDefault();
        handleOperator('+');
      } else if (e.key === '-') {
        e.preventDefault();
        handleOperator('-');
      } else if (e.key === '*') {
        e.preventDefault();
        handleOperator('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleOperator('÷');
      } else if (e.key === '^') {
        e.preventDefault();
        handleOperator('^');
      } else if (e.key === '(' || e.key === ')' || e.key === '%' || e.key === '!') {
        e.preventDefault();
        handleAppend(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClearAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    page,
    handleAppend,
    handleBackspace,
    handleClearAll,
    handleConfirmSelected,
    handleCrownStep,
    handleDecimal,
    handleDigit,
    handleEvaluate,
    handleOperator,
  ]);

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="w-full border-b border-[#1E2533] bg-[#0B0E15]/95 sticky top-0 z-40">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setPage('simulator')}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            S5 SciCalc
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium overflow-x-auto">
            {(
              [
                { id: 'simulator', label: 'Симулатор' },
                { id: 'code', label: 'Vela Код' },
                { id: 'tests', label: 'Тест формули' },
                { id: 'github', label: 'GitHub .rpk' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPage(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors border-b-2 ${
                  page === item.id
                    ? 'text-white border-amber-400'
                    : 'text-slate-400 border-transparent hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleClearAll}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Изчисти</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full">
        {page === 'simulator' && (
          <div className="max-w-[1440px] mx-auto px-6 py-8">
            <div className="grid grid-cols-1 xl:grid-cols-[1fr_410px] gap-8 items-start">
              {/* FOCAL STAGE: 466x466 Xiaomi Watch S5 AMOLED Simulator */}
              <section className="flex flex-col items-center justify-center bg-[#0D1018] border border-[#1E2533] rounded-2xl py-8 px-4 min-h-[640px]">
                <div className="w-full max-w-[600px] flex flex-wrap items-center justify-between gap-2 mb-6 px-2">
                  <div>
                    <h1 className="text-xl font-semibold text-white tracking-tight">
                      Xiaomi Watch S5 · Симулатор
                    </h1>
                    <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                      466 × 466 px AMOLED · Native &lt;scroll&gt; Crown · com.custom.s5calc
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSafeZone((s) => !s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                        showSafeZone
                          ? 'bg-sky-500/15 border-sky-400/60 text-sky-300'
                          : 'bg-[#141925] border-[#252E40] text-slate-300 hover:text-white'
                      }`}
                    >
                      <CircleDashed className="w-3.5 h-3.5" />
                      <span>Безел зона</span>
                    </button>

                    <div className="flex items-center bg-[#141925] border border-[#252E40] rounded-lg p-0.5">
                      <button
                        type="button"
                        onClick={() => setScale(1)}
                        className={`px-2.5 py-1 rounded-md text-xs font-mono cursor-pointer transition-colors ${
                          scale === 1
                            ? 'bg-[#232C3F] text-white font-semibold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        100%
                      </button>
                      <button
                        type="button"
                        onClick={() => setScale(0.82)}
                        className={`px-2.5 py-1 rounded-md text-xs font-mono cursor-pointer transition-colors ${
                          scale !== 1
                            ? 'bg-[#232C3F] text-white font-semibold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        82%
                      </button>
                    </div>
                  </div>
                </div>

                <WatchSimulator
                  activeView={activeView}
                  selectedIndex={selectedIndex}
                  scrollDebug={scrollDebug}
                  onSetView={setActiveView}
                  onSelectIndexFromScroll={handleSelectIndexFromScroll}
                  onCrownStep={handleCrownStep}
                  onJumpToIndex={handleJumpToIndex}
                  onConfirmSelected={handleConfirmSelected}
                  onPressKey={handlePressKey}
                  expression={expression}
                  displayPreview={displayPreview}
                  errorText={errorText}
                  isResultFinal={isResultFinal}
                  angleMode={angleMode}
                  hapticsEnabled={hapticsEnabled}
                  hasMemory={hasMemory}
                  memoryDisplay={memoryDisplay}
                  history={history}
                  showSafeZone={showSafeZone}
                  scale={scale}
                  hapticPulseKey={hapticPulseKey}
                  programmaticScrollSignal={programmaticScrollSignal}
                  onPickConstant={handlePickConstant}
                  onToggleAngleMode={handleToggleAngleMode}
                  onToggleHaptics={handleToggleHaptics}
                  onMemoryClear={handleMemoryClear}
                  onMemoryRecall={handleMemoryRecall}
                  onMemoryAdd={handleMemoryAdd}
                  onMemorySub={handleMemorySub}
                  onUseHistoryResult={handleUseHistoryResult}
                  onUseHistoryExpr={handleUseHistoryExpr}
                  onClearHistory={handleClearHistory}
                  lastEval={liveEval}
                />

                <p className="text-xs text-slate-400 mt-7 text-center max-w-lg">
                  Скролвайте списъка (или с короната / стрелките ↑↓), за да местите активния бутон през 39-те клавиша (0–9, оператори, log, ln, sin, cos, √). Кликнете горния 150px дисплей или Space, за да въведете избрания бутон.
                </p>
              </section>

              {/* RIGHT ENGINEERING INSPECTOR PANEL */}
              <aside className="flex flex-col gap-5">
                {/* Digital Crown Scroll Controls */}
                <div className="bg-[#11151E] border border-[#1E2533] rounded-xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-semibold text-white">
                      Native &lt;scroll&gt; Корона
                    </h2>
                    <span className="font-mono text-xs tabular-nums text-sky-400">
                      #{selectedIndex + 1} / {CROWN_KEYS.length} · {selectedLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleCrownStep(-1)}
                      className="px-3 py-2 rounded-lg bg-[#171C28] hover:bg-[#1E2535] border border-[#263044] text-xs font-medium text-slate-200 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <ChevronUp className="w-3.5 h-3.5 text-sky-400" />
                      <span>Завърти ↑</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCrownStep(1)}
                      className="px-3 py-2 rounded-lg bg-[#171C28] hover:bg-[#1E2535] border border-[#263044] text-xs font-medium text-slate-200 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <ChevronDown className="w-3.5 h-3.5 text-sky-400" />
                      <span>Завърти ↓</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmSelected}
                      className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <CornerDownLeft className="w-3.5 h-3.5" />
                      <span>Въведи ({selectedLabel})</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('calc');
                        handleJumpToIndex(0);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#141925] hover:bg-[#1C2334] border border-[#232D40] text-xs font-mono text-slate-300 cursor-pointer"
                    >
                      Скочи до 0–9
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('calc');
                        handleJumpToIndex(SCI_START_INDEX);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#112433] hover:bg-[#183347] border border-[#214561] text-xs font-mono text-sky-300 cursor-pointer"
                    >
                      Скочи до Sci/log
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-[#1E2533]">
                    <button
                      type="button"
                      onClick={handleToggleAngleMode}
                      className="px-3.5 py-2 rounded-lg bg-[#171C28] hover:bg-[#1E2535] border border-[#263044] text-left cursor-pointer transition-colors"
                    >
                      <div className="text-xs text-slate-400">Ъглова мярка</div>
                      <div className="font-mono text-sm font-semibold text-sky-400 mt-0.5">
                        {angleMode === 'DEG' ? 'DEG (Градуси)' : 'RAD (Радиани)'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleHaptics}
                      className="px-3.5 py-2 rounded-lg bg-[#171C28] hover:bg-[#1E2535] border border-[#263044] text-left cursor-pointer transition-colors"
                    >
                      <div className="text-xs text-slate-400 flex items-center justify-between">
                        <span>@system.vibrator</span>
                        {hapticsEnabled ? (
                          <Vibrate className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                        )}
                      </div>
                      <div
                        className={`font-mono text-sm font-semibold mt-0.5 ${
                          hapticsEnabled ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {hapticsEnabled ? 'Включена' : 'Изключена'}
                      </div>
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
                    <span>Памет (M): {hasMemory ? memoryDisplay : 'Празна'}</span>
                    <span>История: {history.length} / 30</span>
                  </div>
                </div>

                {/* Live Shunting-Yard / RPN Inspector */}
                <div className="bg-[#11151E] border border-[#1E2533] rounded-xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-semibold text-white">
                      Shunting-Yard & RPN стек
                    </h2>
                    <span className="text-xs font-mono text-slate-400">Без eval()</span>
                  </div>

                  {!expression ? (
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Въведете израз на часовника, за да видите разбиването на токени (включително имплицитно умножение) и RPN опашката в реално време.
                    </p>
                  ) : liveEval && liveEval.ok ? (
                    <div className="space-y-3 text-xs font-mono">
                      <div>
                        <div className="text-slate-400 mb-1">Токени (Infix + имплицитно ×):</div>
                        <div className="p-2.5 rounded-lg bg-[#0B0E15] border border-[#1E2533] text-slate-200 break-all leading-relaxed">
                          {liveEval.tokens?.map((t) => t.value).join('  ')}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400 mb-1">RPN запис (Postfix):</div>
                        <div className="p-2.5 rounded-lg bg-[#0B0E15] border border-[#1E2533] text-sky-300 break-all leading-relaxed">
                          {liveEval.rpn?.map((t) => t.value).join('  ')}
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-slate-400">Форматиран резултат:</span>
                        <span className="text-amber-400 font-semibold tabular-nums">
                          {liveEval.formatted}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-800/40 text-xs font-mono text-rose-300">
                      {liveEval?.error || 'Изчаква се завършване на израза...'}
                    </div>
                  )}
                </div>

                {/* Quick Test Presets */}
                <div className="bg-[#11151E] border border-[#1E2533] rounded-xl p-5">
                  <h2 className="text-sm font-semibold text-white mb-1">
                    Бързи тестови формули
                  </h2>
                  <p className="text-xs text-slate-400 mb-3.5">
                    Кликнете върху формула, за да я заредите и проверите на часовника.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {QUICK_PRESETS.map((p) => (
                      <button
                        key={p.expr}
                        type="button"
                        onClick={() => handleLoadAndEvaluatePreset(p.expr, p.mode)}
                        className="p-2.5 rounded-lg bg-[#161B26] hover:bg-[#1E2636] border border-[#242D40] text-left cursor-pointer transition-colors"
                      >
                        <div className="font-mono text-xs font-semibold text-white truncate">
                          {p.label}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                          {p.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}

        {page === 'code' && <VelaCodeInspector />}

        {page === 'tests' && (
          <FormulaTestSuite
            onLoadFormula={(expr, mode) => handleLoadAndEvaluatePreset(expr, mode)}
          />
        )}

        {page === 'github' && <GithubRpkGuide />}
      </main>
    </div>
  );
}
