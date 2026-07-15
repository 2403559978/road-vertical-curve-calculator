# GitHub Pages Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the existing road vertical-curve calculator as a publicly accessible GitHub Pages site.

**Architecture:** Keep the current Next.js application and its deterministic browser-side calculator. Add a GitHub Pages build mode that statically exports the App Router site under the repository sub-path, then use the official Pages artifact workflow to deploy every push to `main`.

**Tech Stack:** Next.js 16, React 19, TypeScript, pnpm, GitHub Actions, GitHub Pages

## Global Constraints

- Preserve the existing calculator formulas, examples, workbook export, chart, styling, and tests.
- Keep `pnpm dev` and the existing Sites build available; add a separate `pnpm build:pages` command.
- The GitHub repository must be public so the Pages URL is accessible without sign-in.
- The Pages build must work at `/<repository-name>/`, not only at the domain root.
- Deployment must use official GitHub Pages actions and publish the generated `out/` directory.

---

### Task 1: Establish a clean baseline

**Files:**
- Inspect: `package.json`
- Inspect: `next.config.ts`
- Test: `src/**/*.test.ts`, `src/**/*.test.tsx`

**Interfaces:**
- Consumes: the committed calculator on `feature/vertical-curve-calculator`
- Produces: a verified baseline before deployment-only changes

- [ ] **Step 1: Confirm the repository is clean and on a named feature branch**

Run: `git status --short && git branch --show-current`

Expected: no changed files and branch `feature/vertical-curve-calculator`.

- [ ] **Step 2: Run the existing test suite**

Run: `pnpm test --run`

Expected: 13 tests pass with no failures.

### Task 2: Add a static GitHub Pages build mode

**Files:**
- Modify: `package.json`
- Modify: `next.config.ts`
- Modify: `src/app/layout.tsx`

**Interfaces:**
- Consumes: GitHub-provided `GITHUB_ACTIONS` and `GITHUB_REPOSITORY` environment variables
- Produces: `pnpm build:pages`, which writes a deployable static site to `out/`

- [ ] **Step 1: Add the Pages build command**

Add `"build:pages": "next build"` to `package.json` without replacing the existing vinext build.

- [ ] **Step 2: Configure repository sub-path export**

In `next.config.ts`, derive the repository name from `GITHUB_REPOSITORY`, set `basePath` only during GitHub Actions, and enable `output: "export"`, `trailingSlash: true`, and unoptimized images only for the Pages build.

- [ ] **Step 3: Remove request-header metadata dependency**

Replace `next/headers` metadata with build-time metadata so static export does not require a server. Build the Open Graph image URL from the GitHub repository owner and name during Pages builds.

- [ ] **Step 4: Verify the static export**

Run: `$env:GITHUB_ACTIONS='true'; $env:GITHUB_REPOSITORY='example/road-vertical-curve-calculator'; pnpm build:pages`

Expected: build succeeds and creates `out/index.html` plus `out/_next/` assets whose references include `/road-vertical-curve-calculator/`.

### Task 3: Add the official Pages workflow and documentation

**Files:**
- Create: `.github/workflows/deploy-pages.yml`
- Modify: `README.md`

**Interfaces:**
- Consumes: the static `out/` directory produced by `pnpm build:pages`
- Produces: a `github-pages` deployment whose URL is exposed as the deploy job output

- [ ] **Step 1: Create the workflow**

Use `actions/checkout@v6`, `pnpm/action-setup@v4`, `actions/setup-node@v6`, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v4`, and `actions/deploy-pages@v4`. Grant only `contents: read`, `pages: write`, and `id-token: write`.

- [ ] **Step 2: Document public deployment**

Add a GitHub Pages section to `README.md` explaining that pushes to `main` deploy automatically and that the site is static and public.

- [ ] **Step 3: Run complete local verification**

Run: `pnpm test --run`, `pnpm lint`, and the simulated Pages build command.

Expected: all tests pass, lint exits successfully, and `out/index.html` exists.

### Task 4: Publish and verify

**Files:**
- Commit: all files from Tasks 2 and 3
- Remote: public GitHub repository `road-vertical-curve-calculator`

**Interfaces:**
- Consumes: a GitHub account authorized on this computer
- Produces: a public repository, successful Pages workflow, and shareable URL

- [ ] **Step 1: Commit the verified deployment changes**

Run: `git add package.json next.config.ts src/app/layout.tsx .github/workflows/deploy-pages.yml README.md docs/superpowers/plans/2026-07-15-github-pages-deployment.md && git commit -m "ci: deploy calculator to GitHub Pages"`

- [ ] **Step 2: Create or reuse the public repository and push `main`**

Create `road-vertical-curve-calculator` as a public repository under the authenticated GitHub account, set it as `origin`, and push the verified commit to `main`.

- [ ] **Step 3: Enable GitHub Actions as the Pages source**

Configure Pages with build type `workflow` if the repository does not already have Pages enabled.

- [ ] **Step 4: Verify the public deployment**

Wait for the Pages workflow to finish, open the reported `page_url`, and verify the calculator loads without authentication and retains calculation, example-loading, chart, Excel export, and print controls.

## Self-Review

- Spec coverage: static export, repository sub-paths, workflow permissions, public repository, automatic deployment, and public verification are covered.
- Placeholder scan: no implementation placeholders remain; the final URL is intentionally obtained from the GitHub deployment output because the authenticated owner is discovered at publish time.
- Type consistency: the same `GITHUB_REPOSITORY` value drives both the Next.js base path and public metadata origin.
