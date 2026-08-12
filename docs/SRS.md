# Software Requirements Specification (SRS)

## LifeLink — Blood Donor Registry & Emergency Matching System

| | |
|---|---|
| **Document** | Software Requirements Specification v1.0 |
| **Project** | LifeLink — Blood Donor Registry & Emergency Matching System |
| **Author** | ISICHEI PHELIM CHIJIOKE (22424142) |
| **Date** | 12 August 2026 |
| **Status** | Baseline for 48-hour development window |
| **Method** | Individual work developed with AI assistance, per assignment brief |

---

## 1. Introduction

### 1.1 Purpose
This document specifies the functional and non-functional requirements of **LifeLink**, a web-based blood donor registry and emergency matching system. It is the baseline agreement of *what* the system shall do, against which design, implementation, testing and acceptance are performed. The intended readers are the developer, the QA tester/assessor, and future maintainers.

### 1.2 Problem Statement
When a hospital urgently needs blood of a specific type, staff typically resort to phone calls, WhatsApp broadcasts and radio announcements to find compatible donors. This process is slow, unreliable and untargeted: messages reach mostly incompatible or ineligible people, willing donors near the hospital are never discovered, and there is no record of who responded or donated. In emergencies (accidents, obstetric haemorrhage, surgery), the delay in locating a compatible, eligible donor directly endangers lives. National blood banks are frequently under-stocked, so direct donor recruitment remains a critical fallback — but it currently has no systematic tooling.

**LifeLink** solves this by maintaining a registry of voluntary donors (blood type, region, eligibility) and letting verified hospitals post blood requests. The system automatically identifies **compatible, eligible donors in the same region**, notifies them, collects their pledges, and lets the hospital track responses through to fulfilment — replacing hours of phone calls with a targeted broadcast that takes seconds.

### 1.3 Aim and Objectives
**Aim:** To develop and deploy a functional web application that connects hospitals needing blood with compatible, eligible, nearby voluntary donors in near real time.

**Objectives:**
1. Provide donor self-registration capturing blood type, region and contact details.
2. Provide verified hospitals with the ability to post, manage and close blood requests.
3. Automatically match requests to compatible donors using the medical blood-compatibility matrix, region and eligibility rules.
4. Notify matched donors and record their pledges (accept/decline).
5. Track donations to completion and automatically enforce the donor rest period.
6. Provide an administrator with hospital verification, user management and system statistics.
7. Deploy the system publicly with role-based security, within the 48-hour window.

### 1.4 Definitions, Acronyms and Abbreviations
| Term | Meaning |
|---|---|
| ABO/Rh | The blood group system (A, B, AB, O; Rhesus + / −) |
| Compatibility matrix | The medically defined mapping of which donor blood types can give to which recipient types |
| Eligibility | A donor is eligible if available, and their last whole-blood donation was ≥ 90 days ago |
| Pledge | A donor's positive response to a request notification ("I will donate") |
| MoSCoW | Prioritisation: Must / Should / Could / Won't (this release) |
| UCP | Use Case Points (effort-estimation technique) |
| JWT | JSON Web Token (stateless authentication) |
| SPA/SSR | Single-page application / server-side rendering |
| FR / NFR | Functional / Non-functional requirement |

### 1.5 References
1. Assignment brief: *48-Hour Advanced Software Engineering Individual Project* (course handout).
2. Karner, G. (1993). *Resource Estimation for Objectory Projects* — Use Case Points method.
3. Sommerville, I. (2016). *Software Engineering*, 10th ed. — requirements engineering & evolution.
4. WHO Blood Donor Selection Guidelines (donor eligibility intervals) — used to justify the 90-day rest rule.
5. IEEE Std 830-1998 (structure of this SRS, adapted).

### 1.6 Overview of Document
Section 2 describes the product context, stakeholders and constraints. Section 3 lists functional requirements with MoSCoW priorities. Section 4 lists non-functional requirements. Section 5 records the prioritisation analysis and the 48-hour scope boundary that follows from the effort estimate (see companion document *Effort_Estimation*).

---

## 2. Overall Description

### 2.1 Product Perspective
LifeLink is a new, self-contained three-tier web system:

- **Presentation tier:** Next.js (React) responsive web front-end.
- **Application tier:** NestJS (Node.js/TypeScript) REST API implementing business rules.
- **Data tier:** MongoDB (Atlas) document database.

It has no upstream/downstream system dependencies in this release; e-mail/SMS gateways are explicitly deferred (§5.3, and Technical Debt register).

### 2.2 Stakeholders and User Classes

| Stakeholder | Interest / Stake | Interaction |
|---|---|---|
| **Donors** (general public, 17–65) | Want to help; need low-effort sign-up, relevant (not spammy) alerts, and privacy of their contact data | Primary user (Donor role) |
| **Hospital / blood-bank staff** | Need compatible donors fast; need to trust that responders are real and eligible | Primary user (Hospital role) |
| **System administrator** (registry operator, e.g. national blood service or NGO) | Needs to keep the registry trustworthy: verify hospitals, remove abuse, monitor activity | Primary user (Admin role) |
| **Patients** | Ultimate beneficiaries; do not use the system directly | Indirect |
| **QA tester / course assessor** | Must be able to exercise every role via test credentials | Evaluator |
| **Developer/maintainer** | Needs maintainable, documented, testable code | Builder |

**User characteristics:** donors are assumed to have basic smartphone/web literacy and low tolerance for long forms (drives NFR-U1, FR-D1 "≤ 2 minutes to register"). Hospital staff work under time pressure (drives the one-screen request form and at-a-glance match list).

### 2.3 Operating Environment
- Client: modern evergreen browsers (Chrome, Firefox, Safari, Edge), desktop and mobile viewports.
- Server: Node.js 20+ on Render (backend) and Vercel (frontend); MongoDB Atlas free tier.
- Public internet deployment; HTTPS provided by the hosting platforms.

### 2.4 Constraints
- **C1 — Time:** the complete lifecycle (requirements → deployment → documentation) must fit in 48 hours; this is the dominant constraint and drives all scoping decisions (§5).
- **C2 — Team size:** one developer working with AI assistance.
- **C3 — Cost:** free-tier hosting only (Vercel, Render, Atlas); free tiers may cold-start (documented as a deployment limitation).
- **C4 — Stack:** Next.js + NestJS + MongoDB (selected by the developer; defensible mainstream stack).
- **C5 — No paid third-party gateways:** real SMS/e-mail delivery is out of scope; notifications are in-app.
- **C6 — Compliance:** the system stores personal health-adjacent data (blood type, phone); passwords must be hashed and contact details only revealed to hospitals after a donor pledges.

### 2.5 Assumptions and Dependencies
- A1: Donors self-report their blood type; hospitals always confirm type by lab test before transfusion (the system is a *recruitment* tool, not a clinical decision tool — reflected in an on-screen disclaimer, FR-M5).
- A2: Region granularity (e.g. "Greater Accra") is sufficient for a first release; GPS proximity is future evolution.
- A3: The 90-day whole-blood rest period is a reasonable default (WHO guidance range 8–16 weeks).
- A4: Free-tier hosting remains available and public for the assessment period.

---

## 3. Functional Requirements

Requirements use "shall" language. **Priority** is MoSCoW. **ID** convention: FR-\<module\>\<n\>.

### 3.1 Authentication & Authorisation (module A)

| ID | Requirement | Priority |
|---|---|---|
| FR-A1 | The system shall allow a visitor to register as a **Donor** with name, e-mail, password, phone, blood type (A+, A−, B+, B−, AB+, AB−, O+, O−), region, and optional last-donation date. | **Must** |
| FR-A2 | The system shall allow a visitor to register a **Hospital** account with hospital name, e-mail, password, phone and region; the account shall remain **unverified** (cannot post requests) until approved by an Admin. | **Must** |
| FR-A3 | The system shall authenticate users by e-mail + password and issue a signed JWT on success. | **Must** |
| FR-A4 | The system shall store passwords only as bcrypt hashes (never plaintext). | **Must** |
| FR-A5 | The system shall enforce role-based access control (Donor / Hospital / Admin) on every API endpoint; a request with a missing/invalid/foreign-role token shall be rejected with 401/403. | **Must** |
| FR-A6 | The system shall validate all registration/login inputs server-side (e-mail format, password ≥ 8 chars, blood type from the fixed list, required fields) and return field-level error messages. | **Must** |
| FR-A7 | The system shall allow a logged-in user to log out (client token disposal). | **Must** |
| FR-A8 | The system shall support password reset via e-mail link. | **Won't (this release)** — no mail gateway (C5); admin can assist manually. |

### 3.2 Donor Management (module D)

| ID | Requirement | Priority |
|---|---|---|
| FR-D1 | Donor registration (FR-A1) shall be completable in a single form of ≤ 10 fields. | **Must** |
| FR-D2 | A donor shall be able to view and edit their profile (phone, region, availability toggle, last-donation date). | **Must** |
| FR-D3 | The system shall compute and display the donor's **eligibility status**: *Eligible* if availability = on AND (no last-donation date OR last donation ≥ 90 days ago); otherwise *Resting until \<date\>* or *Unavailable*. | **Must** |
| FR-D4 | A donor shall be able to view their donation history (date, hospital, request reference). | **Should** |
| FR-D5 | A donor shall be able to deactivate (soft-delete) their account, removing them from all future matching. | **Should** |

### 3.3 Blood Requests (module R)

| ID | Requirement | Priority |
|---|---|---|
| FR-R1 | A **verified** hospital shall be able to create a blood request specifying: blood type needed, units, urgency (Critical / Urgent / Routine), region (defaults to hospital's), needed-by date, and optional note. | **Must** |
| FR-R2 | The system shall validate requests (units 1–20, needed-by not in the past, blood type from fixed list). | **Must** |
| FR-R3 | A hospital shall be able to view its requests with live status: Open / Partially pledged / Fulfilled / Expired / Cancelled. | **Must** |
| FR-R4 | A hospital shall be able to cancel an open request; matched donors' pending notifications shall be withdrawn. | **Must** |
| FR-R5 | A hospital shall be able to mark a request **Fulfilled**, and record which pledged donors actually donated; recording a donation shall set that donor's last-donation date to the donation date (starting their 90-day rest period). | **Must** |
| FR-R6 | Requests past their needed-by date shall automatically be treated as **Expired** and stop matching. | **Should** |

### 3.4 Matching & Notification (module M)

| ID | Requirement | Priority |
|---|---|---|
| FR-M1 | On request creation, the system shall compute the matching donor set: donors whose blood type **can donate to** the requested type per the standard ABO/Rh compatibility matrix, AND whose region equals the request region, AND who are eligible per FR-D3, AND whose account is active. | **Must** |
| FR-M2 | The compatibility matrix shall implement, for each recipient type, exactly the medically valid donor set (e.g. recipient AB+ ← all types; recipient O− ← O− only; recipient A+ ← A+, A−, O+, O−; etc.). | **Must** |
| FR-M3 | Each matched donor shall receive an **in-app notification** showing hospital name, blood type, urgency, needed-by date and note — but **not** patient details. | **Must** |
| FR-M4 | A notified donor shall be able to respond **Pledge** ("I will donate") or **Decline**; the hospital shall see the live list of pledged donors with their contact phone (contact is revealed **only after** a pledge). | **Must** |
| FR-M5 | Every matching/notification screen shall display the disclaimer that blood type is self-reported and must be confirmed by the hospital laboratory. | **Must** |
| FR-M6 | If a request's region yields zero matches, the hospital shall be shown this immediately with a suggestion to broaden the region. | **Should** |
| FR-M7 | The system shall send SMS/e-mail copies of notifications. | **Won't (this release)** — C5; in-app only. Architecture shall isolate notification dispatch behind an interface so channels can be added (see Future Evolution). |

### 3.5 Administration (module X)

| ID | Requirement | Priority |
|---|---|---|
| FR-X1 | An admin shall be able to view pending hospital registrations and **approve/reject** them; only approved hospitals can post requests (FR-R1). | **Must** |
| FR-X2 | An admin shall be able to list, search and deactivate/reactivate any user account. | **Must** |
| FR-X3 | An admin shall see a dashboard of system statistics: total donors (by blood type), hospitals, open requests, pledges, fulfilled requests. | **Should** |
| FR-X4 | An admin shall be able to view all requests across hospitals. | **Should** |
| FR-X5 | The system shall seed one admin account at deployment (credentials supplied to the assessor). | **Must** |

---

## 4. Non-Functional Requirements

| ID | Category | Requirement | Priority |
|---|---|---|---|
| NFR-S1 | Security | All API access (except registration/login) requires a valid JWT; role checks enforced server-side on every route. | **Must** |
| NFR-S2 | Security | Passwords hashed with bcrypt (cost ≥ 10); JWT secret held in environment variables, never in the repository. | **Must** |
| NFR-S3 | Security | All server input validated (whitelist DTO validation); NoSQL-injection-safe queries via ODM; CORS restricted to the frontend origin. | **Must** |
| NFR-S4 | Privacy | Donor phone numbers are visible to a hospital only after that donor pledges to that hospital's request. | **Must** |
| NFR-P1 | Performance | Matching computation for a request completes in < 2 s for a registry of 10,000 donors (indexed query on bloodType + region + flags). | **Should** |
| NFR-P2 | Performance | Interactive pages reach usable state in < 3 s on a typical connection (excluding free-tier cold start, which is documented). | **Should** |
| NFR-U1 | Usability | Donor registration completable in ≤ 2 minutes; all forms give inline validation feedback. | **Must** |
| NFR-U2 | Usability | The UI is responsive from 360 px (mobile) to desktop. | **Must** |
| NFR-A1 | Availability | The deployed system is publicly reachable for the whole assessment period; cold-start delay on free tier is acceptable and documented. | **Must** |
| NFR-M1 | Maintainability | Backend organised in NestJS feature modules (auth, users, requests, matching, notifications, admin) with the compatibility matrix isolated in one pure, unit-tested function. | **Must** |
| NFR-M2 | Maintainability | Repository contains README covering local setup, environment variables and deployment; code in TypeScript on both tiers. | **Must** |
| NFR-T1 | Testability | Business rules (compatibility, eligibility) implemented as pure functions unit-testable without a database. | **Must** |
| NFR-C1 | Compatibility | Works on latest Chrome, Firefox, Edge, Safari without polyfills. | **Should** |

---

## 5. Requirements Prioritisation and Scope

### 5.1 Prioritisation method
MoSCoW was applied with two ranking criteria: **(1) criticality to the core value loop** — a request must be able to travel *donor registered → request posted → match → notify → pledge → fulfil*; **(2) assessment coverage** — features demonstrating auth, RBAC, validation, business logic and admin workflows rank above conveniences. The effort estimate (companion document) showed ~20% headroom below capacity for the Must set, which is what permits the Should set to be attempted after the Musts are demonstrably working.

### 5.2 Priority summary

| Priority | Requirements | Share |
|---|---|---|
| Must | FR-A1–A7, FR-D1–D3, FR-R1–R5, FR-M1–M5, FR-X1, FR-X2, FR-X5; NFR-S1–S4, U1, U2, A1, M1, M2, T1 | ~70% |
| Should | FR-D4, D5, R6, M6, X3, X4; NFR-P1, P2, C1 | ~25% |
| Could | (deliberately none — 48 h leaves no honest room for Could items) | — |
| Won't (this release) | FR-A8 (password reset), FR-M7 (SMS/e-mail) | ~5% |

### 5.3 Out of scope (this release)
SMS/e-mail delivery, GPS-based proximity matching, multi-language UI, donor medical screening questionnaires, blood-bank stock management, mobile apps, password reset self-service, analytics beyond the admin dashboard. Each appears in the Future Evolution plan; SMS/e-mail and password reset are additionally tracked as deliberate technical debt.

### 5.4 Acceptance criteria (system level)
The release is acceptable when: (1) a new donor can register, log in and see their eligibility; (2) an admin can approve a hospital; (3) the approved hospital can post a request and immediately see matched-donor count; (4) a compatible eligible donor in the same region receives the notification and pledges; (5) the hospital sees the pledge with contact details and can mark the donation, which puts the donor into a 90-day rest state; (6) all of this works on the live deployment with the supplied test credentials.

---

*End of SRS v1.0. Companion documents: Effort_Estimation (Use Case Points), Design Specification, Testing Report, Technical Debt Plan.*
