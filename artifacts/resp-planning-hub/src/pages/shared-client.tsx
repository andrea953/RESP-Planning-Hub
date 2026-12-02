import { useEffect, useMemo } from 'react';
import { useParams } from 'wouter';
import { useGetSharedClient, getGetSharedClientQueryKey } from '@workspace/api-client-react';
import { Printer, LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { validateHouseholdState, calculateHousehold, getEffectiveBeneficiary } from '@/lib/household';
import { calculateWithdrawals, type WithdrawalInputs } from '@/lib/withdrawal-calculator';

const money = (value: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
const label = (key: string) => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\b\w/g, letter => letter.toUpperCase())
  .replace(/Cesg/g, 'CESG').replace(/Eap/g, 'EAP').replace(/Pse/g, 'PSE');
const valueText = (value: unknown) => Array.isArray(value) ? value.join(', ') : typeof value === 'number'
  ? new Intl.NumberFormat('en-CA', { maximumFractionDigits: 2 }).format(value)
  : String(value ?? '—');

function DetailList({ data, omit = [] }: { data: Record<string, unknown>; omit?: string[] }) {
  return <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
    {Object.entries(data).filter(([key, value]) => !omit.includes(key) && value !== undefined && value !== '')
      .map(([key, value]) => <div key={key} className="border-b py-1 text-sm break-words">
        <dt className="text-xs text-muted-foreground">{label(key)}</dt>
        <dd className="font-medium">{valueText(value)}</dd>
      </div>)}
  </dl>;
}

export default function SharedClient() {
  const { token } = useParams<{ token: string }>();
  const { data, isLoading, error } = useGetSharedClient(token || '', {
    query: { queryKey: getGetSharedClientQueryKey(token || ''), enabled: Boolean(token), retry: false },
  });
  useEffect(() => {
    document.title = data ? `${data.name} · Modern Cents client file` : 'Shared client file · Modern Cents';
    return () => { document.title = 'RESP Planning Hub'; };
  }, [data]);
  const savings = useMemo(() => data?.savingsState ? validateHouseholdState(data.savingsState) : null, [data?.savingsState]);
  const savingsResults = useMemo(() => savings ? calculateHousehold(savings) : null, [savings]);
  const withdrawals = useMemo(() => {
    const input = data?.withdrawalInputs as unknown as WithdrawalInputs | null;
    if (!input || typeof input.contributionAvailable !== 'number' || typeof input.yearsOfStudy !== 'number') return null;
    return { input, result: calculateWithdrawals(input) };
  }, [data?.withdrawalInputs]);

  if (isLoading) return <main className="mx-auto max-w-4xl p-8">Opening shared file…</main>;
  if (error || !data) return <main className="mx-auto max-w-xl p-8 text-center space-y-3">
    <LockKeyhole className="mx-auto h-10 w-10 text-muted-foreground" />
    <h1 className="text-2xl font-semibold">This link is unavailable</h1>
    <p className="text-muted-foreground">It may have been revoked or replaced. Ask the advisor for a new link.</p>
  </main>;

  return <div className="min-h-screen bg-background">
    <main className="print-content mx-auto max-w-5xl space-y-8 p-5 md:p-10">
      <header className="flex flex-wrap items-start justify-between gap-5 border-b border-primary/30 pb-6">
        <div>
          <img src={`${import.meta.env.BASE_URL}modern-cents-logo.png`} alt="Modern Cents" className="h-12 w-auto object-contain" />
          <p className="mt-3 text-xs font-bold uppercase tracking-widest text-primary">Client planning file · read-only</p>
          <h1 className="mt-1 text-3xl font-bold">{data.name}</h1>
          <p className="text-sm text-muted-foreground">Updated {new Date(data.updatedAt).toLocaleDateString('en-CA', { dateStyle: 'long' })}</p>
        </div>
        <Button className="print:hidden" variant="outline" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Print / Save PDF</Button>
      </header>
      <p className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground">
        This is a view-only copy of the advisor’s saved file. Values may change when the advisor updates the plan. Confirm account balances, grant eligibility and tax treatment with the relevant institutions.
      </p>
      <section className="space-y-5">
        <h2 className="border-b pb-2 text-2xl font-bold">Savings plan</h2>
        {!savings || !savingsResults || savings.accounts.length === 0 ? <p className="text-muted-foreground">No savings plan has been saved yet.</p> : <>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ['Projected balance', savingsResults.totalProjectedBalance],
              ['Estimated education cost', savingsResults.totalInflatedCost],
              [savingsResults.totalGapOrSurplus >= 0 ? 'Projected surplus' : 'Projected shortfall', Math.abs(savingsResults.totalGapOrSurplus)],
            ].map(([title, value]) => <div key={title} className="rounded-xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">{title}</p><p className="text-xl font-bold">{money(Number(value))}</p>
            </div>)}
          </div>
          {savings.accounts.map(account => <article key={account.id} className="rounded-xl border bg-card p-5 space-y-5">
            <div><h3 className="text-lg font-semibold">{account.name}</h3><p className="text-xs text-muted-foreground">{account.type} RESP · {account.beneficiaries.length} beneficiar{account.beneficiaries.length === 1 ? 'y' : 'ies'}</p></div>
            {account.pooledCurrentBalance !== undefined && account.type === 'Family' && <p className="text-sm">Pooled current balance: <strong>{money(account.pooledCurrentBalance)}</strong></p>}
            {account.beneficiaries.map(sourceBeneficiary => {
              const beneficiary = getEffectiveBeneficiary(sourceBeneficiary);
              const result = savingsResults.accountResults[account.id]?.beneficiaryResults[beneficiary.id];
              return <section key={beneficiary.id} className="space-y-4 border-t pt-5">
                <h4 className="font-semibold">{beneficiary.name}</h4>
                {result && <div className="grid gap-2 sm:grid-cols-4 text-sm">
                  <p><span className="block text-xs text-muted-foreground">At school start</span><strong>{money(result.projectedBalanceAtSchoolStart)}</strong></p>
                  <p><span className="block text-xs text-muted-foreground">Contributions</span><strong>{money(result.totalFamilyContributions)}</strong></p>
                  <p><span className="block text-xs text-muted-foreground">CESG</span><strong>{money(result.totalCESG)}</strong></p>
                  <p><span className="block text-xs text-muted-foreground">Education cost</span><strong>{money(result.totalInflatedCost)}</strong></p>
                </div>}
                {beneficiary.historyOpening && <section className="rounded-lg bg-muted/30 p-3 space-y-3">
                  <h5 className="text-sm font-semibold">Contribution history</h5>
                  <DetailList data={{
                    lifetimeContributions: beneficiary.priorContributions,
                    basicCESGToDate: beneficiary.basicCESGToDate,
                    currentYearContributions: beneficiary.currentYearContributions,
                    currentYearBasicCESG: beneficiary.currentYearBasicCESG,
                  }} />
                  {beneficiary.contributionHistory?.length ? <ul className="space-y-2">
                    {beneficiary.contributionHistory.map(entry => <li key={entry.id} className="flex flex-wrap justify-between gap-2 border-b pb-2 text-sm">
                      <span>{entry.date} · {entry.kind === 'contribution' ? 'Contribution' : 'Basic CESG deposit'}</span>
                      <strong>{money(entry.amount)}</strong>
                    </li>)}
                  </ul> : <p className="text-xs text-muted-foreground">No dated transactions have been entered.</p>}
                  <p className="text-xs text-muted-foreground">Opening amounts are untimestamped totals carried forward from before history tracking began.</p>
                </section>}
                <div><h5 className="mb-2 text-sm font-semibold">Saved assumptions</h5><DetailList data={beneficiary as unknown as Record<string, unknown>} omit={['id', 'name', 'contributionHistory', 'historyOpening']} /></div>
                {result && <div className="overflow-x-auto">
                  <h5 className="mb-2 text-sm font-semibold">Year-by-year savings projection</h5>
                  <table className="w-full text-sm"><thead><tr className="border-b text-left text-xs text-muted-foreground"><th className="p-2">Year</th><th className="p-2">Age</th><th className="p-2">Contribution</th><th className="p-2">CESG</th><th className="p-2">Growth</th><th className="p-2">End balance</th></tr></thead>
                    <tbody>{result.projections.map(row => <tr key={row.year} className="border-b"><td className="p-2">{row.year}</td><td className="p-2">{row.childAge}</td><td className="p-2">{money(row.familyContribution)}</td><td className="p-2">{money(row.cesgReceived)}</td><td className="p-2">{money(row.investmentGrowth)}</td><td className="p-2 font-medium">{money(row.endBalance)}</td></tr>)}</tbody>
                  </table>
                </div>}
              </section>;
            })}
          </article>)}
        </>}
      </section>
      <section className="space-y-5">
        <h2 className="border-b pb-2 text-2xl font-bold">Withdrawal plan</h2>
        {!withdrawals ? <p className="text-muted-foreground">No withdrawal plan has been saved yet.</p> : <>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ['Total funded', withdrawals.result.totalEap + withdrawals.result.totalPse],
              ['Taxable EAP', withdrawals.result.totalEap],
              ['Funding shortfall', withdrawals.result.totalShortfall],
            ].map(([title, value]) => <div key={title} className="rounded-xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">{title}</p><p className="text-xl font-bold">{money(Number(value))}</p>
            </div>)}
          </div>
          <article className="rounded-xl border bg-card p-5 space-y-3">
            <h3 className="font-semibold">Saved assumptions</h3>
            <DetailList data={withdrawals.input as unknown as Record<string, unknown>} />
          </article>
          <article className="rounded-xl border bg-card p-5 overflow-x-auto">
            <h3 className="mb-3 font-semibold">Year-by-year withdrawal plan</h3>
            <table className="w-full text-sm"><thead><tr className="border-b text-left text-xs text-muted-foreground"><th className="p-2">Year</th><th className="p-2">Tuition</th><th className="p-2">Room & board</th><th className="p-2">EAP</th><th className="p-2">PSE</th><th className="p-2">Shortfall</th><th className="p-2">End balance</th></tr></thead>
              <tbody>{withdrawals.result.projections.map(row => <tr key={row.year} className="border-b"><td className="p-2">{row.year}</td><td className="p-2">{money(row.inflatedTuitionCost)}</td><td className="p-2">{money(row.inflatedRoomBoardCost)}</td><td className="p-2">{money(row.suggestedEap)}</td><td className="p-2">{money(row.suggestedPse)}</td><td className="p-2">{money(row.shortfall)}</td><td className="p-2 font-medium">{money(row.endBalance)}</td></tr>)}</tbody>
            </table>
          </article>
        </>}
      </section>
      <footer className="border-t pt-4 text-xs text-muted-foreground">Modern Cents · Educational use only. This projection is not personalized financial, tax or legal advice.</footer>
    </main>
  </div>;
}