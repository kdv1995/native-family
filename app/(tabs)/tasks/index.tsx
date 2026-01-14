import { OfflineBanner } from '@/components/OfflineBanner';
import { Screen } from '@/components/Screen';
import { EmptyState } from '@/components/EmptyState';
import { TaskRow } from '@/components/TaskRow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { createTask, fetchTasks, toggleTask } from '@/lib/api';
import { useHydratedSession } from '@/lib/hooks/useHydratedSession';
import { hasSupabaseConfig } from '@/lib/supabase';
import { useAppStore } from '@/lib/store';
import type { Task } from '@/lib/types';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { generateId } from '@/lib/id';

import { enqueueOutboxItem, getOutboxItems } from '@/lib/outbox';
import { queryClient } from '@/lib/queryClient';

export default function TasksScreen() {
  const { hasHydrated, session, householdId } = useHydratedSession();
  const isOnline = useAppStore((state) => state.isOnline);
  const setOutboxLength = useAppStore((state) => state.setOutboxLength);

  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [filter, setFilter] = useState<'open' | 'done'>('open');

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', householdId],
    queryFn: () => fetchTasks(householdId || ''),
    enabled: Boolean(householdId && hasSupabaseConfig),
  });

  const createMutation = useMutation({
    mutationFn: async ({ title, due_date }: { title: string; due_date?: string | null }) => {
      if (!householdId) throw new Error('No household selected');
      const optimistic: Task = {
        id: generateId(),
        title,
        due_date,
        is_done: false,
        household_id: householdId,
        status: !isOnline || !hasSupabaseConfig ? 'pending' : undefined,
      };

      if (!isOnline || !hasSupabaseConfig) {
        await enqueueOutboxItem({ entity: 'task', op: 'insert', payload: optimistic });
        const queue = await getOutboxItems();
        setOutboxLength(queue.length);
        return optimistic;
      }

      return createTask({
        ...optimistic,
        status: undefined,
      });
    },
    onSuccess: (task) => {
      queryClient.setQueryData<Task[]>(['tasks', householdId], (prev = []) => [
        task,
        ...prev.filter((t) => t.id !== task.id),
      ]);
      setTitle('');
      setDueDate('');
    },
    onError: (error) => {
      Alert.alert('Task not created', error instanceof Error ? error.message : 'Try again later.');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (task: Task) => {
      const nextDone = !task.is_done;
      const updated: Task = { ...task, is_done: nextDone, status: task.status };
      if (!householdId) throw new Error('No household selected');

      if (!isOnline || !hasSupabaseConfig) {
        await enqueueOutboxItem({
          entity: 'task',
          op: 'update',
          payload: { ...updated, household_id: householdId },
        });
        const queue = await getOutboxItems();
        setOutboxLength(queue.length);
        return { ...updated, status: 'pending' as const };
      }

      await toggleTask(task.id, nextDone);
      return updated;
    },
    onSuccess: (task) => {
      queryClient.setQueryData<Task[]>(['tasks', householdId], (prev = []) =>
        (prev || []).map((t) => (t.id === task.id ? { ...t, is_done: task.is_done, status: task.status } : t))
      );
    },
    onError: () => {
      Alert.alert('Unable to update task');
    },
  });

  if (!hasHydrated) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <Text>Loading…</Text>
      </View>
    );
  }

  if (!session) return <Redirect href="/(auth)/sign-in" />;
  if (!householdId) return <Redirect href="/onboarding" />;

  const filtered = tasks.filter((task) => (filter === 'open' ? !task.is_done : task.is_done));

  return (
    <Screen scroll>
      <OfflineBanner />
      <View className="gap-3 rounded-xl border border-border/60 bg-card p-4 shadow-sm">
        <Text className="text-lg font-semibold text-foreground">New task</Text>
        <Input
          placeholder="Title"
          value={title}
          onChangeText={setTitle}
          autoCapitalize="sentences"
        />
        <Input
          placeholder="Due date (YYYY-MM-DD, optional)"
          value={dueDate}
          onChangeText={setDueDate}
        />
        <Button
          disabled={!title || createMutation.isPending}
          onPress={() => createMutation.mutate({ title, due_date: dueDate || null })}>
          <Text>{createMutation.isPending ? 'Adding…' : 'Add task'}</Text>
        </Button>
      </View>

      <View className="flex-row gap-2">
        <Button variant={filter === 'open' ? 'default' : 'outline'} onPress={() => setFilter('open')}>
          <Text>Open</Text>
        </Button>
        <Button variant={filter === 'done' ? 'default' : 'outline'} onPress={() => setFilter('done')}>
          <Text>Done</Text>
        </Button>
      </View>

      {isLoading ? (
        <Text className="text-muted-foreground">Loading tasks…</Text>
      ) : filtered.length === 0 ? (
        <EmptyState title="No tasks yet" subtitle="Add your first task above." />
      ) : (
        <View className="gap-3">
          {filtered.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              onToggle={(clicked) => toggleMutation.mutate(clicked)}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}
