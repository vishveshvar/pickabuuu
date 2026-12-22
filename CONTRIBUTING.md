# Working together on Pickabuuu (team guide)

For a 3-person team. The goal: ship fast **without** breaking `main` or each other's work.

---

## 0. One repo, everyone a collaborator
Use **one** shared repo (the `eyeleveltech/Pickabuuu` org repo). Add all 3 people as
collaborators. **Don't use personal forks** — they create the confusing "two mains"
problem we already hit. Everyone clones the *same* repo:

```bash
git clone https://github.com/eyeleveltech/Pickabuuu.git
```

One-time per machine, give your git token the **`workflow`** scope (needed to push
changes that touch `.github/workflows/`):
- Create a Personal Access Token (classic) with **`repo`** + **`workflow`** scopes, or run
  `gh auth refresh -h github.com -s workflow`.

---

## 1. The golden rule: never commit directly to `main`
`main` is always-deployable. Everything reaches it through a **Pull Request (PR)**.

---

## 2. One branch per task
```bash
git checkout main
git pull origin main            # start from the latest
git checkout -b feature/native-google-login   # your task
```
Branch naming: `feature/...`, `fix/...`, `chore/...`. **One branch = one focused task.**

---

## 3. Work, commit, push, open a PR
```bash
git add -p
git commit -m "Add native Google sign-in button"
git push origin feature/native-google-login
```
Then on GitHub → **Compare & pull request** → base `main`.
- The **CI gate** runs automatically (typecheck + build). It must be green.
- Another teammate **reviews** → approves → **Squash and merge**.
- Delete the branch after merge.

---

## 4. Keep your branch fresh (avoid painful merges)
Pull `main` into your branch **often** (at least daily, and before opening the PR):
```bash
git checkout main && git pull origin main
git checkout your-branch
git merge main          # or: git rebase main
```
Resolve small conflicts as they appear instead of one giant conflict at the end.

---

## 5. Divide the work so two people don't build the same thing
This is the #1 lesson from the blog feature (built twice, then merged). **Before coding:**
- Keep a simple task board — **GitHub Issues / Projects** (free, built-in) or Notion/Trello.
- Each task has **one owner**. Assign by area, e.g.:
  - Person A → **mobile app** (`mobile/`)
  - Person B → **backend** (`backend/`)
  - Person C → **frontend / web** (`frontend/`)
- If two tasks must touch the same files, talk first and sequence them.

A 2-minute daily check-in ("what are you on today?") prevents 90% of collisions.

---

## 6. Protect `main` (do this once, as the owner)
GitHub → **Settings → Branches → Add rule** for `main`:
- ✅ Require a pull request before merging
- ✅ Require status checks to pass → select **"Lint, typecheck & build"**
- ✅ Require at least **1 approval**

Now nobody can push broken code or skip review — even by accident.

---

## 7. Deploys come from `main` only
- Merging to `main` triggers **Build & Deploy** (CI builds images → deploys to the VPS).
- Because the CI gate guards `main`, every deploy is a **working** build.
- **Never deploy from a feature branch.** Production = whatever is on `main`.

---

## 8. Local dev setup (each person)
- **Backend:** `cd backend && cp .env.example .env` → fill DB/secrets → `npm install && npm run dev` (port 4000).
- **Frontend:** `cd frontend && npm install && npm run dev` (port 8080).
- **Mobile:** `cd mobile && flutter run` (needs the Flutter SDK).
- Secrets (`.env`, real Client IDs/passwords) are **never committed** — they're gitignored.

---

## 9. Quick command cheat-sheet
```bash
git checkout main && git pull origin main      # get latest
git checkout -b fix/something                  # new task branch
# ...work...
git add -p && git commit -m "..."              # commit
git push origin fix/something                  # push branch
# open PR on GitHub → CI runs → review → squash & merge → delete branch
```

---

## TL;DR
1. One shared repo, everyone a collaborator (no forks).
2. Branch per task → PR → CI must pass → 1 review → merge → delete branch.
3. Pull `main` daily; keep branches small.
4. One owner per task (task board) so nobody duplicates work.
5. Protect `main`; deploy only from `main`.
