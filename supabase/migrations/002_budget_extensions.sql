-- Budget enhancements: income, accounts, debts, and goals

-- Income entries
create table if not exists public.incomes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  source text not null,
  amount_cents int not null check (amount_cents >= 0),
  currency text not null default 'USD',
  note text null,
  received_at date not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Accounts / cash buckets
create table if not exists public.financial_accounts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  type text not null default 'checking' check (type in ('cash','checking','savings','investment','other')),
  balance_cents int not null default 0,
  institution text null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Debts and recurring payment hints
create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  balance_cents int not null check (balance_cents >= 0),
  apr numeric(5,2) null,
  min_payment_cents int null,
  due_day smallint null check (due_day between 1 and 31),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Savings / sinking-fund goals
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  target_cents int not null check (target_cents > 0),
  saved_cents int not null default 0 check (saved_cents >= 0),
  due_date date null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- RLS policies
alter table public.incomes enable row level security;
alter table public.financial_accounts enable row level security;
alter table public.debts enable row level security;
alter table public.savings_goals enable row level security;

drop policy if exists "incomes_crud_member" on public.incomes;
create policy "incomes_crud_member" on public.incomes
for all
using (public.is_household_member(household_id))
with check (public.is_household_member(household_id));

drop policy if exists "accounts_crud_member" on public.financial_accounts;
create policy "accounts_crud_member" on public.financial_accounts
for all
using (public.is_household_member(household_id))
with check (public.is_household_member(household_id));

drop policy if exists "debts_crud_member" on public.debts;
create policy "debts_crud_member" on public.debts
for all
using (public.is_household_member(household_id))
with check (public.is_household_member(household_id));

drop policy if exists "goals_crud_member" on public.savings_goals;
create policy "goals_crud_member" on public.savings_goals
for all
using (public.is_household_member(household_id))
with check (public.is_household_member(household_id));
