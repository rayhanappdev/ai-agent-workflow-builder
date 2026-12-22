'use strict';

/**
 * Safe arithmetic evaluator — tokenizer + recursive-descent parser.
 * No `eval`, no `Function`. Supports + - * / % ^, parentheses, unary
 * minus, constants (pi, e) and functions sqrt/abs/round/floor/ceil.
 */

const FUNCTIONS = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
};
const CONSTANTS = { pi: Math.PI, e: Math.E };

function tokenize(input) {
  const tokens = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) { i += 1; continue; }
    if (/[0-9.]/.test(ch)) {
      let num = '';
      let dots = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') dots += 1;
        num += input[i];
        i += 1;
      }
      if (dots > 1 || num === '.') throw new Error(`Invalid number "${num}"`);
      tokens.push({ type: 'number', value: Number(num) });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let word = '';
      while (i < input.length && /[a-zA-Z]/.test(input[i])) { word += input[i]; i += 1; }
      tokens.push({ type: 'name', value: word.toLowerCase() });
      continue;
    }
    if ('+-*/%^(),'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    throw new Error(`Unexpected character "${ch}" in expression`);
  }
  return tokens;
}

function evaluate(expression) {
  const tokens = tokenize(String(expression));
  if (tokens.length === 0) throw new Error('Expression is empty');
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function parseExpression() {
    let value = parseTerm();
    while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = next().value;
      const rhs = parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
    }
    return value;
  }

  function parseTerm() {
    let value = parsePower();
    while (peek() && peek().type === 'op' && ['*', '/', '%'].includes(peek().value)) {
      const op = next().value;
      const rhs = parsePower();
      if ((op === '/' || op === '%') && rhs === 0) throw new Error('Division by zero');
      value = op === '*' ? value * rhs : op === '/' ? value / rhs : value % rhs;
    }
    return value;
  }

  function parsePower() {
    const base = parseUnary();
    if (peek() && peek().type === 'op' && peek().value === '^') {
      next();
      return Math.pow(base, parsePower()); // right-associative
    }
    return base;
  }

  function parseUnary() {
    if (peek() && peek().type === 'op' && peek().value === '-') { next(); return -parseUnary(); }
    if (peek() && peek().type === 'op' && peek().value === '+') { next(); return parseUnary(); }
    return parsePrimary();
  }

  function parsePrimary() {
    const token = next();
    if (!token) throw new Error('Unexpected end of expression');
    if (token.type === 'number') return token.value;
    if (token.type === 'op' && token.value === '(') {
      const value = parseExpression();
      const closing = next();
      if (!closing || closing.value !== ')') throw new Error('Missing closing parenthesis');
      return value;
    }
    if (token.type === 'name') {
      if (Object.hasOwn(CONSTANTS, token.value)) return CONSTANTS[token.value];
      if (Object.hasOwn(FUNCTIONS, token.value)) {
        const open = next();
        if (!open || open.value !== '(') throw new Error(`Function "${token.value}" needs parentheses`);
        const arg = parseExpression();
        const closing = next();
        if (!closing || closing.value !== ')') throw new Error('Missing closing parenthesis');
        return FUNCTIONS[token.value](arg);
      }
      throw new Error(`Unknown name "${token.value}"`);
    }
    throw new Error(`Unexpected token "${token.value}"`);
  }

  const result = parseExpression();
  if (pos !== tokens.length) throw new Error('Unexpected trailing characters in expression');
  if (!Number.isFinite(result)) throw new Error('Result is not a finite number');
  return result;
}

/** Pull a plausible arithmetic expression out of a natural-language goal. */
function extractExpression(text) {
  const cleaned = String(text || '')
    .replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '');
  // Longest run that looks like maths and contains an operator + a digit.
  const matches = cleaned.match(/[\d(][\d\s.+\-*/%^()]*(?:sqrt|abs|round|floor|ceil)?[\d)\s.+\-*/%^()]*/gi) || [];
  const candidates = matches
    .map((m) => m.trim().replace(/^[+\-*/%^.\s]+|[+\-*/%^.\s]+$/g, ''))
    .filter((m) => /\d/.test(m) && /[+\-*/%^]/.test(m) && m.length >= 3)
    .sort((a, b) => b.length - a.length);
  for (const candidate of candidates) {
    try {
      evaluate(candidate);
      return candidate.replace(/\s+/g, ' ');
    } catch { /* keep looking */ }
  }
  const fn = cleaned.match(/(sqrt|abs|round|floor|ceil)\s*\([^)]*\)/i);
  return fn ? fn[0] : null;
}

function formatNumber(n) {
  if (Number.isInteger(n)) return n.toLocaleString('en-US');
  return String(Math.round(n * 1e10) / 1e10);
}

function run(input = {}) {
  const expression = String(input.expression || input.text || '').trim();
  if (!expression) throw new Error('Calculator needs an "expression", e.g. "1250 * 12 + 500".');
  const result = evaluate(expression);
  return {
    expression,
    result,
    formatted: formatNumber(result),
    summary: `${expression} = ${formatNumber(result)}`,
  };
}

module.exports = {
  id: 'calculator',
  name: 'Calculator',
  description: 'Safe arithmetic evaluator (no eval). Supports + - * / % ^, parentheses, pi/e and sqrt/abs/round/floor/ceil.',
  category: 'math',
  inputHint: 'An expression like "1250 * 12 + 500" or "(4500 / 3) ^ 2"',
  example: { expression: '1250 * 12 + 500' },
  run,
  evaluate,
  extractExpression,
};
