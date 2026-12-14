---
name: architecture-altitude-deck
description: >-
  Create polished, information-dense architecture presentations (PowerPoint .pptx)
  that explain a technical or governance concept to a peer or executive audience
  using the enterprise → solution → software (EA/SA/SW) "altitude" framework, with a
  top-down worked example whose artifacts (ADRs, Solution/Software Design Documents)
  link upward, spec-driven design, and speaker notes. Use this whenever the user asks
  for an architecture deck, an EA/SA/SW or "altitudes" presentation, a slide deck about
  architectural decisions, ADRs, governance, design documents, traceability, or wants
  to pitch an architecture idea to peers or leadership — even if they only say "make a
  presentation about <architecture concept>" without naming the format. Also use it to
  revise or extend such a deck (add slides, change the worked example, add speaker
  notes, re-theme). Built with pptxgenjs and includes a QA path that works even when
  LibreOffice/PDF rendering is unavailable in the environment.
---

# Architecture altitude deck

Build consulting-grade slide decks that explain an architecture or governance idea and
prove it with a single worked example that flows **top-down through the three
architecture altitudes** — Enterprise (EA), Solution (SA), Software (SW) — where each
layer's artifacts link **upward** to the layer above. The signature payoff is a
"golden thread" slide showing one decision traced from a business mandate down to code.

The value of this skill is threefold and each part lives in a reference file:
- a **reusable pptxgenjs helper library** so every deck shares one clean visual system
  → `references/deck-helpers.js`
- the **domain model** (altitudes, ADRs, design documents, linking rules, spec-driven
  design, content-addressable immutability, federation) → `references/domain-model.md`
- the **environment/build/QA playbook** (the gotchas that actually bite) →
  `references/pptxgenjs-and-qa.md`

Read `pptxgenjs-and-qa.md` before you run any build command, and `domain-model.md`
before you design the worked example. Skim `deck-helpers.js` and reuse it verbatim.

## When to use / not

Use for: "deck/presentation/slides about <architecture concept>"; anything framed as
EA/SA/SW or "altitudes"; explaining ADRs, design documents, governance, traceability,
federated architecture, or a spec-driven / decision-record idea to peers or leadership;
revising a deck this skill produced.

Do not use for: a one-off diagram with no deck; a written document/report (use a docs
skill); a deck that has nothing to do with software/enterprise architecture. If the
session offers a dedicated first-party *slides* artifact type and the user hasn't asked
for a `.pptx` file specifically, prefer that; otherwise build the `.pptx` here.

## What you produce

1. `federated-...` or `<topic>.pptx` — a designed deck (16:9 wide), ~18–26 slides.
2. `<topic>-speaker-notes.md` — a handout mirroring the embedded notes.
3. (Optional) a PDF — only if the environment can render one (often it can't; see QA).

Write outputs to the scratchpad, then deliver with the file-sending tool. Keep the
generator script (`gen.js`) in the scratchpad so revisions are cheap edits, not rebuilds.

## Workflow

1. **Confirm scope in one or two questions, then proceed with sensible defaults.** The
   two that actually change the work: output format (pptx vs. a slides artifact) and the
   worked-example domain (e.g. a bank, a retailer, the concept itself). Pick defaults and
   say so rather than blocking.
2. **Design the spine before touching pptxgenjs.** Read `domain-model.md`. Decide the
   concept, the single worked example, and the exact artifacts at each altitude and how
   they link upward. Everything downstream is easier once the golden thread is decided.
3. **Write `gen.js`** using `deck-helpers.js`. Follow the recommended slide order below.
   Build slides as small IIFEs (or a slide list) so each is independently editable.
4. **Build, validate, QA.** Run the generator, validate the file, and QA via text
   extraction + coordinate review (see `pptxgenjs-and-qa.md` — image rendering is usually
   unavailable). Fix in the generator, never by hand-editing the packed XML.
5. **Add speaker notes** (one per slide) and generate the Markdown handout from the deck
   so the two never drift.
6. **Deliver** the pptx + notes, and state plainly which QA you could and couldn't run.

## Recommended slide order

A reliable arc for an architecture-idea deck (adjust freely):

Title → Agenda → Context (the practices/altitudes; the core unit e.g. ADR; the setting
e.g. federation) → Problem (a punchy dark statement + the problem felt per altitude) →
The idea/solution → How it works (mechanism) → How it fits (the org/federation) →
Artifacts-by-altitude table → **anchoring entities + linking rules** (if the model has
design documents) → Method (spec-driven design, and *which altitudes it applies to*) →
Worked example: setup → EA step → SA step → SW step → (any altitude-specific technique) →
**Golden thread** (the one-diagram payoff) → Lifecycle/change → Value per altitude →
Roadmap → Honest caveats → The ask.

The **golden thread** slide is the emotional center — spend the most design effort there.
It shows the worked example's artifacts as nodes (each tagged with a content hash or id)
connected by upward links, ideally with the design documents forming the spine and ADRs
hanging off them. See `domain-model.md` for the exact node/edge semantics.

## Design system (summary)

`deck-helpers.js` encodes this so you don't re-derive it each time:
- **One dark→light→dark sandwich**: dark title/section/closing slides, light content.
- **A per-altitude color** (EA / SA / SW) used consistently as badges and accents.
- **A recurring motif** — a monospace **content-hash / id "chip"** — that visually
  carries the "addressed and linked" idea across slides. Reuse one motif; don't add more.
- **Serif headers (Cambria) + sans body (Calibri)** — both render true-to-width, which
  matters because you usually can't trust image QA here (see QA).
- **No AI-slide tells**: no underlines beneath titles, no edge/accent stripes, no
  centered body text, no cream backgrounds. Cards get a subtle shadow or tint instead.

## Domain model (summary)

Full detail in `domain-model.md`. The essentials:
- **Three altitudes**: EA (why/what — strategy, principles), SA (what & why at system
  scope), SW (how — implementation).
- **Design-document entities** (when the concept uses them): a **Solution Design
  Document** anchors SA (business needs, COTS + proprietary integration, structure &
  relationships, scalability & security); a **Software Design Document** anchors SW
  (modules, classes, interfaces; "fills in the skeleton of" the SDD).
- **Linking rule — everything points UP**: SDD → enterprise decision; solution ADR →
  SDD; software design doc → SDD; software ADR → software design doc.
- **Spec-driven design applies at SA and SW only** — EA sets direction. At SW it can pair
  with TDD (spec = behavioural contract before generation; failing tests verify each unit
  via Red-Green-Refactor) to ship AI-generated code.
- **Content-addressable immutability**: artifacts are hash-locked (Git blob SHA);
  accepted decisions are superseded, never rewritten; the chain is verifiable in CI.

Adapt this model to the user's concept — don't force these exact entities if the topic
doesn't use them. The invariant is: pick one worked example and trace it top-down with
upward links.

## Critical build & QA notes

Read `references/pptxgenjs-and-qa.md` in full before building. The three that bite hardest:
- **pptxgenjs is often not preinstalled** here and the vendored lockfiles can point at a
  dead mirror — install it into the scratchpad from the official npm registry.
- **LibreOffice/`soffice` frequently cannot render or convert** in this environment (it
  fails on *any* file, not just yours), so **image-based visual QA and PDF export may be
  impossible**. Do content QA with `markitdown` (reads the OOXML directly) + `python-pptx`
  shape dumps + careful coordinate math, and always run the pptx `validate.py`. Tell the
  user which QA you actually ran.
- **pptxgenjs footguns**: set `pres.layout` before adding slides; hex colors have no `#`
  and no alpha; build a fresh options object per `add*` call; shadow `offset` ≥ 0;
  `charSpacing` not `letterSpacing`; speaker notes via `slide.addNotes()`.

## Speaker notes

Attach one note per slide with `slide.addNotes(...)` — talking points, not a script:
the one line to land, a pacing cue, a transition, and audience-tailoring where relevant.
Then generate the Markdown handout **from the finished deck** (read notes back with
python-pptx) so the handout can never drift from what's embedded. `deck-helpers.js`
includes an `attachNotes` pattern and `pptxgenjs-and-qa.md` has the handout generator.
