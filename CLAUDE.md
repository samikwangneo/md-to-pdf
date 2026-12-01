# md-to-pdf

Converts Markdown (with LaTeX math) to a typeset PDF using headless Chrome/Edge via `puppeteer-core`. Deps are already installed in `node_modules`.

## Converting pasted text ("convert this to pdf")

1. Save the pasted content to `<Name>.md` in this folder with the **Write tool**. Don't use a bash heredoc: it broke on this kind of content (quotes and `$` math).
2. Run `node md2pdf.js <Name>.md --letter` from PowerShell. The output goes to `<Name>.pdf` next to the input.
3. Tell the user the full path of the PDF.

## CLI

```
node md2pdf.js input.md [output.pdf] [--letter] [--html]
node md2pdf.js --clip [output.pdf]        # read markdown from the clipboard
md2pdf.bat file1.md file2.md              # drag-and-drop; no args = clipboard -> Desktop\clipboard.pdf
```

- `--letter`: US Letter paper (8.5" x 11"). The default is A4. The user is in the US, so use `--letter`.
- `--html`: also writes the intermediate `.html` next to the PDF, for debugging the layout.

## Gotchas

- Markdown-it runs with `html: true`, so a bare `<EOS>` or `<UNK>` in normal text is treated as an HTML tag and disappears. Write `&lt;EOS&gt;` or put it in backticks.
- Math syntax: `$...$`, `$$...$$`, `\(...\)` and `\[...\]`, rendered by KaTeX on the server side. A `$` followed by a space, or a closing `$` followed by a digit, is treated as a currency sign, not math.
- Styling lives in the `CSS` constant in `md2pdf.js`. It gives one column at normal reading size, so it is not a dense cheat-sheet layout.

## Checking the output

`pdftoppm` isn't installed, so the Read tool can't render PDFs. To look at a page, use puppeteer-core to screenshot the PDF opened in Chrome (`file:///.../X.pdf`, viewport about 900x1200, wait about 2.5 seconds), then Read the PNG.
