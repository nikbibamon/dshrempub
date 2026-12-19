'use strict';

// Shared by the host and webview. Never hand a model-provided URL to navigation.
function safeExternalUrl(value) {
  if (typeof value !== 'string' || value.length > 2048 || /[\s\x00-\x1f\x7f]/.test(value)) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

// Deliberately small Markdown dialect, parsed directly into an allowlisted DOM.
// No HTML parser, innerHTML, image elements, dynamic attributes or dependencies.
function renderMarkdown(document, target, input, { post = () => {}, copyLabel = 'Copy', plainLabel = 'text', truncatedLabel = 'Answer truncated', highlight = null } = {}) {
  const MAX = 120000, MAX_NODES = 8000;
  let remaining = MAX_NODES;
  const source = typeof input === 'string' ? input : '';
  const lines = source.slice(0, MAX).replace(/\r\n?/g, '\n').split('\n').slice(0, 4000);
  const node = (tag, text) => {
    if (--remaining < 0) return null;
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    return el;
  };
  function inline(parent, value, depth = 0) {
    if (remaining <= 0) return;
    if (depth > 8) { const el = node('span', value); if (el) parent.append(el); return; }
    // Each alternative consumes at least one character; input and DOM are bounded.
    const pattern = /(`{1,8})([^`\n]*?)\1|!?\[([^\[\]\n]{0,2048})\]\(([^\s)]{1,2048})\)|\*\*([^*\n]+)\*\*|__([^_\n]+)__|\*([^*\n]+)\*|_([^_\n]+)_|<\/?[A-Za-z][^<>]{0,2048}>/g;
    let cursor = 0, match;
    while (remaining > 0 && (match = pattern.exec(value))) {
      if (match.index > cursor) { const text = node('span', value.slice(cursor, match.index)); if (text) parent.append(text); }
      const raw = match[0];
      if (match[1]) { const code = node('code', match[2]); if (code) parent.append(code); }
      else if (match[3] !== undefined) {
        const href = !raw.startsWith('!') && safeExternalUrl(match[4]);
        const el = node(href ? 'a' : 'span');
        if (el) {
          if (href) {
            el.setAttribute('href', '#'); el.setAttribute('title', href);
            el.addEventListener('click', event => { event.preventDefault(); post({ type: 'openExternal', url: href }); });
            el.addEventListener('auxclick', event => { event.preventDefault(); if (event.button === 1) post({ type: 'openExternal', url: href }); });
          }
          inline(el, match[3], depth + 1); parent.append(el);
        }
      } else if (!raw.startsWith('<')) {
        const el = node(match[5] || match[6] ? 'strong' : 'em');
        if (el) { inline(el, match[5] || match[6] || match[7] || match[8], depth + 1); parent.append(el); }
      }
      cursor = pattern.lastIndex;
    }
    if (cursor < value.length && remaining > 0) { const el = node('span', value.slice(cursor)); if (el) parent.append(el); }
  }
  const cells = line => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').slice(0, 24);
  const divider = line => line.includes('|') && cells(line).every(cell => /^\s*:?-{3,}:?\s*$/.test(cell));
  const list = line => /^(\s*)([-+*]|\d+[.)])\s+(.*)$/.exec(line);
  const blockStart = line => /^\s*(?:#{1,6}\s|`{3,}|~{3,}|>|([-*_])(?:\s*\1){2,}\s*$)/.test(line) || list(line);
  function blocks(parent, rows, depth = 0) {
    if (depth > 8) { inline(parent, rows.join('\n')); return; }
    for (let i = 0; i < rows.length && remaining > 0;) {
      const line = rows[i];
      if (!line.trim()) { i++; continue; }
      const fence = /^\s*(`{3,}|~{3,})\s*([^\s]*)[^\n]*$/.exec(line);
      const heading = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
      if (fence) {
        const content = []; i++;
        while (i < rows.length && !(rows[i].trim().startsWith(fence[1]) && new RegExp('^' + fence[1][0] + '{' + fence[1].length + ',}\\s*$').test(rows[i].trim()))) content.push(rows[i++]);
        if (i < rows.length) i++;
        const wrap = node('div'), bar = node('div'), label = node('span', /^[\w#+.-]{1,32}$/.test(fence[2]) ? fence[2] : plainLabel), copy = node('button', copyLabel), pre = node('pre'), code = node('code', content.join('\n'));
        if (![wrap, bar, label, copy, pre, code].every(Boolean)) break;
        wrap.className = 'md-code'; bar.className = 'md-code-bar'; copy.type = 'button';
        copy.addEventListener('click', () => post({ type: 'copyCode', text: content.join('\n') }));
        // Colour only when the token spans fit the node budget; otherwise the plain text stays.
        const tokens = typeof highlight === 'function' && /^[\w#+.-]{1,32}$/.test(fence[2]) ? highlight(fence[2], content.join('\n')) : null;
        if (Array.isArray(tokens) && tokens.length < remaining / 2) {
          code.textContent = '';
          for (const [cls, value] of tokens) {
            const span = node('span', value); if (!span) break;
            if (cls) span.className = cls;
            code.append(span);
          }
        }
        bar.append(label, copy); pre.append(code); wrap.append(bar, pre); parent.append(wrap);
      } else if (heading) { const el = node('h' + heading[1].length); if (el) { inline(el, heading[2]); parent.append(el); } i++; }
      else if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) { const el = node('hr'); if (el) parent.append(el); i++; }
      else if (/^\s*>/.test(line)) {
        const quoted = []; while (i < rows.length && /^\s*>/.test(rows[i])) quoted.push(rows[i++].replace(/^\s*> ?/, ''));
        const el = node('blockquote'); if (el) { blocks(el, quoted, depth + 1); parent.append(el); }
      } else if (i + 1 < rows.length && line.includes('|') && divider(rows[i + 1])) {
        const wrap = node('div'), table = node('table'), head = node('thead'), body = node('tbody');
        if (![wrap, table, head, body].every(Boolean)) break;
        const row = (text, tag, container) => { const tr = node('tr'); if (!tr) return; for (const value of cells(text)) { const cell = node(tag); if (cell) { inline(cell, value.trim()); tr.append(cell); } } container.append(tr); };
        row(line, 'th', head); i += 2;
        while (i < rows.length && rows[i].trim() && rows[i].includes('|') && remaining > 0) row(rows[i++], 'td', body);
        wrap.className = 'md-table'; table.append(head, body); wrap.append(table); parent.append(wrap);
      } else if (list(line)) {
        const first = list(line), indent = first[1].length, ordered = /^\d/.test(first[2]);
        const el = node(ordered ? 'ol' : 'ul'); if (!el) break;
        if (ordered) el.setAttribute('start', String(Math.min(100000, parseInt(first[2], 10))));
        while (i < rows.length && remaining > 0) {
          const current = list(rows[i]);
          if (!current || current[1].length !== indent || /^\d/.test(current[2]) !== ordered) break;
          const li = node('li'); if (!li) break;
          inline(li, current[3]); i++;
          const nested = [];
          while (i < rows.length && rows[i].trim() && /^\s+/.test(rows[i]) && rows[i].match(/^\s*/)[0].length > indent) nested.push(rows[i++].slice(indent + 2));
          if (nested.length) blocks(li, nested, depth + 1);
          el.append(li);
        }
        parent.append(el);
      } else {
        const para = [line]; i++;
        while (i < rows.length && rows[i].trim() && !blockStart(rows[i]) && !(i + 1 < rows.length && divider(rows[i + 1]))) para.push(rows[i++]);
        const el = node('p'); if (el) { inline(el, para.join('\n')); parent.append(el); }
      }
    }
  }
  target.className = 'markdown'; blocks(target, lines);
  if (source.length > MAX || source.split('\n', 4001).length > 4000 || remaining <= 0) {
    const note = document.createElement('p'); note.textContent = truncatedLabel; target.append(note);
  }
}

// Small syntax highlighter for code blocks and agent commands. Returns [[className|null, text], …]
// whose texts join back to the input exactly, or null when the language is unknown or the input
// is too large. Shared with the webview by source text: everything it needs stays inside it.
function highlightCode(lang, text) {
  if (typeof text !== 'string' || !text || text.length > 20000) return null;
  const name = String(lang || '').toLowerCase();
  const family = /^(?:sh|bash|zsh|shell|console|terminal|shellscript)$/.test(name) ? 'sh'
    : /^(?:js|javascript|mjs|cjs|jsx|ts|typescript|tsx|json|jsonc|go|golang|rust|rs|c|h|cpp|c\+\+|java|kotlin|kt|swift|css|scss|php)$/.test(name) ? 'c'
    : /^(?:py|python|yaml|yml|toml|ini|rb|ruby|dockerfile|make|makefile)$/.test(name) ? 'py' : null;
  if (!family) return null;
  const words = list => new Set(list.split(' '));
  const KW = {
    sh: words('if then else elif fi for while until do done case esac in function select time return export local readonly unset'),
    c: words('const let var function return if else for while do switch case break continue new class extends import from export default async await try catch finally throw typeof instanceof in of this super yield delete void static public private protected interface type enum implements package func go defer chan map struct range select fn impl pub use mod match mut loop where trait self Self crate'),
    py: words('def return if elif else for while in not and or is import from as class try except finally raise with lambda yield pass break continue global nonlocal async await assert del print'),
  }[family];
  const LIT = words('true false null undefined None True False nil NaN Infinity');
  const patterns = {
    sh: /(#[^\n]*)|("(?:\\[\s\S]|[^"\\])*"|'[^']*')|(\$\{[^}\n]{0,200}\}|\$\([^()\n]{0,200}\)|\$[A-Za-z_]\w*|\$[0-9@#?*$!-])|(&&|\|\||[0-9]?>&[0-9]|[0-9]?>>?|<|[|;&()])|(\s+)|([^\s'"|;&<>()$#]+|[$#])/g,
    c: /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`)|(\b0x[\da-f]+\b|\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?\b)|([A-Za-z_$][\w$]*)|(\s+|[^\sA-Za-z_$"'`/\d]+|\/)/gi,
    py: /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*')|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+|[^\sA-Za-z_"'#\d]+)/g,
  };
  const re = patterns[family];
  const out = [];
  const push = (cls, value) => {
    if (!value) return;
    const last = out[out.length - 1];
    if (last && last[0] === cls) last[1] += value; else out.push([cls, value]);
  };
  const SH_PREFIX = /^(?:sudo|nice|ionice|timeout|time|xargs|exec|env|nohup|setsid|command|builtin|!)$/;
  let cursor = 0, match, commandPosition = true;
  re.lastIndex = 0;
  while ((match = re.exec(text)) !== null) {
    if (match[0] === '') { re.lastIndex++; continue; }
    if (match.index > cursor) push(null, text.slice(cursor, match.index));
    cursor = re.lastIndex;
    const value = match[0];
    if (family === 'sh') {
      const before = match.index ? text[match.index - 1] : '\n';
      if (match[1]) push(/\s/.test(before) ? 'tok-com' : null, value);
      else if (match[2]) { push('tok-str', value); commandPosition = false; }
      else if (match[3]) { push('tok-var', value); commandPosition = false; }
      else if (match[4]) { push('tok-op', value); commandPosition = /^(?:&&|\|\||[|;&(])$/.test(value); }
      else if (match[5]) push(null, value);
      else if (KW.has(value) && (commandPosition || value === 'in')) { push('tok-kw', value); commandPosition = !/^(?:in|for|case|function|select)$/.test(value); }
      else if (commandPosition && /^[A-Za-z_]\w*=/.test(value)) push('tok-var', value);
      else if (commandPosition) { push('tok-cmd', value); commandPosition = SH_PREFIX.test(value); }
      else if (/^-/.test(value)) push('tok-flag', value);
      else if (/^\d+$/.test(value)) push('tok-num', value);
      else if (value.includes('/')) push('tok-path', value);
      else push(null, value);
      continue;
    }
    if (match[1]) push('tok-com', value);
    else if (match[2]) push(family === 'c' && /^\s*:/.test(text.slice(cursor, cursor + 8)) ? 'tok-prop' : 'tok-str', value);
    else if (match[3]) push('tok-num', value);
    else if (match[4]) {
      if (KW.has(value)) push('tok-kw', value);
      else if (LIT.has(value)) push('tok-num', value);
      else if (/^\s*\(/.test(text.slice(cursor, cursor + 4))) push('tok-cmd', value);
      else push(null, value);
    } else push(null, value);
  }
  if (cursor < text.length) push(null, text.slice(cursor));
  return out;
}

module.exports = { renderMarkdown, safeExternalUrl, highlightCode };
