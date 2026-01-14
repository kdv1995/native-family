import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => {
  let store: Record<string, string> = {};
  return {
    default: {
      getItem: vi.fn(async (key: string) => store[key] ?? null),
      setItem: vi.fn(async (key: string, value: string) => {
        store[key] = value;
      }),
      removeItem: vi.fn(async (key: string) => {
        delete store[key];
      }),
      clear: vi.fn(async () => {
        store = {};
      }),
    },
  };
});

vi.mock('@/lib/supabase', () => ({
  assertSupabaseConfig: () => {},
}));

import { clearOutbox, enqueueOutboxItem, flushOutbox, getOutboxItems } from '@/lib/outbox';

describe('outbox queue', () => {
  beforeEach(async () => {
    await clearOutbox();
  });

  it('enqueues and flushes successfully', async () => {
    await enqueueOutboxItem({
      entity: 'task',
      op: 'insert',
      payload: { title: 'Test task' },
    });

    const initial = await getOutboxItems();
    expect(initial).toHaveLength(1);

    const mockSupabase = {
      from: vi.fn(() => ({
        upsert: vi.fn(async () => ({})),
        update: vi.fn(async () => ({})),
      })),
    };

    const remaining = await flushOutbox(mockSupabase as any, 'household-1');
    expect(remaining).toHaveLength(0);

    const after = await getOutboxItems();
    expect(after).toHaveLength(0);
  });

  it('marks items as failed after repeated errors', async () => {
    await enqueueOutboxItem({
      entity: 'task',
      op: 'insert',
      payload: { title: 'Failing task' },
    });

    const failingSupabase = {
      from: vi.fn(() => ({
        upsert: vi.fn(async () => {
          throw new Error('fail');
        }),
        update: vi.fn(async () => {
          throw new Error('fail');
        }),
      })),
    };

    await flushOutbox(failingSupabase as any, 'household-1');
    let queue = await getOutboxItems();
    expect(queue[0].attempt).toBe(1);
    expect(queue[0].status).toBeUndefined();

    await flushOutbox(failingSupabase as any, 'household-1');
    await flushOutbox(failingSupabase as any, 'household-1');
    queue = await getOutboxItems();
    expect(queue[0].status).toBe('failed');
  });
});
