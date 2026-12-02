import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useAppAuth } from '@/lib/auth';
import { useQueryClient } from '@tanstack/react-query';
import { useGetClient, getGetClientQueryKey, type ClientPlan } from '@workspace/api-client-react';
import type { TransferPayload } from './planner-transfer';
import type { HouseholdState } from './household';
import type { WithdrawalInputs } from './withdrawal-calculator';

type DraftKind = 'savings' | 'withdrawals';
type DraftValue = HouseholdState | WithdrawalInputs;

type Workspace = {
  selectedClientId: string | null;
  selectClient: (id: string | null) => void;
  client: ClientPlan | undefined;
  isLoading: boolean;
  error: Error | null;
  transfer: TransferPayload | null;
  setTransfer: (value: TransferPayload | null) => void;
  getDraft: (id: string, kind: DraftKind) => DraftValue | null;
  setDraft: (id: string, kind: DraftKind, value: DraftValue | null) => void;
  hasUnsavedChanges: boolean;
};

const WorkspaceContext = createContext<Workspace | null>(null);

export function ClientWorkspaceProvider({ children }: { children: ReactNode }) {
  const { userId } = useAppAuth();
  const queryClient = useQueryClient();
  const previousUser = useRef<string | null | undefined>(undefined);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [transfer, setTransfer] = useState<TransferPayload | null>(null);
  const [drafts, setDrafts] = useState<Record<string, DraftValue>>({});
  const setDraft = useCallback((id: string, kind: DraftKind, value: DraftValue | null) => {
    const key = `${id}:${kind}`;
    setDrafts(previous => {
      if (value === null) {
        if (!(key in previous)) return previous;
        const next = { ...previous };
        delete next[key];
        return next;
      }
      if (previous[key] === value) return previous;
      return { ...previous, [key]: value };
    });
  }, []);
  const getDraft = (id: string, kind: DraftKind) => drafts[`${id}:${kind}`] ?? null;
  const hasUnsavedChanges = Object.keys(drafts).length > 0;

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (previousUser.current !== userId) {
      if (previousUser.current !== undefined) queryClient.clear();
      setTransfer(null);
      setDrafts({});
      setSelectedClientId(userId ? sessionStorage.getItem(`active-client:${userId}`) : null);
      previousUser.current = userId;
    }
  }, [userId, queryClient]);

  const selectClient = (id: string | null) => {
    setSelectedClientId(id);
    setTransfer(null);
    if (userId) {
      if (id) sessionStorage.setItem(`active-client:${userId}`, id);
      else sessionStorage.removeItem(`active-client:${userId}`);
    }
  };

  const query = useGetClient(selectedClientId || '', {
    query: { queryKey: [...getGetClientQueryKey(selectedClientId || ''), userId], enabled: Boolean(userId && selectedClientId), retry: false, staleTime: 0 },
  });

  return (
    <WorkspaceContext.Provider value={{
      selectedClientId, selectClient, client: userId ? query.data : undefined,
      isLoading: Boolean(selectedClientId && query.isLoading),
      error: query.error instanceof Error ? query.error : null,
      transfer, setTransfer, getDraft, setDraft, hasUnsavedChanges,
    }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useClientWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('Client workspace is unavailable');
  return value;
}