import { useState, useMemo, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useUpdateClient, getGetClientQueryKey, getListClientsQueryKey } from '@workspace/api-client-react';
import { Link } from 'wouter';
import { calculateWithdrawals, WithdrawalInputs } from '@/lib/withdrawal-calculator';
import { TransferPayload } from '@/lib/planner-transfer';
import { useClientWorkspace } from '@/lib/client-workspace';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend, Cell
} from 'recharts';
import { AlertCircle, Wallet, Settings, ChevronDown, ChevronUp, AlertTriangle, ExternalLink, RefreshCw, ArrowRightLeft, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

function Label({ children, htmlFor, className }: { children: React.ReactNode; htmlFor?: string; className?: string }) {
  return <label htmlFor={htmlFor} className={`text-sm font-medium leading-none text-foreground ${className || ''}`}>{children}</label>;
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`flex h-10 w-full rounded-[10px] border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-colors ${props.className || ''}`}
    />
  );
}

function Select({ value, onChange, options, id }: { value: string, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void, options: {value: string, label: string}[], id?: string }) {
  return (
    <select
      id={id}
      value={value}
      onChange={onChange}
      className="flex h-10 w-full rounded-[10px] border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors"
    >
      {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
    </select>
  )
}

const defaultInputs: WithdrawalInputs = {
  contributionAvailable: 36000,
  grantsAvailable: 7200,
  growthAvailable: 15000,
  studyStartYear: new Date().getFullYear(),
  yearsOfStudy: 4,
  annualEligibleCosts: 20000,
  annualTuitionCosts: 12000,
  annualRoomBoardCosts: 8000,
  annualCostInflation: 2.23,
  annualTuitionInflation: 2.23,
  annualRoomBoardInflation: 2.1,
  annualReturnRate: 0,
  studentOtherTaxableIncome: 5000,
  lowTaxThreshold: 15000,
  studyStatus: 'full-time',
  initialPeriodEapLimitFullTime: 8000,
  initialPeriodEapLimitPartTime: 4000,
};

export default function WithdrawalPlanner() {
  const { selectedClientId, client, isLoading: clientLoading, error: clientError, transfer, setTransfer, getDraft, setDraft } = useClientWorkspace();
  const queryClient = useQueryClient();
  const saveMutation = useUpdateClient();
  const loadedClientId = useRef<string | null>(null);
  const [hydratedClientId, setHydratedClientId] = useState<string | null>(null);
  const savedSnapshot = useRef('');
  const latestInputs = useRef<WithdrawalInputs>(defaultInputs);
  const [saveMessage, setSaveMessage] = useState('');
  const [inputs, setInputs] = useState<WithdrawalInputs>(defaultInputs);
  const [eapOverrideStr, setEapOverrideStr] = useState<string>('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [importedData, setImportedData] = useState<TransferPayload | null>(null);
  const [rolloverMessage, setRolloverMessage] = useState<string | null>(null);

  const applyTransferPayload = (parsed: TransferPayload) => {
    setImportedData(parsed);
    setInputs(prev => ({
      ...prev,
      ...parsed.mappedInputs,
      annualTuitionInflation:
        parsed.mappedInputs.annualTuitionInflation ??
        parsed.mappedInputs.annualCostInflation ??
        prev.annualTuitionInflation,
      annualRoomBoardInflation:
        parsed.mappedInputs.annualRoomBoardInflation ??
        parsed.mappedInputs.annualCostInflation ??
        prev.annualRoomBoardInflation,
    }));
    setRolloverMessage(null);
  };

  useEffect(() => {
    if (!client || client.id !== selectedClientId || loadedClientId.current === client.id) return;
    loadedClientId.current = client.id;
    const saved = client.withdrawalInputs;
    const safe = saved && typeof saved.contributionAvailable === 'number' &&
      typeof saved.grantsAvailable === 'number' && typeof saved.growthAvailable === 'number' &&
      typeof saved.yearsOfStudy === 'number' && typeof saved.studyStartYear === 'number';
    const normalized = safe ? { ...defaultInputs, ...saved } as WithdrawalInputs : defaultInputs;
    savedSnapshot.current = JSON.stringify({ ...normalized, annualEapOverride: normalized.annualEapOverride ?? undefined });
    const draft = getDraft(client.id, 'withdrawals') as WithdrawalInputs | null;
    const restored = draft || normalized;
    setInputs(restored);
    setEapOverrideStr(typeof restored.annualEapOverride === 'number' ? String(restored.annualEapOverride) : '');
    setImportedData(null);
    setSaveMessage('');
    if (transfer) applyTransferPayload(transfer);
    setHydratedClientId(client.id);
  }, [client, selectedClientId]);

  const loadSavingsPlannerValues = () => {
    if (!transfer) {
      setRolloverMessage(
        'No current Savings Planner rollover is available. Open a beneficiary in the Savings Planner and choose its rollover action first.'
      );
      return;
    }
    applyTransferPayload(transfer);
  };

  const clearImport = () => {
    setTransfer(null);
    setImportedData(null);
    setInputs(defaultInputs);
  };

  const handleNumChange = (field: keyof WithdrawalInputs) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputs(prev => ({ ...prev, [field]: parseFloat(e.target.value) || 0 }));
  };
  
  const activeInputs = useMemo(() => {
    const parsedOverride = parseFloat(eapOverrideStr);
    return {
      ...inputs,
      annualEapOverride: !isNaN(parsedOverride) ? parsedOverride : undefined
    };
  }, [inputs, eapOverrideStr]);
  latestInputs.current = activeInputs;
  useEffect(() => {
    if (selectedClientId && hydratedClientId === selectedClientId) {
      setDraft(selectedClientId, 'withdrawals',
        JSON.stringify(activeInputs) === savedSnapshot.current ? null : activeInputs);
    }
  }, [activeInputs, selectedClientId, hydratedClientId, setDraft]);

  const results = useMemo(() => calculateWithdrawals(activeInputs), [activeInputs]);
  const saveWithdrawals = async () => {
    if (!selectedClientId || client?.id !== selectedClientId) return;
    try {
      const snapshot = activeInputs;
      await saveMutation.mutateAsync({ id: selectedClientId, data: { withdrawalInputs: { ...snapshot } } });
      savedSnapshot.current = JSON.stringify(snapshot);
      setDraft(selectedClientId, 'withdrawals', JSON.stringify(latestInputs.current) === savedSnapshot.current ? null : latestInputs.current);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetClientQueryKey(selectedClientId) }),
        queryClient.invalidateQueries({ queryKey: getListClientsQueryKey() }),
      ]);
      setSaveMessage('Withdrawal plan saved to this client file.');
    } catch (error) {
      setSaveMessage(error instanceof Error ? `Could not save: ${error.message}` : 'Could not save this plan.');
    }
  };

  const formatCurrency = (val: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(val);

  const chartData = results.projections.map(p => ({
    year: p.year,
    "Tax-Free (PSE)": p.suggestedPse,
    "Taxable (EAP)": p.suggestedEap,
    Total: p.totalWithdrawal
  }));
  
  const hasInitialPeriodWarning = results.projections.length > 0 && results.projections[0].exceedsInitialLimit;

  if (!selectedClientId) return <div className="mx-auto max-w-xl rounded-2xl border bg-card p-8 text-center space-y-4">
    <h1 className="text-2xl font-bold">Select a client file</h1>
    <p className="text-muted-foreground">Create or open a client to work on a private Withdrawal plan.</p>
    <Link href="/clients"><Button>Open client files</Button></Link>
  </div>;
  if (clientError) return <div role="alert">Could not load this client file. <Link href="/clients" className="text-primary underline">Choose another client</Link>.</div>;
  if (clientLoading || !client || client.id !== selectedClientId || loadedClientId.current !== client.id) return <p>Loading client plan…</p>;

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-4">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">Withdrawal Planner</h1>
          <p className="text-lg text-muted-foreground max-w-3xl">
            Coordinate your RESP withdrawals to maximize tax efficiency, limit student tax burdens, and fully fund education costs.
          </p>
          <div className="print-client-meta hidden">
            <span>
              <strong>Beneficiary:</strong>{' '}
              {importedData?.sourceBeneficiaryName || 'Standalone plan'}
            </span>
            {importedData?.sourceAccountName && (
              <span><strong>Account:</strong> {importedData.sourceAccountName}</span>
            )}
            <span><strong>Prepared:</strong> {new Intl.DateTimeFormat('en-CA', { dateStyle: 'long' }).format(new Date())}</span>
          </div>
          <section className="print-assumptions hidden" aria-label="Plan assumptions">
            <h2>Plan assumptions</h2>
            <div><span>RESP at start</span><strong>{formatCurrency(inputs.contributionAvailable + inputs.grantsAvailable + inputs.growthAvailable)}</strong></div>
            <div><span>Study period</span><strong>{inputs.studyStartYear} · {inputs.yearsOfStudy} years</strong></div>
            <div><span>Annual tuition</span><strong>{formatCurrency(inputs.annualTuitionCosts ?? inputs.annualEligibleCosts)}</strong></div>
            <div><span>Annual room & board</span><strong>{formatCurrency(inputs.annualRoomBoardCosts ?? 0)}</strong></div>
            <div><span>Return during withdrawals</span><strong>{inputs.annualReturnRate}%</strong></div>
            <div><span>Study status</span><strong>{inputs.studyStatus === 'full-time' ? 'Full-time' : 'Part-time'}</strong></div>
          </section>
        </div>
        <div className="flex flex-col gap-2 sm:mt-1 print:hidden">
          <Button onClick={saveWithdrawals} disabled={saveMutation.isPending} className="shrink-0">
            {saveMutation.isPending ? 'Saving…' : `Save ${client.name}'s plan`}
          </Button>
          <Button variant="outline" onClick={() => window.print()} className="shrink-0">
            <Printer className="mr-2 h-4 w-4" />
            Print / Save Client PDF
          </Button>
          <Button onClick={loadSavingsPlannerValues} className="shrink-0">
            <ArrowRightLeft className="mr-2 h-4 w-4" />
            Roll over values from Savings Planner
          </Button>
        </div>
      </header>
      {saveMessage && <p role="status" className="print:hidden text-sm text-muted-foreground">{saveMessage}</p>}

      {rolloverMessage && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{rolloverMessage}</AlertDescription>
        </Alert>
      )}

      {importedData && (
        <div className="bg-primary/5 border border-primary/20 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-6 relative animate-in fade-in zoom-in-95">
          <div className="flex-1">
            <h3 className="font-semibold text-primary">Review imported amounts</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Showing projected amounts for <strong>{importedData.sourceBeneficiaryName}</strong> in <strong>{importedData.sourceAccountName}</strong>. 
              Your current RESP balances may contain a different mix of contributions, grants, and growth. Please check all imported amounts against your promoter statements before relying on this plan.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={clearImport} className="shrink-0">
            <RefreshCw className="mr-2 h-4 w-4" /> Clear imported data
          </Button>
        </div>
      )}

      <section className="bg-card border rounded-2xl p-6 shadow-sm space-y-5 print:hidden">
        <div className="flex gap-3">
          <div className="rounded-lg bg-primary/10 p-2.5 h-fit">
            <Wallet className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-foreground">A balanced approach to withdrawals</h2>
            <p className="text-sm text-muted-foreground mt-1 max-w-3xl leading-relaxed">
              When drawing down an RESP, funds come from two distinct buckets: your own <strong>Contributions (PSE)</strong>, which are returned tax-free, and <strong>Grants & Growth (EAP)</strong>, which are taxable to the student. 
              Students may owe little or no tax on EAP income depending on their total income, available credits, province, and personal circumstances.
            </p>
          </div>
        </div>
        <div className="rounded-xl bg-primary/5 border border-primary/15 px-4 py-3 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">Note:</span>{' '}
          The default low-tax threshold is an estimate. This app does not calculate actual taxes, and rules vary by province and individual situation. Always consult a tax professional.
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="RESP withdrawal tax treatment">
          <div className="rounded-xl border border-primary/25 bg-primary/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Generally taxable to the student</p>
            <h3 className="font-semibold text-foreground mt-1">EAP: grants and investment growth</h3>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              Educational Assistance Payments include government grants and accumulated investment income. The promoter generally issues the student a T4A for this income.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Generally not taxable</p>
            <h3 className="font-semibold text-foreground mt-1">PSE: original contributions</h3>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              Post-Secondary Education withdrawals return the subscriber’s original RESP contributions. They are generally paid without income tax when plan and enrolment requirements are met.
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Further reading</p>
            <p className="text-sm font-medium text-foreground mt-1">Andrea’s guide to making RESP withdrawals</p>
          </div>
          <a
            href="https://macleans.ca/education/student-hub/paying-for-it/resp-withdrawals/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center text-sm font-semibold text-primary hover:underline whitespace-nowrap"
          >
            Read the Maclean’s article <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
          </a>
        </div>
      </section>

      <section className="bg-card border rounded-2xl p-6 shadow-sm space-y-5 print:hidden">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Eligible education spending</p>
          <h2 className="text-xl font-semibold text-foreground mt-1">What RESP money can help pay for</h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-4xl leading-relaxed">
            EAPs are intended to help a beneficiary pursue eligible post-secondary education. The expense
            must be reasonable and connected to the program. Your RESP promoter decides whether a withdrawal
            request meets the plan and federal requirements and may ask for receipts.
          </p>
          <a
            href="https://www.canada.ca/en/employment-social-development/programs/designated-schools.html"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center text-sm font-semibold text-primary hover:underline mt-3"
          >
            View the Government of Canada list of qualifying post-secondary institutions
            <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
          </a>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            ['School charges', 'Tuition, compulsory fees, and other required institutional charges.'],
            ['Books and equipment', 'Textbooks, supplies, tools, computer equipment, and software needed for study.'],
            ['Housing and food', 'Residence, rent, utilities, meal plans, and reasonable living costs while studying.'],
            ['Transportation', 'Public transit, travel to school, and other reasonable transportation expenses.'],
            ['Student support', 'Internet, accessibility supports, tutoring, and other costs that support the program.'],
            ['Program-related costs', 'Fieldwork, placements, licensing, and other reasonable costs tied to enrolment.']
          ].map(([title, description]) => (
            <div key={title} className="rounded-xl border bg-muted/20 p-4">
              <h3 className="font-semibold text-sm text-foreground">{title}</h3>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/20 px-4 py-3 text-xs text-muted-foreground leading-relaxed">
          <strong className="text-foreground">Confirm before withdrawing:</strong> There is no single universal
          expense list or automatic approval. Large or unusual EAP requests can require documentation. Contribution
          withdrawals use different rules, but the beneficiary generally must still be eligible when they are paid
          as a post-secondary education withdrawal.
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Inputs */}
        <div className="lg:col-span-4 space-y-6 print:hidden">
          <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2 text-foreground">
                <Settings className="h-5 w-5 text-primary" /> Balances & Costs
              </h2>
            </div>
            
            <div className="space-y-4">
              <h3 className="font-medium text-foreground border-b pb-2">Available RESP Funds</h3>
              <div className="space-y-1.5">
                <Label htmlFor="contributionAvailable">Contribution Principal (PSE) $</Label>
                <Input id="contributionAvailable" type="number" min="0" value={inputs.contributionAvailable} onChange={handleNumChange('contributionAvailable')} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="grantsAvailable">Grants $</Label>
                  <Input id="grantsAvailable" type="number" min="0" value={inputs.grantsAvailable} onChange={handleNumChange('grantsAvailable')} />
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Don’t know how much grant money is available? Ask your financial institution or RESP promoter for the beneficiary’s grant balance.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="growthAvailable">Growth $</Label>
                  <Input id="growthAvailable" type="number" min="0" value={inputs.growthAvailable} onChange={handleNumChange('growthAvailable')} />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <h3 className="font-medium text-foreground border-b pb-2">Education Plan</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="studyStartYear">Start Year</Label>
                  <Input id="studyStartYear" type="number" value={inputs.studyStartYear} onChange={handleNumChange('studyStartYear')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="yearsOfStudy">Years of Study</Label>
                  <Input id="yearsOfStudy" type="number" min="1" value={inputs.yearsOfStudy} onChange={handleNumChange('yearsOfStudy')} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="annualTuitionCosts">Annual Tuition $</Label>
                  <Input id="annualTuitionCosts" type="number" min="0" value={inputs.annualTuitionCosts || 0} onChange={handleNumChange('annualTuitionCosts')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="annualRoomBoardCosts">Annual Room & Board $</Label>
                  <Input id="annualRoomBoardCosts" type="number" min="0" value={inputs.annualRoomBoardCosts || 0} onChange={handleNumChange('annualRoomBoardCosts')} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="annualTuitionInflation">Tuition Inflation %</Label>
                  <Input id="annualTuitionInflation" type="number" min="0" step="0.01" value={inputs.annualTuitionInflation ?? inputs.annualCostInflation} onChange={handleNumChange('annualTuitionInflation')} />
                  <p className="text-xs text-muted-foreground">Defaults to the 10-year national tuition CAGR.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="annualRoomBoardInflation">Room & Board Inflation %</Label>
                  <Input id="annualRoomBoardInflation" type="number" min="0" step="0.1" value={inputs.annualRoomBoardInflation ?? inputs.annualCostInflation} onChange={handleNumChange('annualRoomBoardInflation')} />
                  <p className="text-xs text-muted-foreground">Defaults to 2.1%.</p>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="annualReturnRate">Annual Return During Withdrawals %</Label>
                <Input id="annualReturnRate" type="number" min="0" max="15" step="0.1" value={inputs.annualReturnRate ?? 0} onChange={handleNumChange('annualReturnRate')} />
                <p className="text-xs text-muted-foreground">
                  Standalone plans default to 0%. A Savings Planner rollover uses its final projected return.
                  Growth is applied to the balance remaining after each year’s withdrawals and is treated as EAP growth.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="studyStatus">Study Status</Label>
                <Select 
                  id="studyStatus"
                  value={inputs.studyStatus} 
                  onChange={e => setInputs(p => ({...p, studyStatus: e.target.value as 'full-time'|'part-time'}))}
                  options={[{value: 'full-time', label: 'Full-Time'}, {value: 'part-time', label: 'Part-Time'}]}
                />
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <h3 className="font-medium text-foreground border-b pb-2">Tax & Targets</h3>
              <div className="space-y-1.5">
                <Label htmlFor="studentOtherTaxableIncome">Student's Other Yearly Income $</Label>
                <Input id="studentOtherTaxableIncome" type="number" min="0" value={inputs.studentOtherTaxableIncome} onChange={handleNumChange('studentOtherTaxableIncome')} />
                <p className="text-xs text-muted-foreground mt-1">Part-time jobs, internships, etc.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lowTaxThreshold">Low-Tax Planning Threshold $</Label>
                <Input id="lowTaxThreshold" type="number" min="0" value={inputs.lowTaxThreshold} onChange={handleNumChange('lowTaxThreshold')} />
                <p className="text-xs text-muted-foreground mt-1">Approximate basic personal exemption.</p>
              </div>
              
              <div className="space-y-1.5 pt-2">
                <Label htmlFor="annualEapOverride" className="text-primary">EAP Target Override $ (Optional)</Label>
                <Input 
                  id="annualEapOverride" 
                  type="number" 
                  min="0" 
                  placeholder="e.g. 5000" 
                  value={eapOverrideStr} 
                  onChange={(e) => setEapOverrideStr(e.target.value)} 
                />
                <p className="text-xs text-muted-foreground mt-1">Force a specific EAP withdrawal per year instead of auto-calculating.</p>
              </div>
            </div>

            <div className="pt-2">
              <button 
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="text-sm font-medium text-primary flex items-center gap-1 hover:underline"
              >
                {showAdvanced ? <ChevronUp className="h-4 w-4"/> : <ChevronDown className="h-4 w-4"/>}
                Advanced Rules
              </button>
              
              {showAdvanced && (
                <div className="mt-4 p-4 bg-muted/50 rounded-lg space-y-4 border border-muted-border animate-in slide-in-from-top-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="initialPeriodEapLimitFullTime">Initial EAP Limit (Full-Time) $</Label>
                    <Input id="initialPeriodEapLimitFullTime" type="number" value={inputs.initialPeriodEapLimitFullTime} onChange={handleNumChange('initialPeriodEapLimitFullTime')} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="initialPeriodEapLimitPartTime">Initial EAP Limit (Part-Time) $</Label>
                    <Input id="initialPeriodEapLimitPartTime" type="number" value={inputs.initialPeriodEapLimitPartTime} onChange={handleNumChange('initialPeriodEapLimitPartTime')} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    These limits apply to the first 13 consecutive weeks of enrollment.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Results & Charts */}
        <div className="lg:col-span-8 space-y-6 print-results">
          
          {hasInitialPeriodWarning && (
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl p-4 flex gap-3 animate-in fade-in duration-500">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-500 shrink-0" />
              <div className="space-y-2">
                <h3 className="font-medium text-amber-900 dark:text-amber-400">First-Year EAP Timing Note</h3>
                <p className="text-sm text-amber-800 dark:text-amber-500/90 leading-relaxed">
                  The suggested first-year EAP exceeds the standard initial 13-week limit ({formatCurrency(inputs.studyStatus === 'full-time' ? inputs.initialPeriodEapLimitFullTime : inputs.initialPeriodEapLimitPartTime)} for {inputs.studyStatus} studies). 
                  You may need to request this withdrawal in multiple tranches (e.g., up to the limit initially, and the rest after 13 weeks), subject to eligible expenses and promoter rules.
                </p>
                <a 
                  href="https://www.canada.ca/en/services/benefits/education/education-savings/paying-education.html" 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center text-sm font-semibold text-amber-700 dark:text-amber-400 hover:underline"
                >
                  Read Government Guidelines <ExternalLink className="ml-1 h-3 w-3" />
                </a>
              </div>
            </div>
          )}
          
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <div className="min-w-0 bg-card border rounded-2xl p-5 shadow-sm">
              <p className="text-sm font-medium text-muted-foreground mb-1">Total Funded</p>
              <p className="text-2xl font-bold text-foreground break-words">{formatCurrency(results.totalEap + results.totalPse)}</p>
              <p className="text-xs text-muted-foreground mt-2">Against {formatCurrency(results.totalCost)} total cost</p>
              <p className="text-[11px] text-muted-foreground mt-1">
                {formatCurrency(results.totalTuitionCost)} tuition + {formatCurrency(results.totalRoomBoardCost)} room/board
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                {inputs.annualReturnRate ?? 0}% return · {formatCurrency(results.totalInvestmentGrowth)} projected growth during withdrawals
              </p>
            </div>
            <div className="min-w-0 bg-card border border-primary/20 rounded-2xl p-5 shadow-sm">
              <p className="text-sm font-medium text-muted-foreground mb-1">Value at Education Start</p>
              <p className="text-2xl font-bold text-primary break-words">
                {formatCurrency(results.projections[0]?.startBalance ?? (
                  inputs.contributionAvailable + inputs.grantsAvailable + inputs.growthAvailable
                ))}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Opening RESP value before withdrawals
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Contributions + grants + investment growth
              </p>
            </div>
            <div className="min-w-0 bg-card border rounded-2xl p-5 shadow-sm">
              <p className="text-sm font-medium text-muted-foreground mb-1">Taxable EAP</p>
              <p className="text-2xl font-bold text-primary break-words">{formatCurrency(results.totalEap)}</p>
              <p className="text-xs text-muted-foreground mt-2">Generally reported as student income</p>
            </div>
            <div className="min-w-0 bg-card border rounded-2xl p-5 shadow-sm">
              <p className="text-sm font-medium text-muted-foreground mb-1">Non-taxable PSE</p>
              <p className="text-2xl font-bold text-foreground break-words">{formatCurrency(results.totalPse)}</p>
              <p className="text-xs text-muted-foreground mt-2">Generally a return of contributions</p>
            </div>
            <div className={`min-w-0 border rounded-2xl p-5 shadow-sm ${results.totalShortfall === 0 ? 'bg-primary/5 border-primary/20' : 'bg-destructive/10 border-destructive/20'}`}>
              <p className="text-sm font-medium mb-1">
                {results.totalShortfall === 0 ? 'Fully Funded' : 'Funding Shortfall'}
              </p>
              <p className={`text-2xl font-bold break-words ${results.totalShortfall === 0 ? 'text-primary' : 'text-destructive'}`}>
                {formatCurrency(results.totalShortfall)}
              </p>
              <p className="text-xs opacity-80 mt-2 font-medium text-foreground">
                {results.totalShortfall === 0 ? 'Costs are covered.' : 'Additional funds needed.'}
              </p>
            </div>
          </div>

          {/* Chart */}
          <div className="bg-card border rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold mb-6 text-foreground">Withdrawal Strategy Over Time</h3>
            <div className="h-[350px] w-full">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="year" 
                      tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}}
                      axisLine={false}
                      tickLine={false}
                      dy={10}
                    />
                    <YAxis 
                      tickFormatter={(val) => `$${(val/1000)}k`} 
                      tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}}
                      axisLine={false}
                      tickLine={false}
                      dx={-10}
                    />
                    <RechartsTooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      labelFormatter={(label) => `Year ${label}`}
                      contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))' }}
                      cursor={{fill: 'hsl(var(--muted)/0.5)'}}
                    />
                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '13px' }}/>
                    <Bar dataKey="Taxable (EAP)" stackId="a" fill="hsl(var(--chart-1))" radius={[0, 0, 4, 4]} />
                    <Bar dataKey="Tax-Free (PSE)" stackId="a" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  Adjust years of study to see projections.
                </div>
              )}
            </div>
          </div>

          {/* Table */}
          {results.projections.length > 0 && (
            <div className="bg-card border rounded-2xl shadow-sm overflow-hidden">
              <div className="p-4 border-b bg-muted/20">
                <h3 className="text-lg font-semibold text-foreground">Year-by-Year Action Plan</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted text-muted-foreground text-xs uppercase">
                    <tr>
                      <th className="px-4 py-3 font-medium">Year</th>
                      <th className="px-4 py-3 font-medium text-right">Start Bal</th>
                      <th className="px-4 py-3 font-medium text-right">Tuition</th>
                      <th className="px-4 py-3 font-medium text-right">Room & Board</th>
                      <th className="px-4 py-3 font-medium text-right">Total Cost</th>
                      <th className="px-4 py-3 font-medium text-right text-primary">EAP (taxable)</th>
                      <th className="px-4 py-3 font-medium text-right">PSE (not taxable)</th>
                      <th className="px-4 py-3 font-medium text-right text-destructive">Shortfall</th>
                      <th className="px-4 py-3 font-medium text-right">Est. taxable income</th>
                      <th className="px-4 py-3 font-medium text-right">End Bal (PSE+EAP)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {results.projections.map((p) => (
                      <tr key={p.year} className="hover:bg-muted/50 transition-colors">
                        <td className="px-4 py-3 font-medium whitespace-nowrap">{p.year} {p.exceedsInitialLimit && <span className="text-amber-500 ml-1" title="Exceeds initial period EAP limit">*</span>}</td>
                        <td className="px-4 py-3 text-right text-muted-foreground">{formatCurrency(p.startBalance)}</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(p.inflatedTuitionCost)}</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(p.inflatedRoomBoardCost)}</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(p.inflatedCost)}</td>
                        <td className="px-4 py-3 text-right font-semibold text-primary">{formatCurrency(p.suggestedEap)}</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(p.suggestedPse)}</td>
                        <td className={`px-4 py-3 text-right ${p.shortfall > 0 ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}>
                          {formatCurrency(p.shortfall)}
                        </td>
                        <td className="px-4 py-3 text-right text-muted-foreground">{formatCurrency(p.studentTaxableIncome)}</td>
                        <td className="px-4 py-3 text-right text-muted-foreground whitespace-nowrap">
                          <span className="font-medium text-foreground">{formatCurrency(p.endBalance)}</span><br/>
                          <span className="text-[10px] leading-none block mt-1">({formatCurrency(p.endContributions)} + {formatCurrency(p.endEapTotal)})</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="bg-muted/10 p-4 border-t text-xs text-muted-foreground flex flex-col gap-2">
                <p><strong>EAP (Educational Assistance Payments):</strong> Drawn from grants and growth. Taxable in the hands of the student.</p>
                <p><strong>PSE (Post-Secondary Education withdrawals):</strong> Return of your original contributions. Not taxable.</p>
                <p>
                  <strong>Important Caveats:</strong> This tool is for educational planning, not personalized advice. 
                  Promoters may have more restrictive rules; eligibility must be confirmed; payment documentation and reasonableness requirements apply. 
                  Rules can change, and provincial incentives and plan terms vary. Families should coordinate EAP timing with the student's other income and tax credits, and obtain tax advice tailored to their situation.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
