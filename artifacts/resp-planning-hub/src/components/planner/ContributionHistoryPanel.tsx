import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Clock3, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { getEffectiveHistoryTotals, getLocalCalendarDate, makeHistoryOpeningFromLegacy, normalizeContributionHistory, contributionEntrySchema, type ContributionEntryInput, type ContributionEntryValues, type ContributionHistoryEntry } from '@/lib/contribution-history';
import type { BeneficiaryAllocation } from '@/lib/household';
import { generateId } from '@/lib/household';

interface ContributionHistoryPanelProps {
  beneficiary: BeneficiaryAllocation;
  onChange: (updates: Partial<BeneficiaryAllocation>) => void;
  formatCurrency: (amount: number) => string;
}

const openingFields = [
  ['contributionsToDate', 'Lifetime contributions before history'],
  ['basicCESGToDate', 'Basic CESG before history'],
  ['currentYearContributions', 'Current-year contributions before history'],
  ['currentYearBasicCESG', 'Current-year Basic CESG before history'],
] as const;

export function ContributionHistoryPanel({ beneficiary, onChange, formatCurrency }: ContributionHistoryPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const entries = normalizeContributionHistory(beneficiary.contributionHistory);
  const opening = beneficiary.historyOpening;
  const totals = getEffectiveHistoryTotals(beneficiary, opening, entries);
  const form = useForm<ContributionEntryInput, unknown, ContributionEntryValues>({
    resolver: zodResolver(contributionEntrySchema),
    defaultValues: { date: getLocalCalendarDate(), kind: 'contribution', amount: 0.01 },
  });

  const startHistory = () => {
    onChange({
      historyOpening: makeHistoryOpeningFromLegacy(beneficiary),
      contributionHistory: entries,
    });
  };

  const submitEntry = (value: ContributionEntryValues) => {
    const entry: ContributionHistoryEntry = {
      id: editingId ?? generateId(),
      date: value.date,
      kind: value.kind,
      amount: value.amount,
    };
    const next = editingId
      ? entries.map((item) => item.id === editingId ? entry : item)
      : [...entries, entry];
    onChange({ contributionHistory: next });
    setEditingId(null);
    form.reset({ date: getLocalCalendarDate(), kind: 'contribution', amount: 0.01 });
  };

  const editEntry = (entry: ContributionHistoryEntry) => {
    setEditingId(entry.id);
    form.reset({ date: entry.date, kind: entry.kind, amount: entry.amount });
  };

  const removeEntry = (entry: ContributionHistoryEntry) => {
    if (!window.confirm(`Remove this ${entry.kind === 'contribution' ? 'contribution' : 'Basic CESG'} entry?`)) return;
    onChange({ contributionHistory: entries.filter((item) => item.id !== entry.id) });
    if (editingId === entry.id) {
      setEditingId(null);
      form.reset({ date: getLocalCalendarDate(), kind: 'contribution', amount: 0.01 });
    }
  };

  const changeOpening = (field: keyof NonNullable<BeneficiaryAllocation['historyOpening']>, value: string) => {
    if (!opening) return;
    const amount = value === '' ? 0 : Number(value);
    if (!Number.isFinite(amount) || amount < 0 || amount > 10_000_000) return;
    onChange({ historyOpening: { ...opening, [field]: amount } });
  };

  return (
    <section aria-labelledby="contribution-history-title" className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="contribution-history-title" className="flex items-center gap-2 font-semibold">
            <Clock3 className="h-4 w-4 text-primary" /> Contribution history
          </h3>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
            Record contributions and Basic CESG deposits by date. Other grant types are not included in these totals.
          </p>
        </div>
        {!opening && <Button type="button" variant="outline" size="sm" onClick={startHistory} data-testid="button-start-history">
          <Plus className="mr-1 h-4 w-4" />Start tracking
        </Button>}
      </div>

      {!opening ? (
        <p className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
          Starting history preserves the lifetime and current-year totals already entered above as opening totals. New entries are added on top.
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Summary label="Lifetime contributions" amount={totals.lifetimeContributions} formatCurrency={formatCurrency} />
            <Summary label="Basic CESG to date" amount={totals.basicCESGToDate} formatCurrency={formatCurrency} />
            <Summary label="Current-year contributions" amount={totals.currentYearContributions} formatCurrency={formatCurrency} />
            <Summary label="Current-year Basic CESG" amount={totals.currentYearBasicCESG} formatCurrency={formatCurrency} />
          </div>

          <details className="rounded-lg border bg-background px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Adjust opening totals
            </summary>
            <p className="mb-3 mt-2 text-xs text-muted-foreground">
              These preserve totals entered before tracking began. If you add transactions that are already included here, lower the opening total to avoid counting them twice. Current-year totals should also be included in the lifetime totals.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {openingFields.map(([field, title]) => <div key={field} className="space-y-1.5">
                <label htmlFor={`history-opening-${field}`} className="text-xs font-medium">{title} ($)</label>
                <Input
                  id={`history-opening-${field}`}
                  data-testid={`input-opening-${field}`}
                  type="number"
                  min="0"
                  max="10000000"
                  step="0.01"
                  value={opening[field]}
                  onChange={(event) => changeOpening(field, event.target.value)}
                />
              </div>)}
            </div>
          </details>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(submitEntry)} className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
              <FormField control={form.control} name="date" render={({ field }) => (
                <FormItem>
                  <FormLabel>Transaction date</FormLabel>
                  <FormControl><Input {...field} type="date" max={getLocalCalendarDate()} data-testid="input-history-date" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="kind" render={({ field }) => (
                <FormItem>
                  <FormLabel>Transaction type</FormLabel>
                  <FormControl>
                    <select {...field} data-testid="select-history-type" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <option value="contribution">Contribution</option>
                      <option value="basic_cesg">Basic CESG deposit</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="amount" render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount (CAD)</FormLabel>
                  <FormControl><Input {...field} value={typeof field.value === 'number' || typeof field.value === 'string' ? field.value : ''} type="number" min="0.01" max="10000000" step="0.01" data-testid="input-history-amount" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="flex gap-2">
                <Button type="submit" className="min-h-10" data-testid="button-save-history-entry">
                  {editingId ? 'Update entry' : 'Add entry'}
                </Button>
                {editingId && <Button type="button" variant="outline" className="min-h-10" onClick={() => {
                  setEditingId(null);
                  form.reset({ date: getLocalCalendarDate(), kind: 'contribution', amount: 0.01 });
                }}>Cancel</Button>}
              </div>
            </form>
          </Form>
          {entries.length === 0 ? <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No dated transactions yet. Opening totals are kept separately and are not presented as dated entries.</p> :
            <ul aria-label="Recorded RESP transactions" className="space-y-2">
              {entries.map((entry) => <li key={entry.id} data-testid={`history-entry-${entry.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                <div>
                  <p className="font-medium">{entry.kind === 'contribution' ? 'Contribution' : 'Basic CESG deposit'}</p>
                  <p className="text-xs text-muted-foreground">{new Date(`${entry.date}T12:00:00`).toLocaleDateString('en-CA', { dateStyle: 'medium' })}</p>
                </div>
                <strong>{formatCurrency(entry.amount)}</strong>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => editEntry(entry)} aria-label={`Edit ${entry.kind === 'contribution' ? 'contribution' : 'Basic CESG'} on ${entry.date}`} data-testid={`button-edit-entry-${entry.id}`}>
                    <Pencil className="mr-1 h-4 w-4" />Edit
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => removeEntry(entry)} aria-label={`Remove ${entry.kind === 'contribution' ? 'contribution' : 'Basic CESG'} on ${entry.date}`} data-testid={`button-remove-entry-${entry.id}`}>
                    <Trash2 className="mr-1 h-4 w-4" />Remove
                  </Button>
                </div>
              </li>)}
            </ul>}
        </>
      )}
    </section>
  );
}

function Summary({ label, amount, formatCurrency }: { label: string; amount: number; formatCurrency: (amount: number) => string }) {
  return <div className="rounded-lg border bg-background p-3">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="mt-1 font-semibold">{formatCurrency(amount)}</p>
  </div>;
}
