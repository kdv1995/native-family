-- Family App MVP schema (apply manually in Supabase)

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
