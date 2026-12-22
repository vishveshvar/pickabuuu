# CI Plan — Test & Build before Deploy

A phased plan to add a **quality gate** (lint → typecheck → test → build) that must
pass **before** images are built/pushed and deployed. If the gate fails, **nothing
deploys**.

---

## 1. Why & current state

**Goal:** stop broken code from ever reaching production. Right now a push to `main`
goes straight to: build Docker images → push → SSH deploy. The Docker build does run
`tsc`/`vite build`, so a *compile error* fails the build and blocks deploy — but there
is **no linting, no unit tests, and no fast typecheck feedback**. A logic bug, a
failing test, or a lint error sails straight through.

| Area | Today |
|---|---|
| Backend | `build` (tsc) only. No tests, no lint, no test framework. |
| Frontend | `lint`, `test` (vitest), `build` configured. **No test files yet.** |
| Workflow | `build` → `deploy`. No test gate. |

**Strategy:** add the gate in **value order** — the cheap, high-impact checks first
(lint + typecheck + build), then real tests, then DB integration tests. Each phase is
shippable on its own.

---

## 2. Target pipeline

```
push to main / PR
      │
      ▼
┌───────────────┐   fails → STOP (no build, no deploy)
│   test (CI)   │   lint · typecheck · unit tests · build
└──────┬────────┘
       │ pass
       ▼
┌───────────────┐   (only runs on push to main, not PRs)
│  build images │   build + push frontend/backend to GHCR
└──────┬────────┘
       │
       ▼
┌───────────────┐
│    deploy     │   SSH to VPS → docker compose pull && up
└───────────────┘
```

Key change: a new **`test`** job, and `build` gets `needs: test`. `deploy` already
`needs: build`, so the whole chain is gated.

---

## 3. Phase 1 — Cheap, high-value gate (lint + typecheck + build)

*No tests required. Catches ~80% of breakages. ~30 min to implement.*

### 3a. Add scripts

**`backend/package.json`** → add:
```jsonc
"typecheck": "tsc --noEmit"
```

**`frontend/package.json`** → add:
```jsonc
"typecheck": "tsc --noEmit"
```
(`lint` and `build` already exist.)

### 3b. Add the `test` job to `.github/workflows/deploy.yml`

```yaml
jobs:
  test:
    name: Lint, typecheck & build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: |
            backend/package-lock.json
            frontend/package-lock.json

      # ---- Backend ----
      - run: npm ci
        working-directory: backend
      - run: npm run typecheck
        working-directory: backend

      # ---- Frontend ----
      - run: npm ci
        working-directory: frontend
      - run: npm run lint
        working-directory: frontend
      - run: npm run typecheck
        working-directory: frontend
      - run: npm run build
        working-directory: frontend
        env:
          VITE_API_URL: /api
```

### 3c. Gate the build job
```yaml
  build:
    needs: test          # ← add this line
    ...
```

### 3d. Run on PRs too (so problems are caught before merge)
```yaml
on:
  push:
    branches: [main]
  pull_request:          # ← add
    branches: [main]
  workflow_dispatch:
```
> `build`/`deploy` already key off secrets + push; guard them so they **don't run on
> PRs** (PRs only run `test`). Add to both build and deploy jobs:
> ```yaml
>     if: github.event_name != 'pull_request'
> ```

**Outcome after Phase 1:** every push/PR runs lint + typecheck (both apps) + a real
frontend build. Any failure blocks the deploy.

---

## 4. Phase 2 — Unit tests

*~1–2 hrs. Adds real behavioural safety on pure logic.*

### 4a. Backend test framework
- Add dev dep: `vitest`.
- `backend/package.json` → `"test": "vitest run --passWithNoTests"`.
- Add `backend/src/**/__tests__` or `*.test.ts` files. Good first targets (pure, no DB):
  - `utils/response.ts` — shape of `ok`/`badRequest`.
  - referral code generator — length/charset.
  - any Zod schema — valid/invalid cases.

Example `backend/src/utils/__tests__/hash.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { hashPassword, comparePassword } from "../hash";

describe("password hashing", () => {
  it("verifies a correct password", async () => {
    const h = await hashPassword("secret123");
    expect(await comparePassword("secret123", h)).toBe(true);
    expect(await comparePassword("wrong", h)).toBe(false);
  });
});
```

### 4b. Frontend tests
- `frontend/package.json` → change `"test": "vitest run"` to
  `"test": "vitest run --passWithNoTests"` (or add a real test so it never empty-fails).
- First targets: a pure util (e.g. date formatting, `cn`), or a component smoke render
  with `@testing-library/react` (already installed).

Example `frontend/src/lib/__tests__/utils.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { cn } from "../utils";

describe("cn", () => {
  it("merges class names", () => {
    expect(cn("a", false && "b", "c")).toBe("a c");
  });
});
```

### 4c. Wire tests into the `test` job
Add after the install steps:
```yaml
      - run: npm test
        working-directory: backend
      - run: npm test
        working-directory: frontend
```

---

## 5. Phase 3 — Backend integration tests (with a real MySQL)

*~half a day. Highest confidence — exercises real routes + DB.*

- Add dev deps: `supertest` (HTTP), and reuse `vitest`.
- Spin up MySQL as a workflow **service container**, run migrations, hit real endpoints
  (register → verify → login, a wishlist CRUD, the Google route with a mocked verifier).

Add to the `test` job:
```yaml
    services:
      mysql:
        image: mysql:8
        env:
          MYSQL_ROOT_PASSWORD: root
          MYSQL_DATABASE: pickabuuu_test
        ports: ["3306:3306"]
        options: >-
          --health-cmd="mysqladmin ping -proot" --health-interval=10s
          --health-timeout=5s --health-retries=10
    # then: set DB_* env to 127.0.0.1/pickabuuu_test, run `node scripts/migrate.js`,
    # then `npm test` (integration suite).
```
- Refactor `src/index.ts` to **export the Express `app`** (it already does) so tests can
  import it without `listen()` — `supertest(app)`.
- Use a transaction-per-test or truncate-between-tests strategy for isolation.

Example:
```ts
import request from "supertest";
import app from "../index";
it("rejects login with bad credentials", async () => {
  const res = await request(app).post("/api/auth/login")
    .send({ email: "x@y.com", password: "nope" });
  expect(res.status).toBe(401);
});
```

---

## 6. Phase 4 — Guardrails (make the gate enforced)

- **Branch protection:** GitHub → Settings → Branches → protect `main` → *Require status
  checks to pass* → select the **test** check. Now nothing merges/deploys if CI is red.
- **Required reviews** (optional): require 1 approval on PRs.
- **Concurrency:** add to the workflow so a newer push cancels an in-flight run:
  ```yaml
  concurrency:
    group: deploy-${{ github.ref }}
    cancel-in-progress: true
  ```

---

## 7. Optional: split into two workflows (cleaner long-term)

- **`ci.yml`** — runs on `pull_request` + `push`: lint, typecheck, test, build. Fast,
  no secrets, safe for forks.
- **`deploy.yml`** — runs on `push: main` only, `needs` the CI workflow (via
  `workflow_run` or by duplicating the test job): build + push + deploy.

Single-file (jobs with `needs`) is simpler to start; split when the matrix grows.

---

## 8. Rollout order (recommended)

1. **Phase 1** now — lint + typecheck + frontend build gate + `needs: test`. Immediate
   protection, ~30 min, zero new tests required.
2. **Phase 2** — add `vitest` to backend + a handful of unit tests; wire `npm test`.
3. **Phase 4** — turn on branch protection so the gate is enforced, not advisory.
4. **Phase 3** — integration tests with MySQL when you want endpoint-level confidence.

---

## 9. Effort & risk

| Phase | Effort | Risk | Payoff |
|---|---|---|---|
| 1 — lint/typecheck/build gate | ~30 min | Low | High (blocks most breakage) |
| 2 — unit tests | 1–2 hrs | Low | Medium-High |
| 3 — integration tests | ~½ day | Medium (DB setup) | High |
| 4 — branch protection | ~10 min | Low | High (enforcement) |

**Note:** Phase 1's `npm ci` for both apps adds ~1–2 min per run (cached after first).
Worth it — a 2-min gate vs. shipping a broken build to users.
