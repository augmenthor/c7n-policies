# pptxgenjs build & QA playbook (cloud/sandbox environment)

The realities of building `.pptx` here. Read before running any build command. Do all
work in the scratchpad, not `/tmp` or the repo.

## Table of contents
1. Install pptxgenjs (it's usually NOT preinstalled)
2. pptxgenjs footguns
3. Validate the file
4. QA when LibreOffice can't render (the usual case)
5. Speaker-notes handout generator
6. PDF export (only if rendering works)

## 1. Install pptxgenjs

pptxgenjs is frequently missing, and vendored `package-lock.json` files in some repos
point at a dead mirror (e.g. `registry.npm.taobao.org`) which 403s. Install into the
scratchpad from the official registry:

```bash
cd <scratchpad> && npm install --no-save --registry=https://registry.npmjs.org pptxgenjs
```

If a `require` still fails for other libs (rare — only if you rasterize icons with
`sharp`/`react-icons`), install those the same way. Prefer vector shapes + text glyphs
over rasterized icons; it avoids the whole `sharp` pipeline.

Python QA deps (install once): `pip install defusedxml lxml Pillow 'markitdown[pptx]' python-pptx`.

## 2. pptxgenjs footguns (each one has burned this workflow)

- **Set `pres.layout = "LAYOUT_WIDE"` before adding any slide.** Wide = 13.3in × 7.5in.
  Coordinates past the edge are silently written off-slide, not clamped.
- **Hex colors: no `#`, no 8-digit alpha.** `"FF0000"` ok; `"#FF0000"` and baked-in alpha
  corrupt the file. For translucency use `transparency: 0-100` on fills.
- **Build a fresh options object per `add*` call** — pptxgenjs mutates option objects in
  place (converts to EMU), so a shared `shadow`/opts object corrupts the second use.
- **Shadow `offset` must be ≥ 0.** Negative corrupts the file.
- **`charSpacing`, not `letterSpacing`** (the latter is silently ignored).
- **Bullets**: `bullet: { code: "2022" }`, never a literal `•` (double bullets). Space with
  `paraSpaceAfter`, not `lineSpacing` (which makes huge gaps).
- **Text boxes have internal padding** — set `margin: 0` when text must align to a shape
  edge or another text box at the same x.
- **Speaker notes**: `slide.addNotes("plain text")`, once per slide — never a text box.
- **Watch for label/value collisions** in fixed-width nodes: give a description and a
  right-aligned hash enough separate width, or they overlap.

## 3. Validate the file (always)

```bash
python3 /root/.claude/skills/synced/*/pptx/scripts/office/validate.py <deck>.pptx
# (or wherever the pptx skill's validate.py lives; it checks schema, rels, content-types)
```
Fix any failure **in the generator** and rebuild — never hand-edit packed XML.

## 4. QA when LibreOffice can't render (the usual case)

**LibreOffice/`soffice` frequently cannot open or convert ANY file in this environment**
— it fails with `Error: source file could not be loaded` even on a plain `.txt`, and
`pdftoppm` may be absent. So image-based visual QA and PDF export are often impossible.
Don't burn many attempts on it: try once, and if a trivial `.txt`→pdf conversion also
fails, it's the environment, not your file. Then QA another way:

**(a) Content QA — reads the OOXML directly, no LibreOffice:**
```bash
python3 -c "from markitdown import MarkItDown; print(MarkItDown().convert('<deck>.pptx').text_content)" > deck.txt
# scan: order, typos, and no leftover placeholder text
grep -inE "\bx{3,}\b|lorem|ipsum|\bTODO|\[insert" deck.txt
```

**(b) Per-slide shape dump — catches missing/duplicated/overflowing text blocks:**
```bash
python3 -c "
from pptx import Presentation
pr=Presentation('<deck>.pptx')
for i,s in enumerate(pr.slides,1):
    print('== slide',i,'==')
    for sh in s.shapes:
        if sh.has_text_frame and sh.text_frame.text.strip():
            print(' •', sh.text_frame.text.replace(chr(10),' / ')[:120])
"
```

**(c) Coordinate review.** Because you can't see it, do the geometry in your head against
13.3×7.5 with 0.6 margins: every element's `x+w ≤ 12.7` and `y+h ≤ ~6.9` (leave footer
room); cards don't overlap; text boxes are wide enough not to wrap-clip. Since Cambria +
Calibri render true-to-width, this reasoning is trustworthy; exotic fonts are not, so
stick to the safe pair.

**Always tell the user which QA you ran and that visual rendering was unavailable**, so
they know to glance at it in PowerPoint. Offer to fix any specific slide they flag.

## 5. Speaker-notes handout generator

Generate the Markdown handout **from the finished deck** so it can't drift from the
embedded notes. Keep a `titles` array aligned to slide order:

```bash
python3 -c "
from pptx import Presentation
titles=[ ... one short title per slide, in order ... ]
pr=Presentation('<deck>.pptx')
assert len(titles)==len(pr.slides), (len(titles),len(pr.slides))
out=['# Speaker Notes — <deck title>','','_<one-line context>. Notes are talking points, not a script._','']
for i,s in enumerate(pr.slides):
    out+=[f'## Slide {i+1} — {titles[i]}','',s.notes_slide.notes_text_frame.text.strip(),'']
open('<deck>-speaker-notes.md','w').write(chr(10).join(out))
print('slides:',len(pr.slides))
"
```

Sanity-check afterward: `count of slides == count of slides with non-empty notes`.

## 6. PDF export (only if rendering works)

If, unlike the usual case, `soffice` does convert:
```bash
export HOME=<scratchpad>/lohome && mkdir -p $HOME
soffice --headless -env:UserInstallation=file://<scratchpad>/lo --convert-to pdf --outdir <scratchpad> <deck>.pptx
```
If it fails (`source file could not be loaded`), do **not** keep retrying variants — it's
the sandbox. Tell the user the PDF can't be produced here and that they can export it in
one click from PowerPoint (File → Export → PDF), or open the deck in Google Slides and
download as PDF. Only if the user really needs a PDF *from here* should you consider
rebuilding the content in a PDF library (reportlab/pdfkit), which is a separate, larger job
and will not match the pptx visuals exactly.
