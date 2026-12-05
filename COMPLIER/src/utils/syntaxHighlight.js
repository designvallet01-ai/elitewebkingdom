// Single-pass syntax highlighter for the mobile overlay editor.
// Only changes text color (no bold/italic) so character widths stay 1:1 with the transparent textarea.

const KEYWORDS = new Set([
  'auto', 'break', 'case', 'const', 'continue', 'default', 'do', 'else', 'enum', 'extern',
  'for', 'goto', 'if', 'inline', 'register', 'return', 'sizeof', 'static', 'struct', 'switch',
  'typedef', 'union', 'volatile', 'while', 'class', 'public', 'private', 'protected', 'virtual',
  'template', 'typename', 'namespace', 'using', 'try', 'catch', 'throw', 'new', 'delete', 'this',
  'extends', 'implements', 'interface', 'package', 'import', 'from', 'as', 'export', 'default',
  'function', 'let', 'var', 'async', 'await', 'yield', 'def', 'elif', 'except', 'finally',
  'global', 'lambda', 'nonlocal', 'pass', 'raise', 'with', 'and', 'or', 'not', 'in', 'is',
  'fn', 'mut', 'pub', 'impl', 'trait', 'match', 'loop', 'mod', 'crate', 'use', 'where',
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE',
  'TABLE', 'JOIN', 'ON', 'GROUP', 'BY', 'ORDER', 'LIMIT', 'AS', 'AND', 'OR', 'NOT',
  'true', 'false', 'null', 'NULL', 'nullptr', 'None', 'True', 'False', 'self', 'super'
]);

const TYPES = new Set([
  'void', 'int', 'char', 'float', 'double', 'long', 'short', 'signed', 'unsigned', 'bool',
  'boolean', 'byte', 'String', 'string', 'FILE', 'size_t', 'ssize_t', 'uint8_t', 'uint16_t',
  'uint32_t', 'uint64_t', 'int8_t', 'int16_t', 'int32_t', 'int64_t', 'vector', 'map', 'set',
  'list', 'dict', 'tuple', 'str', 'bytes', 'i32', 'i64', 'u32', 'u64', 'usize', 'f32', 'f64',
  'Scanner', 'System', 'Math', 'console', 'std'
]);

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function highlightCodeToHtml(code, language = 'c') {
  const src = code || '';
  const lang = (language || '').toLowerCase();
  const isHashComment = lang === 'python' || lang === 'py' || lang === 'bash' || lang === 'sh' || lang === 'ruby' || lang === 'r' || lang === 'perl';
  const isSql = lang === 'sql';

  // Single-pass regex matching comments, preprocessor, strings, numbers, identifiers, and brackets
  const tokenRegex = isHashComment
    ? /(#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\b0[xX][0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*(?=\s*\()|\b[A-Za-z_]\w*\b|[{}()[\]])/g
    : isSql
      ? /(--[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*(?=\s*\()|\b[A-Za-z_]\w*\b|[{}()[\]])/g
      : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|^\s*#[A-Za-z_]\w*[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`|\b0[xX][0-9a-fA-F]+\b|\b\d+(?:\.\d+)?[fFuUlL]*\b|\b[A-Za-z_]\w*(?=\s*\()|\b[A-Za-z_]\w*\b|[{}()[\]])/gm;

  let result = '';
  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(src)) !== null) {
    if (match.index > lastIndex) {
      result += escapeHtml(src.slice(lastIndex, match.index));
    }

    const tok = match[0];
    let color = null;

    if (tok.startsWith('//') || tok.startsWith('/*') || (isHashComment && tok.startsWith('#')) || (isSql && tok.startsWith('--'))) {
      color = '#64748b';
    } else if (!isHashComment && /^\s*#/.test(tok)) {
      color = '#c084fc';
    } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('`')) {
      color = '#86efac';
    } else if (/^(?:0[xX][0-9a-fA-F]+|\d)/.test(tok)) {
      color = '#fbbf24';
    } else if (tok === '{' || tok === '}' || tok === '(' || tok === ')' || tok === '[' || tok === ']') {
      color = '#94a3b8';
    } else if (KEYWORDS.has(tok) || (isSql && KEYWORDS.has(tok.toUpperCase()))) {
      color = '#f472b6';
    } else if (TYPES.has(tok)) {
      color = '#38bdf8';
    } else if (/^[A-Za-z_]\w*$/.test(tok)) {
      // Check if followed by '(' (function call)
      const nextChar = src[match.index + tok.length];
      if (nextChar === '(' || /^\s*\(/.test(src.slice(match.index + tok.length, match.index + tok.length + 8))) {
        color = '#60a5fa';
      }
    }

    if (color) {
      result += `<span style="color:${color}">${escapeHtml(tok)}</span>`;
    } else {
      result += escapeHtml(tok);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < src.length) {
    result += escapeHtml(src.slice(lastIndex));
  }

  // Trailing space ensures the <pre> height matches <textarea> when the last line is empty
  if (src.endsWith('\n') || src.length === 0) {
    result += ' ';
  }

  return result;
}
