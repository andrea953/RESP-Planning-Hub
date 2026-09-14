import { useState, useMemo } from 'react';
import { calculateRESP, CalculatorAssumptions, CalculatorResult } from '@/lib/calculator';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend
} from 'recharts';
import { AlertCircle, TrendingUp, DollarSign, Calculator as CalcIcon, Settings, ChevronDown, ChevronUp, Clock3, ShieldCheck, Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Formatted input wrapper to avoid missing UI components
function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return <label htmlFor={htmlFor} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-foreground">{children}</label>;
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`flex h-10 w-full rounded-[10px] border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-colors ${props.className || ''}`}
    />
  );
}

function Select({ value, onChange, options }: { value: string, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void, options: {value: string, label: string}[] }) {
  return (
    <select
      value={value}
      onChange={onChange}
      className="flex h-10 w-full rounded-[10px] border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors"
    >
      {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
    </select>
  )
}

const defaultAssumptions: CalculatorAssumptions = {
  childAge: 0,
  educationStartAge: 18,
  currentBalance: 0,
  contributionAmount: 2500,
  contributionFrequency: 'annual',
  expectedReturn: 5,
  tuitionInflation: 3,
  currentAnnualCost: 20000,
  yearsOfStudy: 4,
  basicCESGRate: 20,
  annualCESGMax: 500,
  lifetimeCESGMax: 7200,
  lifetimeContributionLimit: 50000,
};

export default function Planner() {
  const [assumptions, setAssumptions] = useState<CalculatorAssumptions>(defaultAssumptions);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleNumChange = (field: keyof CalculatorAssumptions) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setAssumptions(prev => ({ ...prev, [field]: parseFloat(e.target.value) || 0 }));
  };

  const applyPreset = (type: 'max_cesg' | 'modest' | 'aggressive') => {
    switch (type) {
      case 'max_cesg':
        setAssumptions(prev => ({ ...prev, contributionAmount: 2500, contributionFrequency: 'annual' }));
        break;
      case 'modest':
        setAssumptions(prev => ({ ...prev, contributionAmount: 100, contributionFrequency: 'monthly' }));
        break;
      case 'aggressive':
        setAssumptions(prev => ({ ...prev, contributionAmount: 5000, contributionFrequency: 'annual' }));
        break;
    }
  };

  const results = useMemo(() => calculateRESP(assumptions), [assumptions]);

  const formatCurrency = (val: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(val);

  const chartData = results.projections.map(p => ({
    year: p.year,
    age: p.childAge,
    "Family Contributions": p.cumulativeContributions,
    "CESG": p.cumulativeCESG,
    "Growth": p.endBalance - p.cumulativeContributions - p.cumulativeCESG,
    Total: p.endBalance
  }));

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <header className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground">Interactive Savings Planner</h1>
        <p className="text-lg text-muted-foreground max-w-3xl">
          Project your RESP growth, model government grants, and see if you're on track to meet future education costs.
        </p>
      </header>

      <section className="bg-card border rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="flex gap-3">
            <div className="rounded-lg bg-primary/10 p-2.5 h-fit">
              <Scale className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">Contribution timing is a planning choice</h2>
              <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
                There is no single “best” schedule for every family. Compare the trade-offs below, then use the inputs to test what fits your timeline, cash flow, and comfort with investment risk.
              </p>
            </div>
          </div>
          <a
            href="https://cdn.prod.website-files.com/681ce8880b3528b9421231e8/6aa425c3ef4a46d03e490a40_Random-by-TIER-Wealth-Issue-I-RESP-2026.pdf"
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-primary hover:underline whitespace-nowrap"
          >
            Read the 2026 research reference
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-border bg-background p-4">
            <Clock3 className="h-4 w-4 text-primary mb-3" />
            <h3 className="font-semibold text-foreground">Earlier funding</h3>
            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
              A larger contribution earlier can give the money more time to grow, but may use cash that could serve other goals.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-background p-4">
            <ShieldCheck className="h-4 w-4 text-primary mb-3" />
            <h3 className="font-semibold text-foreground">Grant-focused saving</h3>
            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
              Spreading contributions can help target annual basic CESG room. Carry-forward rules, eligibility, and provincial incentives can change the result.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-background p-4">
            <TrendingUp className="h-4 w-4 text-primary mb-3" />
            <h3 className="font-semibold text-foreground">The path matters</h3>
            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
              Returns do not arrive in a straight line. The timing of market declines and withdrawals can matter as much as the average return assumption.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-primary/5 border border-primary/15 px-4 py-3 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">A useful comparison starting point:</span>{' '}
          one 2026 Canadian analysis uses roughly six to eight years of personal funding as a practical range to compare strategies. Treat that as a scenario to test—not a rule or personalized recommendation.
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Inputs */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2 text-foreground">
                <Settings className="h-5 w-5 text-primary" /> Configuration
              </h2>
            </div>
            
            <div className="space-y-4">
              <Label>Scenarios</Label>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => applyPreset('modest')} className="rounded-full text-xs">Modest ($100/mo)</Button>
                <Button variant="outline" size="sm" onClick={() => applyPreset('max_cesg')} className="rounded-full text-xs">Max CESG ($2.5k/yr)</Button>
                <Button variant="outline" size="sm" onClick={() => applyPreset('aggressive')} className="rounded-full text-xs">Aggressive ($5k/yr)</Button>
              </div>
            </div>
            
            <hr className="border-border" />

            <div className="space-y-4">
              <h3 className="font-medium text-foreground">Timeline</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="childAge">Child's Age</Label>
                  <Input id="childAge" type="number" min="0" max="17" value={assumptions.childAge} onChange={handleNumChange('childAge')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="educationStartAge">School Start Age</Label>
                  <Input id="educationStartAge" type="number" min={assumptions.childAge} max="25" value={assumptions.educationStartAge} onChange={handleNumChange('educationStartAge')} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="yearsOfStudy">Years of Study</Label>
                  <Input id="yearsOfStudy" type="number" min="1" max="10" value={assumptions.yearsOfStudy} onChange={handleNumChange('yearsOfStudy')} />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium text-foreground">Contributions</h3>
              <div className="space-y-1.5">
                <Label htmlFor="currentBalance">Current RESP Balance ($)</Label>
                <Input id="currentBalance" type="number" min="0" value={assumptions.currentBalance} onChange={handleNumChange('currentBalance')} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="contributionAmount">Amount ($)</Label>
                  <Input id="contributionAmount" type="number" min="0" value={assumptions.contributionAmount} onChange={handleNumChange('contributionAmount')} />
                </div>
                <div className="space-y-1.5">
                  <Label>Frequency</Label>
                  <Select 
                    value={assumptions.contributionFrequency} 
                    onChange={e => setAssumptions(p => ({...p, contributionFrequency: e.target.value as 'monthly'|'annual'}))}
                    options={[{value: 'monthly', label: 'Monthly'}, {value: 'annual', label: 'Annually'}]}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium text-foreground">Economic Factors</h3>
              <div className="space-y-1.5">
                <Label htmlFor="currentAnnualCost">Current Cost/Yr ($)</Label>
                <Input id="currentAnnualCost" type="number" min="0" value={assumptions.currentAnnualCost} onChange={handleNumChange('currentAnnualCost')} />
                <p className="text-xs text-muted-foreground mt-1">Includes tuition, books, living expenses.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="expectedReturn">Est. Return (%)</Label>
                  <Input id="expectedReturn" type="number" min="0" max="15" step="0.1" value={assumptions.expectedReturn} onChange={handleNumChange('expectedReturn')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tuitionInflation">Edu. Inflation (%)</Label>
                  <Input id="tuitionInflation" type="number" min="0" max="10" step="0.1" value={assumptions.tuitionInflation} onChange={handleNumChange('tuitionInflation')} />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button 
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="text-sm font-medium text-primary flex items-center gap-1 hover:underline"
              >
                {showAdvanced ? <ChevronUp className="h-4 w-4"/> : <ChevronDown className="h-4 w-4"/>}
                Advanced Rules (CESG & Limits)
              </button>
              
              {showAdvanced && (
                <div className="mt-4 p-4 bg-muted/50 rounded-lg space-y-4 border border-muted-border animate-in slide-in-from-top-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="basicCESGRate">Basic CESG Rate (%)</Label>
                    <Input id="basicCESGRate" type="number" value={assumptions.basicCESGRate} onChange={handleNumChange('basicCESGRate')} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="annualCESGMax">Annual CESG Max</Label>
                      <Input id="annualCESGMax" type="number" value={assumptions.annualCESGMax} onChange={handleNumChange('annualCESGMax')} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="lifetimeCESGMax">Lifetime CESG Max</Label>
                      <Input id="lifetimeCESGMax" type="number" value={assumptions.lifetimeCESGMax} onChange={handleNumChange('lifetimeCESGMax')} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lifetimeContributionLimit">Lifetime Contribution Limit</Label>
                    <Input id="lifetimeContributionLimit" type="number" value={assumptions.lifetimeContributionLimit} onChange={handleNumChange('lifetimeContributionLimit')} />
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Right Column: Results & Charts */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-card border rounded-2xl p-5 shadow-sm">
              <p className="text-sm font-medium text-muted-foreground mb-1">Projected RESP Balance</p>
              <p className="text-3xl font-bold text-foreground">{formatCurrency(results.projectedBalanceAtSchoolStart)}</p>
              <p className="text-xs text-muted-foreground mt-2">At age {assumptions.educationStartAge}</p>
            </div>
            <div className="bg-card border rounded-2xl p-5 shadow-sm">
              <p className="text-sm font-medium text-muted-foreground mb-1">Total Education Cost</p>
              <p className="text-3xl font-bold text-foreground">{formatCurrency(results.totalInflatedCost)}</p>
              <p className="text-xs text-muted-foreground mt-2">Inflated for {assumptions.yearsOfStudy} years</p>
            </div>
            <div className={`border rounded-2xl p-5 shadow-sm ${results.gapOrSurplus >= 0 ? 'bg-primary/10 border-primary/20' : 'bg-destructive/10 border-destructive/20'}`}>
              <p className="text-sm font-medium mb-1 flex items-center gap-1">
                {results.gapOrSurplus >= 0 ? 'Projected Surplus' : 'Projected Gap'}
              </p>
              <p className={`text-3xl font-bold ${results.gapOrSurplus >= 0 ? 'text-primary' : 'text-destructive'}`}>
                {formatCurrency(Math.abs(results.gapOrSurplus))}
              </p>
              <p className="text-xs opacity-80 mt-2 font-medium text-foreground">
                {results.gapOrSurplus >= 0 ? 'You are fully funded.' : 'Additional funds needed.'}
              </p>
            </div>
          </div>

          {/* Breakdown Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-secondary p-4 rounded-xl border border-secondary-border flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Your Contributions</p>
                <p className="font-semibold text-lg text-foreground">{formatCurrency(results.totalFamilyContributions)}</p>
              </div>
            </div>
            <div className="bg-secondary p-4 rounded-xl border border-secondary-border flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Grants (CESG)</p>
                <p className="font-semibold text-lg text-foreground">{formatCurrency(results.totalCESG)}</p>
              </div>
            </div>
            <div className="bg-secondary p-4 rounded-xl border border-secondary-border flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Investment Growth</p>
                <p className="font-semibold text-lg text-foreground">{formatCurrency(results.totalInvestmentGrowth)}</p>
              </div>
            </div>
          </div>

          {/* Chart */}
          <div className="bg-card border rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold mb-6 text-foreground">Growth Projection</h3>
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
          {results.projections.length > 0 && (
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
                      <th className="px-4 py-3 font-medium text-right">Growth</th>
                      <th className="px-4 py-3 font-medium text-right">End Bal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {results.projections.map((p) => (
                      <tr key={p.childAge} className="hover:bg-muted/50 transition-colors">
                        <td className="px-4 py-3 font-medium">{p.childAge}</td>
                        <td className="px-4 py-3 text-muted-foreground">{p.year}</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(p.startBalance)}</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(p.familyContribution)}</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(p.cesgReceived)}</td>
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
    </div>
  );
}