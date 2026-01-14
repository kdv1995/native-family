# Family App (React Native + Supabase) — Implementation Plan (MVP)

> Goal: a **working, testable**, non-overengineered “family hub” mobile app built with **React Native (Expo)** + **Supabase** for auth + cloud storage, with **online + offline** support and reusable UI components.

## 0) Product framing

### Core problem
Families need a shared place to coordinate **tasks** and **spending**, with simple onboarding and safe data sharing.

### MVP principles
- **One household** per user (for now) to keep logic simple.
- **Offline-first reading** (cached data available offline).
- **Offline create/update** via a small **outbox queue** (retries when online).
- Keep data model small and flexible.

### Non-goals (explicitly out of scope for MVP)
- Complex roles/permissions beyond owner/admin/member.
- Real-time collaboration (can be added later).
- Advanced budgeting (income, forecasts, bank sync, receipts OCR).
- Multi-household support.

---

## 1) MVP feature list (implementations)

### 1.1 Authentication + onboarding
**Must have**
- Email + password sign up / sign in
- Persistent session across app restarts
- Sign out

**Nice-to-have (still simple)**
- Magic link sign-in (optional)

**Acceptance criteria**
- User can create account and log in.
- After killing/reopening the app, the user stays logged in.

### 1.2 Household (family) management
**Must have**
- Create household (during onboarding)
- Join household via **invite code** (simple, no emails required)
- List household members

**Acceptance criteria**
- A user is always associated with exactly one household in the MVP.
- Members can see the same tasks & budget items.

### 1.3 Invite family member
**Must have (simple)**
- Generate **invite code** (random, time-limited optional)
- Share via native share sheet (copy/paste)
- Join flow: enter invite code → join household

**Acceptance criteria**
- An existing member can create a code.
- A new user can join the household using the code.

### 1.4 Dashboard tab
**Must have**
- Summary cards:
  - Open tasks count
  - Tasks due today
  - This month spending total
- “Offline” banner / sync status

**Acceptance criteria**
- Dashboard renders from cached data when offline.

### 1.5 Tasks tab (task tracker)
**Must have**
- List tasks (filter: Open / Done)
- Create task (title, due date optional, assigned-to optional)
- Toggle complete

**Offline behavior**
- If offline, create/update is queued (outbox) and applied optimistically in UI.

**Acceptance criteria**
- Create task offline → appears immediately → syncs when online.

### 1.6 Budget tab (expense tracking)
**Must have**
- Add expense: amount, category, note, date
- List expenses by month
- Show monthly total

**Offline behavior**
- Expense creation queued + optimistic UI update

**Acceptance criteria**
- Add expense offline → appears immediately → syncs when online.

### 1.7 Settings tab
**Must have**
- Profile: display name (stored in `profiles`)
- Household: view household name, members
- Sync: show queue length + “Sync now” button
- Sign out

---

## 2) Tech stack decisions (MVP)

### 2.1 App framework
- **Expo** (React Native + TypeScript)
- Navigation: **React Navigation**

### 2.2 Data + offline strategy
- Server state: **TanStack Query**
- Offline cached reads: persist query cache to **AsyncStorage**
- Offline writes: a tiny **Outbox** stored in AsyncStorage (FIFO). Flushed when online.
- Connectivity: `@react-native-community/netinfo`

Why this approach?
- Minimal custom sync logic, but still supports real offline usage.
- Works well with Supabase’s HTTP-based APIs.

### 2.3 State management
- UI/local state: React state
- Global lightweight state (session/household id, sync status): **Zustand**

### 2.4 UI
- Component library: keep it minimal.
- Use a small design system: spacing scale, typography, colors.

---

## 3) Repository structure

```
/apps/mobile
  /src
    /components
    /features
      /auth
      /household
      /tasks
      /budget
      /settings
      /dashboard
    /lib
      supabase.ts
      queryClient.ts
      netinfo.ts
      outbox.ts
      date.ts
      currency.ts
    /navigation
    /theme
    /types
    /test
  app.config.ts
  package.json
```

Key idea: **feature-first** folders, with shared primitives in `components/` and `lib/`.

---

## 4) Supabase: schema, RLS, and storage

### 4.1 Tables

#### `profiles`
- `id uuid primary key references auth.users(id) on delete cascade`
- `display_name text`
- `created_at timestamptz default now()`

#### `households`
- `id uuid primary key default gen_random_uuid()`
- `name text not null`
- `created_by uuid references auth.users(id)`
- `created_at timestamptz default now()`

#### `household_members`
- `household_id uuid references households(id) on delete cascade`
- `user_id uuid references auth.users(id) on delete cascade`
- `role text check (role in ('owner','admin','member')) default 'member'`
- `created_at timestamptz default now()`
- **PK**: `(household_id, user_id)`

#### `invite_codes`
- `code text primary key` (store a short code; generate client-side + validate uniqueness)
- `household_id uuid references households(id) on delete cascade`
- `created_by uuid references auth.users(id)`
- `expires_at timestamptz null`
- `created_at timestamptz default now()`
- `max_uses int default 20`
- `uses int default 0`

#### `tasks`
- `id uuid primary key default gen_random_uuid()`
- `household_id uuid references households(id) on delete cascade`
- `title text not null`
- `is_done boolean default false`
- `due_date date null`
- `assigned_to uuid null references auth.users(id)`
- `created_by uuid references auth.users(id)`
- `updated_at timestamptz default now()`
- `created_at timestamptz default now()`

#### `expenses`
- `id uuid primary key default gen_random_uuid()`
- `household_id uuid references households(id) on delete cascade`
- `amount_cents int not null` (store integer)
- `currency text not null default 'USD'`
- `category text not null` (simple text for MVP)
- `note text null`
- `spent_at date not null`
- `created_by uuid references auth.users(id)`
- `created_at timestamptz default now()`

### 4.2 RLS rules (high-level)
Enable RLS on all tables. Policies:
- A user can `select/insert/update/delete` rows where `household_id` is one they belong to.
- A user can select/update their own `profiles` row.
- Invite code creation allowed only if user is household member.

### 4.3 Database helpers (recommended)
Create a helper SQL function:
- `is_household_member(household_id uuid) returns boolean`

Use it in RLS policies for readability.

#### 4.3.1 SQL migration (copy/paste starter)

> This is a practical baseline. Adjust as needed, but keep policies simple in MVP.

```sql
-- Enable needed extension(s)
create extension if not exists pgcrypto;

-- Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

-- Households
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

-- Invite codes
create table if not exists public.invite_codes (
  code text primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  created_by uuid references auth.users(id),
  expires_at timestamptz null,
  max_uses int not null default 20,
  uses int not null default 0,
  created_at timestamptz not null default now()
);

-- Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  title text not null,
  is_done boolean not null default false,
  due_date date null,
  assigned_to uuid null references auth.users(id),
  created_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Expenses
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  amount_cents int not null check (amount_cents >= 0),
  currency text not null default 'USD',
  category text not null,
  note text null,
  spent_at date not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Keep updated_at fresh on updates
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

-- Membership helper
create or replace function public.is_household_member(hid uuid)
returns boolean
language sql stable as $$
  select exists (
    select 1 from public.household_members hm
    where hm.household_id = hid
      and hm.user_id = auth.uid()
  );
$$;

-- RLS on
alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.invite_codes enable row level security;
alter table public.tasks enable row level security;
alter table public.expenses enable row level security;

-- PROFILES
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
for select using (id = auth.uid());

drop policy if exists "profiles_upsert_own" on public.profiles;
create policy "profiles_upsert_own" on public.profiles
for insert with check (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
for update using (id = auth.uid()) with check (id = auth.uid());

-- HOUSEHOLDS
drop policy if exists "households_select_member" on public.households;
create policy "households_select_member" on public.households
for select using (public.is_household_member(id));

drop policy if exists "households_insert_any" on public.households;
create policy "households_insert_any" on public.households
for insert with check (created_by = auth.uid());

-- Only owner/admin can update household name (MVP)
drop policy if exists "households_update_admin" on public.households;
create policy "households_update_admin" on public.households
for update
using (
  exists (
    select 1 from public.household_members hm
    where hm.household_id = id
      and hm.user_id = auth.uid()
      and hm.role in ('owner','admin')
  )
)
with check (
  exists (
    select 1 from public.household_members hm
    where hm.household_id = id
      and hm.user_id = auth.uid()
      and hm.role in ('owner','admin')
  )
);

-- HOUSEHOLD MEMBERS
drop policy if exists "members_select_household" on public.household_members;
create policy "members_select_household" on public.household_members
for select using (public.is_household_member(household_id));

-- Allow user to insert themselves when joining with invite code.
drop policy if exists "members_insert_self" on public.household_members;
create policy "members_insert_self" on public.household_members
for insert with check (user_id = auth.uid());

-- INVITE CODES
drop policy if exists "invites_select_member" on public.invite_codes;
create policy "invites_select_member" on public.invite_codes
for select using (public.is_household_member(household_id));

drop policy if exists "invites_insert_member" on public.invite_codes;
create policy "invites_insert_member" on public.invite_codes
for insert
with check (public.is_household_member(household_id) and created_by = auth.uid());

drop policy if exists "invites_update_member" on public.invite_codes;
create policy "invites_update_member" on public.invite_codes
for update
using (public.is_household_member(household_id))
with check (public.is_household_member(household_id));

-- TASKS
drop policy if exists "tasks_crud_member" on public.tasks;
create policy "tasks_crud_member" on public.tasks
for all
using (public.is_household_member(household_id))
with check (public.is_household_member(household_id));

-- EXPENSES
drop policy if exists "expenses_crud_member" on public.expenses;
create policy "expenses_crud_member" on public.expenses
for all
using (public.is_household_member(household_id))
with check (public.is_household_member(household_id));
```

Optional quality-of-life:
- Add a trigger to auto-create a `profiles` row on new auth user. (Not required if the app always upserts it on first sign-in.)

---

## 5) App architecture

### 5.1 Supabase client
- Configure Supabase client in `src/lib/supabase.ts`
- Persist sessions to AsyncStorage

### 5.2 Query keys
- `['household', householdId]`
- `['members', householdId]`
- `['tasks', householdId, { filter }]`
- `['expenses', householdId, { month }]`

### 5.3 Offline design

#### Cached reads
- Persist TanStack Query cache to AsyncStorage so previously fetched tasks/expenses load offline.

#### Outbox (offline mutations)
- Store an array of pending operations in AsyncStorage:

```ts
type OutboxItem = {
  id: string;                 // uuid
  createdAt: number;
  entity: 'task' | 'expense' | 'invite';
  op: 'insert' | 'update';
  payload: any;
  attempt: number;
};
```

Rules:
- When offline, mutations:
  1) **optimistically update** query cache
  2) write OutboxItem
- When online, flush outbox in FIFO order:
  - on success: remove item
  - on transient failure: increment attempt, backoff
  - on permanent failure (e.g., validation): mark failed and show in Settings → Sync

#### Conflict handling (MVP)
- “Last write wins” via `updated_at` on tasks.
- For expenses, inserts only (no edits in MVP) to avoid conflicts.

---

## 6) Screens & flows

### 6.1 Navigation
- Auth stack: SignIn, SignUp
- Main tabs: Dashboard, Tasks, Budget, Settings
- Modal/stack screens: CreateTask, CreateExpense, Invite

### 6.2 Onboarding flow
1) User signs up
2) If no household:
   - Create household (name)
   - Becomes owner member
3) Land on Dashboard

### 6.3 Invite/join flow
- Settings → Household → “Invite”
- Generates code and offers Share/Copy
- New member: Settings/Onboarding → “Join household” → enter code

---

## 7) Reusable components (MVP kit)

### 7.1 Primitives
- `AppButton` (variants: primary/secondary/ghost, loading)
- `AppInput` (label, error, secureTextEntry)
- `Card`
- `ListItem` (title, subtitle, right accessory)
- `EmptyState`
- `Screen` (safe area + padding)
- `OfflineBanner` (shows when offline)
- `SyncChip` (synced / pending / failed)

### 7.2 Feature components
- `TaskRow`
- `ExpenseRow`
- `MonthPicker` (very simple)

---

## 8) Implementation milestones (suggested order)

### Milestone A — Foundation (day 1)
- Expo + TS app scaffold
- Theme + primitives
- Supabase client wired
- Navigation (Auth stack + Tabs)

**Deliverable:** app boots, screens render.

### Milestone B — Auth (day 1–2)
- Sign up / sign in / sign out
- Session persistence
- Guarded routes

**Deliverable:** authenticated app shell.

### Milestone C — Household (day 2)
- Create household
- Membership row creation
- Members list

**Deliverable:** household context established.

### Milestone D — Tasks (day 2–3)
- Tasks list + create + toggle done
- Query cache + invalidations

**Deliverable:** tasks feature works online.

### Milestone E — Offline (day 3)
- NetInfo connectivity
- Query cache persistence
- Outbox + flush on reconnect
- Optimistic updates

**Deliverable:** create/toggle tasks offline and sync later.

### Milestone F — Budget (day 4)
- Expense add + list + monthly total
- Offline queue for expense insert

**Deliverable:** expense tracking works online/offline.

### Milestone G — Dashboard + Settings (day 4)
- Dashboard summary calculations
- Settings: profile edit, sync status, invite code

**Deliverable:** MVP complete.

---

## 9) Tests (list + scope)

> Target: tests that prove the MVP works and stays working.

### 9.1 Unit tests (Jest)
**Utilities**
- `currency.ts` formatting + amount_cents conversions
- `date.ts` month boundaries, “today”, parsing
- `outbox.ts`
  - enqueue adds item
  - dequeue removes on success
  - retries increment attempt

**Reducers/state**
- Zustand store: session set/clear, household set/clear

### 9.2 Component tests (React Native Testing Library)
- `AppButton` loading disables presses
- `AppInput` renders error text
- `OfflineBanner` shows/hides based on connectivity
- `TaskRow` toggles state (calls handler)
- `ExpenseRow` renders amount/category/date

### 9.3 Integration tests (Jest + mocked Supabase)
**Auth**
- sign-in success stores session
- sign-out clears session

**Data layer**
- `createTask` online → calls supabase insert → invalidates `['tasks', householdId]`
- `createTask` offline → optimistic cache update + outbox enqueue
- `flushOutbox` online → processes items in order

Mock strategy:
- Wrap Supabase calls behind an adapter (e.g., `src/lib/api/*.ts`) so Jest can mock it.

### 9.4 E2E tests (Detox)
Minimum flows:
1) **Sign up → Create household → See dashboard**
2) **Create task online → appears in list**
3) **Toggle task done → persists after relaunch**
4) **Offline task creation**
   - go offline (Detox network control / simulator)
   - create task → appears with “Pending”
   - go online → pending clears and item persists
5) **Add expense → monthly total updates**
6) **Invite code flow**
   - generate invite code
   - (optional second device/sim) join household

### 9.5 Smoke test checklist (manual, 10 minutes)
- Fresh install, sign up, create household
- Create 1 task and 1 expense
- Force offline, create 1 task
- Go online, confirm sync
- Sign out, sign in again

---

## 10) DevOps / quality gates (minimal)
- Lint: ESLint
- Format: Prettier
- Typecheck: `tsc --noEmit`
- CI pipeline:
  - unit + component tests
  - build (optional)
  - e2e (optional on main)

---

## 11) Future backlog (post-MVP)
- Push notifications for due tasks
- Roles enforcement (admin vs member) in UI
- Recurring tasks
- Expense categories table + budgets per category
- Attachments in Supabase Storage (receipts)
- Multi-household support
- Realtime updates (Supabase Realtime)

---

## 12) Definition of Done (MVP)
- Runs on iOS + Android simulator
- Works offline for reading cached data
- Offline create for tasks + expenses (queue + sync)
- All RLS policies prevent cross-household access
- Automated test suite passes (unit + component + key integration)
- At least 3 Detox E2E flows pass locally
