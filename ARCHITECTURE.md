# FusionLink Shareable Links - 4C Architecture

This document provides a comprehensive breakdown of the FusionLink Shareable Links system, following the C4 model for software architecture.

---

## 🎯 1. CONTEXT

### Business Problem Statement
FusionLink sellers lack a professional way to share their services off-platform while maintaining attribution. This system incentivizes sellers to drive external traffic by providing clean, trackable short URLs and rewarding unique, valid traffic with FusionLink credits.

### User Personas
*   **The Seller:** Creates and shares short links on LinkedIn, Twitter, and Instagram. Wants clean URLs and transparent reward tracking.
*   **The Buyer:** Clicks on a shared link and is redirected instantly to a FusionLink gig or profile.

### System Boundaries
*   **In-Scope:** Link generation, high-speed redirection, click validation (fraud/bot detection), credit ledger management.
*   **External:** FusionLink Auth (IDP), FusionLink Core (Gig/Profile pages), External Social Networks (LinkedIn, etc.).

### System Context Diagram
```mermaid
graph TB
    subgraph External["External Ecosystem"]
        Buyer[👤 Buyer]
        Seller[👤 Seller]
        Socials[📱 Social Media / LinkedIn]
        FusionLinkCore[🌐 FusionLink.com / Core Gigs]
    end
    
    subgraph FusionLinkLinks["FusionLink Links System"]
        API[Fastify API Gateway]
        Redirector[Link Redirector]
    end
    
    Seller -->|Creates Links| API
    Seller -->|Shares Link| Socials
    Buyer -->|Clicks Link| Socials
    Socials -->|GET /s/:slug| Redirector
    Redirector -->|302 Redirect| FusionLinkCore
    Redirector -->|Processes Reward| API
```

---

## 🏗️ 2. CONTAINERS

### Deployment Model
The system is designed for a distributed cloud environment (AWS/GCP):
*   **Edge Layer:** CDN (CloudFront) for static assets and potentially edge redirects.
*   **API Layer:** Fastify instances running in a Kubernetes cluster, auto-scaled based on CPU/Request count.
*   **Caching:** Redis Cluster for sub-millisecond lookups of `slug -> original_url`.
*   **Database:** PostgreSQL with Primary/Replica setup for the source of truth (Links, Ledger).
*   **Background Processing:** BullMQ workers to process the "Growth Path" (validation and credits) without blocking the redirect.

### C4 Container Diagram
```mermaid
graph LR
    subgraph Client["Client Applications"]
        Browser[Web Browser]
        Mobile[Mobile App]
    end

    subgraph Infrastructure["System Containers"]
        LB[Load Balancer]
        Gateway[Fastify API Gateway]
        RedisCache[(Redis Cluster)]
        PostgresDB[(PostgreSQL)]
        Queue[BullMQ / Redis]
        Workers[Background Workers]
    end

    Browser --> LB
    Mobile --> LB
    LB --> Gateway
    Gateway --> RedisCache
    Gateway --> Queue
    Queue --> Workers
    Workers --> PostgresDB
    Gateway -.-> PostgresDB
```

### High-Fidelity Architecture Overview
![Architecture Overview](./docs/images/system_architecture_overview_1777808934573.png)

---

## 🔧 3. COMPONENTS

### 3.1 ClickService Deep Dive
Responsible for determining the "quality" of a click before rewarding a seller.

**Component Diagram:**
```mermaid
graph TD
    API[API Gateway] --> ClickSvc[ClickService]
    ClickSvc --> BotDet[Bot Detection Helper]
    ClickSvc --> Finger[Fingerprint Utility]
    ClickSvc --> Redis[(Redis - Duplicate Check)]
    ClickSvc --> Repo[Click Repository]
```

### 3.2 CreditService Deep Dive
Manages the financial integrity of the $0.05 reward system.

**Component Diagram:**
```mermaid
graph TD
    Worker[Background Worker] --> CreditSvc[CreditService]
    CreditSvc --> Trans[Transaction Manager]
    Trans --> Ledger[Ledger Repository]
    Ledger --> PG[(PostgreSQL)]
```

### 3.3 Sequence Diagram: Redirect & Reward Flow
```mermaid
sequenceDiagram
    participant B as Buyer
    participant R as Redis
    participant A as API / Redirector
    participant Q as BullMQ
    participant W as Worker
    participant L as Ledger (DB)

    B->>A: GET /s/:slug
    A->>R: Get original_url
    R-->>A: https://FusionLink.com/...
    A-->>B: 302 Redirect
    Note over A,B: User is redirected in <50ms
    A->>Q: Push Click Event
    Q->>W: Process Job
    W->>W: Validate (Bot? Duplicate? Self?)
    W->>L: Atomic Transaction (Check Cap + Add Credit)
    L-->>W: Success
```

---

## 💻 4. CODE

### Service Boundaries & Interfaces
The code follows a strict **Dependency Injection** pattern to allow for high testability.

```typescript
// Core Entity Interface
export interface Link {
  id: string;
  sellerId: string;
  slug: string;
  originalUrl: string;
  creatorFingerprintHash: string;
}

// Repository Interface Pattern
export interface ILinkRepository {
  findBySlug(slug: string): Promise<Link | null>;
  create(link: Partial<Link>): Promise<Link>;
}
```

### Critical Algorithms
1.  **Privacy-Preserving Fingerprinting:** 
    `hash(IP + User-Agent)` ensures we can detect self-clicks and duplicates without storing raw PII.
2.  **Idempotent Rewards:**
    We use the `clickId` as a unique constraint in the ledger to ensure a single click event can NEVER trigger multiple rewards, even in case of worker retries.

### Service Interaction Visual
![Service Interaction Flow](./docs/images/service_interaction_flow_1777808950027.png)

---

## 📊 DATA MODEL SUMMARY

The data model is normalized for consistency while using Redis for the performance-critical link mappings.

![Data Model ERD](./docs/images/data_model_erd_1777808963648.png)

---

## 🚀 FINAL SUMMARY
This architecture ensures FusionLink's growth system is **Scalable**, **Secure**, and **Auditable**. By decoupling the redirect path from the reward path, we maintain a premium user experience for buyers while protecting FusionLink's financial treasury from abuse.
