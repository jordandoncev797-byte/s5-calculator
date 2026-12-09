export type CrownKeyAction =
  | 'clear'
  | 'backspace'
  | 'smartParen'
  | 'append'
  | 'op'
  | 'digit'
  | 'sign'
  | 'decimal'
  | 'eval'
  | 'fn'
  | 'angle'
  | 'square'
  | 'reciprocal'
  | 'const'
  | 'ee';

export interface CrownKeyItem {
  index: number;
  id: string;
  label: string;
  tab: 'basic' | 'sci';
  row: number;
  action: CrownKeyAction;
  arg?: string;
}

export const CROWN_KEYS: CrownKeyItem[] = [
  // Basic keypad (0..20)
  { index: 0, id: 'ac', label: 'AC', tab: 'basic', row: 0, action: 'clear' },
  { index: 1, id: 'bksp', label: '⌫', tab: 'basic', row: 0, action: 'backspace' },
  { index: 2, id: 'paren', label: '( )', tab: 'basic', row: 0, action: 'smartParen' },
  { index: 3, id: 'pct', label: '%', tab: 'basic', row: 0, action: 'append', arg: '%' },
  { index: 4, id: 'div', label: '÷', tab: 'basic', row: 0, action: 'op', arg: '÷' },
  { index: 5, id: '7', label: '7', tab: 'basic', row: 1, action: 'digit', arg: '7' },
  { index: 6, id: '8', label: '8', tab: 'basic', row: 1, action: 'digit', arg: '8' },
  { index: 7, id: '9', label: '9', tab: 'basic', row: 1, action: 'digit', arg: '9' },
  { index: 8, id: 'mul', label: '×', tab: 'basic', row: 1, action: 'op', arg: '×' },
  { index: 9, id: '4', label: '4', tab: 'basic', row: 2, action: 'digit', arg: '4' },
  { index: 10, id: '5', label: '5', tab: 'basic', row: 2, action: 'digit', arg: '5' },
  { index: 11, id: '6', label: '6', tab: 'basic', row: 2, action: 'digit', arg: '6' },
  { index: 12, id: 'sub', label: '-', tab: 'basic', row: 2, action: 'op', arg: '-' },
  { index: 13, id: '1', label: '1', tab: 'basic', row: 3, action: 'digit', arg: '1' },
  { index: 14, id: '2', label: '2', tab: 'basic', row: 3, action: 'digit', arg: '2' },
  { index: 15, id: '3', label: '3', tab: 'basic', row: 3, action: 'digit', arg: '3' },
  { index: 16, id: 'add', label: '+', tab: 'basic', row: 3, action: 'op', arg: '+' },
  { index: 17, id: 'sign', label: '±', tab: 'basic', row: 4, action: 'sign' },
  { index: 18, id: '0', label: '0', tab: 'basic', row: 4, action: 'digit', arg: '0' },
  { index: 19, id: 'dot', label: '.', tab: 'basic', row: 4, action: 'decimal' },
  { index: 20, id: 'eq', label: '=', tab: 'basic', row: 4, action: 'eval' },
  // Scientific keypad (21..43)
  { index: 21, id: 'sin', label: 'sin', tab: 'sci', row: 0, action: 'fn', arg: 'sin(' },
  { index: 22, id: 'cos', label: 'cos', tab: 'sci', row: 0, action: 'fn', arg: 'cos(' },
  { index: 23, id: 'tan', label: 'tan', tab: 'sci', row: 0, action: 'fn', arg: 'tan(' },
  { index: 24, id: 'angle', label: 'DEG/RAD', tab: 'sci', row: 0, action: 'angle' },
  { index: 25, id: 'sci_bksp', label: '⌫', tab: 'sci', row: 0, action: 'backspace' },
  { index: 26, id: 'asin', label: 'asin', tab: 'sci', row: 1, action: 'fn', arg: 'asin(' },
  { index: 27, id: 'acos', label: 'acos', tab: 'sci', row: 1, action: 'fn', arg: 'acos(' },
  { index: 28, id: 'atan', label: 'atan', tab: 'sci', row: 1, action: 'fn', arg: 'atan(' },
  { index: 29, id: 'ln', label: 'ln', tab: 'sci', row: 1, action: 'fn', arg: 'ln(' },
  { index: 30, id: 'log', label: 'log', tab: 'sci', row: 1, action: 'fn', arg: 'log(' },
  { index: 31, id: 'pow', label: 'x^y', tab: 'sci', row: 2, action: 'op', arg: '^' },
  { index: 32, id: 'sq', label: 'x²', tab: 'sci', row: 2, action: 'square' },
  { index: 33, id: 'sqrt', label: '√', tab: 'sci', row: 2, action: 'fn', arg: '√(' },
  { index: 34, id: 'inv', label: '1/x', tab: 'sci', row: 2, action: 'reciprocal' },
  { index: 35, id: 'fact', label: 'n!', tab: 'sci', row: 2, action: 'append', arg: '!' },
  { index: 36, id: 'abs', label: '|x|', tab: 'sci', row: 3, action: 'fn', arg: 'abs(' },
  { index: 37, id: 'pi', label: 'π', tab: 'sci', row: 3, action: 'const', arg: 'π' },
  { index: 38, id: 'e', label: 'e', tab: 'sci', row: 3, action: 'const', arg: 'e' },
  { index: 39, id: 'ee', label: 'EE', tab: 'sci', row: 3, action: 'ee' },
  { index: 40, id: 'lparen', label: '(', tab: 'sci', row: 3, action: 'append', arg: '(' },
  { index: 41, id: 'rparen', label: ')', tab: 'sci', row: 4, action: 'append', arg: ')' },
  { index: 42, id: 'sci_ac', label: 'AC', tab: 'sci', row: 4, action: 'clear' },
  { index: 43, id: 'sci_eq', label: '=', tab: 'sci', row: 4, action: 'eval' },
];
