import { CONSTANT_VALUE_MAP } from './constants';

export type AngleMode = 'DEG' | 'RAD';

export type TokenType =
  | 'NUMBER'
  | 'CONSTANT'
  | 'FUNCTION'
  | 'OPERATOR'
  | 'POSTFIX'
  | 'LPAREN'
  | 'RPAREN';

export interface Token {
  type: TokenType;
  value: string;
  numValue?: number;
}

export interface EvalResult {
  ok: boolean;
  value?: number;
  formatted: string;
  error?: string;
  tokens?: Token[];
  rpn?: Token[];
}

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'ln',
  'log',
  'log10',
  'sqrt',
  'abs',
]);

const PRECEDENCE: Record<string, number> = {
  '+': 2,
  '-': 2,
  '*': 3,
  '/': 3,
  'u-': 4,
  'u+': 4,
  '^': 5,
  '!': 6,
  '%': 6,
};

const RIGHT_ASSOC = new Set(['^', 'u-', 'u+']);

const CONSTANT_NAMES = Object.keys(CONSTANT_VALUE_MAP).sort((a, b) => b.length - a.length);
const FUNCTION_NAMES = Array.from(FUNCTIONS).sort((a, b) => b.length - a.length);

function normalizeInput(expr: string): string {
  return expr
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√/g, 'sqrt');
}

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isAlphaChar(ch: string): boolean {
  return /[a-zA-Z_π₀ₐ]/.test(ch);
}

/**
 * Tokenizes a mathematical expression into structured tokens, handling
 * scientific E-notation, unicode operators, multi-char functions, and
 * physical/mathematical constants without using eval().
 */
export function tokenize(rawInput: string): Token[] {
  const input = normalizeInput(rawInput);
  const rawTokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    // 1. Number literal (supports decimals and scientific E notation like 1.5E-4, 3E8)
    if (isDigit(ch) || (ch === '.' && i + 1 < input.length && isDigit(input[i + 1]))) {
      let start = i;
      let hasDot = false;
      while (i < input.length && (isDigit(input[i]) || (input[i] === '.' && !hasDot))) {
        if (input[i] === '.') hasDot = true;
        i++;
      }

      // Check for scientific notation exponent 'E' (uppercase E from EE button)
      if (i < input.length && input[i] === 'E') {
        let expIdx = i + 1;
        if (expIdx < input.length && (input[expIdx] === '+' || input[expIdx] === '-')) {
          expIdx++;
        }
        if (expIdx < input.length && isDigit(input[expIdx])) {
          i = expIdx;
          while (i < input.length && isDigit(input[i])) {
            i++;
          }
        } else {
          throw new Error('Невалиден експонент (EE)');
        }
      }

      const text = input.slice(start, i);
      const parsed = Number(text);
      if (Number.isNaN(parsed)) {
        throw new Error('Невалидно число');
      }
      rawTokens.push({ type: 'NUMBER', value: text, numValue: parsed });
      continue;
    }

    // 2. Parentheses
    if (ch === '(') {
      rawTokens.push({ type: 'LPAREN', value: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      rawTokens.push({ type: 'RPAREN', value: ')' });
      i++;
      continue;
    }

    // 3. Postfix operators (! and %)
    if (ch === '!' || ch === '%') {
      rawTokens.push({ type: 'POSTFIX', value: ch });
      i++;
      continue;
    }

    // 4. Binary / Unary operators
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      rawTokens.push({ type: 'OPERATOR', value: ch });
      i++;
      continue;
    }

    // 5. Functions (match longest first, ensure not prefix of longer unknown word)
    let matchedFunc: string | null = null;
    for (const fn of FUNCTION_NAMES) {
      if (input.startsWith(fn, i)) {
        matchedFunc = fn;
        break;
      }
    }
    if (matchedFunc) {
      rawTokens.push({ type: 'FUNCTION', value: matchedFunc === 'log10' ? 'log' : matchedFunc });
      i += matchedFunc.length;
      continue;
    }

    // 6. Constants (match longest first)
    let matchedConst: string | null = null;
    for (const name of CONSTANT_NAMES) {
      if (input.startsWith(name, i)) {
        matchedConst = name;
        break;
      }
    }
    if (matchedConst) {
      rawTokens.push({
        type: 'CONSTANT',
        value: matchedConst,
        numValue: CONSTANT_VALUE_MAP[matchedConst],
      });
      i += matchedConst.length;
      continue;
    }

    // Trailing decimal point alone
    if (ch === '.') {
      throw new Error('Невалидна десетична точка');
    }

    if (isAlphaChar(ch)) {
      throw new Error(`Непознат символ: ${ch}`);
    }

    throw new Error(`Синтактична грешка: ${ch}`);
  }

  return insertImplicitMultiplicationAndUnary(rawTokens);
}

/**
 * Resolves unary +/- operators and inserts implicit multiplication (*)
 * for expressions like 2π, 3(4+5), (2+1)(3+4), 2sin(30), 5!2.
 */
function insertImplicitMultiplicationAndUnary(tokens: Token[]): Token[] {
  const result: Token[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const curr = tokens[i];
    const prev = result.length > 0 ? result[result.length - 1] : null;

    if (prev) {
      const prevEndsValue =
        prev.type === 'NUMBER' ||
        prev.type === 'CONSTANT' ||
        prev.type === 'RPAREN' ||
        prev.type === 'POSTFIX';

      const currStartsValue =
        curr.type === 'NUMBER' ||
        curr.type === 'CONSTANT' ||
        curr.type === 'FUNCTION' ||
        curr.type === 'LPAREN';

      if (prevEndsValue && currStartsValue) {
        result.push({ type: 'OPERATOR', value: '*' });
      }
    }

    // Identify unary + / -
    const latest = result.length > 0 ? result[result.length - 1] : null;
    if (
      curr.type === 'OPERATOR' &&
      (curr.value === '-' || curr.value === '+') &&
      (!latest ||
        latest.type === 'OPERATOR' ||
        latest.type === 'LPAREN' ||
        latest.type === 'FUNCTION')
    ) {
      result.push({ type: 'OPERATOR', value: curr.value === '-' ? 'u-' : 'u+' });
    } else {
      result.push(curr);
    }
  }

  return result;
}

/**
 * Converts infix tokens into Reverse Polish Notation (RPN) using Dijkstra's
 * Shunting-Yard algorithm with auto-closing of open trailing parentheses.
 */
export function toRPN(tokens: Token[], autoCloseParens = true): Token[] {
  const output: Token[] = [];
  const opStack: Token[] = [];

  for (const token of tokens) {
    if (token.type === 'NUMBER' || token.type === 'CONSTANT') {
      output.push(token);
      continue;
    }

    if (token.type === 'FUNCTION') {
      opStack.push(token);
      continue;
    }

    if (token.type === 'POSTFIX') {
      output.push(token);
      continue;
    }

    if (token.type === 'OPERATOR') {
      const isUnary = token.value === 'u-' || token.value === 'u+';
      // Unary operators bind to the upcoming operand; never pop preceding binary operators like ^ or *
      if (!isUnary) {
        const prec = PRECEDENCE[token.value];
        const isRight = RIGHT_ASSOC.has(token.value);

        while (opStack.length > 0) {
          const top = opStack[opStack.length - 1];
          if (top.type === 'LPAREN') break;

          if (top.type === 'FUNCTION') {
            output.push(opStack.pop()!);
            continue;
          }

          const topPrec = PRECEDENCE[top.value] ?? 0;
          if ((isRight && prec < topPrec) || (!isRight && prec <= topPrec)) {
            output.push(opStack.pop()!);
          } else {
            break;
          }
        }
      }
      opStack.push(token);
      continue;
    }

    if (token.type === 'LPAREN') {
      opStack.push(token);
      continue;
    }

    if (token.type === 'RPAREN') {
      let foundLeft = false;
      while (opStack.length > 0) {
        const top = opStack.pop()!;
        if (top.type === 'LPAREN') {
          foundLeft = true;
          break;
        }
        output.push(top);
      }
      if (!foundLeft) {
        throw new Error('Несъответстващи скоби');
      }
      if (opStack.length > 0 && opStack[opStack.length - 1].type === 'FUNCTION') {
        output.push(opStack.pop()!);
      }
    }
  }

  while (opStack.length > 0) {
    const top = opStack.pop()!;
    if (top.type === 'LPAREN') {
      if (autoCloseParens) {
        if (opStack.length > 0 && opStack[opStack.length - 1].type === 'FUNCTION') {
          output.push(opStack.pop()!);
        }
        continue;
      }
      throw new Error('Незатворена скоба');
    }
    output.push(top);
  }

  return output;
}

function factorial(n: number): number {
  if (n < 0) {
    throw new Error('Факториел от отриц. число');
  }
  const rounded = Math.round(n);
  if (Math.abs(n - rounded) > 1e-12) {
    throw new Error('n! изисква цяло число');
  }
  if (rounded > 170) {
    throw new Error('Препълване (Overflow)');
  }
  let acc = 1;
  for (let i = 2; i <= rounded; i++) {
    acc *= i;
  }
  return acc;
}

function snapTrigZero(val: number): number {
  return Math.abs(val) < 1e-14 ? 0 : val;
}

function evalFunction(name: string, arg: number, angleMode: AngleMode): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  switch (name) {
    case 'sin':
      return snapTrigZero(Math.sin(angleMode === 'DEG' ? toRad(arg) : arg));
    case 'cos':
      return snapTrigZero(Math.cos(angleMode === 'DEG' ? toRad(arg) : arg));
    case 'tan': {
      if (angleMode === 'DEG') {
        const mod = ((arg % 180) + 180) % 180;
        if (Math.abs(mod - 90) < 1e-10) {
          throw new Error('Недефинирано (tan 90°)');
        }
        return snapTrigZero(Math.tan(toRad(arg)));
      } else {
        const halfPi = Math.PI / 2;
        const k = Math.round((arg - halfPi) / Math.PI);
        if (Math.abs(arg - (halfPi + k * Math.PI)) < 1e-12) {
          throw new Error('Недефинирано (tan π/2)');
        }
        return snapTrigZero(Math.tan(arg));
      }
    }
    case 'asin': {
      if (arg < -1 || arg > 1) {
        throw new Error('Извън областта [-1, 1]');
      }
      const res = Math.asin(arg);
      return angleMode === 'DEG' ? toDeg(res) : res;
    }
    case 'acos': {
      if (arg < -1 || arg > 1) {
        throw new Error('Извън областта [-1, 1]');
      }
      const res = Math.acos(arg);
      return angleMode === 'DEG' ? toDeg(res) : res;
    }
    case 'atan': {
      const res = Math.atan(arg);
      return angleMode === 'DEG' ? toDeg(res) : res;
    }
    case 'ln': {
      if (arg <= 0) {
        throw new Error('ln изисква x > 0');
      }
      return Math.log(arg);
    }
    case 'log': {
      if (arg <= 0) {
        throw new Error('log₁₀ изисква x > 0');
      }
      return Math.log10(arg);
    }
    case 'sqrt': {
      if (arg < 0) {
        throw new Error('Корен от отриц. число');
      }
      return Math.sqrt(arg);
    }
    case 'abs':
      return Math.abs(arg);
    default:
      throw new Error(`Непозната функция: ${name}`);
  }
}

/**
 * Evaluates an RPN token queue safely with domain & overflow checks.
 */
export function evaluateRPN(rpn: Token[], angleMode: AngleMode): number {
  const stack: number[] = [];

  for (const token of rpn) {
    if (token.type === 'NUMBER' || token.type === 'CONSTANT') {
      stack.push(token.numValue!);
      continue;
    }

    if (token.type === 'POSTFIX') {
      if (stack.length < 1) throw new Error('Непълен израз');
      const a = stack.pop()!;
      if (token.value === '!') {
        stack.push(factorial(a));
      } else if (token.value === '%') {
        stack.push(a / 100);
      }
      continue;
    }

    if (token.type === 'FUNCTION') {
      if (stack.length < 1) throw new Error('Липсва аргумент');
      const arg = stack.pop()!;
      const res = evalFunction(token.value, arg, angleMode);
      if (!Number.isFinite(res)) throw new Error('Препълване (Overflow)');
      stack.push(res);
      continue;
    }

    if (token.type === 'OPERATOR') {
      if (token.value === 'u-' || token.value === 'u+') {
        if (stack.length < 1) throw new Error('Непълен израз');
        const a = stack.pop()!;
        stack.push(token.value === 'u-' ? -a : a);
        continue;
      }

      if (stack.length < 2) throw new Error('Непълен израз');
      const b = stack.pop()!;
      const a = stack.pop()!;
      let res = 0;

      switch (token.value) {
        case '+':
          res = a + b;
          break;
        case '-':
          res = a - b;
          break;
        case '*':
          res = a * b;
          break;
        case '/':
          if (b === 0) throw new Error('Деление на нула');
          res = a / b;
          break;
        case '^':
          if (a < 0 && !Number.isInteger(b)) {
            throw new Error('Недефинирана степен');
          }
          if (a === 0 && b < 0) {
            throw new Error('Деление на нула');
          }
          res = Math.pow(a, b);
          break;
        default:
          throw new Error(`Непознат оператор: ${token.value}`);
      }

      if (!Number.isFinite(res)) {
        throw new Error('Препълване (Overflow)');
      }
      stack.push(res);
    }
  }

  if (stack.length !== 1) {
    throw new Error('Невалиден израз');
  }

  const finalValue = stack[0];
  if (!Number.isFinite(finalValue)) {
    throw new Error('Препълване (Overflow)');
  }
  return Object.is(finalValue, -0) ? 0 : finalValue;
}

/**
 * Cleans IEEE 754 floating-point artifacts (e.g., 0.1 + 0.2 => 0.3) and
 * formats very large or very small numbers into clean scientific notation.
 */
export function formatResult(value: number): string {
  if (!Number.isFinite(value)) return 'Грешка';
  if (value === 0) return '0';

  // Clean 12-significant-digit floating-point precision artifacts
  const cleaned = Number(value.toPrecision(12));
  const absVal = Math.abs(cleaned);

  if (absVal >= 1e10 || (absVal > 0 && absVal < 1e-6)) {
    const expStr = cleaned.toExponential(8);
    const [mantissa, exponent] = expStr.split('e');
    const cleanMantissa = mantissa.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
    return `${cleanMantissa}E${exponent}`;
  }

  // Standard decimal format without trailing zeros
  const str = String(cleaned);
  return str;
}

/**
 * Full pipeline: Tokenize -> Shunting-Yard (RPN) -> Evaluate -> Format.
 */
export function evaluateExpression(
  expression: string,
  angleMode: AngleMode = 'DEG'
): EvalResult {
  const trimmed = expression.trim();
  if (!trimmed) {
    return { ok: true, value: 0, formatted: '0', tokens: [], rpn: [] };
  }

  try {
    const tokens = tokenize(trimmed);
    const rpn = toRPN(tokens, true);
    const value = evaluateRPN(rpn, angleMode);
    const formatted = formatResult(value);
    return {
      ok: true,
      value,
      formatted,
      tokens,
      rpn,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Грешка';
    return {
      ok: false,
      formatted: message,
      error: message,
    };
  }
}

/**
 * Smart parenthesis helper: chooses '(' or ')' based on expression context.
 */
export function getSmartParenthesis(expr: string): '(' | ')' {
  let openCount = 0;
  for (let i = 0; i < expr.length; i++) {
    if (expr[i] === '(') openCount++;
    else if (expr[i] === ')') openCount--;
  }
  if (openCount <= 0) return '(';
  const last = expr[expr.length - 1];
  if (!last) return '(';
  if (/[0-9)πe!%c₀ₐBhGR]/.test(last)) {
    return ')';
  }
  return '(';
}

/**
 * Smart backspace: removes entire function token like 'sin(' or multi-char constant like 'g₀' / 'Nₐ' / 'kB'.
 */
export function deleteLastToken(expr: string): string {
  if (!expr) return '';
  const funcPrefixes = [
    'asin(',
    'acos(',
    'atan(',
    'sqrt(',
    'sin(',
    'cos(',
    'tan(',
    'log(',
    'abs(',
    'ln(',
    '√(',
  ];
  for (const prefix of funcPrefixes) {
    if (expr.endsWith(prefix)) {
      return expr.slice(0, -prefix.length);
    }
  }
  const multiCharConsts = ['g₀', 'Nₐ', 'kB'];
  for (const mc of multiCharConsts) {
    if (expr.endsWith(mc)) {
      return expr.slice(0, -mc.length);
    }
  }
  return expr.slice(0, -1);
}

/**
 * Toggles sign (+/-) on the active trailing number or wraps expression in -( ... ).
 */
export function toggleSign(expr: string): string {
  if (!expr) return '-';
  // Match trailing number (possibly with leading minus after operator or start)
  const match = expr.match(/(^|[+\-×÷(^])(-?)(\d*\.?\d+(?:E[+-]?\d+)?)$/);
  if (match) {
    const prefix = expr.slice(0, expr.length - match[0].length);
    const sep = match[1];
    const sign = match[2];
    const num = match[3];
    if (sign === '-') {
      return `${prefix}${sep}${num}`;
    }
    if (sep === '-') {
      return `${prefix}+${num}`;
    }
    if (sep === '+') {
      return `${prefix}-${num}`;
    }
    return `${prefix}${sep}-${num}`;
  }

  if (expr.startsWith('-(') && expr.endsWith(')')) {
    return expr.slice(2, -1);
  }
  if (expr.startsWith('-')) {
    return expr.slice(1);
  }
  return `-(${expr})`;
}
