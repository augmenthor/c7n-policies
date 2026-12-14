# ADR review & governance operating model

An operating model for reviewing Architectural Decision Records **on an ongoing
basis** — not only at the moment they are written, but across their whole life.
It defines the **process**, the **roles (RACI)**, the **review rubric**, and a
**standing revalidation cadence** for accepted ADRs, and it adds a small,
explicit **state machine** (including an `In Review` transient state).

This document is itself governed by the process it describes: change it by
raising an ADR or a PR against this file and reviewing it the same way.

---

## 1. Why the basic workflow needed improvement

The starting point was a five-step flow:

> 1. Draft the ADR in a branch using the template.
> 2. Review in PR with the Architecture Steward and affected teams.
> 3. Decide — Steward marks Accepted, Rejected, or returns for revision.
> 4. Merge. The ADR is now the system of record.
> 5. Reference the ADR from code, specs, and downstream decisions.

It is a sound spine, but it has six gaps:

| # | Gap in the basic flow | What this model adds |
|---|---|---|
| 1 | **One review weight for everything** — a one-line reversible choice gets the same ceremony as an irreversible enterprise bet. | **Intake & triage** by impact × reversibility → a *Fast / Standard / Deep* track (§5). |
| 2 | **No explicit "being reviewed" state** — you cannot tell "drafted, nobody looking" from "actively under review". | An explicit **`In Review`** transient state in the lifecycle (§3). |
| 3 | **Nothing happens after merge** — accepted ADRs are never re-examined, so `Deprecated` / `Superseded` never fire systematically. | A **standing revalidation cadence** with time- and event-based triggers (§7). |
| 4 | **"Steward + affected teams" is vague** — unclear who decides, who is merely consulted, and who decides *what*. | A **RACI** with **decision rights by altitude** (EA/SA/SW) and subsidiarity (§4). |
| 5 | **"Review in PR" has no definition of good** — no entry bar, no scored criteria, no exit bar. | A **Definition of Ready**, a **review rubric/scorecard**, and a **Definition of Done** (§6). |
| 6 | **Reviews can stall, and the record can rot** — no SLAs, no append-only guarantee, no automated gate. | **SLAs + escalation** (§8), **CI gates** tied to the immutability verifier (§9), and **metrics** (§10). |

---

## 2. Principles

1. **Decide at the lowest competent altitude** (subsidiarity). An ADR is owned
   and decided where the decision actually bites — software-level choices do not
   need enterprise sign-off.
2. **Review weight follows risk, not habit.** Reversible, local decisions move
   fast; irreversible or enterprise-wide ones get depth. Optimise for the cost of
   being wrong, not for uniform ceremony.
3. **Accepted is immutable; the record is append-only.** An accepted ADR is
   never edited in place. It is reaffirmed, deprecated, or superseded — and each
   of those is a new, hash-addressable entry (see `../immutability/README.md`).
4. **Everything points upward and stays traceable.** Every ADR links to its
   parent (a Solution/Software Design Document or a higher-altitude ADR). A review
   that breaks traceability fails.
5. **The review is not the decision.** A review can accept, reject, *or send
   back for revision* — and for accepted ADRs it can reaffirm without changing
   status at all. Deciding is one possible outcome of reviewing.
6. **Governance is itself versioned and reviewed.** This model, the template,
   and the rubric change only through the same PR + review path.

---

## 3. Lifecycle & state machine

The basic flow had `Draft → (review) → Accepted/Rejected`. This model makes the
"review" explicit and adds the post-acceptance loop that keeps the record honest.

**States**

| State | Kind | Meaning |
|---|---|---|
| `Draft` | working | Being written on a branch; no PR, or PR not yet ready. |
| `Proposed` | working | PR open, **Definition of Ready** met, mechanical checks green. |
| `In Review` | **transient** | Reviewers assigned; actively under examination. |
| `Accepted` | resting | Decision ratified. **Immutable.** System of record. |
| `Rejected` | terminal | Decision declined, with recorded rationale. |
| `Deprecated` | terminal | No longer applies; not replaced. |
| `Superseded` | terminal | Replaced by a newer ADR (link recorded both ways). |
| `Under Revalidation` | **transient** | An accepted ADR is being re-examined on cadence or on an event trigger. |

> **On a `Reviewed` status:** there is deliberately **no** persistent `Reviewed`
> state. "Reviewed and then what?" is ambiguous. Review is an *activity* that
> resolves to a decision; the only review-related states that persist on the
> record are the two **transient** ones (`In Review`, `Under Revalidation`),
> which always move on.

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Proposed: PR ready (DoR met, CI green)
    Proposed --> InReview: reviewers assigned / triaged
    InReview --> Draft: return for revision
    InReview --> Accepted: decision = accept
    InReview --> Rejected: decision = reject
    Accepted --> UnderRevalidation: cadence or event trigger
    UnderRevalidation --> Accepted: reaffirm (annotate only)
    UnderRevalidation --> Deprecated: no longer applies
    UnderRevalidation --> Superseded: replaced by new ADR
    Accepted --> Deprecated: direct event (e.g. EOL)
    Accepted --> Superseded: direct event (new ADR)
    Rejected --> [*]
    Deprecated --> [*]
    Superseded --> [*]

    InReview : In Review (transient)
    UnderRevalidation : Under Revalidation (transient)
```

`Superseded` is special: it does not end the thread, it **forks** it — a new ADR
enters at `Draft` and runs the whole process, and on its acceptance the
supersede/superseded-by links are written on both records.

---

## 4. Roles & RACI

### Roles

| Role | Who | Responsibility |
|---|---|---|
| **Author** | Proposer (any engineer/architect) | Writes the ADR, does triage, drives it through review, incorporates feedback. |
| **Architecture Steward** | Named facilitator of the practice | Owns the *process* (not the decision): triage sign-off, assigns reviewers, enforces SLAs, maintains the manifest, schedules revalidation. |
| **Deciding Authority** | Depends on altitude (below) | Holds decision rights: accepts / rejects / returns. **Accountable** for the decision. |
| **Reviewers** | Affected teams + SMEs (security, data, SRE, cost/compliance) | Examine against the rubric; raise concerns; recommend. **Consulted.** |
| **Informed** | Downstream teams, wider practice | Notified of accepted/deprecated/superseded outcomes. |

### Decision rights by altitude (subsidiarity)

The Deciding Authority is set by **where the ADR sits**, so decisions are made as
low as competently possible and only escalate when scope demands:

| Altitude | ADR anchors to | Deciding Authority | Steward role |
|---|---|---|---|
| **Enterprise (EA)** | An enterprise standard / capability | Enterprise Architect or **Architecture Review Board (ARB)** | Facilitates ARB |
| **Solution (SA)** | A **Solution Design Document (SDD)** | Solution Architect (owner of the SDD) | Facilitates review |
| **Software (SW)** | A **Software Design Document (SWDD)** | Tech Lead / Software Architect (owner of the SWDD) | Facilitates review |

### RACI matrix

> **R** = Responsible (does the work) · **A** = Accountable (owns the outcome,
> exactly one) · **C** = Consulted (two-way) · **I** = Informed (one-way)

| Activity | Author | Steward | Deciding Authority | Reviewers | Informed |
|---|:--:|:--:|:--:|:--:|:--:|
| Draft the ADR | **R/A** | I | I | C | — |
| Triage / classify (track + altitude) | **R** | **A** | C | — | — |
| Open PR, meet Definition of Ready | **R/A** | I | I | I | — |
| Conduct review against rubric | C | **R** | C | **R** | — |
| **Decide** (accept / reject / return) | I | C | **R/A** | C | — |
| Merge & set status + manifest | **R** | **A** | I | — | I |
| Announce outcome | — | **R/A** | I | — | **I** |
| Schedule standing revalidation | — | **R/A** | C | — | — |
| Conduct revalidation | C | **R** | **A** | C | I |

---

## 5. Intake & triage — size the review to the risk

Before review, the Author classifies the ADR on two axes. The Steward confirms
the classification; it sets the **review track** and therefore the quorum, the
reviewers, and the SLA.

**Axis 1 — Reversibility (cost of being wrong):**
- *Two-way door* — cheaply reversible later.
- *One-way door* — expensive or impractical to undo.

**Axis 2 — Blast radius:**
- *Local* — one team/service.
- *Cross-team* — multiple teams or a shared contract.
- *Enterprise* — org-wide standard, security, compliance, or cost posture.

| Track | When | Reviewers / quorum | Target SLA |
|---|---|---|---|
| **Fast** | Two-way door **and** Local | 1 peer reviewer + Steward sign-off (async PR) | 2 business days |
| **Standard** | Cross-team, **or** one-way-door but Local | Affected-team reviewers + SME(s); Deciding Authority ratifies | 5 business days |
| **Deep** | Enterprise, **or** any one-way door with cross-team+ reach | ARB / broader quorum + mandatory Security & Risk sign-off | 10 business days, scheduled session |

The track is recorded on the ADR (and in the manifest). Fast-track still produces
a real ADR — it just skips the ceremony, not the record.

---

## 6. The review process

```mermaid
flowchart TD
    A[Draft ADR on branch<br/>using the template] --> B{Definition of Ready met?}
    B -- no --> A
    B -- yes --> C[Open PR → status: Proposed<br/>CI mechanical gate runs]
    C --> D{CI gate green?}
    D -- no --> A
    D -- yes --> E[Triage: track + altitude<br/>Steward assigns reviewers<br/>→ status: In Review]
    E --> F[Review against the rubric<br/>Reviewers + SMEs comment]
    F --> G{Deciding Authority verdict}
    G -- return for revision --> A
    G -- reject --> H[status: Rejected<br/>rationale recorded · merge record]
    G -- accept --> I[status: Accepted<br/>set status, update manifest,<br/>lock accepted hash]
    I --> J[Merge — system of record]
    J --> K[Reference from code, specs,<br/>downstream ADRs · announce]
    K --> L[Enter standing revalidation §7]
```

### Definition of Ready (entry bar — gate into review)

An ADR may move from `Draft` to `Proposed`/`In Review` only when **all** hold:

- [ ] Template complete — context, decision drivers, options, decision, consequences.
- [ ] **≥ 2 genuine options** considered, with trade-offs (not one option + strawmen).
- [ ] **Upward link present and resolvable** — to the parent SDD/SWDD or higher ADR.
- [ ] Classification done (track + altitude) and recorded.
- [ ] No unresolved conflict with an existing accepted ADR — or an explicit supersession is declared.
- [ ] CI mechanical gate green (§9).

### Review rubric / scorecard

Each dimension is rated **Pass / Concern / Fail**. **Any `Fail` blocks
acceptance**; `Concern` must be resolved or explicitly accepted-with-rationale by
the Deciding Authority.

| # | Dimension | What "Pass" looks like |
|---|---|---|
| 1 | **Problem & context** | The forces and constraints are stated; a reader understands *why now*. |
| 2 | **Options & trade-offs** | Real alternatives, each with honest pros/cons. |
| 3 | **Decision clarity** | One unambiguous decision, not a menu. |
| 4 | **Consequences** | Both positive *and* negative/accepted-cost consequences are named. |
| 5 | **Traceability** | Upward link valid; downstream impact identified. |
| 6 | **Consistency** | No silent conflict with accepted ADRs; supersession declared if any. |
| 7 | **NFRs (altitude-appropriate)** | Security, scalability, cost, compliance addressed where relevant. |
| 8 | **Reversibility** | Door type stated and matches the chosen track. |
| 9 | **Record hygiene** | Template fields filled; manifest updated; IDs/links well-formed. |

### Verdict space (the review is not just a yes/no)

- **Accept** → `Accepted`
- **Reject** → `Rejected` (rationale recorded; the record is kept, not deleted)
- **Return for revision** → back to `Draft` (the loop that proves review ≠ decide)
- **Defer** → parked with a named blocker and a re-review date

### Definition of Done (exit bar — accept)

- [ ] Rubric passed (no `Fail`; `Concern`s resolved or signed off).
- [ ] Decision + decider + date recorded on the ADR.
- [ ] Status set to `Accepted`; **accepted content hash locked** in the manifest.
- [ ] Supersession links written on both records (if applicable).
- [ ] Merged; outcome announced to Informed parties.
- [ ] Revalidation tier assigned (§7).

---

## 7. Standing revalidation cadence (the "moving forward" part)

Acceptance is not the end of the decision's life. Revalidation is the ongoing
review that keeps the accepted set *true*, and it is what actually drives
`Deprecated` and `Superseded`.

### Triggers

**Time-based** — by risk tier set at acceptance:

| Tier | Example | Revalidation cadence |
|---|---|---|
| Load-bearing / one-way-door / enterprise | Core platform, security, data-residency | **Annually** |
| Cross-team | Shared contracts, integration patterns | **Every 18–24 months** |
| Local / two-way-door | Team-internal, easily reversed | **Event-driven only** |

**Event-based** — revalidate off-cycle when any of these occur:

- A new ADR proposes to **supersede** it.
- An **incident / post-mortem** cites the decision as a contributing factor.
- A **dependency or platform reaches EOL**, or a major version shift lands.
- **Strategy, org, or compliance** change invalidates a decision driver.
- The parent **SDD/SWDD** is revised.

### What a revalidation does

The ADR moves to `Under Revalidation` (transient). The Deciding Authority (or
their successor) answers one question: *does this decision still hold, given what
we now know?* Outcomes:

- **Reaffirm** → back to `Accepted`; append a `revalidated: <date>` annotation.
  The accepted body is **never edited** — only annotated.
- **Deprecate** → `Deprecated`, with a reason.
- **Supersede** → open a new ADR (`Draft`); on its acceptance, write the
  supersede/superseded-by links on both.

The Steward owns scheduling (a backlog of due revalidations) and reports on
overdue ones (§10).

---

## 8. SLAs, quorum & escalation

- **SLAs** are per track (§5). The clock starts at `In Review`.
- **Quorum**: Fast = 1 reviewer + Steward; Standard = the named affected-team
  reviewers + required SMEs; Deep = ARB quorum + Security & Risk sign-off.
- **Stalled review**: if an SLA is breached, the Steward escalates to the
  Deciding Authority; a Deep-track breach escalates to the ARB chair.
- **Disagreement**: reviewers advise; the **Deciding Authority decides**.
  Unresolved dissent is escalated **one altitude up** (SW→SA→EA/ARB) and the
  dissent is recorded on the ADR. Decisions are not made by reviewer veto.

---

## 9. Automation & CI gates

Mechanical checks run **before** human review so reviewers spend their attention
on judgement, not on bookkeeping. These are required status checks on the PR:

- Template fields present; ADR ID and file name well-formed.
- **Upward links resolve** to a real parent artifact.
- **Manifest updated** for this change.
- **Accepted ADRs are unchanged** — the immutability verifier
  (`scripts/verify-adr-immutability.mjs`, wired in
  `.github/workflows/adr-immutability.yml`) fails the build on any silent edit to
  an accepted record.
- Branch protection + signed commits on the ADR branch.

Human review opens only once the gate is green. See
`../immutability/README.md` for how the content-addressable guarantee works.

---

## 10. Health metrics

Track the process, review it quarterly, and tune the tracks/cadence from the data:

- **Lead time to decision** per track (p50/p90) vs. SLA.
- **Return-for-revision rate** (too high → template/DoR unclear; near zero → rubber-stamping).
- **Revalidation backlog** — count and age of overdue revalidations.
- **Supersession rate & time-to-supersede** — how fast the record self-corrects.
- **Traceability coverage** — % of accepted ADRs with a valid upward link.
- **Escalation rate** — how often decisions leave their home altitude.

---

## 11. How the improved model maps to the original five steps

| Original step | Becomes | Key additions |
|---|---|---|
| 1. Draft in a branch | §6 Draft + **Definition of Ready** | Entry bar; mandatory upward link; ≥2 options. |
| 2. Review in PR with Steward + teams | §5 Triage + §6 **In Review** against the **rubric** | Risk-based track; explicit transient state; scorecard; SMEs. |
| 3. Steward decides | §4 **Decision rights by altitude** + §6 verdict space | Right decider per altitude; "return" and "defer" as first-class outcomes. |
| 4. Merge = system of record | §6 DoD + §9 **CI gates** | Hash lock, manifest update, immutability enforcement. |
| 5. Reference downstream | §7 **Standing revalidation** + §10 metrics | Ongoing re-examination; drives Deprecated/Superseded; process metrics. |

---

## 12. Appendix — transition quick reference

| From | Event | To |
|---|---|---|
| Draft | DoR met, CI green, PR opened | Proposed |
| Proposed | Reviewers assigned / triaged | In Review |
| In Review | Return for revision | Draft |
| In Review | Accept | Accepted |
| In Review | Reject | Rejected |
| Accepted | Cadence due / event trigger | Under Revalidation |
| Under Revalidation | Reaffirm | Accepted (annotated) |
| Under Revalidation | No longer applies | Deprecated |
| Under Revalidation | Replaced | Superseded (+ new ADR at Draft) |
| Accepted | Direct EOL/strategy event | Deprecated |
| Accepted | New ADR accepted | Superseded |
