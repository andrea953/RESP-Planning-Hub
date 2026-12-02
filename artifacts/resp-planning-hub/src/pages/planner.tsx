import { useState, useMemo, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useUpdateClient, getGetClientQueryKey, getListClientsQueryKey } from '@workspace/api-client-react';
import { Link } from 'wouter';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from 'recharts';
import { 
  AlertCircle, TrendingUp, Calculator as CalcIcon, Settings, ChevronDown, ChevronUp, Clock3, ShieldCheck, Scale,
  User, Users, Plus, Trash2, Copy, AlertTriangle, RefreshCw, ChevronRight, Pencil, Printer
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { 
  HouseholdState, defaultHouseholdState, validateHouseholdState, generateId, 
  calculateHousehold, allocateFamilyBalance, defaultBeneficiary, BeneficiaryAllocation, AccountType,
  getEffectiveBeneficiary,
} from '@/lib/household';
import { CalculatorAssumptions } from '@/lib/calculator';
import { useLocation } from 'wouter';
import { createTransferPayload } from '@/lib/planner-transfer';
import { useClientWorkspace } from '@/lib/client-workspace';
import {
  calculateCESGSchedule,
  CESGScheduleInput,
  estimatePastMaximumAllocation
} from '@/lib/cesg-schedule';
import { ContributionHistoryPanel } from '@/components/planner/ContributionHistoryPanel';

// Formatted input wrapper to avoid missing UI components
function Label({ children, htmlFor, className }: { children: React.ReactNode; htmlFor?: string; className?: string }) {
  return <label htmlFor={htmlFor} className={`text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-foreground ${className || ''}`}>{children}</label>;
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`flex h-10 w-full rounded-[10px] border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-colors ${props.className || ''}`}
    />
  );
}

function Select({ value, onChange, options, className }: { value: string, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void, options: {value: string, label: string}[], className?: string }) {
  return (
    <select
      value={value}
      onChange={onChange}
      className={`flex h-10 w-full rounded-[10px] border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors ${className || ''}`}
    >
      {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
    </select>
  )
}

type ScenarioId = 'steady_monthly' | 'annual_grant' | 'day_one' | 'traditional_maximizer' | 'three_year_level' | 'six_year_level' | 'eight_year_level' | 'fourteen_year_level' | 'custom';

interface ScenarioDef {
  id: ScenarioId;
  label: string;
  summary: string;
  apply: (prev: BeneficiaryAllocation) => BeneficiaryAllocation;
}

const levelSchedule = (years: number, total: number) => {
  const annual = Math.round((total / years) * 100) / 100;
  const schedule = Array(years - 1).fill(annual);
  const remainder = Math.round((total - annual * (years - 1)) * 100) / 100;
  schedule.push(remainder);
  return schedule;
};

const scenarios: ScenarioDef[] = [
  {
    id: 'steady_monthly',
    label: 'Steady monthly',
    summary: '$100/mo recurring',
    apply: (p) => ({ ...p, activeScenarioId: 'steady_monthly', contributionSchedule: undefined, contributionAmount: 100, contributionFrequency: 'monthly' })
  },
  {
    id: 'annual_grant',
    label: 'Annual grant target',
    summary: '$2,500/yr recurring',
    apply: (p) => ({ ...p, activeScenarioId: 'annual_grant', contributionSchedule: undefined, contributionAmount: 2500, contributionFrequency: 'annual' })
  },
  {
    id: 'day_one',
    label: 'Day-one funding',
    summary: '$50k in year one',
    apply: (p) => ({ ...p, activeScenarioId: 'day_one', contributionSchedule: [50000] })
  },
  {
    id: 'traditional_maximizer',
    label: 'Traditional maximizer',
    summary: '$16.5k year one, then $2.5k/yr',
    apply: (p) => ({ ...p, activeScenarioId: 'traditional_maximizer', contributionSchedule: [16500, ...Array(13).fill(2500), 1000] })
  },
  {
    id: 'three_year_level',
    label: '3-year level funding',
    summary: '$50k spread over 3 years',
    apply: (p) => ({ ...p, activeScenarioId: 'three_year_level', contributionSchedule: levelSchedule(3, 50000) })
  },
  {
    id: 'six_year_level',
    label: '6-year level funding',
    summary: '$50k spread over 6 years',
    apply: (p) => ({ ...p, activeScenarioId: 'six_year_level', contributionSchedule: levelSchedule(6, 50000) })
  },
  {
    id: 'eight_year_level',
    label: '8-year level funding',
    summary: '$50k spread over 8 years',
    apply: (p) => ({ ...p, activeScenarioId: 'eight_year_level', contributionSchedule: levelSchedule(8, 50000) })
  },
  {
    id: 'fourteen_year_level',
    label: '14-year level funding',
    summary: '$50k spread over 14 years',
    apply: (p) => ({ ...p, activeScenarioId: 'fourteen_year_level', contributionSchedule: levelSchedule(14, 50000) })
  }
];

export default function Planner() {
  const { selectedClientId, client, isLoading: clientLoading, error: clientError, setTransfer, getDraft, setDraft } = useClientWorkspace();
  const queryClient = useQueryClient();
  const saveMutation = useUpdateClient();
  const loadedClientId = useRef<string | null>(null);
  const [hydratedClientId, setHydratedClientId] = useState<string | null>(null);
  const savedSnapshot = useRef('');
  const latestState = useRef<HouseholdState>(defaultHouseholdState);
  const [saveMessage, setSaveMessage] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);
  const [state, setState] = useState<HouseholdState>(defaultHouseholdState);
  const [activeAccountId, setActiveAccountId] = useState<string>('');
  const [activeBeneficiaryId, setActiveBeneficiaryId] = useState<string>('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    if (!client || client.id !== selectedClientId || loadedClientId.current === client.id) return;
    const valid = client.savingsState ? validateHouseholdState(client.savingsState) : defaultHouseholdState;
    savedSnapshot.current = JSON.stringify(valid);
    const draft = getDraft(client.id, 'savings') as HouseholdState | null;
    const restored = draft ? validateHouseholdState(draft) : valid;
    setState(restored);
    setActiveAccountId(restored.accounts[0]?.id || '');
    setActiveBeneficiaryId(restored.accounts[0]?.beneficiaries[0]?.id || '');
    setSaveMessage('');
    loadedClientId.current = client.id;
    setHydratedClientId(client.id);
    setIsLoaded(true);
  }, [client, selectedClientId]);

  latestState.current = state;
  useEffect(() => {
    if (isLoaded && selectedClientId && hydratedClientId === selectedClientId) {
      setDraft(selectedClientId, 'savings', JSON.stringify(state) === savedSnapshot.current ? null : state);
    }
  }, [state, isLoaded, selectedClientId, hydratedClientId, setDraft]);

  const saveSavings = async (): Promise<boolean> => {
    if (!selectedClientId || client?.id !== selectedClientId) return false;
    try {
      const snapshot = state;
      await saveMutation.mutateAsync({ id: selectedClientId, data: { savingsState: snapshot.accounts.length ? { ...snapshot } : null } });
      savedSnapshot.current = JSON.stringify(snapshot);
      setDraft(selectedClientId, 'savings', JSON.stringify(latestState.current) === savedSnapshot.current ? null : latestState.current);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetClientQueryKey(selectedClientId) }),
        queryClient.invalidateQueries({ queryKey: getListClientsQueryKey() }),
      ]);
      setSaveMessage('Savings plan saved to this client file.');
      return true;
    } catch (error) {
      setSaveMessage(error instanceof Error ? `Could not save: ${error.message}` : 'Could not save this plan.');
      return false;
    }
  };

  const updateHousehold = (updater: (s: HouseholdState) => HouseholdState) => {
    setState(updater);
  };

  const activeAccount = state.accounts.find(a => a.id === activeAccountId) || state.accounts[0];
  const rawActiveBeneficiary = activeAccount?.beneficiaries.find(b => b.id === activeBeneficiaryId) || activeAccount?.beneficiaries[0];
  const activeBeneficiary = useMemo(
    () => rawActiveBeneficiary ? getEffectiveBeneficiary(rawActiveBeneficiary) : undefined,
    [rawActiveBeneficiary]
  );

  const updateBeneficiary = (updater: (b: BeneficiaryAllocation) => BeneficiaryAllocation) => {
    if (!activeAccount || !activeBeneficiary) return;
    updateHousehold(s => ({
      ...s,
      accounts: s.accounts.map(acc => 
        acc.id === activeAccountId 
          ? {
              ...acc,
              beneficiaries: acc.beneficiaries.map(ben => ben.id === activeBeneficiaryId ? updater(ben) : ben)
            }
          : acc
      )
    }));
  };

  const updateActiveAccount = (updates: Partial<typeof activeAccount>) => {
    if (!activeAccount) return;
    updateHousehold(s => ({
      ...s,
      accounts: s.accounts.map(acc => acc.id === activeAccount.id ? { ...acc, ...updates } : acc)
    }));
  };

  const applyFamilyBalanceAllocation = () => {
    if (!activeAccount || activeAccount.type !== 'Family') return;
    const allocations = allocateFamilyBalance(
      activeAccount.beneficiaries,
      activeAccount.pooledCurrentBalance || 0
    );
    const allocatedById = new Map(
      allocations.map(item => [item.beneficiaryId, item.allocatedBalance])
    );

    updateActiveAccount({
      beneficiaries: activeAccount.beneficiaries.map(beneficiary => ({
        ...beneficiary,
        currentBalance: allocatedById.get(beneficiary.id) || 0
      }))
    });
  };

  const handleStringChange = (field: keyof BeneficiaryAllocation) => (e: React.ChangeEvent<HTMLInputElement>) => {
    updateBeneficiary(prev => {
      const next = { ...prev, [field]: e.target.value };
      if (field === 'birthDate' && e.target.value) {
        if (!prev.residencyStartDate || prev.residencyStartDate === prev.birthDate) {
          next.residencyStartDate = e.target.value;
        }
        const birthDateObj = new Date(e.target.value);
        if (!isNaN(birthDateObj.getTime())) {
          const currentYear = new Date().getFullYear();
          next.childAge = Math.max(0, currentYear - birthDateObj.getFullYear());
        }
      }
      return next;
    });
  };

  const handleNumChange = (field: keyof BeneficiaryAllocation) => (e: React.ChangeEvent<HTMLInputElement>) => {
    updateBeneficiary(prev => {
      const next = { ...prev, [field]: parseFloat(e.target.value) || 0 };
      if (field === 'contributionAmount') {
        next.activeScenarioId = 'custom';
        next.contributionSchedule = undefined;
      }
      return next;
    });
  };

  const allocatePastMaximums = () => {
    if (!activeBeneficiary?.birthDate) return;
    const estimate = estimatePastMaximumAllocation({
      birthDate: activeBeneficiary.birthDate,
      residencyStartDate: activeBeneficiary.residencyStartDate || undefined,
      currentYearContributions: activeBeneficiary.currentYearContributions,
      currentYearBasicCESG: activeBeneficiary.currentYearBasicCESG
    });
    if (!estimate) return;

    updateBeneficiary(beneficiary => ({
      ...beneficiary,
      priorContributions: estimate.lifetimeContributionsToDate,
      basicCESGToDate: estimate.recordedBasicCESGToDate,
      priorCESG: estimate.recordedBasicCESGToDate
    }));
  };

  const handleFreqChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateBeneficiary(p => ({ 
      ...p, 
      contributionFrequency: e.target.value as 'monthly'|'annual', 
      contributionSchedule: undefined,
      activeScenarioId: 'custom'
    }));
  };

  const applyScenario = (id: ScenarioId) => {
    if (id !== 'custom') {
      const scenario = scenarios.find(s => s.id === id);
      if (scenario) {
        updateBeneficiary(scenario.apply);
      }
    } else {
      updateBeneficiary(p => ({ ...p, activeScenarioId: 'custom', contributionSchedule: undefined }));
    }
  };

  // State Management Actions
  const addAccount = (type: AccountType) => {
    const newAcc = {
      id: generateId(),
      name: `New ${type} RESP`,
      type,
      beneficiaries: [{ ...defaultBeneficiary, id: generateId(), name: 'Child 1' }]
    };
    updateHousehold(s => ({ accounts: [...s.accounts, newAcc] }));
    setActiveAccountId(newAcc.id);
    setActiveBeneficiaryId(newAcc.beneficiaries[0].id);
  };

  const duplicateAccount = (accId: string) => {
    const acc = state.accounts.find(a => a.id === accId);
    if (!acc) return;
    const newAcc = {
      ...acc,
      id: generateId(),
      name: `${acc.name} (Copy)`,
      beneficiaries: acc.beneficiaries.map(b => ({ ...b, id: generateId() }))
    };
    updateHousehold(s => ({ accounts: [...s.accounts, newAcc] }));
    setActiveAccountId(newAcc.id);
    setActiveBeneficiaryId(newAcc.beneficiaries[0].id);
  };

  const removeAccount = (accId: string) => {
    if (state.accounts.length <= 1) return;
    updateHousehold(s => {
      const next = s.accounts.filter(a => a.id !== accId);
      if (activeAccountId === accId) {
        setActiveAccountId(next[0].id);
        setActiveBeneficiaryId(next[0].beneficiaries[0].id);
      }
      return { accounts: next };
    });
  };

  const addBeneficiary = () => {
    if (activeAccount.type === 'Individual') return;
    const newBen = { ...defaultBeneficiary, id: generateId(), name: `Child ${activeAccount.beneficiaries.length + 1}` };
    updateHousehold(s => ({
      ...s,
      accounts: s.accounts.map(a => a.id === activeAccountId ? { ...a, beneficiaries: [...a.beneficiaries, newBen] } : a)
    }));
    setActiveBeneficiaryId(newBen.id);
  };

  const removeBeneficiary = (benId: string) => {
    if (activeAccount.beneficiaries.length <= 1) return;
    updateHousehold(s => ({
      ...s,
      accounts: s.accounts.map(a => a.id === activeAccountId ? { ...a, beneficiaries: a.beneficiaries.filter(b => b.id !== benId) } : a)
    }));
    if (activeBeneficiaryId === benId) {
      const remaining = activeAccount.beneficiaries.filter(b => b.id !== benId);
      setActiveBeneficiaryId(remaining[0].id);
    }
  };

  const resetHousehold = () => {
    if (window.confirm("Are you sure you want to reset all accounts and beneficiaries to default?")) {
      setState(defaultHouseholdState);
      setActiveAccountId('');
      setActiveBeneficiaryId('');
    }
  };

  const formatCurrency = (val: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(val);

  // Calculations
  const householdResults = useMemo(() => calculateHousehold(state), [state]);
  const activeAccountResult = householdResults.accountResults[activeAccountId];
  const activeBeneficiaryResult = activeAccountResult?.beneficiaryResults[activeBeneficiaryId];

  const [, setLocation] = useLocation();

  const handleContinueToWithdrawals = async () => {
    if (!activeAccount || !activeBeneficiary || !activeBeneficiaryResult) return;
    if (!(await saveSavings())) return;
    const payload = createTransferPayload(
      activeAccount.name,
      activeBeneficiary.name,
      activeBeneficiary,
      activeBeneficiaryResult
    );
    setTransfer(payload);
    setLocation('/withdrawals');
  };

  // Duplicates Warning
  const duplicateNames = useMemo(() => {
    const nameCounts: Record<string, number> = {};
    for (const acc of state.accounts) {
      for (const ben of acc.beneficiaries) {
        const normalized = ben.name.trim().toLowerCase();
        if (normalized) nameCounts[normalized] = (nameCounts[normalized] || 0) + 1;
      }
    }
    return Object.keys(nameCounts).filter(name => nameCounts[name] > 1);
  }, [state]);

  const chartData = activeBeneficiaryResult?.projections.map(p => ({
    year: p.year,
    age: p.childAge,
    "Family Contributions": p.cumulativeContributions,
    "CESG": p.cumulativeCESG,
    "Growth": p.endBalance - p.cumulativeContributions - p.cumulativeCESG,
    Total: p.endBalance
  })) || [];

  const cesgSchedule = useMemo(() => {
    if (!activeBeneficiary || !activeBeneficiary.birthDate) return null;
    return calculateCESGSchedule({
      birthDate: activeBeneficiary.birthDate,
      residencyStartDate: activeBeneficiary.residencyStartDate || undefined,
      basicCESGToDate: activeBeneficiary.basicCESGToDate ?? activeBeneficiary.priorCESG ?? 0,
      currentYearContributions: activeBeneficiary.currentYearContributions ?? 0,
      currentYearBasicCESG: activeBeneficiary.currentYearBasicCESG ?? 0,
      lifetimeContributionsToDate: activeBeneficiary.priorContributions ?? 0
    });
  }, [activeBeneficiary]);

  if (!selectedClientId) return <div className="mx-auto max-w-xl rounded-2xl border bg-card p-8 text-center space-y-4">
    <h1 className="text-2xl font-bold">Select a client file</h1>
    <p className="text-muted-foreground">Create or open a client to work on a private Savings plan.</p>
    <Link href="/clients"><Button>Open client files</Button></Link>
  </div>;
  if (clientError) return <div role="alert">Could not load this client file. <Link href="/clients" className="text-primary underline">Choose another client</Link>.</div>;
  if (clientLoading || !client || client.id !== selectedClientId || !isLoaded) return <p>Loading client plan…</p>;

  if (state.accounts.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 animate-in fade-in slide-in-from-bottom-4 duration-500 text-center">
        <div className="bg-card border rounded-2xl p-10 shadow-sm flex flex-col items-center max-w-2xl mx-auto space-y-6">
          <div className="bg-primary/10 p-4 rounded-full">
            <Users className="h-8 w-8 text-primary" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-foreground">Welcome to the Savings Planner</h2>
            <p className="text-muted-foreground">
              Model your family's RESP scenarios, track lifetime limits, and project your education funding gap. Add your first RESP account to get started.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
            <Button onClick={() => addAccount('Individual')} size="lg" className="w-full sm:w-auto">
              <Plus className="h-5 w-5 mr-2" /> Add Individual RESP
            </Button>
            <Button onClick={() => addAccount('Family')} variant="outline" size="lg" className="w-full sm:w-auto">
              <Plus className="h-5 w-5 mr-2" /> Add Family RESP
            </Button>
          </div>
          <Button variant="outline" onClick={saveSavings} disabled={saveMutation.isPending}>
            {saveMutation.isPending ? 'Saving…' : 'Save empty plan'}
          </Button>
          {saveMessage && <p role="status" className="text-sm text-muted-foreground">{saveMessage}</p>}
        </div>
      </div>
    );
  }

  if (!activeAccount || !activeBeneficiary) return null;

  return (
    <div className="max-w-[1400px] mx-auto space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <header className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">Interactive Savings Planner</h1>
            <p className="text-lg text-muted-foreground mt-2 max-w-3xl">
              Model your family's RESP scenarios, track lifetime limits, and project your education funding gap.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 print:hidden">
            <Button size="sm" onClick={saveSavings} disabled={saveMutation.isPending} className="shrink-0">
              {saveMutation.isPending ? 'Saving…' : `Save ${client.name}'s plan`}
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="shrink-0">
              <Printer className="h-4 w-4 mr-2" /> Print / Save Client PDF
            </Button>
            <Button variant="outline" size="sm" onClick={resetHousehold} className="shrink-0">
              <RefreshCw className="h-4 w-4 mr-2" /> Reset Household
            </Button>
          </div>
        </div>
        {saveMessage && <p role="status" className="print:hidden text-sm text-muted-foreground">{saveMessage}</p>}
        <div className="print-client-meta hidden">
          <span><strong>Account:</strong> {activeAccount.name}</span>
          <span><strong>Beneficiary:</strong> {activeBeneficiary.name}</span>
          <span><strong>Prepared:</strong> {new Intl.DateTimeFormat('en-CA', { dateStyle: 'long' }).format(new Date())}</span>
        </div>
        <section className="print-assumptions hidden" aria-label="Plan assumptions">
          <h2>Plan assumptions</h2>
          <div><span>Current age</span><strong>{activeBeneficiary.childAge}</strong></div>
          <div><span>Education starts</span><strong>Age {activeBeneficiary.educationStartAge}</strong></div>
          <div><span>Current balance</span><strong>{formatCurrency(activeBeneficiary.currentBalance)}</strong></div>
          <div>
            <span>Planned contribution</span>
            <strong>{formatCurrency(activeBeneficiary.contributionAmount)} {activeBeneficiary.contributionFrequency}</strong>
          </div>
        </section>
      </header>

      {/* Household & Account Summaries */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
        {/* Total Household Summary */}
        <div className="bg-card border rounded-2xl p-6 shadow-sm flex flex-col justify-between hover-elevate">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-1">
              <Users className="h-5 w-5 text-primary" /> Household Totals
            </h2>
            <p className="text-sm text-muted-foreground mb-4">Across all {state.accounts.length} RESP accounts</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Projected Total Balance</p>
              <p className="text-2xl font-bold text-foreground">{formatCurrency(householdResults.totalProjectedBalance)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Education Costs</p>
              <p className="text-2xl font-bold text-foreground">{formatCurrency(householdResults.totalInflatedCost)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Family Contributions</p>
              <p className="text-xl font-semibold text-foreground">{formatCurrency(householdResults.totalFamilyContributions)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total CESG</p>
              <p className="text-xl font-semibold text-foreground">{formatCurrency(householdResults.totalCESG)}</p>
            </div>
          </div>
          <div className={`mt-4 p-3 rounded-lg border flex items-center justify-between ${householdResults.totalGapOrSurplus >= 0 ? 'bg-primary/10 border-primary/20' : 'bg-destructive/10 border-destructive/20'}`}>
            <span className="text-sm font-semibold">{householdResults.totalGapOrSurplus >= 0 ? 'Household Surplus' : 'Household Gap'}</span>
            <span className={`text-xl font-bold ${householdResults.totalGapOrSurplus >= 0 ? 'text-primary' : 'text-destructive'}`}>
              {formatCurrency(Math.abs(householdResults.totalGapOrSurplus))}
            </span>
          </div>
        </div>

        {/* Selected Account Summary */}
        <div className="bg-card border border-primary/20 rounded-2xl p-6 shadow-sm relative flex flex-col hover-elevate">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-primary rounded-l-2xl" />
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                  {activeAccount.type} RESP
                </span>
                <span className="text-sm text-muted-foreground">{activeAccount.beneficiaries.length} Beneficiar{activeAccount.beneficiaries.length === 1 ? 'y' : 'ies'}</span>
              </div>
              <div className="mt-3 space-y-1.5">
                <Label htmlFor={`account-name-${activeAccount.id}`} className="text-xs text-muted-foreground">
                  Account name
                </Label>
                <div className="relative">
                  <Pencil className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  <Input
                    id={`account-name-${activeAccount.id}`}
                    className="pl-9 text-base font-semibold min-w-64"
                    value={activeAccount.name}
                    onChange={(e) => updateHousehold(s => ({
                      ...s,
                      accounts: s.accounts.map(a =>
                        a.id === activeAccount.id ? { ...a, name: e.target.value } : a
                      )
                    }))}
                    onBlur={(e) => {
                      if (!e.target.value.trim()) {
                        updateHousehold(s => ({
                          ...s,
                          accounts: s.accounts.map(a =>
                            a.id === activeAccount.id ? { ...a, name: 'RESP Account' } : a
                          )
                        }));
                      }
                    }}
                  />
                </div>
              </div>
            </div>
            {state.accounts.length > 1 && (
              <Button variant="ghost" size="icon" onClick={() => removeAccount(activeAccount.id)} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
          
          <div className="grid grid-cols-2 gap-4 flex-1">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Account Projected Bal.</p>
              <p className="text-xl font-bold text-foreground">{formatCurrency(activeAccountResult?.totalProjectedBalance || 0)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Contributions (This Acc)</p>
              <p className="text-xl font-bold text-foreground">{formatCurrency(activeAccountResult?.totalFamilyContributions || 0)}</p>
            </div>
          </div>
          
          {activeAccount.type === 'Family' && (
            <div className="mt-4 text-xs text-muted-foreground bg-muted/40 p-3 rounded-lg border border-border">
              <strong>Note:</strong> A family plan is a pooled account. While we project growth per beneficiary based on allocations, actual withdrawals can be allocated differently subject to plan and grant rules.
            </div>
          )}
        </div>
      </section>

      {duplicateNames.length > 0 && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-xl flex gap-3 animate-in fade-in zoom-in-95">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="text-sm">
            <strong className="font-semibold block mb-1">Duplicate Beneficiary Detected</strong>
            You have multiple beneficiaries named <strong>{duplicateNames.join(', ')}</strong> across your accounts. 
            Remember that the $50,000 lifetime contribution limit and $7,200 CESG limit apply <em>per child across all RESPs</em>.
            Ensure you update the "Prior Contributions" and "Prior CESG" fields accurately to avoid over-contributing.
          </div>
        </div>
      )}

      {/* Account & Beneficiary Navigation */}
      <section className="bg-card border rounded-2xl p-4 shadow-sm space-y-4 sticky top-0 z-10 print:hidden">
        <div className="flex flex-wrap items-center gap-2 border-b pb-4">
          <span className="text-sm font-medium text-muted-foreground mr-2">Accounts:</span>
          {state.accounts.map(acc => (
            <button
              key={acc.id}
              onClick={() => {
                setActiveAccountId(acc.id);
                setActiveBeneficiaryId(acc.beneficiaries[0].id);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeAccountId === acc.id 
                  ? 'bg-primary text-primary-foreground shadow-sm' 
                  : 'bg-muted/50 hover:bg-muted text-foreground'
              }`}
            >
              {acc.name}
            </button>
          ))}
          <div className="flex items-center gap-1 ml-auto">
            <Button variant="outline" size="sm" onClick={() => addAccount('Individual')}>
              <Plus className="h-4 w-4 mr-1" /> Individual
            </Button>
            <Button variant="outline" size="sm" onClick={() => addAccount('Family')}>
              <Plus className="h-4 w-4 mr-1" /> Family
            </Button>
            <Button variant="outline" size="sm" onClick={() => duplicateAccount(activeAccountId)} title="Duplicate current account">
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground mr-2">Beneficiaries in {activeAccount.name}:</span>
          {activeAccount.beneficiaries.map(ben => (
            <div key={ben.id} className="relative group">
              <button
                onClick={() => setActiveBeneficiaryId(ben.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                  activeBeneficiaryId === ben.id 
                    ? 'bg-primary/10 border-primary/30 border text-primary' 
                    : 'bg-transparent border border-transparent hover:bg-muted text-foreground'
                }`}
              >
                <User className="h-4 w-4" /> {ben.name || 'Unnamed'}
              </button>
              {activeAccount.type === 'Family' && activeAccount.beneficiaries.length > 1 && activeBeneficiaryId === ben.id && (
                <button 
                  onClick={(e) => { e.stopPropagation(); removeBeneficiary(ben.id); }}
                  className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Remove beneficiary"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
          {activeAccount.type === 'Family' && (
            <Button variant="ghost" size="sm" onClick={addBeneficiary} className="text-muted-foreground">
              <Plus className="h-4 w-4 mr-1" /> Add Child
            </Button>
          )}
        </div>

        {activeAccount.type === 'Family' && (
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
            <div>
              <h3 className="font-semibold text-foreground">Estimate beneficiary allocations</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Enter the family RESP’s total current balance. The estimate allocates it in proportion
                to each beneficiary’s recorded lifetime contributions plus Basic CESG.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
              <div className="space-y-1.5 flex-1 max-w-sm">
                <Label htmlFor="pooledCurrentBalance">Family RESP total current balance ($)</Label>
                <Input
                  id="pooledCurrentBalance"
                  type="number"
                  min="0"
                  value={activeAccount.pooledCurrentBalance || 0}
                  onChange={(e) => updateActiveAccount({
                    pooledCurrentBalance: parseFloat(e.target.value) || 0
                  })}
                />
              </div>
              <Button onClick={applyFamilyBalanceAllocation}>
                <CalcIcon className="h-4 w-4 mr-2" /> Calculate allocations
              </Button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {allocateFamilyBalance(
                activeAccount.beneficiaries,
                activeAccount.pooledCurrentBalance || 0
              ).map((allocation) => {
                const beneficiary = activeAccount.beneficiaries.find(
                  item => item.id === allocation.beneficiaryId
                );
                return (
                  <div key={allocation.beneficiaryId} className="rounded-lg bg-background border p-3">
                    <p className="text-sm font-medium">{beneficiary?.name || 'Beneficiary'}</p>
                    <p className="text-lg font-bold text-primary">{formatCurrency(allocation.allocatedBalance)}</p>
                    <p className="text-[11px] text-muted-foreground">
                      Weight: {formatCurrency(allocation.attributedContributions)} contributions
                      {' + '}{formatCurrency(allocation.attributedGrants)} grants
                    </p>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Planning estimate only. Family RESP assets are pooled, and promoters track contribution
              and grant records by beneficiary. Confirm actual records and withdrawal treatment with
              the RESP provider.
            </p>
          </div>
        )}
      </section>

      {/* Editor & Results for Active Beneficiary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Inputs */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2 text-foreground">
                <Settings className="h-5 w-5 text-primary" /> {activeBeneficiary.name}'s Plan
              </h2>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="benName">Child's Name</Label>
                <Input id="benName" value={activeBeneficiary.name} onChange={(e) => updateBeneficiary(b => ({...b, name: e.target.value}))} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="childAge">Current Age</Label>
                  <Input id="childAge" type="number" min="0" max="17" value={activeBeneficiary.childAge} onChange={handleNumChange('childAge')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="birthDate">Birth Date</Label>
                  <Input id="birthDate" type="date" value={activeBeneficiary.birthDate} onChange={handleStringChange('birthDate')} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="educationStartAge">School Start Age</Label>
                  <Input id="educationStartAge" type="number" min={activeBeneficiary.childAge} max="25" value={activeBeneficiary.educationStartAge} onChange={handleNumChange('educationStartAge')} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="residencyStartDate">Canadian residency date for CESG estimate</Label>
                <Input
                  id="residencyStartDate"
                  type="date"
                  value={activeBeneficiary.residencyStartDate || ''}
                  onChange={handleStringChange('residencyStartDate')}
                />
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Defaults to the birth date. Change it if the child became resident in Canada later;
                  earlier calendar years may then not be available for CESG purposes.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <Label>Funding Strategy</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {scenarios.map(s => (
                  <button 
                    key={s.id} 
                    onClick={() => applyScenario(s.id)}
                    className={`text-left px-3 py-2.5 border rounded-xl text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      activeBeneficiary.activeScenarioId === s.id 
                        ? 'bg-primary/10 border-primary shadow-sm ring-1 ring-primary/20' 
                        : 'bg-background hover:bg-muted/50'
                    }`}
                  >
                    <div className="font-semibold text-foreground">{s.label}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{s.summary}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium text-foreground">Contributions</h3>
              <div className="space-y-1.5">
                <Label htmlFor="currentBalance">Current Allocated Balance ($)</Label>
                <Input id="currentBalance" type="number" min="0" value={activeBeneficiary.currentBalance} onChange={handleNumChange('currentBalance')} />
              </div>
              
              {activeBeneficiary.contributionSchedule !== undefined ? (
                <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 flex items-center justify-between">
                  <div className="space-y-1 pr-2">
                    <p className="text-sm font-medium text-foreground">Custom Schedule Active</p>
                    <p className="text-xs text-muted-foreground">{scenarios.find(s => s.id === activeBeneficiary.activeScenarioId)?.summary}</p>
                  </div>
                  <button 
                    onClick={() => applyScenario('custom')}
                    className="text-xs font-medium px-3 py-1.5 bg-background border rounded-md hover:bg-muted transition-colors shrink-0"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 animate-in fade-in zoom-in-95 duration-200">
                  <div className="space-y-1.5">
                    <Label htmlFor="contributionAmount">Amount ($)</Label>
                    <Input id="contributionAmount" type="number" min="0" value={activeBeneficiary.contributionAmount} onChange={handleNumChange('contributionAmount')} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Frequency</Label>
                    <Select 
                      value={activeBeneficiary.contributionFrequency} 
                      onChange={handleFreqChange}
                      options={[{value: 'monthly', label: 'Monthly'}, {value: 'annual', label: 'Annually'}]}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4 border-t pt-4">
              <h3 className="font-medium text-foreground">Education Costs</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="currentAnnualTuition">Annual Tuition ($)</Label>
                  <Input id="currentAnnualTuition" type="number" min="0" value={activeBeneficiary.currentAnnualTuition || 0} onChange={handleNumChange('currentAnnualTuition')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="currentAnnualRoomBoard">Annual Room & Board ($)</Label>
                  <Input id="currentAnnualRoomBoard" type="number" min="0" value={activeBeneficiary.currentAnnualRoomBoard || 0} onChange={handleNumChange('currentAnnualRoomBoard')} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="tuitionInflation">Tuition Inflation (%)</Label>
                  <Input id="tuitionInflation" type="number" min="0" max="10" step="0.01" value={activeBeneficiary.tuitionInflation} onChange={handleNumChange('tuitionInflation')} />
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Defaults to the 2.23% national tuition CAGR from 2015/2016 to 2025/2026.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="roomBoardInflation">Room & Board Inflation (%)</Label>
                  <Input id="roomBoardInflation" type="number" min="0" max="10" step="0.1" value={activeBeneficiary.roomBoardInflation ?? 2.1} onChange={handleNumChange('roomBoardInflation')} />
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Defaults to 2.1% and can be changed independently.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="expectedReturn">Est. Return (%)</Label>
                  <Input id="expectedReturn" type="number" min="0" max="15" step="0.1" value={activeBeneficiary.expectedReturn} onChange={handleNumChange('expectedReturn')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="yearsOfStudy">Years of Study</Label>
                  <Input id="yearsOfStudy" type="number" min="1" max="10" value={activeBeneficiary.yearsOfStudy} onChange={handleNumChange('yearsOfStudy')} />
                </div>
              </div>
              <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                    checked={activeBeneficiary.glidepathEndReturn !== undefined}
                    onChange={(e) => updateBeneficiary(b => ({
                      ...b,
                    glidepathEndReturn: e.target.checked ? Math.min(b.expectedReturn, 2) : undefined,
                    glidepathStyle: e.target.checked ? (b.glidepathStyle || 'linear') : undefined
                    }))}
                  />
                  <span>
                    <span className="block text-sm font-medium text-foreground">Use a savings return glidepath</span>
                    <span className="block text-xs text-muted-foreground mt-1">
                      Gradually reduce the assumed return as school approaches.
                    </span>
                  </span>
                </label>
                {activeBeneficiary.glidepathEndReturn !== undefined && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="glidepathStyle">Glidepath method</Label>
                      <Select
                        value={activeBeneficiary.glidepathStyle || 'linear'}
                        onChange={(e) => updateBeneficiary(b => ({
                          ...b,
                          glidepathStyle: e.target.value as 'linear' | 'education_target_date'
                        }))}
                        options={[
                          { value: 'linear', label: 'Linear return glidepath' },
                          { value: 'education_target_date', label: 'Education target-date glidepath' }
                        ]}
                      />
                    </div>
                    {activeBeneficiary.glidepathStyle === 'education_target_date' ? (
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <Label htmlFor="glidepathAnnualFees">Annual investment fees (%)</Label>
                          <Input
                            id="glidepathAnnualFees"
                            type="number"
                            min="0"
                            max="5"
                            step="0.05"
                            value={activeBeneficiary.glidepathAnnualFees ?? 0.7}
                            onChange={handleNumChange('glidepathAnnualFees')}
                          />
                        </div>
                        <div className="rounded-lg border bg-background p-3 text-[11px] text-muted-foreground space-y-2 leading-relaxed">
                          <p>
                            <strong className="text-foreground">Target mix:</strong> Equity declines from 80% to 5%
                            using the Justwealth education glidepath; the balance is fixed income. Equity is modelled
                            as 40% Canadian, 40% U.S., and 20% international developed markets.
                          </p>
                          <p>
                            <strong className="text-foreground">Projected returns:</strong> Uses FP Canada’s 2026
                            nominal assumptions of 6.3% Canadian equity, 6.4% U.S. equity, 6.6% international
                            developed equity, and 3.2% fixed income, less the annual fees entered above.
                          </p>
                          <p>These are planning assumptions, not expected or guaranteed portfolio performance.</p>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <a
                            href="https://www.justwealth.com/wp-content/uploads/2026/01/Justwealth-RESP-WhitePaper-Jan-2026.pdf?x62834"
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-primary hover:underline"
                          >
                            Justwealth RESP Education Glide Path white paper
                          </a>
                          <a
                            href="https://www.justwealth.com/performance/"
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-primary hover:underline"
                          >
                            View current Justwealth target-date portfolios and allocations
                          </a>
                          <a
                            href="https://www.fpcanada.ca/docs/professionalsitelibraries/standards/projection-assumption-guidelines.pdf?sfvrsn=6e32eebb_4"
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-primary hover:underline"
                          >
                            FP Canada 2026 Projection Assumption Guidelines
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <Label htmlFor="glidepathEndReturn">Return in final year before school (%)</Label>
                        <Input
                          id="glidepathEndReturn"
                          type="number"
                          min="0"
                          max="15"
                          step="0.1"
                          value={activeBeneficiary.glidepathEndReturn}
                          onChange={handleNumChange('glidepathEndReturn')}
                        />
                        <p className="text-[11px] text-muted-foreground">
                          Changes the annual rate linearly from {activeBeneficiary.expectedReturn}% today to {activeBeneficiary.glidepathEndReturn}% in the final projection year.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2">
              <button 
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="text-sm font-medium text-primary flex items-center gap-1 hover:underline"
              >
                {showAdvanced ? <ChevronUp className="h-4 w-4"/> : <ChevronDown className="h-4 w-4"/>}
                Advanced Limits & Priors
              </button>
              
              {showAdvanced && (
                <div className="mt-4 p-4 bg-muted/30 rounded-lg space-y-4 border border-border animate-in slide-in-from-top-2">
                  <div className="text-xs text-muted-foreground italic bg-muted/50 p-2 rounded border border-border">Note: Invalid negative values are treated as zero for estimates.</div>
                  {activeBeneficiary.historyOpening && <p className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
                    History tracking is active. Lifetime and current-year totals below are calculated from the opening totals and dated entries in Contribution History; edit opening amounts there.
                  </p>}
                  <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-auto min-h-9 whitespace-normal text-left"
                      onClick={allocatePastMaximums}
      disabled={!activeBeneficiary.birthDate || Boolean(activeBeneficiary.historyOpening)}
                    >
                      Allocate past contributions based on an annual maximum
                    </Button>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Estimates past years at $2,500 of contributions and $500 of Basic CESG per year.
                      Contribution years start with the birth year; grant years start from the later of
                      birth, Canadian residency, or the CESG program start. Current-year amounts already
                      entered are included. Applying this estimate replaces both lifetime totals below;
                      confirm actual amounts with your RESP promoter.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4 border-b pb-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="priorContributions" className="text-xs">Lifetime contributions to date ($)</Label>
                      <Input id="priorContributions" type="number" min="0" value={activeBeneficiary.priorContributions} disabled={Boolean(activeBeneficiary.historyOpening)} onChange={handleNumChange('priorContributions')} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="basicCESGToDate" className="text-xs">Recorded basic CESG to date ($)</Label>
                      <Input id="basicCESGToDate" type="number" min="0" value={activeBeneficiary.basicCESGToDate ?? activeBeneficiary.priorCESG} disabled={Boolean(activeBeneficiary.historyOpening)} onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        updateBeneficiary(b => ({ ...b, basicCESGToDate: val, priorCESG: val }));
                      }} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 border-b pb-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="currentYearContributions" className="text-xs">Current-year contributions ($)</Label>
                      <Input id="currentYearContributions" type="number" min="0" value={activeBeneficiary.currentYearContributions} disabled={Boolean(activeBeneficiary.historyOpening)} onChange={handleNumChange('currentYearContributions')} />
                      <p className="text-[10px] text-muted-foreground leading-tight">Must already be included in lifetime contributions to date.</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="currentYearBasicCESG" className="text-xs">Current-year basic CESG ($)</Label>
                      <Input id="currentYearBasicCESG" type="number" min="0" value={activeBeneficiary.currentYearBasicCESG} disabled={Boolean(activeBeneficiary.historyOpening)} onChange={handleNumChange('currentYearBasicCESG')} />
                      <p className="text-[10px] text-muted-foreground leading-tight">Must already be included in recorded basic CESG to date.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 border-b pb-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="lastContributionDate" className="text-xs">Last contribution date</Label>
                      <Input id="lastContributionDate" type="date" value={activeBeneficiary.lastContributionDate} disabled={Boolean(activeBeneficiary.historyOpening)} onChange={handleStringChange('lastContributionDate')} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="lastGrantDate" className="text-xs">Last grant deposit date</Label>
                      <Input id="lastGrantDate" type="date" value={activeBeneficiary.lastGrantDate} disabled={Boolean(activeBeneficiary.historyOpening)} onChange={handleStringChange('lastGrantDate')} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="basicCESGRate">Basic CESG Rate (%)</Label>
                    <Input id="basicCESGRate" type="number" value={activeBeneficiary.basicCESGRate} onChange={handleNumChange('basicCESGRate')} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="annualCESGMax">Annual CESG Max</Label>
                      <Input id="annualCESGMax" type="number" value={activeBeneficiary.annualCESGMax} onChange={handleNumChange('annualCESGMax')} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="lifetimeCESGMax">Lifetime CESG Max</Label>
                      <Input id="lifetimeCESGMax" type="number" value={activeBeneficiary.lifetimeCESGMax} onChange={handleNumChange('lifetimeCESGMax')} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lifetimeContributionLimit">Lifetime Contribution Limit</Label>
                    <Input id="lifetimeContributionLimit" type="number" value={activeBeneficiary.lifetimeContributionLimit} onChange={handleNumChange('lifetimeContributionLimit')} />
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Right Column: Results & Charts for Active Beneficiary */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-card border rounded-2xl p-5 shadow-sm">
              <p className="text-sm font-medium text-muted-foreground mb-1">Projected Balance</p>
              <p className="text-3xl font-bold text-foreground">{formatCurrency(activeBeneficiaryResult?.projectedBalanceAtSchoolStart || 0)}</p>
              <p className="text-xs text-muted-foreground mt-2">At age {activeBeneficiary.educationStartAge}</p>
            </div>
            <div className="bg-card border rounded-2xl p-5 shadow-sm">
              <p className="text-sm font-medium text-muted-foreground mb-1">Total Cost ({activeBeneficiary.yearsOfStudy} yrs)</p>
              <p className="text-3xl font-bold text-foreground">{formatCurrency(activeBeneficiaryResult?.totalInflatedCost || 0)}</p>
              <p className="text-xs text-muted-foreground mt-2">
                Tuition {formatCurrency(activeBeneficiaryResult?.totalInflatedTuition || 0)} · Room & board {formatCurrency(activeBeneficiaryResult?.totalInflatedRoomBoard || 0)}
              </p>
            </div>
            <div className={`border rounded-2xl p-5 shadow-sm ${(activeBeneficiaryResult?.gapOrSurplus ?? 0) >= 0 ? 'bg-primary/10 border-primary/20' : 'bg-destructive/10 border-destructive/20'}`}>
              <p className="text-sm font-medium mb-1 flex items-center gap-1">
                {(activeBeneficiaryResult?.gapOrSurplus ?? 0) >= 0 ? 'Projected Surplus' : 'Projected Gap'}
              </p>
              <p className={`text-3xl font-bold ${(activeBeneficiaryResult?.gapOrSurplus ?? 0) >= 0 ? 'text-primary' : 'text-destructive'}`}>
                {formatCurrency(Math.abs(activeBeneficiaryResult?.gapOrSurplus ?? 0))}
              </p>
              <p className="text-xs opacity-80 mt-2 font-medium text-foreground">
                For {activeBeneficiary.name}
              </p>
            </div>
          </div>

          {/* Breakdown Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-secondary p-4 rounded-xl border border-secondary-border flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">New Contributions</p>
                <p className="font-semibold text-lg text-foreground">{formatCurrency(activeBeneficiaryResult?.totalFamilyContributions || 0)}</p>
              </div>
            </div>
            <div className="bg-secondary p-4 rounded-xl border border-secondary-border flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">New Grants (CESG)</p>
                <p className="font-semibold text-lg text-foreground">{formatCurrency(activeBeneficiaryResult?.totalCESG || 0)}</p>
              </div>
            </div>
            <div className="bg-secondary p-4 rounded-xl border border-secondary-border flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Investment Growth</p>
                <p className="font-semibold text-lg text-foreground">{formatCurrency(activeBeneficiaryResult?.totalInvestmentGrowth || 0)}</p>
              </div>
            </div>
          </div>

          {/* Continue to Withdrawals Block */}
          {(activeBeneficiaryResult?.projections.length ?? 0) > 0 && (
            <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6 hover-elevate print:hidden">
              <div>
                <h3 className="text-lg font-semibold text-foreground">Ready to plan withdrawals?</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-xl">
                  Take {activeBeneficiary.name}'s projected school-start balance of {formatCurrency(activeBeneficiaryResult?.projectedBalanceAtSchoolStart || 0)} and see how to optimize the draw down to minimize taxes.
                </p>
              </div>
              <Button onClick={handleContinueToWithdrawals} size="lg" className="shrink-0 group">
                Continue to Withdrawal Planner <ChevronRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>
          )}

          {/* Chart */}
          <div className="bg-card border rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold mb-6 text-foreground">{activeBeneficiary.name}'s Growth Projection</h3>
            <div className="h-[350px] w-full">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorFamily" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0.1}/>
                      </linearGradient>
                      <linearGradient id="colorCESG" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-4))" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="hsl(var(--chart-4))" stopOpacity={0.1}/>
                      </linearGradient>
                      <linearGradient id="colorGrowth" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0.1}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="age" 
                      tickFormatter={(val) => `Age ${val}`} 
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
                      labelFormatter={(label) => `Age ${label}`}
                      contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '13px' }}/>
                    <Area type="monotone" stackId="1" dataKey="Family Contributions" stroke="hsl(var(--chart-1))" fill="url(#colorFamily)" />
                    <Area type="monotone" stackId="1" dataKey="CESG" stroke="hsl(var(--chart-4))" fill="url(#colorCESG)" />
                    <Area type="monotone" stackId="1" dataKey="Growth" stroke="hsl(var(--chart-2))" fill="url(#colorGrowth)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  Not enough years to project. Adjust child age or school start age.
                </div>
              )}
            </div>
          </div>

          {/* Table */}
          {(activeBeneficiaryResult?.projections.length ?? 0) > 0 && (
            <div className="bg-card border rounded-2xl shadow-sm overflow-hidden">
              <div className="p-4 border-b bg-muted/20">
                <h3 className="text-lg font-semibold text-foreground">Year-by-Year Breakdown</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted text-muted-foreground text-xs uppercase">
                    <tr>
                      <th className="px-4 py-3 font-medium">Age</th>
                      <th className="px-4 py-3 font-medium">Year</th>
                      <th className="px-4 py-3 font-medium text-right">Start Bal</th>
                      <th className="px-4 py-3 font-medium text-right">Contrib</th>
                      <th className="px-4 py-3 font-medium text-right">CESG</th>
                      {activeBeneficiary.glidepathStyle === 'education_target_date' &&
                        activeBeneficiary.glidepathEndReturn !== undefined && (
                          <th className="px-4 py-3 font-medium text-right">Equity Mix</th>
                        )}
                      <th className="px-4 py-3 font-medium text-right">Return</th>
                      <th className="px-4 py-3 font-medium text-right">Growth</th>
                      <th className="px-4 py-3 font-medium text-right">End Bal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {activeBeneficiaryResult?.projections.map((p) => (
                      <tr key={p.childAge} className="hover:bg-muted/50 transition-colors">
                        <td className="px-4 py-3 font-medium">{p.childAge}</td>
                        <td className="px-4 py-3 text-muted-foreground">{p.year}</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(p.startBalance)}</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(p.familyContribution)}</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(p.cesgReceived)}</td>
                        {activeBeneficiary.glidepathStyle === 'education_target_date' &&
                          activeBeneficiary.glidepathEndReturn !== undefined && (
                            <td className="px-4 py-3 text-right">
                              {p.targetEquityAllocation?.toFixed(0)}%
                            </td>
                          )}
                        <td className="px-4 py-3 text-right">{p.annualReturnRate.toFixed(1)}%</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(p.investmentGrowth)}</td>
                        <td className="px-4 py-3 text-right font-medium">{formatCurrency(p.endBalance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </div>

      {rawActiveBeneficiary && <ContributionHistoryPanel
        beneficiary={rawActiveBeneficiary}
        onChange={(updates) => updateBeneficiary((beneficiary) => ({ ...beneficiary, ...updates }))}
        formatCurrency={formatCurrency}
      />}

      {/* CESG Schedule Section */}
      {cesgSchedule && (
        <section className="bg-card border rounded-2xl p-6 shadow-sm mt-8 space-y-6 animate-in fade-in zoom-in-95">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b pb-4">
            <div>
              <h2 className="text-2xl font-bold text-foreground">CESG Grant History & Catch-Up Schedule</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Educational estimate for Basic CESG room based on birth year.
              </p>
            </div>
            <a 
              href="https://www.canada.ca/en/services/benefits/education/education-savings/savings-grant/eligibility.html" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center text-sm font-medium text-primary hover:underline bg-primary/10 px-3 py-1.5 rounded-full"
            >
              Verify Government Eligibility <ChevronRight className="ml-1 h-3 w-3" />
            </a>
          </div>

          {cesgSchedule.summary.error ? (
            <div className="bg-destructive/10 text-destructive p-4 rounded-xl flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <p className="text-sm font-medium">{cesgSchedule.summary.error}</p>
            </div>
          ) : (
            <>
              {/* Recorded history strip */}
              <div className="mb-6 bg-muted/20 border rounded-xl p-4">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><Clock3 className="h-4 w-4 text-primary" /> Recorded History</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  <div>
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-0.5">Lifetime Contribs</p>
                    <p className="text-sm font-semibold">{formatCurrency(activeBeneficiary.priorContributions || 0)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-0.5">Basic CESG to Date</p>
                    <p className="text-sm font-semibold">{formatCurrency(activeBeneficiary.basicCESGToDate ?? activeBeneficiary.priorCESG ?? 0)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-0.5">Current-Yr Contribs</p>
                    <p className="text-sm font-semibold">{formatCurrency(activeBeneficiary.currentYearContributions || 0)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-0.5">Current-Yr CESG</p>
                    <p className="text-sm font-semibold">{formatCurrency(activeBeneficiary.currentYearBasicCESG || 0)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-0.5">Last Contrib Date</p>
                    <p className="text-sm font-semibold">{activeBeneficiary.lastContributionDate || <span className="text-muted-foreground italic font-normal">Not recorded</span>}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-0.5">Last Grant Date</p>
                    <p className="text-sm font-semibold">{activeBeneficiary.lastGrantDate || <span className="text-muted-foreground italic font-normal">Not recorded</span>}</p>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground mt-3 italic">
                  * Transaction dates are for context only and do not determine grant room. Grant deposits may lag contributions.
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <div className="p-4 rounded-xl bg-muted/30 border">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Accrued Room</p>
                  <p className="text-xl font-bold">{formatCurrency(cesgSchedule.summary.estimatedBasicRoomAccrued)}</p>
                </div>
                <div className="p-4 rounded-xl bg-muted/30 border">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Recorded CESG</p>
                  <p className="text-xl font-bold">{formatCurrency(cesgSchedule.summary.recordedBasicCESG)}</p>
                </div>
                <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
                  <p className="text-xs font-medium text-primary mb-1">Est. Unused Room</p>
                  <p className="text-xl font-bold text-primary">{formatCurrency(cesgSchedule.summary.estimatedUnusedRoom)}</p>
                </div>
                <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
                  <p className="text-xs font-medium text-primary mb-1" title="Projected New Basic CESG">Proj. New CESG</p>
                  <p className="text-xl font-bold text-primary">{formatCurrency(cesgSchedule.summary.projectedNewBasicCESG)}</p>
                </div>
                <div className="p-4 rounded-xl bg-muted/30 border">
                  <p className="text-xs font-medium text-muted-foreground mb-1" title="Projected Contributions Needed">Contribs Needed</p>
                  <p className="text-xl font-bold">{formatCurrency(cesgSchedule.summary.projectedContributionsNeeded)}</p>
                </div>
                <div className="p-4 rounded-xl bg-muted/30 border">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Proj. Lifetime CESG</p>
                  <p className="text-xl font-bold">{formatCurrency(cesgSchedule.summary.projectedLifetimeBasicCESG)} <span className="text-[10px] font-normal opacity-70">/ 7.2k</span></p>
                </div>
              </div>

              {cesgSchedule.schedule.length > 0 ? (
                <div className="border rounded-xl overflow-x-auto print-content">
                  <table className="w-full text-sm text-left whitespace-nowrap min-w-[900px]">
                    <thead className="bg-muted text-muted-foreground text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3 font-medium">Year / Age</th>
                        <th className="px-4 py-3 font-medium text-right bg-primary/5 border-l border-r border-primary/10">Contributed<br/><span className="text-[10px] font-normal lowercase">(Current yr)</span></th>
                        <th className="px-4 py-3 font-medium text-right" title="Recommended Additional Contribution">Rec. Add'l<br/>Contrib</th>
                        <th className="px-4 py-3 font-medium text-right">Expected<br/>New CESG</th>
                        <th className="px-4 py-3 font-medium text-right">Catch-Up<br/>Used</th>
                        <th className="px-4 py-3 font-medium text-right">Cumul.<br/>CESG</th>
                        <th className="px-4 py-3 font-medium text-right">Est. Unused<br/>Room After</th>
                        <th className="px-4 py-3 font-medium text-right">Lifetime CESG<br/>Remaining</th>
                        <th className="px-4 py-3 font-medium text-right w-[150px]">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {cesgSchedule.schedule.map(row => (
                        <tr key={row.year} className="hover:bg-muted/50 transition-colors">
                          <td className="px-4 py-3 font-medium">{row.year} <span className="text-muted-foreground font-normal ml-1">(Age {row.age})</span></td>
                          <td className="px-4 py-3 text-right bg-primary/5 border-l border-r border-primary/10">
                            {row.year === new Date().getFullYear() ? formatCurrency(row.alreadyContributed) : '-'}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-foreground">{formatCurrency(row.recommendedAdditionalContribution)}</td>
                          <td className="px-4 py-3 text-right text-primary font-medium">{formatCurrency(row.expectedAdditionalBasicCESG)}</td>
                          <td className="px-4 py-3 text-right">{formatCurrency(row.catchUpCESGUsed)}</td>
                          <td className="px-4 py-3 text-right">{formatCurrency(row.cumulativeBasicCESG)}</td>
                          <td className="px-4 py-3 text-right">{formatCurrency(row.estimatedUnusedRoomAfterYear)}</td>
                          <td className="px-4 py-3 text-right">{formatCurrency(row.lifetimeCESGRemaining)}</td>
                          <td className="px-4 py-2 text-xs text-muted-foreground max-w-[150px] whitespace-normal">
                            {row.status ? <span className="text-orange-500 font-medium flex gap-1"><AlertTriangle className="h-3 w-3 shrink-0 mt-0.5"/> {row.status}</span> : 'Eligible'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center p-8 text-muted-foreground border rounded-xl bg-muted/20">
                  <ShieldCheck className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  No future eligible years or basic CESG room remaining.
                </div>
              )}

              <div className="bg-muted/30 p-4 rounded-xl text-xs text-muted-foreground space-y-2 border">
                <p><strong>Educational Estimate Only:</strong> This calculator estimates Basic CESG room from the birth year or the entered Canadian residency start year, whichever is later. It does not track provincial grants or the Canada Learning Bond (CLB).</p>
                <p><strong>Confirm with your promoter:</strong> Residency status, the date a child became eligible, prior grant records, and the timing of contributions can affect the actual CESG available. Ask your financial institution or RESP promoter to confirm the official record before making a large contribution.</p>
                <p><strong>Catch-up Rules:</strong> You can carry forward unused basic CESG room, but you can only catch up one year at a time. This means the maximum basic CESG in a year is $1,000 (requiring a $5,000 contribution). <strong>Promoter verification required:</strong> Always confirm exact accumulated room and limits with your financial institution or the CRA before making large deposits.</p>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
