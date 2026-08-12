# Software Effort Estimation

## LifeLink — Blood Donor Registry & Emergency Matching System

**Author:** ISICHEI PHELIM CHIJIOKE (22424142) · **Date:** 12 August 2026 · **Technique:** Use Case Points (primary) triangulated with bottom-up expert estimation

---

## 1. Choice of Technique and Justification

**Primary technique: Use Case Points (UCP)** (Karner, 1993).

Why UCP was selected over the alternatives:

- **Fit to available inputs.** At estimation time the only reliable artefacts were the actor list and use cases derived from the SRS. UCP consumes exactly these. Function Point Analysis needs stable data-function/transaction-function counts (finer-grained than a 6-hour requirements phase can produce reliably), and COCOMO II needs a KLOC prediction, which is the *output* of development, not a known input — especially unstable for AI-assisted code generation.
- **Fit to process.** The system was specified use-case-first (three actors, well-bounded transactions), so UCP's classification maps one-to-one onto the SRS with no re-modelling.
- **Scope-cutting support.** UCP is additive per use case, so the effect of dropping or adding a feature on the estimate is immediate — exactly what a 48-hour hard deadline requires (see §7).
- **Story points** were rejected because they require historical team velocity, which a one-person, first-time AI-assisted project does not have.

**Secondary technique: bottom-up expert estimation** was used to sanity-check the UCP result (triangulation), because UCP's standard productivity factor (20 person-hours/UCP) is calibrated on conventional 1990s–2000s teams and must be re-calibrated for AI-assisted solo development (§5).

---

## 2. Use Case Identification and Classification

Use cases were derived from the SRS functional requirements. Classification follows standard UCP rules (Simple ≤ 3 transactions = 5 pts; Average 4–7 = 10 pts; Complex > 7 or algorithmically hard = 15 pts).

| # | Use case | Traces to | Class | Pts |
|---|---|---|---|---|
| UC1 | Register as donor | FR-A1, A6, D1 | Average | 10 |
| UC2 | Register hospital (pending verification) | FR-A2, A6 | Average | 10 |
| UC3 | Log in / log out | FR-A3, A7 | Simple | 5 |
| UC4 | Manage donor profile & availability (incl. eligibility computation) | FR-D2, D3 | Average | 10 |
| UC5 | View donation history | FR-D4 | Simple | 5 |
| UC6 | Create blood request (validation + triggers matching) | FR-R1, R2 | Complex | 15 |
| UC7 | Manage requests (view status, cancel, expiry) | FR-R3, R4, R6 | Average | 10 |
| UC8 | Fulfil request & record donations (starts rest period) | FR-R5 | Average | 10 |
| UC9 | Match donors & dispatch notifications (compatibility matrix + eligibility + region) | FR-M1–M3, M6 | Complex | 15 |
| UC10 | Respond to notification (pledge / decline; contact reveal) | FR-M4, NFR-S4 | Average | 10 |
| UC11 | Verify hospital (approve / reject) | FR-X1 | Simple | 5 |
| UC12 | Manage users (list, search, deactivate) | FR-X2 | Average | 10 |
| UC13 | View admin statistics dashboard | FR-X3, X4 | Average | 10 |
| UC14 | Deactivate own donor account | FR-D5 | Simple | 5 |

**Unadjusted Use Case Weight (UUCW)** = 4×5 + 8×10 + 2×15 = **130**

**Actors:** Donor, Hospital, Admin — all humans via a graphical interface → Complex, 3 pts each.

**Unadjusted Actor Weight (UAW)** = 3 × 3 = **9**

**UUCP = UUCW + UAW = 139**

---

## 3. Technical Complexity Factor (TCF)

| Factor | Description | Wt | Rating (0–5) | Score | Rationale |
|---|---|---|---|---|---|
| T1 | Distributed system | 2 | 3 | 6 | 3 tiers on 3 platforms (Vercel/Render/Atlas) |
| T2 | Performance objectives | 1 | 3 | 3 | Matching < 2 s (NFR-P1), not hard real-time |
| T3 | End-user efficiency | 1 | 4 | 4 | 2-minute registration, one-screen request form |
| T4 | Complex internal processing | 1 | 2 | 2 | Compatibility matrix is a lookup, not an algorithm |
| T5 | Reusable code required | 1 | 2 | 2 | Notification channel isolated for reuse; otherwise none |
| T6 | Easy to install | 0.5 | 3 | 1.5 | Env-var config; seed script |
| T7 | Easy to use | 0.5 | 4 | 2 | Public-facing donors; must be self-evident |
| T8 | Portability | 2 | 2 | 4 | Standard Node/Mongo; host-agnostic |
| T9 | Easy to change | 1 | 3 | 3 | NestJS modular structure (NFR-M1) |
| T10 | Concurrency | 1 | 2 | 2 | Ordinary web concurrency only |
| T11 | Security | 1 | 4 | 4 | JWT, RBAC, hashing, privacy gate (NFR-S1–S4) |
| T12 | Access for third parties | 1 | 0 | 0 | None this release |
| T13 | Special training | 1 | 1 | 1 | None beyond user manual |
| | **TFactor** | | | **34.5** | |

**TCF = 0.6 + (0.01 × 34.5) = 0.945**

---

## 4. Environmental Complexity Factor (ECF)

| Factor | Description | Wt | Rating (0–5) | Score | Rationale |
|---|---|---|---|---|---|
| E1 | Familiarity with the development process | 1.5 | 4 | 6 | Lifecycle prescribed by the brief and followed |
| E2 | Application (domain) experience | 0.5 | 3 | 1.5 | Domain researched during requirements phase |
| E3 | OO / stack experience | 1 | 5 | 5 | TypeScript across both tiers; AI assistance |
| E4 | Lead analyst capability | 0.5 | 4 | 2 | Requirements analysed before any code (per brief) |
| E5 | Motivation | 1 | 5 | 5 | Assessed individual project, hard deadline |
| E6 | Stable requirements | 2 | 5 | 10 | SRS baselined and frozen for the 48 h window |
| E7 | Part-time workers | −1 | 0 | 0 | Single full-time developer |
| E8 | Difficult programming language | −1 | 1 | −1 | Mainstream TypeScript |
| | **EFactor** | | | **28.5** | |

**ECF = 1.4 + (−0.03 × 28.5) = 0.545**

*(The very favourable ECF is the formal expression of stable frozen requirements + a motivated full-time developer with AI assistance — the two levers a 48-hour project depends on.)*

---

## 5. Effort Computation and Productivity Calibration

**Adjusted Use Case Points:**

> UCP = UUCP × TCF × ECF = 139 × 0.945 × 0.545 = **71.6 UCP**

**Productivity factor (PF).** Karner's default is 20 person-hours/UCP, which assumes a conventional team hand-writing all code, meetings, and communication overhead. Applied naively: 71.6 × 20 ≈ 1,432 person-hours (≈ 9 months for one person) — which correctly signals that this project would be **infeasible in 48 hours under conventional development**. This is precisely why the assignment permits AI assistance.

PF was therefore re-calibrated with a **timed pilot**: one representative vertical slice (UC3, log in/out — Simple, 5 UCP-weighted points ≈ 2.6 adjusted UCP) was fully specified, generated with AI, reviewed, tested and integrated in ≈ 1.3 hours → observed PF ≈ **0.5 h/UCP**. This factor absorbs AI code generation speed while still charging for the human activities AI does not remove: reviewing generated code, integration debugging, testing, deployment operations and documentation.

**Effort estimates:**

| Scope | Adjusted UCP | PF (h/UCP) | Person-hours |
|---|---|---|---|
| Must-have set only (UC1–UC4, UC6–UC12) | 61.3 | 0.5 | **≈ 31 h** |
| Must + Should (full SRS scope, UC1–UC14) | 71.6 | 0.5 | **≈ 36 h** |
| Rejected wider scope (＋SMS/e-mail, GPS proximity, password reset, screening questionnaire) | ≈ 97 | 0.5 | ≈ 49 h — **over budget, cut** |

**Estimated duration:** 48 elapsed hours, of which realistically **≈ 40 working hours** are available for one person (sleep, meals, breaks). Planned allocation follows the brief's recommended phases:

| Phase | Activity | Budget (h) |
|---|---|---|
| 1 | Planning & requirements (incl. this estimate) | 5 |
| 2 | Analysis & design | 5 |
| 3 | Implementation | 18 |
| 4 | Testing & refinement | 5 |
| 5 | Deployment | 3 |
| 6 | Documentation & submission | 4 |
| — | **Total planned** | **40** |

Estimated effort for full SRS scope (36 h) fits within capacity (40 h) with a **4-hour (~10%) contingency buffer**; the Should-set (~5 h of the 36) is the designated *drop list* if the buffer is consumed — Musts are built and verified first.

---

## 6. Assumptions and Constraints

**Assumptions:** A single developer working ~40 of the 48 hours; AI assistance available throughout; the pilot-derived PF of 0.5 h/UCP holds across use cases; free-tier hosting accounts already exist; requirements frozen after Phase 1 (any change re-enters via the change-control note in the maintenance plan).

**Constraints:** hard 48-hour ceiling (C1); one person (C2); zero budget (C3); fixed stack Next.js/NestJS/MongoDB (C4); no paid gateways (C5). The estimate deliberately excludes rework from requirement changes because requirements are frozen — the corresponding risk is carried by the contingency buffer instead.

**Estimation risks:** PF calibrated from a single pilot slice (small sample); free-tier deployment quirks are historically the worst-estimated activity — mitigated by budgeting deployment as its own phase and deploying a walking skeleton early in Phase 3.

---

## 7. How the Estimate Influenced Scope

1. **Feature cut (before design):** the candidate feature list initially included SMS/e-mail notifications, GPS proximity matching, self-service password reset and a donor screening questionnaire. Scored, this came to ≈ 97 UCP ≈ 49 h > 40 h capacity. These four items were moved to **Won't (this release)** in the SRS (§5.2–5.3), bringing scope to 71.6 UCP ≈ 36 h. This is a scope decision *made by the estimate*, not by preference.
2. **Priority ordering:** the Must set alone is ≈ 31 h, leaving ≈ 9 h of slack; Should items are scheduled strictly after the Must path is demonstrably working end-to-end.
3. **Architecture consequence:** because SMS/e-mail was cut *by the estimate* but is first on the evolution roadmap, the design isolates notification dispatch behind an interface (NFR-M1/FR-M7) so the cut does not become expensive to reverse — a deliberate, documented technical-debt decision.
4. **Buffer policy:** the 4-hour buffer is reserved for integration debugging and deployment; if untouched by Phase 5, it funds Should items in priority order (FR-X3 dashboard first, as it carries assessment value).

---

## 8. References

- Karner, G. (1993). *Resource Estimation for Objectory Projects*. Objective Systems SF AB.
- Cohn, M. (2005). *Agile Estimating and Planning* (for the triangulation rationale).
- Sommerville, I. (2016). *Software Engineering*, 10th ed., ch. 23 (Planning & estimation).
