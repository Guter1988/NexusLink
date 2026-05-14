# FusionLink Shareable Links Backend

## 🏗️ Architecture Overview
This system is built using a **Clean Architecture** pattern, separating the high-traffic redirect layer from the transactional credit logic.
- **Fastify/Zod:** For type-safe, high-performance routing.
- **Service Layer:** Houses the "Growth Engine" (validation, bot detection, and credit processing).
- **Repository Layer:** Abstracted data access to support in-memory mocks for this take-home.

## 🔄 Request Flows
### 1. Create Link (`POST /api/links`)
Validates the destination URL -> Generates a slug -> Persists to DB -> **Pre-warms Redis** to ensure the first click is fast.

### 2. Redirect & Reward (`GET /s/:slug`)
1. **Redirect Path (Synchronous):** Lookup slug in Redis -> Immediate 302 Redirect.
2. **Growth Path (Asynchronous):** Background `setImmediate` block processes validation (Bot?, Self-Click?, Duplicate?) and handles the `$0.05` credit via a transactional ledger.

## ⚖️ Assumptions & Trade-offs
- **Privacy:** We store hashes of IP addresses and User-Agents (`ipHash`, `uaHash`) to protect visitor privacy.
- **Consistency vs. Speed:** We prioritize the buyer's redirect speed.
- **Referer Handling:** Missing referers are rewarded to support app-to-web flows.

## 🧪 Mock vs. Production
| Feature | Take-Home (Mock) | Production (Real) |
| :--- | :--- | :--- |
| **Data Storage** | In-Memory Map | PostgreSQL / MySQL |
| **Caching** | `RedisMock` class | Redis Cluster / ElastiCache |
| **Backgrounding** | `setImmediate` | BullMQ / SQS / Kafka |

## 🚀 How to Run
1. `npm install`
2. `npm run dev`
3. Test with `curl`:
   ```bash
   curl -X POST http://localhost:3000/api/links \
     -H "Content-Type: application/json" \
     -H "x-seller-id: seller_123" \
     -d '{"url": "https://www.FusionLink.com/username/my-gig"}'
   ```
