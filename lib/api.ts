import type { Session, User } from '@supabase/supabase-js';

import { assertSupabaseConfig, supabase } from './supabase';
import type {
  Debt,
  Expense,
  FinancialAccount,
  Goal,
  Household,
  HouseholdMember,
  Income,
  InviteCode,
  Profile,
  Task,
} from './types';

type Credentials = { email: string; password: string };

export type UserHousehold = {
  householdId: string;
  householdName: string | null;
  joinedAt: string | null;
};

export async function getCurrentSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function signIn(credentials: Credentials) {
  assertSupabaseConfig();
  const { data, error } = await supabase.auth.signInWithPassword(credentials);
  if (error) throw error;
  return data.session;
}

export async function signUp({
  email,
  password,
  displayName,
}: Credentials & { displayName?: string }) {
  assertSupabaseConfig();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;

  if (data.user) {
    await upsertProfile({
      id: data.user.id,
      display_name: displayName || data.user.email,
    });
  }

  return data.session;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function upsertProfile(profile: Partial<Profile>) {
  assertSupabaseConfig();
  const { error } = await supabase.from('profiles').upsert(profile);
  if (error) throw error;
}

export async function fetchProfile(user: User) {
  assertSupabaseConfig();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function createHousehold({
  name,
  userId,
}: {
  name: string;
  userId: string;
}) {
  assertSupabaseConfig();
  const { data, error } = await supabase
    .from('households')
    .insert({ name, created_by: userId })
    .select()
    .maybeSingle();
  if (error) throw error;
  console.log('Created household:', data);
  const household = data as Household;

  await supabase.from('household_members').upsert({
    household_id: household.id,
    user_id: userId,
    role: 'owner',
  });

  return household;
}

export async function fetchHousehold(householdId: string) {
  assertSupabaseConfig();
  const { data, error } = await supabase
    .from('households')
    .select('*')
    .eq('id', householdId)
    .maybeSingle();
  if (error) throw error;
  return data as Household | null;
}

export async function generateInviteCode({
  householdId,
  userId,
}: {
  householdId: string;
  userId: string;
}) {
  assertSupabaseConfig();
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  const { data, error } = await supabase
    .from('invite_codes')
    .insert({ code, household_id: householdId, created_by: userId })
    .select()
    .maybeSingle();
  if (error) throw error;
  return data as InviteCode;
}

export async function joinHouseholdWithCode({
  code,
  userId,
}: {
  code: string;
  userId: string;
}) {
  assertSupabaseConfig();
  const { data, error } = await supabase
    .from('invite_codes')
    .select('*')
    .eq('code', code)
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new Error('Invite code not found');
  }

  if (data.expires_at && new Date(data.expires_at) < new Date()) {
    throw new Error('Invite code expired');
  }

  if (data.uses >= data.max_uses) {
    throw new Error('Invite code already used');
  }

  await supabase.from('household_members').upsert({
    household_id: data.household_id,
    user_id: userId,
    role: 'member',
  });

  await supabase
    .from('invite_codes')
    .update({ uses: data.uses + 1 })
    .eq('code', code);

  return data.household_id as string;
}

export async function listMembers(householdId: string) {
  assertSupabaseConfig();
  const { data, error } = await supabase
    .from('household_members')
    .select('user_id, role, profiles ( display_name, id )')
    .eq('household_id', householdId);
  if (error) throw error;

  return (data || []).map((member) => ({
    user_id: member.user_id,
    role: member.role,
    display_name: (member as any).profiles?.display_name ?? 'Member',
  })) as (HouseholdMember & { display_name: string })[];
}

export async function fetchHouseholdForUser(userId: string) {
  const households = await listHouseholdsForUser(userId);
  return households[0] ?? null;
}

export async function listHouseholdsForUser(userId: string): Promise<UserHousehold[]> {
  assertSupabaseConfig();
  const { data, error } = await supabase
    .from('household_members')
    .select('household_id, created_at, households ( name )')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((row: any) => {
    const households = row.households;
    return {
      householdId: row.household_id as string,
      householdName: households?.name ?? null,
      joinedAt: row.created_at ?? null,
    };
  });
}

export async function fetchTasks(householdId: string) {
  assertSupabaseConfig();
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('household_id', householdId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as Task[];
}

export async function createTask(task: Partial<Task>) {
  assertSupabaseConfig();
  const { data, error } = await supabase.from('tasks').insert(task).select().maybeSingle();
  if (error) throw error;
  return data as Task;
}

export async function toggleTask(taskId: string, isDone: boolean) {
  assertSupabaseConfig();
  const { error } = await supabase.from('tasks').update({ is_done: isDone }).eq('id', taskId);
  if (error) throw error;
}

export async function fetchExpenses({
  householdId,
  start,
  end,
}: {
  householdId: string;
  start: string;
  end: string;
}) {
  assertSupabaseConfig();
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('household_id', householdId)
    .gte('spent_at', start)
    .lte('spent_at', end)
    .order('spent_at', { ascending: false });
  if (error) throw error;
  return (data || []) as Expense[];
}

export async function createExpense(expense: Partial<Expense>) {
  assertSupabaseConfig();
  const { data, error } = await supabase.from('expenses').insert(expense).select().maybeSingle();
  if (error) throw error;
  return data as Expense;
}

export async function fetchIncomes({
  householdId,
  start,
  end,
}: {
  householdId: string;
  start: string;
  end: string;
}) {
  assertSupabaseConfig();
  const { data, error } = await supabase
    .from('incomes')
    .select('*')
    .eq('household_id', householdId)
    .gte('received_at', start)
    .lte('received_at', end)
    .order('received_at', { ascending: false });
  if (error) throw error;
  return (data || []) as Income[];
}

export async function fetchFinancialAccounts(householdId: string) {
  assertSupabaseConfig();
  const { data, error } = await supabase
    .from('financial_accounts')
    .select('*')
    .eq('household_id', householdId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as FinancialAccount[];
}

export async function fetchDebts(householdId: string) {
  assertSupabaseConfig();
  const { data, error } = await supabase
    .from('debts')
    .select('*')
    .eq('household_id', householdId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as Debt[];
}

export async function fetchGoals(householdId: string) {
  assertSupabaseConfig();
  const { data, error } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('household_id', householdId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as Goal[];
}
