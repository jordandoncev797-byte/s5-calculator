import { CONSTANT_VALUE_MAP } from './constants.js'

const FUNCTION_NAMES = [
  'log10',
  'asin',
  'acos',
  'atan',
  'sqrt',
  'sin',
  'cos',
  'tan',
  'log',
  'abs',
  'ln'
]

const CONSTANT_NAMES = Object.keys(CONSTANT_VALUE_MAP).sort(function (a, b) {
  return b.length - a.length
})

const PRECEDENCE = {
  '+': 2,
  '-': 2,
  '*': 3,
  '/': 3,
  'u-': 4,
  'u+': 4,
  '^': 5,
  '!': 6,
  '%': 6
}

function isRightAssoc(op) {
  return op === '^' || op === 'u-' || op === 'u+'
}

function normalizeInput(expr) {
  return String(expr)
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√/g, 'sqrt')
}

function isDigit(ch) {
  return ch >= '0' && ch <= '9'
}

function isAlphaChar(ch) {
  return /[a-zA-Z_π₀ₐ]/.test(ch)
}

function startsWithAt(str, sub, pos) {
  return str.slice(pos, pos + sub.length) === sub
}

export function tokenize(rawInput) {
  const input = normalizeInput(rawInput)
  const rawTokens = []
  let i = 0

  while (i < input.length) {
    const ch = input.charAt(i)

    if (isDigit(ch) || (ch === '.' && i + 1 < input.length && isDigit(input.charAt(i + 1)))) {
      const start = i
      let hasDot = false
      while (i < input.length && (isDigit(input.charAt(i)) || (input.charAt(i) === '.' && !hasDot))) {
        if (input.charAt(i) === '.') hasDot = true
        i++
      }

      if (i < input.length && input.charAt(i) === 'E') {
        let expIdx = i + 1
        if (expIdx < input.length && (input.charAt(expIdx) === '+' || input.charAt(expIdx) === '-')) {
          expIdx++
        }
        if (expIdx < input.length && isDigit(input.charAt(expIdx))) {
          i = expIdx
          while (i < input.length && isDigit(input.charAt(i))) {
            i++
          }
        } else {
          throw new Error('Невалиден експонент (EE)')
        }
      }

      const text = input.slice(start, i)
      const parsed = Number(text)
      if (isNaN(parsed)) {
        throw new Error('Невалидно число')
      }
      rawTokens.push({ type: 'NUMBER', value: text, numValue: parsed })
      continue
    }

    if (ch === '(') {
      rawTokens.push({ type: 'LPAREN', value: '(' })
      i++
      continue
    }
    if (ch === ')') {
      rawTokens.push({ type: 'RPAREN', value: ')' })
      i++
      continue
    }

    if (ch === '!' || ch === '%') {
      rawTokens.push({ type: 'POSTFIX', value: ch })
      i++
      continue
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      rawTokens.push({ type: 'OPERATOR', value: ch })
      i++
      continue
    }

    let matchedFunc = null
    for (let f = 0; f < FUNCTION_NAMES.length; f++) {
      if (startsWithAt(input, FUNCTION_NAMES[f], i)) {
        matchedFunc = FUNCTION_NAMES[f]
        break
      }
    }
    if (matchedFunc) {
      rawTokens.push({ type: 'FUNCTION', value: matchedFunc === 'log10' ? 'log' : matchedFunc })
      i += matchedFunc.length
      continue
    }

    let matchedConst = null
    for (let c = 0; c < CONSTANT_NAMES.length; c++) {
      if (startsWithAt(input, CONSTANT_NAMES[c], i)) {
        matchedConst = CONSTANT_NAMES[c]
        break
      }
    }
    if (matchedConst) {
      rawTokens.push({
        type: 'CONSTANT',
        value: matchedConst,
        numValue: CONSTANT_VALUE_MAP[matchedConst]
      })
      i += matchedConst.length
      continue
    }

    if (ch === '.') {
      throw new Error('Невалидна десетична точка')
    }
    if (isAlphaChar(ch)) {
      throw new Error('Непознат символ: ' + ch)
    }
    throw new Error('Синтактична грешка: ' + ch)
  }

  return insertImplicitMultiplicationAndUnary(rawTokens)
}

function insertImplicitMultiplicationAndUnary(tokens) {
  const result = []

  for (let i = 0; i < tokens.length; i++) {
    const curr = tokens[i]
    const prev = result.length > 0 ? result[result.length - 1] : null

    if (prev) {
      const prevEndsValue =
        prev.type === 'NUMBER' ||
        prev.type === 'CONSTANT' ||
        prev.type === 'RPAREN' ||
        prev.type === 'POSTFIX'

      const currStartsValue =
        curr.type === 'NUMBER' ||
        curr.type === 'CONSTANT' ||
        curr.type === 'FUNCTION' ||
        curr.type === 'LPAREN'

      if (prevEndsValue && currStartsValue) {
        result.push({ type: 'OPERATOR', value: '*' })
      }
    }

    const latest = result.length > 0 ? result[result.length - 1] : null
    if (
      curr.type === 'OPERATOR' &&
      (curr.value === '-' || curr.value === '+') &&
      (!latest ||
        latest.type === 'OPERATOR' ||
        latest.type === 'LPAREN' ||
        latest.type === 'FUNCTION')
    ) {
      result.push({ type: 'OPERATOR', value: curr.value === '-' ? 'u-' : 'u+' })
    } else {
      result.push(curr)
    }
  }

  return result
}

export function toRPN(tokens, autoCloseParens) {
  const shouldClose = autoCloseParens !== false
  const output = []
  const opStack = []

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]

    if (token.type === 'NUMBER' || token.type === 'CONSTANT') {
      output.push(token)
      continue
    }

    if (token.type === 'FUNCTION') {
      opStack.push(token)
      continue
    }

    if (token.type === 'POSTFIX') {
      output.push(token)
      continue
    }

    if (token.type === 'OPERATOR') {
      const isUnary = token.value === 'u-' || token.value === 'u+'
      if (!isUnary) {
        const prec = PRECEDENCE[token.value]
        const rightAssoc = isRightAssoc(token.value)

        while (opStack.length > 0) {
          const top = opStack[opStack.length - 1]
          if (top.type === 'LPAREN') break

          if (top.type === 'FUNCTION') {
            output.push(opStack.pop())
            continue
          }

          const topPrec = PRECEDENCE[top.value] || 0
          if ((rightAssoc && prec < topPrec) || (!rightAssoc && prec <= topPrec)) {
            output.push(opStack.pop())
          } else {
            break
          }
        }
      }
      opStack.push(token)
      continue
    }

    if (token.type === 'LPAREN') {
      opStack.push(token)
      continue
    }

    if (token.type === 'RPAREN') {
      let foundLeft = false
      while (opStack.length > 0) {
        const top = opStack.pop()
        if (top.type === 'LPAREN') {
          foundLeft = true
          break
        }
        output.push(top)
      }
      if (!foundLeft) {
        throw new Error('Несъответстващи скоби')
      }
      if (opStack.length > 0 && opStack[opStack.length - 1].type === 'FUNCTION') {
        output.push(opStack.pop())
      }
    }
  }

  while (opStack.length > 0) {
    const top = opStack.pop()
    if (top.type === 'LPAREN') {
      if (shouldClose) {
        if (opStack.length > 0 && opStack[opStack.length - 1].type === 'FUNCTION') {
          output.push(opStack.pop())
        }
        continue
      }
      throw new Error('Незатворена скоба')
    }
    output.push(top)
  }

  return output
}

function factorial(n) {
  if (n < 0) {
    throw new Error('Факториел от отриц. число')
  }
  const rounded = Math.round(n)
  if (Math.abs(n - rounded) > 1e-12) {
    throw new Error('n! изисква цяло число')
  }
  if (rounded > 170) {
    throw new Error('Препълване (Overflow)')
  }
  let acc = 1
  for (let i = 2; i <= rounded; i++) {
    acc *= i
  }
  return acc
}

function snapTrigZero(val) {
  return Math.abs(val) < 1e-14 ? 0 : val
}

function evalFunction(name, arg, angleMode) {
  const toRad = function (deg) {
    return (deg * Math.PI) / 180
  }
  const toDeg = function (rad) {
    return (rad * 180) / Math.PI
  }

  if (name === 'sin') {
    return snapTrigZero(Math.sin(angleMode === 'DEG' ? toRad(arg) : arg))
  }
  if (name === 'cos') {
    return snapTrigZero(Math.cos(angleMode === 'DEG' ? toRad(arg) : arg))
  }
  if (name === 'tan') {
    if (angleMode === 'DEG') {
      const mod = ((arg % 180) + 180) % 180
      if (Math.abs(mod - 90) < 1e-10) {
        throw new Error('Недефинирано (tan 90°)')
      }
      return snapTrigZero(Math.tan(toRad(arg)))
    } else {
      const halfPi = Math.PI / 2
      const k = Math.round((arg - halfPi) / Math.PI)
      if (Math.abs(arg - (halfPi + k * Math.PI)) < 1e-12) {
        throw new Error('Недефинирано (tan π/2)')
      }
      return snapTrigZero(Math.tan(arg))
    }
  }
  if (name === 'asin') {
    if (arg < -1 || arg > 1) {
      throw new Error('Извън областта [-1, 1]')
    }
    const res = Math.asin(arg)
    return angleMode === 'DEG' ? toDeg(res) : res
  }
  if (name === 'acos') {
    if (arg < -1 || arg > 1) {
      throw new Error('Извън областта [-1, 1]')
    }
    const res = Math.acos(arg)
    return angleMode === 'DEG' ? toDeg(res) : res
  }
  if (name === 'atan') {
    const res = Math.atan(arg)
    return angleMode === 'DEG' ? toDeg(res) : res
  }
  if (name === 'ln') {
    if (arg <= 0) {
      throw new Error('ln изисква x > 0')
    }
    return Math.log(arg)
  }
  if (name === 'log') {
    if (arg <= 0) {
      throw new Error('log₁₀ изисква x > 0')
    }
    return Math.log(arg) / Math.LN10
  }
  if (name === 'sqrt') {
    if (arg < 0) {
      throw new Error('Корен от отриц. число')
    }
    return Math.sqrt(arg)
  }
  if (name === 'abs') {
    return Math.abs(arg)
  }
  throw new Error('Непозната функция: ' + name)
}

export function evaluateRPN(rpn, angleMode) {
  const stack = []

  for (let i = 0; i < rpn.length; i++) {
    const token = rpn[i]

    if (token.type === 'NUMBER' || token.type === 'CONSTANT') {
      stack.push(token.numValue)
      continue
    }

    if (token.type === 'POSTFIX') {
      if (stack.length < 1) throw new Error('Непълен израз')
      const a = stack.pop()
      if (token.value === '!') {
        stack.push(factorial(a))
      } else if (token.value === '%') {
        stack.push(a / 100)
      }
      continue
    }

    if (token.type === 'FUNCTION') {
      if (stack.length < 1) throw new Error('Липсва аргумент')
      const arg = stack.pop()
      const res = evalFunction(token.value, arg, angleMode)
      if (!isFinite(res)) throw new Error('Препълване (Overflow)')
      stack.push(res)
      continue
    }

    if (token.type === 'OPERATOR') {
      if (token.value === 'u-' || token.value === 'u+') {
        if (stack.length < 1) throw new Error('Непълен израз')
        const a = stack.pop()
        stack.push(token.value === 'u-' ? -a : a)
        continue
      }

      if (stack.length < 2) throw new Error('Непълен израз')
      const b = stack.pop()
      const a = stack.pop()
      let res = 0

      if (token.value === '+') {
        res = a + b
      } else if (token.value === '-') {
        res = a - b
      } else if (token.value === '*') {
        res = a * b
      } else if (token.value === '/') {
        if (b === 0) throw new Error('Деление на нула')
        res = a / b
      } else if (token.value === '^') {
        if (a < 0 && Math.floor(b) !== b) {
          throw new Error('Недефинирана степен')
        }
        if (a === 0 && b < 0) {
          throw new Error('Деление на нула')
        }
        res = Math.pow(a, b)
      } else {
        throw new Error('Непознат оператор: ' + token.value)
      }

      if (!isFinite(res)) {
        throw new Error('Препълване (Overflow)')
      }
      stack.push(res)
    }
  }

  if (stack.length !== 1) {
    throw new Error('Невалиден израз')
  }

  const finalValue = stack[0]
  if (!isFinite(finalValue)) {
    throw new Error('Препълване (Overflow)')
  }
  return finalValue === 0 ? 0 : finalValue
}

export function formatResult(value) {
  if (!isFinite(value)) return 'Грешка'
  if (value === 0) return '0'

  const cleaned = Number(value.toPrecision(12))
  const absVal = Math.abs(cleaned)

  if (absVal >= 1e10 || (absVal > 0 && absVal < 1e-6)) {
    const expStr = cleaned.toExponential(8)
    const parts = expStr.split('e')
    const cleanMantissa = parts[0].replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '')
    return cleanMantissa + 'E' + parts[1]
  }

  return String(cleaned)
}

export function evaluateExpression(expression, angleMode) {
  const mode = angleMode || 'DEG'
  const trimmed = String(expression || '').trim()
  if (!trimmed) {
    return { ok: true, value: 0, formatted: '0', tokens: [], rpn: [] }
  }

  try {
    const tokens = tokenize(trimmed)
    const rpn = toRPN(tokens, true)
    const value = evaluateRPN(rpn, mode)
    const formatted = formatResult(value)
    return {
      ok: true,
      value: value,
      formatted: formatted,
      tokens: tokens,
      rpn: rpn
    }
  } catch (err) {
    const message = err && err.message ? err.message : 'Грешка'
    return {
      ok: false,
      formatted: message,
      error: message
    }
  }
}

export function getSmartParenthesis(expr) {
  let openCount = 0
  for (let i = 0; i < expr.length; i++) {
    if (expr.charAt(i) === '(') openCount++
    else if (expr.charAt(i) === ')') openCount--
  }
  if (openCount <= 0) return '('
  const last = expr.charAt(expr.length - 1)
  if (!last) return '('
  if (/[0-9)πe!%c₀ₐBhGR]/.test(last)) {
    return ')'
  }
  return '('
}

export function deleteLastToken(expr) {
  if (!expr) return ''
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
    '√('
  ]
  for (let i = 0; i < funcPrefixes.length; i++) {
    const prefix = funcPrefixes[i]
    if (expr.slice(-prefix.length) === prefix) {
      return expr.slice(0, expr.length - prefix.length)
    }
  }
  const multiCharConsts = ['g₀', 'Nₐ', 'kB']
  for (let j = 0; j < multiCharConsts.length; j++) {
    const mc = multiCharConsts[j]
    if (expr.slice(-mc.length) === mc) {
      return expr.slice(0, expr.length - mc.length)
    }
  }
  return expr.slice(0, expr.length - 1)
}

export function toggleSign(expr) {
  if (!expr) return '-'
  const match = expr.match(/(^|[+\-×÷(^])(-?)(\d*\.?\d+(?:E[+-]?\d+)?)$/)
  if (match) {
    const prefix = expr.slice(0, expr.length - match[0].length)
    const sep = match[1]
    const sign = match[2]
    const num = match[3]
    if (sign === '-') {
      return prefix + sep + num
    }
    if (sep === '-') {
      return prefix + '+' + num
    }
    if (sep === '+') {
      return prefix + '-' + num
    }
    return prefix + sep + '-' + num
  }

  if (expr.slice(0, 2) === '-(' && expr.slice(-1) === ')') {
    return expr.slice(2, expr.length - 1)
  }
  if (expr.charAt(0) === '-') {
    return expr.slice(1)
  }
  return '-(' + expr + ')'
}
