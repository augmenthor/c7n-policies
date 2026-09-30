# Domain model: architecture altitudes, artifacts, and linking

This is the conceptual backbone for an altitude deck. Adapt it to the user's concept —
the **invariant** is: pick ONE worked example and trace it top-down, with every lower
artifact linking **upward** to the one above.

## Table of contents
1. The three altitudes
2. Core unit: the ADR (Architectural Decision Record)
3. Design-document entities (Solution / Software Design Documents)
4. The linking rules (everything points up)
5. Spec-driven design — and where it applies
6. Spec + TDD for shippable AI-generated code (SW altitude)
7. Content-addressable immutability
8. Federated architecture fit
9. The worked example & the "golden thread" diagram

## 1. The three altitudes

| Altitude | Owns | Question | Typical artifacts |
|---|---|---|---|
| **EA** Enterprise | strategy, capabilities, principles, enterprise-wide standards | **why & what** | business motivation, capability map, architecture principles, enterprise ADR |
| **SA** Solution | system structure, integration, NFRs, security, technology | **what & why, at system scope** | Solution Design Document, NFR & interface spec, solution ADRs |
| **SW** Software | modules, classes, interfaces, implementation | **how, in the code** | Software Design Document, API contract, software ADRs, code |

Use one distinct color per altitude, consistently (see `deck-helpers.js`: `C.EA/SA/SW`).

## 2. Core unit: the ADR

An ADR is one architectural decision as a single Markdown file (MADR template: context,
options, decision, consequences). Lifecycle **status**: proposed → accepted →
superseded / deprecated. Governing principle: **once accepted, an ADR is immutable —
you supersede it with a new one, you don't rewrite it**, so the reasoning history is
preserved. (Today that immutability is usually only a convention; the immutability
mechanism in §7 makes it enforceable.)

## 3. Design-document entities

Use these when the concept distinguishes "the design" from "the decisions within it".

- **Solution Design Document (SDD)** — anchors the **SA** altitude; the **what & why**.
  Addresses the business need; integrates COTS and proprietary systems; defines the
  structure and relationships between systems; solves for scalability and security.
- **Software Design Document (SWDD)** — anchors the **SW** altitude; the **how**. Details
  modules, classes and interfaces during the implementation phase; **fills in the
  skeleton of the Solution Design Document**.

Both are versioned, hash-locked artifacts, just like ADRs.

## 4. The linking rules (everything points UP)

This is the spine of the whole story. State it explicitly on its own slide:

- Solution Design Document → **↑** Enterprise decision
- Solution ADR → **↑** Solution Design Document
- Software Design Document → **↑** Solution Design Document
- Software ADR → **↑** Software Design Document
- Commit / code → **↑** a software ADR (and thereby the SWDD)

The documents form a vertical **spine**; the ADRs hang off their document; code hangs off
its ADR. Every edge points to a parent one altitude up (or same-altitude, ADR→document).

## 5. Spec-driven design — and where it applies

Method loop: **Specify** (business need, drivers, constraints, options) → **Decide**
(record ADRs, accepted = hash-locked) → **Design** (produce the design document: SDD, then
SWDD) → **Build** (commits reference the ADRs they satisfy). The **design document is the
spec** that constrains the altitude below.

**Scope it precisely: spec-driven design is used at the SA and SW altitudes only.** The
Enterprise altitude *sets direction* (principles + a decision); it does not run this loop.
This is a common point the user cares about — don't imply EA does spec-driven design.

## 6. Spec + TDD for shippable AI-generated code (SW altitude)

At the SW altitude, for building usable AI-generated code, spec-driven development
combined with **test-driven development** produces shippable AI-generated code:
- the SWDD's spec defines the **behavioural contract BEFORE generation begins** (intent is
  fixed, not inferred by the model);
- **failing tests verify each unit of AI output against the contract**;
- the reinforced **Red → Green → Refactor** cycle keeps the contract holding each
  iteration (write failing test from the spec → let AI generate just enough to pass →
  refactor under green).
- Net: AI writes the code, but the **spec and tests — not the model — decide what ships**,
  and each passing unit stays traceable to a SWDD contract and a software ADR.

Source to cite on the slide: `augmentcode.com/guides/spec-tdd-shippable-ai-generated-code`
(the guide may be egress-blocked in this environment; build from this framing + standard
Red-Green-Refactor and attribute the source).

## 7. Content-addressable immutability

The mechanism that makes accepted artifacts trustworthy, using storage you already run:
- **Git is already a content-addressable Merkle store** — every file version is a blob
  addressed by the SHA-1 of its content; commits chain those hashes. Surface & enforce it.
- **Address by hash**: each ADR/document version = its Git blob SHA (== `git hash-object`).
- **Append-only manifest** (e.g. `.adr-manifest.json`): indexes versions by hash, locks
  the accepted version's hash, and records the upward cross-links from §4.
- **Enforce in CI** + branch protection + signed commits: block silent edits to accepted
  artifacts and any history rewrite.
- **Integrity ≠ authorization**: a hash proves content didn't change; *who may publish a
  new accepted version* still comes from reviews + signed commits + protected branches.
  Say this out loud — it earns credibility and pre-empts the obvious objection.

## 8. Federated architecture fit

For an org of autonomous teams with their own repos:
- distributed by default (no central store to bottleneck; no single point of failure);
- a **content hash means the same thing in every repo**, so cross-repo links are stable
  references, not drifting copies;
- **policy as code, not committee**: enterprise rules ship as a shared CI check +
  branch-protection profile every repo adopts;
- **subsidiarity**: decisions are made at the lowest competent altitude; higher altitudes
  constrain by *referencing* decisions, not by taking them.

## 9. The worked example & the "golden thread"

Pick ONE concrete example and carry it through every altitude. A strong default is a
regulated-industry mandate because the traceability payoff is vivid — e.g. **a bank
joining an instant-payments scheme** (drivers: PSD2 SCA, real-time sanctions/AML
screening, BCBS 239 auditability; ISO 20022 messaging; a 10-second settlement SLA). But
match the user's world.

Trace it as: **mandate → enterprise decision (EA ADR) → Solution Design Document + solution
ADRs → Software Design Document + software ADRs → signed commit (built with spec+TDD)**.

The **golden-thread slide** renders this as one diagram:
- a vertical **spine of documents** (enterprise decision → SDD → SWDD → commit), joined by
  upward arrows;
- **ADR chips** hanging to the side of their document, each with a hash/id, connected in;
- a legend: *every node is content-addressed by its hash; every edge is an upward link in
  the manifest; verification re-hashes the tree, so the whole thread is checkable in CI.*

Also show a **lifecycle/change** slide: a new mandate arrives → a silent edit to an
accepted artifact is blocked by CI → the author supersedes it (new version) → the change
cascades (SDD revised → SWDD updated; only the ADRs that actually change get new
versions) → original reasoning stays retrievable by hash. This proves immutability channels
change rather than blocking it.
