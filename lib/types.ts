export type Profile = {
  id: string;
  display_name?: string | null;
  created_at?: string;
};

export type Household = {
  id: string;
  name: string;
  created_by?: string | null;
  created_at?: string;
};

export type HouseholdMember = {
  household_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  created_at?: string;
};

export type InviteCode = {
  code: string;
  household_id: string;
  created_by?: string | null;
  expires_at?: string | null;
  max_uses: number;
  uses: number;
  created_at?: string;
};

export type Task = {
  id: string;
  household_id: string;
  title: string;
  is_done: boolean;
  due_date?: string | null;
  assigned_to?: string | null;
  created_by?: string | null;
  updated_at?: string;
  created_at?: string;
  status?: 'pending' | 'failed';
};

export type Expense = {
  id: string;
  household_id: string;
  amount_cents: number;
  currency: string;
  category: string;
  note?: string | null;
  spent_at: string;
  created_by?: string | null;
  created_at?: string;
  status?: 'pending' | 'failed';
};

export type Income = {
  id: string;
  household_id: string;
  source: string;
  amount_cents: number;
  currency: string;
  received_at: string;
  note?: string | null;
  created_by?: string | null;
  created_at?: string;
  status?: 'pending' | 'failed';
};

export type FinancialAccount = {
  id: string;
  household_id: string;
  name: string;
  type: 'cash' | 'checking' | 'savings' | 'investment' | 'other';
  balance_cents: number;
  institution?: string | null;
  created_by?: string | null;
  created_at?: string;
};

export type Debt = {
  id: string;
  household_id: string;
  name: string;
  balance_cents: number;
  apr?: number | null;
  min_payment_cents?: number | null;
  due_day?: number | null;
  created_by?: string | null;
  created_at?: string;
};

export type Goal = {
  id: string;
  household_id: string;
  name: string;
  target_cents: number;
  saved_cents: number;
  due_date?: string | null;
  created_by?: string | null;
  created_at?: string;
};

export type DashboardSummary = {
  openTasks: number;
  dueToday: number;
  monthTotalCents: number;
};

export type SyncStatus = 'idle' | 'syncing' | 'error';
