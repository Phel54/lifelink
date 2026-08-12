# System Analysis & Design Specification

## LifeLink — Blood Donor Registry & Emergency Matching System

**Author:** ISICHEI PHELIM CHIJIOKE (22424142) · **Date:** 12 August 2026 · **Version:** 1.0
**Inputs:** SRS v1.0 (baselined), Effort Estimation (UCP). **Outputs:** architecture, UML models, database design, API contract, wireframes, design-time technical-debt watchlist.

---

## 1. Architecture

### 1.1 Architectural style
A **three-tier client–server architecture** with a stateless REST API:

- **Presentation tier** — Next.js 14 (React, App Router) responsive web app. Talks only to the API over HTTPS/JSON.
- **Application tier** — NestJS (Node 20, TypeScript) REST API. Owns *all* business rules: RBAC, validation, the compatibility matrix, eligibility, request lifecycle. Stateless (JWT), so it can scale horizontally later.
- **Data tier** — MongoDB Atlas. Document model fits the read-mostly, aggregate-shaped data (a request with its notifications; a user with role-specific fields).

**Why this style:** it directly satisfies NFR-M1 (modular maintainability), NFR-S1 (server-side enforcement — the browser is never trusted), and the deployment constraint C3 (each tier has a free-tier host: Vercel / Render / Atlas). A monolith with server-rendered views would deploy faster but was rejected because the brief's evolution requirements (mobile app, SMS channel) need an API-first design.

### 1.2 Deployment view

```mermaid
flowchart LR
    subgraph Client["User's browser / phone"]
        B[Next.js UI]
    end
    subgraph Vercel["Vercel (free tier)"]
        FE[Next.js app<br/>SSR + static assets]
    end
    subgraph Render["Render (free tier)"]
        API[NestJS REST API<br/>JWT · RBAC · validation<br/>matching engine]
    end
    subgraph Atlas["MongoDB Atlas (free tier)"]
        DB[(MongoDB<br/>users · requests<br/>notifications · donations)]
    end
    B -->|HTTPS| FE
    B -->|HTTPS JSON<br/>Authorization: Bearer JWT| API
    API -->|Mongoose ODM<br/>TLS| DB
```

**Trust boundary:** everything left of the API is untrusted. CORS on the API is restricted to the Vercel origin (NFR-S3).

### 1.3 Component view (application tier)

```mermaid
flowchart TB
    subgraph NestJS["NestJS API"]
        AUTH[AuthModule<br/>register · login · JWT strategy]
        USERS[UsersModule<br/>donor & hospital profiles · eligibility]
        REQ[RequestsModule<br/>request lifecycle · state machine]
        MATCH[MatchingModule<br/>compatibility matrix — pure functions]
        NOTIF[NotificationsModule<br/>dispatch · respond<br/>«interface» NotificationChannel]
        ADMIN[AdminModule<br/>verification · user mgmt · stats]
        COMMON[Common<br/>guards · DTO validation pipes · filters]
    end
    AUTH --> USERS
    REQ --> MATCH
    REQ --> NOTIF
    ADMIN --> USERS
    ADMIN --> REQ
    COMMON -.applies to all.-> AUTH & USERS & REQ & NOTIF & ADMIN
    NOTIF -->|today: InApp<br/>future: SMS · Email| CH[(channel impls)]
```

`NotificationChannel` is deliberately an interface with a single `InAppChannel` implementation — the design decision that keeps the estimate-driven SMS/e-mail cut cheap to reverse (Effort Estimation §7.3).

---

## 2. Use-Case Model

```mermaid
flowchart LR
    DONOR([Donor])
    HOSP([Hospital])
    ADMIN([Admin])
    subgraph LifeLink
        UC1(UC1 Register as donor)
        UC2(UC2 Register hospital)
        UC3(UC3 Log in / out)
        UC4(UC4 Manage profile & availability)
        UC5(UC5 View donation history)
        UC14(UC14 Deactivate account)
        UC10(UC10 Respond to notification)
        UC6(UC6 Create blood request)
        UC7(UC7 Manage requests)
        UC8(UC8 Fulfil request & record donations)
        UC9(UC9 Match & notify donors)
        UC11(UC11 Verify hospital)
        UC12(UC12 Manage users)
        UC13(UC13 View statistics)
    end
    DONOR --- UC1 & UC3 & UC4 & UC5 & UC10 & UC14
    HOSP --- UC2 & UC3 & UC6 & UC7 & UC8
    ADMIN --- UC3 & UC11 & UC12 & UC13
    UC6 -.«include».-> UC9
    UC8 -.«include».-> UC7
```

*(UC9 is system-initiated — triggered by UC6, not invoked directly by an actor.)*

## 3. Domain / Class Model

```mermaid
classDiagram
    class User {
        <<abstract>>
        +ObjectId id
        +string name
        +string email  «unique»
        +string passwordHash
        +Role role
        +string phone
        +string region
        +bool isActive
        +Date createdAt
    }
    class Donor {
        +BloodType bloodType
        +bool available
        +Date lastDonationDate
        +isEligible() bool
        +restingUntil() Date
    }
    class Hospital {
        +string hospitalName
        +VerificationStatus verification
    }
    class Admin
    class BloodRequest {
        +ObjectId hospitalId
        +BloodType bloodTypeNeeded
        +int units  1..20
        +Urgency urgency
        +string region
        +Date neededBy
        +string note
        +RequestStatus status
        +isExpired() bool
    }
    class Notification {
        +ObjectId requestId
        +ObjectId donorId
        +NotificationStatus status
        +Date createdAt
        +Date respondedAt
    }
    class Donation {
        +ObjectId requestId
        +ObjectId donorId
        +ObjectId hospitalId
        +Date donatedOn
    }
    class MatchingService {
        <<service>>
        +compatibleDonorTypes(BloodType) BloodType[]
        +findMatches(BloodRequest) Donor[]
    }
    User <|-- Donor
    User <|-- Hospital
    User <|-- Admin
    Hospital "1" --> "*" BloodRequest : posts
    BloodRequest "1" --> "*" Notification : generates
    Donor "1" --> "*" Notification : receives
    BloodRequest "1" --> "*" Donation : fulfilled by
    Donor "1" --> "*" Donation : gives
    MatchingService ..> BloodRequest
    MatchingService ..> Donor
```

**Enumerations:** `Role` = DONOR | HOSPITAL | ADMIN · `BloodType` = A+ A− B+ B− AB+ AB− O+ O− · `Urgency` = CRITICAL | URGENT | ROUTINE · `RequestStatus` = OPEN | PARTIALLY_PLEDGED | FULFILLED | EXPIRED | CANCELLED · `NotificationStatus` = PENDING | PLEDGED | DECLINED | WITHDRAWN · `VerificationStatus` = PENDING | APPROVED | REJECTED.

## 4. Behavioural Models

### 4.1 Sequence — Create request → match → notify (UC6 + UC9)

```mermaid
sequenceDiagram
    actor H as Hospital staff
    participant UI as Next.js UI
    participant API as RequestsController
    participant G as Guards (JWT+Role+Verified)
    participant RS as RequestsService
    participant MS as MatchingService
    participant NS as NotificationsService
    participant DB as MongoDB
    H->>UI: Fill request form (type, units, urgency, neededBy)
    UI->>API: POST /requests (Bearer JWT)
    API->>G: authenticate + authorise (HOSPITAL, verified)
    G-->>API: ok
    API->>RS: create(dto)
    RS->>DB: insert BloodRequest(status=OPEN)
    RS->>MS: findMatches(request)
    MS->>DB: users.find(role=DONOR, bloodType ∈ compatibleDonorTypes,<br/>region=request.region, available, active, rest-period elapsed)
    DB-->>MS: matching donors
    MS-->>RS: donors[]
    RS->>NS: notifyAll(request, donors)
    NS->>DB: insert Notification(PENDING) per donor
    RS-->>API: request + matchCount
    API-->>UI: 201 {request, matchCount}
    UI-->>H: "Request posted — N compatible donors notified"
```

### 4.2 Sequence — Donor pledge → contact reveal (UC10)

```mermaid
sequenceDiagram
    actor D as Donor
    participant UI as Next.js UI
    participant API as NotificationsController
    participant NS as NotificationsService
    participant DB as MongoDB
    actor H as Hospital staff
    D->>UI: Open notifications
    UI->>API: GET /notifications/me
    API-->>UI: pending requests (no patient data)
    D->>UI: Tap "Pledge"
    UI->>API: PATCH /notifications/:id/respond {action: PLEDGE}
    API->>NS: respond(donor, id, PLEDGE)
    NS->>DB: notification.status = PLEDGED<br/>request.status = PARTIALLY_PLEDGED
    NS-->>API: ok
    H->>UI: View request detail
    UI->>API: GET /requests/:id
    API-->>UI: pledges incl. donor name + phone (revealed only after pledge — NFR-S4)
```

### 4.3 Sequence — Fulfilment & rest period (UC8)

```mermaid
sequenceDiagram
    actor H as Hospital staff
    participant API as RequestsController
    participant RS as RequestsService
    participant DB as MongoDB
    H->>API: PATCH /requests/:id/fulfil {donatedDonorIds}
    API->>RS: fulfil(hospital, id, donorIds)
    RS->>DB: request.status = FULFILLED
    RS->>DB: insert Donation per donor
    RS->>DB: donor.lastDonationDate = today  (starts 90-day rest)
    RS->>DB: withdraw remaining PENDING notifications
    RS-->>API: ok
```

### 4.4 Activity — Blood request lifecycle (state machine)

```mermaid
stateDiagram-v2
    [*] --> OPEN : hospital posts request<br/>matching runs · donors notified
    OPEN --> PARTIALLY_PLEDGED : first pledge received
    OPEN --> CANCELLED : hospital cancels<br/>(pending notifications withdrawn)
    PARTIALLY_PLEDGED --> CANCELLED : hospital cancels
    OPEN --> EXPIRED : neededBy date passes
    PARTIALLY_PLEDGED --> EXPIRED : neededBy date passes
    PARTIALLY_PLEDGED --> FULFILLED : hospital records donations<br/>donors enter 90-day rest
    FULFILLED --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
```

*(Expiry is evaluated lazily at read time — a design decision that avoids a scheduler on free-tier hosting; recorded in the technical-debt watchlist, §8.)*

### 4.5 Activity — Hospital onboarding

```mermaid
flowchart TD
    A[Hospital submits registration] --> B[Account created: verification = PENDING]
    B --> C{Admin reviews}
    C -->|Approve| D[verification = APPROVED<br/>hospital may post requests]
    C -->|Reject| E[verification = REJECTED<br/>login allowed, posting blocked, reason shown]
    D --> F[Hospital posts first request]
```

---

## 5. Database Design (MongoDB)

Document database; collections mirror the aggregates. Mongoose discriminators implement the User hierarchy in a **single `users` collection** (one index set, one auth lookup).

### 5.1 Collections

**users** (discriminator key `role`)
```js
{ _id, role: "DONOR"|"HOSPITAL"|"ADMIN",
  name, email /*unique*/, passwordHash, phone, region, isActive, createdAt,
  // DONOR only:
  bloodType, available, lastDonationDate,
  // HOSPITAL only:
  hospitalName, verification: "PENDING"|"APPROVED"|"REJECTED" }
```

**requests**
```js
{ _id, hospitalId /*ref users*/, bloodTypeNeeded, units, urgency,
  region, neededBy, note, status, createdAt }
```

**notifications**
```js
{ _id, requestId /*ref*/, donorId /*ref*/, status, createdAt, respondedAt }
```

**donations**
```js
{ _id, requestId, donorId, hospitalId, donatedOn }
```

### 5.2 Relationships (ER view)

```mermaid
erDiagram
    USERS ||--o{ REQUESTS : "hospital posts"
    REQUESTS ||--o{ NOTIFICATIONS : generates
    USERS ||--o{ NOTIFICATIONS : "donor receives"
    REQUESTS ||--o{ DONATIONS : "fulfilled by"
    USERS ||--o{ DONATIONS : "donor gives"
```

### 5.3 Indexes (drive NFR-P1: matching < 2 s @ 10k donors)

| Collection | Index | Purpose |
|---|---|---|
| users | `{ email: 1 }` unique | login, duplicate prevention |
| users | `{ role: 1, region: 1, bloodType: 1, available: 1, isActive: 1 }` | the matching query |
| notifications | `{ donorId: 1, status: 1 }` | donor inbox |
| notifications | `{ requestId: 1 }` | request detail / pledge list |
| requests | `{ hospitalId: 1, createdAt: -1 }` | hospital's board |

### 5.4 Blood-compatibility matrix (FR-M2 — authoritative spec)

Recipient (request) ← permitted donor types:

| Recipient | Compatible donors |
|---|---|
| A+ | A+, A−, O+, O− |
| A− | A−, O− |
| B+ | B+, B−, O+, O− |
| B− | B−, O− |
| AB+ | A+, A−, B+, B−, AB+, AB−, O+, O− (universal recipient) |
| AB− | A−, B−, AB−, O− |
| O+ | O+, O− |
| O− | O− (only) |

Implemented as a constant map + pure function `compatibleDonorTypes(recipient)` in MatchingModule; unit-tested against all 8 rows before any integration (NFR-T1).

---

## 6. API Contract (summary)

| Method & path | Role | Purpose |
|---|---|---|
| POST /auth/register/donor | public | UC1 |
| POST /auth/register/hospital | public | UC2 (created PENDING) |
| POST /auth/login | public | UC3 → JWT |
| GET /users/me · PATCH /users/me | any | UC4 (eligibility computed server-side) |
| DELETE /users/me | donor | UC14 soft-delete |
| GET /users/me/donations | donor | UC5 |
| POST /requests | hospital (verified) | UC6 → runs matching, returns matchCount |
| GET /requests/mine | hospital | UC7 |
| GET /requests/:id | hospital owner / admin | UC7 (+pledges w/ contacts) |
| PATCH /requests/:id/cancel | hospital owner | UC7 |
| PATCH /requests/:id/fulfil | hospital owner | UC8 |
| GET /notifications/me | donor | UC10 inbox |
| PATCH /notifications/:id/respond | donor | UC10 pledge/decline |
| GET /admin/hospitals?status= | admin | UC11 |
| PATCH /admin/hospitals/:id/verify | admin | UC11 approve/reject |
| GET /admin/users · PATCH /admin/users/:id/status | admin | UC12 |
| GET /admin/stats · GET /admin/requests | admin | UC13 |
| GET /health | public | deployment verification |

Errors: consistent envelope `{statusCode, message[], error}` from a global exception filter; DTO validation via class-validator with whitelist+forbidNonWhitelisted (NFR-S3).

---

## 7. UI Design (wireframes)

Mobile-first; three role-based dashboards behind one login. Red/white clinical palette, large tap targets.

```
LANDING (public)                      DONOR DASHBOARD
┌────────────────────────────┐        ┌────────────────────────────┐
│ LifeLink        [Login]    │        │ Hi Ama          [Profile ▾]│
│                            │        │ ┌────────────────────────┐ │
│  Give blood when it        │        │ │ ELIGIBLE ✓  ·  B+      │ │
│  matters most.             │        │ │ Available  [toggle ON] │ │
│                            │        │ └────────────────────────┘ │
│  [Become a donor]          │        │ Notifications (2)          │
│  [Register hospital]       │        │ ┌────────────────────────┐ │
│                            │        │ │ ⚠ CRITICAL · O− needed │ │
│  How it works: 1‑2‑3       │        │ │ Korle Bu · by 14 Aug   │ │
│  Self‑reported type is     │        │ │ [Pledge]  [Decline]    │ │
│  always lab‑confirmed.     │        │ └────────────────────────┘ │
└────────────────────────────┘        │ Donation history ›         │
                                      └────────────────────────────┘

HOSPITAL — NEW REQUEST                HOSPITAL — REQUEST DETAIL
┌────────────────────────────┐        ┌────────────────────────────┐
│ New blood request          │        │ O− · 3 units · CRITICAL    │
│ Blood type   [O− ▾]        │        │ Status: PARTIALLY PLEDGED  │
│ Units        [ 3 ]         │        │ Matched donors: 12         │
│ Urgency      (•)Critical   │        │ Pledges (2)                │
│ Needed by    [14/08/2026]  │        │ ┌────────────────────────┐ │
│ Note         [ ......... ] │        │ │ K. Mensah  024x xx xx  │ │
│ Region       [Gt Accra ▾]  │        │ │ pledged 21:14   [✓don.]│ │
│        [Post request]      │        │ └────────────────────────┘ │
│ → "12 donors notified"     │        │ [Mark fulfilled] [Cancel]  │
└────────────────────────────┘        └────────────────────────────┘

ADMIN DASHBOARD
┌──────────────────────────────────────────────┐
│ Stats: 148 donors · 9 hospitals · 4 open req │
│ Donors by type: O+ 41 · A+ 38 · B+ 24 · ...  │
│ Pending hospital verifications (2)           │
│  St. Mary's Clinic   [Approve] [Reject]      │
│ Users  [search…]      Requests (all) ›       │
└──────────────────────────────────────────────┘
```

**UX rules:** eligibility and rest countdown always visible to donors (FR-D3); the lab-confirmation disclaimer (FR-M5) is pinned on every matching/pledge surface; zero-match warning surfaces immediately on request creation (FR-M6).

---

## 8. Design-Time Technical-Debt Watchlist

Identified now (per Phase 2 of the brief); consolidated with implementation debt in the Technical Debt Plan.

| # | Decision | Debt created | Why accepted now |
|---|---|---|---|
| TD-1 | In-app notifications only, behind `NotificationChannel` interface | Donors must open the app to see alerts | Estimate-driven cut; interface keeps SMS/e-mail cheap to add |
| TD-2 | Lazy expiry evaluation (no scheduler) | `EXPIRED` is computed at read time, not pushed | Free tier has no reliable cron; correctness preserved, latency of status change accepted |
| TD-3 | Region string enum, not geolocation | Coarse matching granularity | GPS matching is Won't-scope; region field is forward-compatible |
| TD-4 | Single users collection with discriminators | Role-specific validation lives in app layer | Simplifies auth + indexes under time constraint |
| TD-5 | JWT in browser storage (no refresh-token rotation) | Long-lived token risk | Short expiry (24 h) chosen as mitigation; rotation scheduled in debt plan |
| TD-6 | No rate limiting on auth endpoints | Brute-force exposure | Throttler module scheduled; bcrypt cost slows attacks meanwhile |

---

## 9. Traceability

Every FR maps to a use case (SRS ↔ §2), every use case to modules/endpoints (§1.3, §6), every NFR to a named design mechanism (indexes → NFR-P1; guards/DTO pipes → NFR-S1/S3; pledge-gated contact → NFR-S4; pure matching functions → NFR-T1; module layout → NFR-M1). This traceability chain continues into the Testing Report (test ↔ requirement).

*End of Design Specification v1.0 — implementation may begin.*
