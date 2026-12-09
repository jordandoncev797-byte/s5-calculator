export type CrownKeyAction =
  | 'clear'
  | 'backspace'
  | 'append'
  | 'op'
  | 'digit'
  | 'sign'
  | 'decimal'
  | 'eval'
  | 'fn'
  | 'square'
  | 'reciprocal'
  | 'const'
  | 'ee';

export type CrownKeyKind = 'num' | 'op' | 'eq' | 'ac' | 'util' | 'sci' | 'const';

export interface CrownKeyItem {
  index: number;
  id: string;
  label: string;
  hint: string;
  kind: CrownKeyKind;
  section: 'basic' | 'sci';
  action: CrownKeyAction;
  arg?: string;
}

export const KEY_ROW_HEIGHT = 64;
export const SCI_START_INDEX = 20;

export const CROWN_KEYS: CrownKeyItem[] = [
  // Digits 0-9 & Basic Operators (0..19)
  { index: 0, id: '0', label: '0', hint: 'Цифра', kind: 'num', section: 'basic', action: 'digit', arg: '0' },
  { index: 1, id: '1', label: '1', hint: 'Цифра', kind: 'num', section: 'basic', action: 'digit', arg: '1' },
  { index: 2, id: '2', label: '2', hint: 'Цифра', kind: 'num', section: 'basic', action: 'digit', arg: '2' },
  { index: 3, id: '3', label: '3', hint: 'Цифра', kind: 'num', section: 'basic', action: 'digit', arg: '3' },
  { index: 4, id: '4', label: '4', hint: 'Цифра', kind: 'num', section: 'basic', action: 'digit', arg: '4' },
  { index: 5, id: '5', label: '5', hint: 'Цифра', kind: 'num', section: 'basic', action: 'digit', arg: '5' },
  { index: 6, id: '6', label: '6', hint: 'Цифра', kind: 'num', section: 'basic', action: 'digit', arg: '6' },
  { index: 7, id: '7', label: '7', hint: 'Цифра', kind: 'num', section: 'basic', action: 'digit', arg: '7' },
  { index: 8, id: '8', label: '8', hint: 'Цифра', kind: 'num', section: 'basic', action: 'digit', arg: '8' },
  { index: 9, id: '9', label: '9', hint: 'Цифра', kind: 'num', section: 'basic', action: 'digit', arg: '9' },
  { index: 10, id: 'dot', label: '.', hint: 'Десетична', kind: 'num', section: 'basic', action: 'decimal' },
  { index: 11, id: 'add', label: '+', hint: 'Събиране', kind: 'op', section: 'basic', action: 'op', arg: '+' },
  { index: 12, id: 'sub', label: '-', hint: 'Изваждане', kind: 'op', section: 'basic', action: 'op', arg: '-' },
  { index: 13, id: 'mul', label: '×', hint: 'Умножение', kind: 'op', section: 'basic', action: 'op', arg: '×' },
  { index: 14, id: 'div', label: '÷', hint: 'Деление', kind: 'op', section: 'basic', action: 'op', arg: '÷' },
  { index: 15, id: 'eq', label: '=', hint: 'Изчисли', kind: 'eq', section: 'basic', action: 'eval' },
  { index: 16, id: 'del', label: 'DEL', hint: 'Изтрий ⌫', kind: 'util', section: 'basic', action: 'backspace' },
  { index: 17, id: 'c', label: 'C', hint: 'Изчисти AC', kind: 'ac', section: 'basic', action: 'clear' },
  { index: 18, id: 'pct', label: '%', hint: 'Процент', kind: 'util', section: 'basic', action: 'append', arg: '%' },
  { index: 19, id: 'sign', label: '±', hint: 'Знак +/−', kind: 'util', section: 'basic', action: 'sign' },
  // Scientific Functions & Constants (20..38)
  { index: 20, id: 'log', label: 'log', hint: 'log₁₀(x)', kind: 'sci', section: 'sci', action: 'fn', arg: 'log(' },
  { index: 21, id: 'ln', label: 'ln', hint: 'ln(x)', kind: 'sci', section: 'sci', action: 'fn', arg: 'ln(' },
  { index: 22, id: 'sin', label: 'sin', hint: 'Синус', kind: 'sci', section: 'sci', action: 'fn', arg: 'sin(' },
  { index: 23, id: 'cos', label: 'cos', hint: 'Косинус', kind: 'sci', section: 'sci', action: 'fn', arg: 'cos(' },
  { index: 24, id: 'tan', label: 'tan', hint: 'Тангенс', kind: 'sci', section: 'sci', action: 'fn', arg: 'tan(' },
  { index: 25, id: 'sqrt', label: '√', hint: 'Корен √(x)', kind: 'sci', section: 'sci', action: 'fn', arg: '√(' },
  { index: 26, id: 'pow', label: '^', hint: 'Степен xʸ', kind: 'sci', section: 'sci', action: 'op', arg: '^' },
  { index: 27, id: 'lparen', label: '(', hint: 'Отв. скоба', kind: 'util', section: 'sci', action: 'append', arg: '(' },
  { index: 28, id: 'rparen', label: ')', hint: 'Затв. скоба', kind: 'util', section: 'sci', action: 'append', arg: ')' },
  { index: 29, id: 'sq', label: 'x²', hint: 'Квадрат', kind: 'sci', section: 'sci', action: 'square' },
  { index: 30, id: 'inv', label: '1/x', hint: 'Реципрочно', kind: 'sci', section: 'sci', action: 'reciprocal' },
  { index: 31, id: 'fact', label: 'n!', hint: 'Факториел', kind: 'sci', section: 'sci', action: 'append', arg: '!' },
  { index: 32, id: 'abs', label: '|x|', hint: 'Модул abs', kind: 'sci', section: 'sci', action: 'fn', arg: 'abs(' },
  { index: 33, id: 'asin', label: 'asin', hint: 'arcsin(x)', kind: 'sci', section: 'sci', action: 'fn', arg: 'asin(' },
  { index: 34, id: 'acos', label: 'acos', hint: 'arccos(x)', kind: 'sci', section: 'sci', action: 'fn', arg: 'acos(' },
  { index: 35, id: 'atan', label: 'atan', hint: 'arctan(x)', kind: 'sci', section: 'sci', action: 'fn', arg: 'atan(' },
  { index: 36, id: 'pi', label: 'π', hint: '3.14159265', kind: 'const', section: 'sci', action: 'const', arg: 'π' },
  { index: 37, id: 'e', label: 'e', hint: '2.71828183', kind: 'const', section: 'sci', action: 'const', arg: 'e' },
  { index: 38, id: 'ee', label: 'EE', hint: '×10ⁿ запис', kind: 'sci', section: 'sci', action: 'ee' },
];
