#!/usr/bin/env node
// md2pdf — Markdown (+ LaTeX math) to a nicely typeset PDF using headless Chrome/Edge.
// Usage: node md2pdf.js input.md [output.pdf] [--html] [--letter]
//        node md2pdf.js --clip [output.pdf]     (read markdown from the clipboard)

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');
const { pathToFileURL } = require('url');
const MarkdownIt = require('markdown-it');
const katex = require('katex');
const hljs = require('highlight.js');
const puppeteer = require('puppeteer-core');

// ---------- math plugin ----------
function renderMath(tex, display) {
  try {
    return katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: 'ignore', output: 'html' });
  } catch (e) {
    return `<code class="math-error">${tex}</code>`;
  }
}

function mathPlugin(md) {
  // Inline: $$..$$ (display), $..$, \(..\), \[..\]
  md.inline.ruler.before('escape', 'math_inline', (state, silent) => {
    const src = state.src;
    let pos = state.pos;
    let open, close, display;
    if (src.startsWith('$$', pos)) { open = '$$'; close = '$$'; display = true; }
    else if (src[pos] === '$') { open = '$'; close = '$'; display = false; }
    else if (src.startsWith('\\(', pos)) { open = '\\('; close = '\\)'; display = false; }
    else if (src.startsWith('\\[', pos)) { open = '\\['; close = '\\]'; display = true; }
    else return false;

    const start = pos + open.length;
    if (open === '$') {
      // opening $ must not be followed by whitespace or a digit-only "price" pattern
      if (/\s/.test(src[start] || ' ')) return false;
    }
    let end = start;
    while (true) {
      end = src.indexOf(close, end);
      if (end === -1) return false;
      if (src[end - 1] === '\\' && open === '$') { end += 1; continue; }
      if (open === '$') {
        if (src[end + 1] === '$') { end += 2; continue; }
        if (/\s/.test(src[end - 1])) { end += 1; continue; }
        // avoid "$5 and $10" style prices: closing $ followed by a digit
        if (/\d/.test(src[end + 1] || '')) { end += 1; continue; }
      }
      break;
    }
    if (end === start) return false;
    if (!silent) {
      const tok = state.push(display ? 'math_display' : 'math_inline', 'math', 0);
      tok.content = src.slice(start, end).trim();
    }
    state.pos = end + close.length;
    return true;
  });

  // Block: $$ ... $$ or \[ ... \] spanning multiple lines
  md.block.ruler.before('fence', 'math_block', (state, startLine, endLine, silent) => {
    let pos = state.bMarks[startLine] + state.tShift[startLine];
    const max = state.eMarks[startLine];
    const first = state.src.slice(pos, max).trim();
    let open, close;
    if (first.startsWith('$$')) { open = '$$'; close = '$$'; }
    else if (first.startsWith('\\[')) { open = '\\['; close = '\\]'; }
    else return false;

    let rest = first.slice(open.length);
    let content = [];
    let line = startLine;
    let found = false;
    if (rest.trim().endsWith(close) && rest.trim().length >= close.length) {
      content.push(rest.trim().slice(0, -close.length));
      found = true;
    } else {
      if (rest.trim()) content.push(rest);
      for (line = startLine + 1; line < endLine; line++) {
        const l = state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]);
        if (l.trim().endsWith(close)) { content.push(l.trim().slice(0, -close.length)); found = true; break; }
        content.push(l);
      }
    }
    if (!found) return false;
    if (silent) return true;
    const tok = state.push('math_block', 'math', 0);
    tok.block = true;
    tok.content = content.join('\n').trim();
    tok.map = [startLine, line + 1];
    state.line = line + 1;
    return true;
  }, { alt: ['paragraph', 'reference', 'blockquote', 'list'] });

  md.renderer.rules.math_inline = (t, i) => renderMath(t[i].content, false);
  md.renderer.rules.math_display = (t, i) => `<span class="math-display">${renderMath(t[i].content, true)}</span>`;
  md.renderer.rules.math_block = (t, i) => `<div class="math-display">${renderMath(t[i].content, true)}</div>\n`;
}

// ---------- markdown ----------
const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  highlight(code, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try { return hljs.highlight(code, { language: lang }).value; } catch (_) {}
    }
    return md.utils.escapeHtml(code);
  },
})
  .use(mathPlugin)
  .use(require('markdown-it-task-lists'))
  .use(require('markdown-it-footnote'));

// ---------- page template ----------
const CSS = `
@page { margin: 18mm 17mm 20mm 17mm; }
:root {
  --ink: #1f2430; --muted: #5b6475; --accent: #3b5bdb; --accent-soft: #edf2ff;
  --rule: #dfe3ea; --code-bg: #f6f8fa; --mark: #fff3bf;
}
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body {
  font-family: "Segoe UI", "Inter", system-ui, -apple-system, Helvetica, Arial, sans-serif;
  font-size: 10.5pt; line-height: 1.55; color: var(--ink); margin: 0;
}
h1, h2, h3, h4, h5, h6 { line-height: 1.25; break-after: avoid; page-break-after: avoid; margin: 1.3em 0 0.5em; }
h1 { font-size: 22pt; color: #111; border-bottom: 3px solid var(--accent); padding-bottom: 6px; }
h2 {
  font-size: 15.5pt; color: #fff; background: linear-gradient(90deg, var(--accent), #5c7cfa);
  padding: 7px 12px; border-radius: 6px; margin-top: 1.6em;
}
h3 { font-size: 12.5pt; color: var(--accent); border-bottom: 1.5px solid var(--rule); padding-bottom: 3px; }
h4 { font-size: 11pt; color: #333; }
h1:first-child, h2:first-child, h3:first-child { margin-top: 0; }
p { margin: 0.5em 0 0.7em; }
strong { color: #0b1020; font-weight: 650; }
em { color: #364152; }
a { color: var(--accent); text-decoration: none; }
hr { border: 0; height: 1px; background: var(--rule); margin: 1.6em 0; }
ul, ol { padding-left: 1.4em; margin: 0.4em 0 0.8em; }
li { margin: 0.28em 0; break-inside: avoid; }
li > ul, li > ol { margin: 0.25em 0 0.3em; }
ul > li::marker { color: var(--accent); }
ol > li::marker { color: var(--accent); font-weight: 600; }
li.task-list-item { list-style: none; }
li.task-list-item input { margin: 0 0.4em 0 -1.2em; }
blockquote {
  margin: 0.9em 0; padding: 0.5em 1em; border-left: 4px solid var(--accent);
  background: var(--accent-soft); border-radius: 0 6px 6px 0; color: #2b3445;
}
blockquote p { margin: 0.3em 0; }
code {
  font-family: "Cascadia Code", Consolas, "JetBrains Mono", monospace; font-size: 0.88em;
  background: var(--code-bg); border: 1px solid #e6e9ef; border-radius: 4px; padding: 0.08em 0.35em;
}
pre {
  background: var(--code-bg); border: 1px solid #e6e9ef; border-radius: 8px;
  padding: 10px 14px; overflow: hidden; white-space: pre-wrap; word-break: break-word; break-inside: avoid;
}
pre code { background: none; border: 0; padding: 0; font-size: 8.8pt; line-height: 1.5; }
table { border-collapse: collapse; width: 100%; margin: 0.8em 0 1em; font-size: 9.8pt; break-inside: auto; }
th, td { border: 1px solid var(--rule); padding: 6px 9px; text-align: left; vertical-align: top; }
th { background: var(--accent-soft); color: #1c2a6b; font-weight: 650; }
tr:nth-child(even) td { background: #fafbfc; }
tr { break-inside: avoid; }
img { max-width: 100%; }
mark { background: var(--mark); padding: 0 2px; }
.math-display { display: block; margin: 0.6em 0; text-align: center; overflow-x: auto; overflow-y: hidden; break-inside: avoid; }
.katex { font-size: 1.08em; }
.katex-display { margin: 0.3em 0; }
.math-error { color: #c92a2a; }
.footnotes { font-size: 9pt; color: var(--muted); }
/* highlight.js (GitHub-ish) */
.hljs-comment, .hljs-quote { color: #6a737d; font-style: italic; }
.hljs-keyword, .hljs-selector-tag, .hljs-literal, .hljs-type { color: #d73a49; }
.hljs-string, .hljs-regexp, .hljs-addition { color: #032f62; }
.hljs-number, .hljs-built_in, .hljs-attr, .hljs-variable { color: #005cc5; }
.hljs-title, .hljs-section, .hljs-function { color: #6f42c1; }
.hljs-deletion { color: #b31d28; background: #ffeef0; }
`;

function buildHtml(markdown, title) {
  const katexCss = pathToFileURL(require.resolve('katex/dist/katex.min.css')).href;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<link rel="stylesheet" href="${katexCss}"><style>${CSS}</style></head>
<body>${md.render(markdown)}</body></html>`;
}

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('No Chrome/Edge found. Set CHROME_PATH.');
  return found;
}

async function main() {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((a) => a.startsWith('--')));
  const pos = args.filter((a) => !a.startsWith('--'));

  let markdown, input;
  if (flags.has('--clip')) {
    markdown = execSync('powershell -NoProfile -Command "[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-Clipboard -Raw"', { encoding: 'utf8' });
    input = 'clipboard.md';
    pos.unshift(input);
  } else {
    if (!pos[0]) {
      console.log('Usage: md2pdf <input.md> [output.pdf] [--html] [--letter]\n       md2pdf --clip [output.pdf]');
      process.exit(1);
    }
    input = pos[0];
    markdown = fs.readFileSync(input, 'utf8');
  }
  markdown = markdown.replace(/^\uFEFF/, '');

  const output = path.resolve(pos[1] || input.replace(/\.(md|markdown|txt)$/i, '') + '.pdf');
  const title = path.basename(output, '.pdf');
  const html = buildHtml(markdown, title);

  const tmpHtml = path.join(os.tmpdir(), `md2pdf-${process.pid}.html`);
  fs.writeFileSync(tmpHtml, html);
  if (flags.has('--html')) fs.writeFileSync(output.replace(/\.pdf$/, '.html'), html);

  const browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true, args: ['--allow-file-access-from-files'] });
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(tmpHtml).href, { waitUntil: 'networkidle0' });
    await page.evaluateHandle('document.fonts.ready');
    await page.pdf({
      path: output,
      format: flags.has('--letter') ? 'Letter' : 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: `<div style="width:100%;font-size:8px;color:#8a93a6;padding:0 17mm;display:flex;justify-content:space-between;font-family:Segoe UI,sans-serif">
        <span>${title}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
      preferCSSPageSize: true,
    });
  } finally {
    await browser.close();
    fs.rmSync(tmpHtml, { force: true });
  }
  console.log(`✔ ${output}`);
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
