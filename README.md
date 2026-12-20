# JiraFlow — Multi-User Agile Project Management Platform

![alt text](public/long.png)

![alt text](public/img_3.png) 

![alt text](public/img_2.png) 

![alt text](public/image1.png) 

## Executive Summary

Most team issue trackers either overwhelm small engineering teams with bloated configuration menus or compromise on real multi-user boundaries. **JiraFlow** is a full-stack Agile workspace built on **Next.js 16.5 (App Router, Turbopack, Cache Components & Partial Prerendering)**, **PostgreSQL**, **Prisma 7**, and **Better Auth**.

It gives software teams a focused set of workflows:
- **Interactive Sprint Boards** powered by `@hello-pangea/dnd` with optimistic UI updates and transactional PostgreSQL column re-indexing.
- **Fast Tabular Issue Triage** with multi-criteria filtering, column sorting, and quick issue deletion for authorized leads.
- **Two-Layer Server Security** combining a lightweight cookie gate (`src/proxy.ts`) with real database-backed session and role enforcement (`src/lib/permissions.ts`) on every Server Component and Server Action.
- **Zero-Cost Identity & Verification** combining 6-digit OTP email verification via **Mailtrap SMTP** (`nodemailer`), OTP-based password recovery, and **GitHub / Google OAuth**.
- **Adaptive Light & Dark Experience** featuring a pinned collapsible sidebar (`localStorage`-persisted) and segmented theme switchers across every public and authenticated surface.

---

## Technology Stack

| Layer | Technology | Version / Package | Role in Architecture |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router, Turbopack) | `next@16.5.3` | Server Components, Server Actions, Cache Components (`cacheComponents: true`), Partial Prefetching |
| **UI Runtime** | React + TypeScript | `react@19.3.1`, `typescript@^5` | End-to-end static type safety across Prisma, actions, and UI |
| **Database** | PostgreSQL | PostgreSQL 16+ | Relational ACID storage with foreign-key cascades & composite indexes |
| **ORM & Driver** | Prisma 7 + `pg` adapter | `prisma@^7.10.1`, `@prisma/adapter-pg` | Type-safe queries, migrations (`prisma7.config.ts`), custom client at `src/generated/prisma` |
| **Authentication** | Better Auth + Email OTP | `better-auth@^1.7.31` | Credential auth, 6-digit OTP email verification, password reset, GitHub & Google OAuth |
| **Email Delivery** | Nodemailer + Mailtrap SMTP | `nodemailer@^10.6.8` | Free verification & recovery key emails (with local terminal fallback when unconfigured) |
| **Validation** | Zod | `zod@^4.6.7` | Runtime schema validation on forms and every Server Action |
| **UI & Motion** | shadcn/ui (`base-vega`), Base UI, Motion | `@base-ui/react@^1.10.0`, `motion@^15.0.3` | Accessible primitives (Dialog, Sheet, Select, Table, AlertDialog) + refined transitions |
| **Drag & Drop** | Hello Pangea DnD | `@hello-pangea/dnd@^18.0.1` | Accessible drag-and-drop Kanban columns and cards |
| **Styling & Themes** | Tailwind CSS v4 + `next-themes` | `tailwindcss@4.3.3`, `next-themes@^0.4.6` | Cobalt & Slate design tokens across Light and Dark modes |

---

## System Architecture

```mermaid
flowchart LR
  Browser["Browser Client (React 19 + DnD + Theme)"] -->|"HTTPS / Cookie"| Proxy["src/proxy.ts (Fast Cookie Gate)"]
  Proxy -->|"/projects/* , /profile"| RSC["Next.js 16 Server Components (Suspense + PPR)"]
  Browser -->|"Server Actions (ActionResult)"| Guard["src/lib/permissions.ts (requireSession & requireProjectAccess)"]
  Browser -->|"/api/auth/*"| BetterAuth["Better Auth Handler (Email OTP + OAuth)"]
  RSC --> Guard
  Guard -->|"Zod Validation + Prisma $transaction"| DB[("PostgreSQL 16")]
  BetterAuth --> DB
  BetterAuth -->|"6-Digit OTP Key"| Mailer["src/lib/mailer.ts (Mailtrap SMTP)"]
```

### How Requests Flow Through the Two-Layer Guard

1. **Layer 1 — Edge/Proxy Route Gate (`src/proxy.ts`)**:
   - Inspects incoming requests matching `/projects/:path*` and `/profile/:path*` using Better Auth's `getSessionCookie(request)`.
   - Immediately redirects unauthenticated requests to `/login?callbackUrl=...` before rendering any protected shell.
2. **Layer 2 — Server Database Verification (`src/lib/permissions.ts`)**:
   - Because cookies alone can expire or be revoked in Postgres, every Server Component loader (`src/lib/queries.ts`) and every Server Action (`src/actions/*.ts`) calls `requireSession()` or `requireProjectAccess(projectId, allowedRoles)`.
   - Queries the live session via `auth.api.getSession({ headers: await headers() })`, fetches fresh user attributes (`designation`, `systemRole`), and verifies `(projectId, userId)` in `ProjectMember`.
   - Unauthorized requests throw `AuthError(401)` (redirecting pages to `/login`) and role violations throw `AuthError(403)` (rendering `<AccessDenied />` or returning `{ success: false, error }` from actions).

---

## Role-Based Access Control (RBAC)

Users carry two intentionally separate attributes:
- **Designation** (`SOFTWARE_DEVELOPER`, `WEB_DEVELOPER`, `UI_UX_DESIGNER`, `QA_ENGINEER`, `DEVOPS_ENGINEER`, `PRODUCT_MANAGER`): An informational profile badge shown on cards, comments, and the team roster. **Grants zero permissions.**
- **Project Role** (`ADMIN`, `PROJECT_MANAGER`, `DEVELOPER`, `VIEWER`): Scoped per project in `ProjectMember` and strictly enforced server-side.

| Capability | `ADMIN` (Owner) | `PROJECT_MANAGER` | `DEVELOPER` | `VIEWER` |
| :--- | :---: | :---: | :---: | :---: |
| View Kanban board, list, and task details | Yes | Yes | Yes | Yes |
| Post & delete own comments | Yes | Yes | Yes | Yes |
| Create new issues | Yes | Yes | Yes | No |
| Drag & drop tasks across statuses | Yes | Yes | Yes | No |
| Edit task metadata (title, priority, assignee, due date) | Any | Any | Assigned / Unassigned | No |
| Delete issues | Yes | Yes | No | No |
| Invite or remove project members | Yes | Yes | No | No |
| Leave project (non-owner) | Yes (non-owner) | Yes | Yes | Yes |
| Change member roles | Yes | No | No | No |
| Edit project settings or delete project | Yes | No | No | No |

> **Safety invariants enforced on the server:**
> - Project Owners cannot be removed or demoted away from `ADMIN`.
> - A project can never drop to zero `ADMIN` members.
> - `PROJECT_MANAGER` cannot invite someone as `ADMIN` or remove an `ADMIN`.
> - Task assignees must be active `ProjectMember`s of that project.

---

## Deep Dive: Key Engineering Problems Solved

### 1. Collision-Free Ticket Keys (`WEB-1`, `WEB-2`)
Simply counting existing tasks breaks if an issue is deleted—creating a new issue could reuse a deleted ticket key. Instead:
- `Project` stores a monotonically increasing `issueCounter` (`Int @default(0)`).
- `Task` stores `issueNumber` (`Int`) constrained by `@@unique([projectId, issueNumber])`.
- Inside `createTask` (`src/actions/task-actions.ts`), a single `prisma.$transaction` atomically increments `project.issueCounter` (`{ increment: 1 }`) and assigns the resulting number to the new `Task`.

### 2. Zero-Drift Kanban Drag & Drop Reordering
Updating only the dragged card's `position` causes duplicate positions whenever cards shift within or across columns.
- **Optimistic Client Update**: `BoardContainer` splices the dragged card out of the source column, inserts it at the destination index, and re-indexes `position` sequentially (`0, 1, 2...`) for every card in the affected column(s).
- **Atomic Persistence**: Sends the re-indexed array `{ id, status, position }[]` to `reorderTasks`, which verifies every `taskId` belongs to `projectId` and updates all rows inside a single `prisma.$transaction`.
- **Failure Recovery & Filter Guard**: If the Server Action returns `{ success: false }`, the board immediately rolls back to the pre-drag snapshot and shows a toast. While filters are active, drag reordering is paused so filtered visual indices can never corrupt full-column ordering.

### 3. Free-of-Cost Email Verification Key Flow (Mailtrap SMTP)
Credential signups (`emailAndPassword.requireEmailVerification: true`) never issue an active session until the user verifies ownership of their email:
- Better Auth's `emailOTP` plugin (`overrideDefaultEmailVerification: true`) generates a **6-digit verification key** valid for 10 minutes (`max 5 attempts`) stored in `Verification`.
- `src/lib/mailer.ts` sends a formatted HTML + plain-text email via **Mailtrap SMTP** (`nodemailer`). If SMTP env vars are blank in local testing, it logs the 6-digit key cleanly to the Next.js server terminal so development is never blocked.
- Trying to sign in before verifying returns `403 EMAIL_NOT_VERIFIED`, sends a fresh key, and routes the user cleanly to `/verify-email`. Forgot-password recovery uses the same 6-digit key mechanism (`requestPasswordReset` + `resetPassword`).

### 4. Next.js 16 Cache Components & React 19 Compliance
With `cacheComponents: true` and `partialPrefetching: true` enabled in `next.config.ts`:
- Every dynamic route wraps its async database/session loader in `<Suspense>` with custom skeleton fallbacks so static HTML shells stream immediately (`◐ Partial Prerender`).
- Client-side overdue date checks use a `useSyncExternalStore` hook (`src/hooks/use-today-ms.ts`) instead of calling `new Date()` directly during SSR/prerender or cascading `setState` inside `useEffect`—achieving zero hydration warnings and zero React 19 ESLint errors.

---

## Database Schema Overview

Defined in [`prisma/schema.prisma`](prisma/schema.prisma):

```text
User (id, email, name, emailVerified, image, systemRole, designation)
 ├── 1:N Session (token, expiresAt, ipAddress, userAgent)
 ├── 1:N Account (providerId: credential | github | google, password)
 ├── 1:N Project (ownerId, name, key @unique, issueCounter)
 ├── 1:N ProjectMember (projectId, userId, role, @@unique([projectId, userId]))
 ├── 1:N Task (issueNumber, title, description, type, status, priority, position, dueDate)
 └── 1:N Comment (content, taskId, authorId, createdAt)

Verification (id, identifier, value, expiresAt)
```

**Production Composite Indexes:**
- `Task`: `@@index([projectId, status, position])` and `@@index([assigneeId])`
- `ProjectMember`: `@@index([userId])`
- `Comment`: `@@index([taskId, createdAt])`
- `Session` / `Account`: `@@index([userId])`

---

## Application Route Map

| Route | Access | Rendering | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | Public | Static Shell + Suspense CTA | Editorial landing page with theme switcher, interactive board/list/roles preview, and RBAC matrix |
| `/login` | Guest only | Partial Prerender | Email/password sign-in, forgot-password OTP recovery, GitHub & Google OAuth |
| `/signup` | Guest only | Partial Prerender | Registration with Designation picker + OAuth; redirects to `/verify-email` |
| `/verify-email` | Public / Unverified | Partial Prerender | 6-digit verification key entry with 30s resend cooldown |
| `/api/auth/[...all]` | Public API | Dynamic Handler | Better Auth REST endpoints (auth, Email OTP, OAuth callbacks, session) |
| `/projects` | Authenticated | Partial Prerender | Role-aware dashboard: Admin/PM team working-jobs graphs & ticket allotter vs. personal contributor queue |
| `/team` | Admin / PM / Super Admin | Partial Prerender | Global user directory, working-jobs graph, 1-click project assignment, and system-role management |
| `/projects/[projectId]` | Project Member | Partial Prerender | 4-column Kanban board, search/multi-filters, quick-add, task drawer, card delete actions |
| `/projects/[projectId]/list` | Project Member | Partial Prerender | Sortable issue table with priority/status/due date columns and row delete action |
| `/projects/[projectId]/members` | Project Member | Partial Prerender | Team roster with Designation badges, invite-by-email modal, role editor (Admin), Remove & Leave |
| `/projects/[projectId]/settings` | `ADMIN` only | Partial Prerender | Update project name, key, description, and key-confirmed Danger Zone deletion |
| `/profile` | Authenticated | Partial Prerender | Display name, avatar URL preview, Designation badge, activity stats, and OAuth account linking |

---

## Project Structure

```text
├── .github/workflows/jira_CICD.yaml   # CI (Postgres 16 + Prisma + tsc + ESLint + Build) & optional Vercel CD
├── prisma/
│   ├── schema.prisma                  # Relational schema + Better Auth models + indexes
│   └── migrations/                    # Versioned SQL migrations
├── prisma7.config.ts                  # Prisma 7 CLI datasource & migrations config
└── src/
    ├── proxy.ts                       # Next.js 16 route cookie proxy for /projects/* and /profile/*
    ├── actions/                       # Zod-validated Server Actions returning ActionResult<T>
    │   ├── project-actions.ts
    │   ├── task-actions.ts
    │   ├── comment-actions.ts
    │   ├── member-actions.ts
    │   └── profile-actions.ts
    ├── lib/
    │   ├── auth.ts                    # Better Auth + Email OTP + GitHub/Google OAuth setup
    │   ├── auth-client.ts             # React client with emailOTPClient & inferAdditionalFields
    │   ├── mailer.ts                  # Nodemailer SMTP delivery (Mailtrap) + console fallback
    │   ├── permissions.ts             # Server session & RBAC enforcement guards
    │   ├── queries.ts                 # Read-only Server Component loaders
    │   ├── validators.ts              # Zod v4 schemas
    │   ├── constants.ts               # Status, priority, issue type, designation & role metadata
    │   ├── types.ts                   # Shared TypeScript interfaces & ActionResult<T>
    │   └── prisma.ts                  # PrismaPg pool singleton
    └── components/
        ├── auth/                      # AuthLayoutShell, LoginForm, SignupForm, VerifyEmailForm, OAuthButtons
        ├── kanban/                    # BoardContainer, BoardFilters, KanbanColumn, TaskCard, CreateTaskModal, TaskDetailSheet
        ├── landing/                   # InteractivePreview (Board / List / Roles interactive widget)
        ├── layout/                    # AppSidebar (pinned toggle + theme switcher), ProjectHeader
        ├── list/                      # IssuesListView
        ├── members/                   # MembersTable, InviteMemberModal
        ├── profile/                   # ProfileForm
        ├── projects/                  # ProjectGrid, CreateProjectModal
        ├── settings/                  # ProjectSettingsForm
        ├── shared/                    # ThemeToggle, AccessDenied, issue badges
        └── ui/                        # shadcn/ui (base-vega) + Aceternity primitives
```

---

## Local Setup & Free Services Guide

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure `.env`
Copy `.env.example` (or update your existing `.env`):

```env
DATABASE_URL="postgresql://user:password@localhost:5432/jira?schema=public"
BETTER_AUTH_SECRET="replace-with-32-byte-random-hex"
BETTER_AUTH_URL="http://localhost:3000"

# Free Mailtrap SMTP (Testing -> Inboxes -> SMTP Settings -> Nodemailer)
SMTP_HOST="sandbox.smtp.mailtrap.io"
SMTP_PORT="2525"
SMTP_USER="your-mailtrap-username"
SMTP_PASS="your-mailtrap-password"
SMTP_FROM="JiraFlow <no-reply@jiraflow.local>"

# Optional Free OAuth Apps
GITHUB_CLIENT_ID=""
GITHUB_CLIENT_SECRET=""
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

- **Mailtrap (Free)**: Open **Testing → Inboxes → SMTP Settings → Nodemailer** in Mailtrap and paste your `SMTP_USER` and `SMTP_PASS`. If left empty locally, JiraFlow still generates the 6-digit verification key and prints it to your terminal.
- **GitHub OAuth (Free)**: In **GitHub → Settings → Developer settings → OAuth Apps**, set Homepage URL to `http://localhost:3000` and Authorization callback URL to `http://localhost:3000/api/auth/callback/github`.
- **Google OAuth (Free)**: In **Google Cloud Console → APIs & Services → Credentials**, add Authorized redirect URI `http://localhost:3000/api/auth/callback/google`.

### 3. Migrate Database & Run
```bash
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## CI/CD Pipeline (`.github/workflows/jira_CICD.yaml`)

Every `push` or `pull_request` to `main` / `master` runs an automated pipeline:
1. **`ci` job**: Boots a clean `postgres:16-alpine` service container, installs dependencies with `npm ci`, generates Prisma Client, applies migrations via `prisma migrate deploy`, validates `schema.prisma`, generates Next.js route types (`npx next typegen`), checks `tsc --noEmit`, runs ESLint, and executes a full production `npm run build`.
2. **`deploy` job** *(opt-in)*: Triggers on pushes to `main` / `master` when repository variable `ENABLE_VERCEL_DEPLOY=true` is enabled alongside `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID` secrets.
