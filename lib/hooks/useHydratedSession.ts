import { useAppStore } from '@/lib/store';

export function useHydratedSession() {
  const hasHydrated = useAppStore.persist?.hasHydrated?.() ?? true;
  const session = useAppStore((state) => state.session);
  const householdId = useAppStore((state) => state.householdId);

  return { hasHydrated, session, householdId };
}
