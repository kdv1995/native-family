import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';

import { queryClient } from './queryClient';
import { assertSupabaseConfig } from './supabase';
import type { Expense, Task } from './types';
import { generateId } from './id';

export type OutboxEntity = 'task' | 'expense';
export type OutboxOperation = 'insert' | 'update';

export type OutboxItem = {
  id: string;
  createdAt: number;
  entity: OutboxEntity;
  op: OutboxOperation;
  payload: Record<string, any>;
  attempt: number;
  status?: 'failed';
};

const OUTBOX_STORAGE_KEY = 'family-app-outbox';
const MAX_ATTEMPTS = 3;

async function readOutbox(): Promise<OutboxItem[]> {
  try {
    const raw = await AsyncStorage.getItem(OUTBOX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OutboxItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('Failed to read outbox', error);
    return [];
  }
}

async function writeOutbox(items: OutboxItem[]) {
  await AsyncStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(items));
}

export async function getOutboxItems() {
  return readOutbox();
}

export async function enqueueOutboxItem(
  item: Omit<OutboxItem, 'id' | 'createdAt' | 'attempt'>
) {
  const current = await readOutbox();
  const next: OutboxItem = {
    ...item,
    id: generateId(),
    createdAt: Date.now(),
    attempt: 0,
  };
  await writeOutbox([...current, next]);
  return next;
}

export async function clearOutbox() {
  await writeOutbox([]);
}

export async function flushOutbox(
  supabase: SupabaseClient,
  householdId: string,
  onQueueUpdated?: (items: OutboxItem[]) => void
) {
  let queue = await readOutbox();
  if (!queue.length) return [];

  for (const item of queue) {
    try {
      await processOutboxItem({ item, supabase, householdId });
      queue = queue.filter((q) => q.id !== item.id);
    } catch (error) {
      console.warn('Outbox item failed', error);
      queue = queue.map((q) =>
        q.id === item.id
          ? {
              ...q,
              attempt: q.attempt + 1,
              status: q.attempt + 1 >= MAX_ATTEMPTS ? 'failed' : q.status,
            }
          : q
      );
    }

    await writeOutbox(queue);
    onQueueUpdated?.(queue);
  }

  return queue;
}

async function processOutboxItem({
  item,
  supabase,
  householdId,
}: {
  item: OutboxItem;
  supabase: SupabaseClient;
  householdId: string;
}) {
  assertSupabaseConfig();

  if (item.entity === 'task') {
    await handleTaskOutbox(item, supabase, householdId);
    await queryClient.invalidateQueries({ queryKey: ['tasks', householdId] });
  }

  if (item.entity === 'expense') {
    await handleExpenseOutbox(item, supabase, householdId);
    await queryClient.invalidateQueries({ queryKey: ['expenses', householdId] });
  }
}

async function handleTaskOutbox(
  item: OutboxItem,
  supabase: SupabaseClient,
  householdId: string
) {
  const payload = item.payload as Partial<Task>;
  if (item.op === 'insert') {
    await supabase.from('tasks').upsert({
      id: payload.id,
      household_id: householdId,
      title: payload.title,
      is_done: payload.is_done ?? false,
      due_date: payload.due_date,
      assigned_to: payload.assigned_to,
      created_by: payload.created_by,
    });
  }

  if (item.op === 'update' && payload.id) {
    await supabase
      .from('tasks')
      .update({ is_done: payload.is_done, updated_at: new Date().toISOString() })
      .eq('id', payload.id);
  }
}

async function handleExpenseOutbox(
  item: OutboxItem,
  supabase: SupabaseClient,
  householdId: string
) {
  const payload = item.payload as Partial<Expense>;
  if (item.op === 'insert') {
    await supabase.from('expenses').upsert({
      id: payload.id,
      household_id: householdId,
      amount_cents: payload.amount_cents,
      currency: payload.currency || 'USD',
      category: payload.category,
      note: payload.note,
      spent_at: payload.spent_at,
      created_by: payload.created_by,
    });
  }
}
