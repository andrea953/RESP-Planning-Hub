import { useState } from 'react';
import { useAppAuth } from '@/lib/auth';
import { Link, useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import {
  useListClients, getListClientsQueryKey, getGetClientQueryKey,
  useCreateClient, useUpdateClient, useDeleteClient,
  useCreateClientShare, useRevokeClientShare,
} from '@workspace/api-client-react';
import { FileText, Plus, Share2, Trash2, Copy, ArrowRight, LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useClientWorkspace } from '@/lib/client-workspace';

export default function Clients() {
  const { userId } = useAppAuth();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const { selectedClientId, selectClient } = useClientWorkspace();
  const { data: clients, isLoading, error } = useListClients({ query: { queryKey: [...getListClientsQueryKey(), userId] } });
  const create = useCreateClient();
  const update = useUpdateClient();
  const remove = useDeleteClient();
  const share = useCreateClientShare();
  const revoke = useRevokeClientShare();
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editedName, setEditedName] = useState('');
  const [shareLink, setShareLink] = useState<{ id: string; url: string } | null>(null);
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = (id?: string) => {
    queryClient.invalidateQueries({ queryKey: getListClientsQueryKey() });
    if (id) queryClient.invalidateQueries({ queryKey: getGetClientQueryKey(id) });
  };
  const fail = (error: unknown) => {
    setNotice(error instanceof Error ? error.message : 'The request failed. Please try again.');
  };
  const addClient = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    try {
      const client = await create.mutateAsync({ data: { name } });
      setNewName('');
      selectClient(client.id);
      refresh();
      navigate('/planner');
    } catch (error) { fail(error); }
  };
  const rename = async (id: string) => {
    if (!editedName.trim()) return;
    try {
      await update.mutateAsync({ id, data: { name: editedName.trim() } });
      setEditingId(null);
      refresh(id);
    } catch (error) { fail(error); }
  };
  const deleteClient = async (id: string, name: string) => {
    if (!window.confirm(`Delete ${name} and both saved plans? This cannot be undone.`)) return;
    setBusyId(id);
    try {
      await remove.mutateAsync({ id });
      if (selectedClientId === id) selectClient(null);
      if (shareLink?.id === id) setShareLink(null);
      refresh();
      setNotice(`${name} was deleted.`);
    } catch (error) { fail(error); } finally { setBusyId(null); }
  };
  const createLink = async (id: string, isShared: boolean) => {
    if (isShared && !window.confirm('Replace the existing link? The old link will stop working.')) return;
    setBusyId(id);
    try {
      const { token } = await share.mutateAsync({ id });
      const url = `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, '')}/share/${token}`;
      setShareLink({ id, url });
      refresh(id);
      setNotice('Private link created. Copy it now; for safety it is shown only here.');
    } catch (error) { fail(error); } finally { setBusyId(null); }
  };
  const revokeLink = async (id: string) => {
    if (!window.confirm('Revoke this link? Anyone using it will immediately lose access.')) return;
    setBusyId(id);
    try {
      await revoke.mutateAsync({ id });
      if (shareLink?.id === id) setShareLink(null);
      refresh(id);
      setNotice('Share link revoked.');
    } catch (error) { fail(error); } finally { setBusyId(null); }
  };
  const copyLink = async () => {
    if (!shareLink) return;
    try {
      await navigator.clipboard.writeText(shareLink.url);
      setNotice('Link copied.');
    } catch {
      setNotice('Copy the link from the field below.');
    }
  };

  return <div className="mx-auto max-w-5xl space-y-8 pb-12">
    <header className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-widest text-primary">Private advisor workspace</p>
      <h1 className="text-3xl font-bold">Client files</h1>
      <p className="text-muted-foreground">Save a Savings and Withdrawal plan for each client. Only your signed-in account can edit them.</p>
    </header>
    <form onSubmit={addClient} className="rounded-2xl border bg-card p-5 shadow-sm flex flex-col gap-3 sm:flex-row sm:items-end">
      <label className="flex-1 text-sm font-medium">New client name
        <input className="mt-2 h-11 w-full rounded-lg border bg-background px-3 font-normal" required maxLength={120}
          value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. The Patel family" />
      </label>
      <Button type="submit" disabled={create.isPending || !newName.trim()}><Plus className="h-4 w-4 mr-2" />Create client file</Button>
    </form>
    {notice && <p role="status" className="rounded-lg bg-primary/10 p-3 text-sm">{notice}</p>}
    {error && <p role="alert" className="text-destructive">Could not load clients. Please refresh and try again.</p>}
    {isLoading && <p>Loading your client files…</p>}
    {!isLoading && !error && clients?.length === 0 && <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
      <FileText className="mx-auto mb-3 h-9 w-9 text-primary" />
      <h2 className="font-semibold">No client files yet</h2>
      <p className="text-sm text-muted-foreground mt-1">Create one above to start a private plan.</p>
    </div>}
    <div className="grid gap-4">
      {clients?.map(client => <article key={client.id} className={`rounded-2xl border bg-card p-5 shadow-sm space-y-4 ${client.id === selectedClientId ? 'border-primary/50' : ''}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {editingId === client.id ? <form onSubmit={e => { e.preventDefault(); rename(client.id); }} className="flex gap-2">
              <input aria-label="Client name" className="w-full rounded-lg border px-2 py-1" maxLength={120} value={editedName} onChange={e => setEditedName(e.target.value)} />
              <Button size="sm" type="submit" disabled={update.isPending}>Save</Button>
              <Button size="sm" variant="ghost" type="button" onClick={() => setEditingId(null)}>Cancel</Button>
            </form> : <h2 className="text-lg font-semibold break-words">{client.name}</h2>}
            <p className="text-xs text-muted-foreground mt-1">Updated {new Date(client.updatedAt).toLocaleDateString('en-CA', { dateStyle: 'medium' })} · {client.savingsState ? 'Savings saved' : 'No savings plan'} · {client.withdrawalInputs ? 'Withdrawals saved' : 'No withdrawal plan'}</p>
          </div>
          {client.id === selectedClientId && <span className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">Open</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/planner" onClick={() => selectClient(client.id)}><Button size="sm"><ArrowRight className="h-4 w-4 mr-1" />Savings plan</Button></Link>
          <Link href="/withdrawals" onClick={() => selectClient(client.id)}><Button variant="outline" size="sm">Withdrawal plan</Button></Link>
          <Button variant="ghost" size="sm" onClick={() => { setEditingId(client.id); setEditedName(client.name); }}>Rename</Button>
          <Button variant="ghost" size="sm" className="text-destructive" disabled={busyId === client.id} onClick={() => deleteClient(client.id, client.name)}>
            <Trash2 className="h-4 w-4 mr-1" />Delete
          </Button>
        </div>
        <div className="border-t pt-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="flex items-center gap-2 text-muted-foreground"><LockKeyhole className="h-4 w-4" />{client.isShared ? 'Read-only sharing is on' : 'Private — no active link'}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={busyId === client.id} onClick={() => createLink(client.id, client.isShared)}>
                <Share2 className="h-4 w-4 mr-1" />{client.isShared ? 'Replace link' : 'Create share link'}
              </Button>
              {client.isShared && <Button size="sm" variant="outline" disabled={busyId === client.id} onClick={() => revokeLink(client.id)}>Revoke link</Button>}
            </div>
          </div>
          {shareLink?.id === client.id && <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
            <p className="text-xs text-muted-foreground">Anyone with this link can view the full saved client file without signing in. Copy it now; it cannot be retrieved later.</p>
            <div className="flex gap-2">
              <input readOnly aria-label="Client share link" value={shareLink.url} onFocus={e => e.target.select()} className="min-w-0 flex-1 rounded-lg border bg-background px-2 text-xs" />
              <Button size="sm" onClick={copyLink}><Copy className="h-4 w-4 mr-1" />Copy</Button>
            </div>
          </div>}
        </div>
      </article>)}
    </div>
  </div>;
}