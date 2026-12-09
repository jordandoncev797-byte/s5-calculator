import React, { useMemo } from 'react';
import { CheckCircle2, Play, XCircle } from 'lucide-react';
import { AngleMode, evaluateExpression } from '../engine/mathEngine';

interface TestCase {
  id: string;
  category: string;
  expr: string;
  angleMode: AngleMode;
  expectOk: boolean;
  expectedFormatted?: string;
  note: string;
}

const TEST_CASES: TestCase[] = [
  {
    id: 'fp-1',
    category: 'Точност',
    expr: '0.1+0.2',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '0.3',
    note: 'Премахване на IEEE 754 floating-point артефакт',
  },
  {
    id: 'imp-1',
    category: 'Имплицитно ×',
    expr: '3(4+5)',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '27',
    note: 'Число пред скоба',
  },
  {
    id: 'imp-2',
    category: 'Имплицитно ×',
    expr: '2π',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '6.28318530718',
    note: 'Число пред константа π',
  },
  {
    id: 'imp-3',
    category: 'Имплицитно ×',
    expr: '(2+3)(4+6)',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '50',
    note: 'Две съседни скоби',
  },
  {
    id: 'imp-4',
    category: 'Имплицитно ×',
    expr: '2sin(30)+3cos(60)',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '2.5',
    note: 'Множител пред тригонометрична функция',
  },
  {
    id: 'prec-1',
    category: 'Приоритет',
    expr: '2^3^2',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '512',
    note: 'Дясна асоциативност на степенуване: 2^(3^2)',
  },
  {
    id: 'prec-2',
    category: 'Приоритет',
    expr: '-2^2',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '-4',
    note: 'Унарен минус след степенуване: -(2^2)',
  },
  {
    id: 'prec-3',
    category: 'Приоритет',
    expr: '2^-3',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '0.125',
    note: 'Отрицателен степенен показател',
  },
  {
    id: 'trig-deg',
    category: 'Тригонометрия',
    expr: 'sin(30)+cos(60)',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '1',
    note: 'Точност в градуси (DEG)',
  },
  {
    id: 'trig-rad',
    category: 'Тригонометрия',
    expr: 'sin(π÷2)+cos(0)',
    angleMode: 'RAD',
    expectOk: true,
    expectedFormatted: '2',
    note: 'Точност в радиани (RAD)',
  },
  {
    id: 'inv-trig',
    category: 'Обратни ф-ции',
    expr: 'asin(0.5)+acos(0.5)',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '90',
    note: 'asin(0.5)=30°, acos(0.5)=60°',
  },
  {
    id: 'log-1',
    category: 'Логаритми',
    expr: 'ln(e^3)+log(1000)',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '6',
    note: 'Натурален и десетичен логаритъм',
  },
  {
    id: 'sci-1',
    category: 'Факториел / √',
    expr: '5!+√(144)+abs(-8)',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '140',
    note: 'Комбинация от n!, √ и |x|',
  },
  {
    id: 'phys-1',
    category: 'Физика / EE',
    expr: 'h×c÷(500E-9)',
    angleMode: 'DEG',
    expectOk: true,
    expectedFormatted: '3.97289171E-19',
    note: 'Енергия на фотон при 500 nm (J) с константи h, c и EE',
  },
  {
    id: 'err-div0',
    category: 'Грешки',
    expr: '42÷0',
    angleMode: 'DEG',
    expectOk: false,
    note: 'Деление на нула',
  },
  {
    id: 'err-sqrt',
    category: 'Грешки',
    expr: '√(-9)',
    angleMode: 'DEG',
    expectOk: false,
    note: 'Квадратен корен от отрицателно число',
  },
  {
    id: 'err-asin',
    category: 'Грешки',
    expr: 'asin(1.5)',
    angleMode: 'DEG',
    expectOk: false,
    note: 'Извън дефиниционната област [-1, 1]',
  },
  {
    id: 'err-tan90',
    category: 'Грешки',
    expr: 'tan(90)',
    angleMode: 'DEG',
    expectOk: false,
    note: 'Асимптота на тангенс при 90°',
  },
];

interface FormulaTestSuiteProps {
  onLoadFormula: (expr: string, mode: AngleMode) => void;
}

export const FormulaTestSuite: React.FC<FormulaTestSuiteProps> = ({ onLoadFormula }) => {
  const results = useMemo(() => {
    return TEST_CASES.map((tc) => {
      const actual = evaluateExpression(tc.expr, tc.angleMode);
      const passed = tc.expectOk
        ? actual.ok && actual.formatted === tc.expectedFormatted
        : !actual.ok;
      return { tc, actual, passed };
    });
  }, []);

  const passedCount = results.filter((r) => r.passed).length;

  return (
    <div className="w-full max-w-[1320px] mx-auto px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-white tracking-tight">
            Автоматична проверка на Shunting-Yard + RPN енджина
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Всички тестове се изпълняват в реално време без <span className="font-mono text-slate-300">eval()</span>. Натиснете „Зареди“, за да тествате формулата директно на часовника.
          </p>
        </div>
        <div className="text-sm font-mono tabular-nums text-slate-300">
          Резултат: <span className="text-emerald-400 font-semibold">{passedCount} / {results.length}</span> успешни проверки
        </div>
      </div>

      <div className="bg-[#11151E] border border-[#1E2533] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1E2533] text-xs text-slate-400 bg-[#0E121A]">
                <th className="py-3 px-4 font-medium">Статус</th>
                <th className="py-3 px-4 font-medium">Категория</th>
                <th className="py-3 px-4 font-medium">Израз</th>
                <th className="py-3 px-4 font-medium">Режим</th>
                <th className="py-3 px-4 font-medium">Очаквано</th>
                <th className="py-3 px-4 font-medium">Получено</th>
                <th className="py-3 px-4 font-medium text-right">Действие</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2533]/70 text-sm">
              {results.map(({ tc, actual, passed }) => (
                <tr key={tc.id} className="hover:bg-[#161C29]/60 transition-colors">
                  <td className="py-3 px-4 whitespace-nowrap">
                    {passed ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium text-xs">
                        <CheckCircle2 className="w-4 h-4" />
                        OK
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-rose-400 font-medium text-xs">
                        <XCircle className="w-4 h-4" />
                        Грешка
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{tc.category}</td>
                  <td className="py-3 px-4">
                    <div className="font-mono text-white font-medium">{tc.expr}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{tc.note}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-sky-400 whitespace-nowrap">
                    {tc.angleMode}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                    {tc.expectOk ? tc.expectedFormatted : 'Очаквана грешка'}
                  </td>
                  <td
                    className={`py-3 px-4 font-mono tabular-nums whitespace-nowrap ${
                      actual.ok ? 'text-amber-300' : 'text-rose-400'
                    }`}
                  >
                    {actual.formatted}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onLoadFormula(tc.expr, tc.angleMode)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A2130] hover:bg-amber-500 hover:text-black border border-[#2B364D] hover:border-amber-500 text-xs font-medium text-slate-200 cursor-pointer transition-colors"
                    >
                      <Play className="w-3 h-3" />
                      Зареди
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
