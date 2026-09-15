import { GraduationCap, TrendingUp, AlertCircle, BookOpen, MapPin, Globe, Landmark, ArrowRight, Info, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Link } from 'wouter';

const provincialData = [
  { province: "Nova Scotia", min: 9500, max: 9800, label: "$9,500 - $9,800", factor: "Highest provincial average in this dataset; out-of-province Canadians may pay a higher baseline rate." },
  { province: "Saskatchewan", min: 9200, max: 9500, label: "$9,200 - $9,500", factor: "Higher costs are concentrated in professional and STEM programs." },
  { province: "Ontario", min: 8200, max: 8500, label: "$8,200 - $8,500", factor: "In-province domestic tuition has been subject to a multi-year freeze." },
  { province: "Alberta", min: 7900, max: 8300, label: "$7,900 - $8,300", factor: "Recent annual increases have been capped in relation to CPI inflation." },
  { province: "New Brunswick", min: 7800, max: 8200, label: "$7,800 - $8,200", factor: "Comprehensive institutions have generally applied moderate annual increases." },
  { province: "Prince Edward Island", min: 7200, max: 7600, label: "$7,200 - $7,600", factor: "University-wide bursary offsets may reduce costs for eligible local residents." },
  { province: "British Columbia", min: 6800, max: 7200, label: "$6,800 - $7,200", factor: "Provincial policy generally restricts domestic tuition increases to about 2% annually." },
  { province: "Manitoba", min: 5500, max: 5800, label: "$5,500 - $5,800", factor: "Provincial caps contribute to averages that are among the lowest in Western Canada." },
  { province: "Newfoundland & Labrador", min: 3500, max: 4200, label: "$3,500 - $4,200", factor: "Tuition has historically been heavily subsidized, although restructuring has increased some out-of-province costs." },
  { province: "Quebec", min: 3100, max: 9000, label: "$3,100 in-province / $9,000+ out-of-province", factor: "Quebec residents receive substantial subsidies; other Canadian students generally pay higher rates." },
];

const SCALE_MAX = 10000;

const nationalUndergraduateTuitionHistory = [
  { academicYear: '2015/2016', tuition: 6201 },
  { academicYear: '2016/2017', tuition: 6375 },
  { academicYear: '2017/2018', tuition: 6618 },
  { academicYear: '2018/2019', tuition: 6822 },
  { academicYear: '2019/2020', tuition: 6468 },
  { academicYear: '2020/2021', tuition: 6580 },
  { academicYear: '2021/2022', tuition: 6660 },
  { academicYear: '2022/2023', tuition: 6871 },
  { academicYear: '2023/2024', tuition: 7152 },
  { academicYear: '2024/2025', tuition: 7485 },
  { academicYear: '2025/2026', tuition: 7734 },
];

const tuitionHistoryStart = nationalUndergraduateTuitionHistory[0];
const tuitionHistoryEnd = nationalUndergraduateTuitionHistory[nationalUndergraduateTuitionHistory.length - 1];
const tuitionHistoryYears =
  Number(tuitionHistoryEnd.academicYear.slice(0, 4)) -
  Number(tuitionHistoryStart.academicYear.slice(0, 4));
const nationalTuitionCagr =
  Math.pow(tuitionHistoryEnd.tuition / tuitionHistoryStart.tuition, 1 / tuitionHistoryYears) - 1;
const nationalTuitionCumulativeIncrease =
  tuitionHistoryEnd.tuition / tuitionHistoryStart.tuition - 1;

export default function Tuition() {
  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-16 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground">Provincial Tuition Comparison</h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          Understanding the real cost of post-secondary education and how inflation impacts your savings goals over time.
        </p>
      </header>

      <Alert className="bg-primary/5 border-primary/20 shadow-sm">
        <AlertCircle className="h-5 w-5 text-primary" />
        <AlertTitle className="text-primary font-semibold">Planning Estimates Only</AlertTitle>
        <AlertDescription className="text-muted-foreground mt-1 text-sm leading-relaxed">
          The figures presented are planning estimates supplied for educational context, based on recent national and provincial averages. Costs vary drastically by institution, specific program, and residency. These are not live official figures or definitive financial forecasts. Always consult specific institutions for current rates.
        </AlertDescription>
      </Alert>

      <section className="space-y-5">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Landmark className="h-5 w-5 text-primary" />
          </div>
          <h2 className="text-2xl font-semibold">National Average Tuition</h2>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="bg-card border-primary/20 shadow-sm relative overflow-hidden hover-elevate">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
            <CardHeader className="pb-3 pt-5">
              <div className="flex items-center gap-2">
                 <Landmark className="h-4 w-4 text-primary" />
                 <CardTitle className="text-base font-semibold">Canadian Domestic</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="flex justify-between items-center border-b border-border/50 pb-3">
                 <span className="text-muted-foreground text-sm font-medium">Undergraduate</span>
                 <span className="font-bold text-foreground">$7,300 - $7,700</span>
               </div>
               <div className="flex justify-between items-center">
                 <span className="text-muted-foreground text-sm font-medium">Graduate</span>
                 <span className="font-bold text-foreground">$7,600 - $8,000</span>
               </div>
            </CardContent>
          </Card>

          <Card className="bg-muted/30 border-border/50 shadow-sm hover-elevate">
            <CardHeader className="pb-3 pt-5">
              <div className="flex items-center gap-2">
                 <Globe className="h-4 w-4 text-muted-foreground" />
                 <CardTitle className="text-base font-medium text-muted-foreground">International Students</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 opacity-90">
               <div className="flex justify-between items-center border-b border-border/50 pb-3">
                 <span className="text-muted-foreground text-sm">Undergraduate</span>
                 <span className="font-medium text-foreground">~$40,100 - $41,700</span>
               </div>
               <div className="flex justify-between items-center">
                 <span className="text-muted-foreground text-sm">Graduate</span>
                 <span className="font-medium text-foreground">~$22,500 - $24,000</span>
               </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mt-4 border-primary/20 shadow-sm">
          <CardContent className="p-5 sm:p-6">
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Historical national tuition inflation
                </p>
                <h3 className="text-lg font-semibold text-foreground mt-1">
                  2.2% average annual increase over 10 years
                </h3>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  Average Canadian undergraduate tuition increased from
                  {' '}${tuitionHistoryStart.tuition.toLocaleString('en-CA')} in {tuitionHistoryStart.academicYear}
                  {' '}to ${tuitionHistoryEnd.tuition.toLocaleString('en-CA')} in {tuitionHistoryEnd.academicYear}.
                  This is a {(nationalTuitionCumulativeIncrease * 100).toFixed(1)}% cumulative increase and a
                  {' '}{(nationalTuitionCagr * 100).toFixed(2)}% compound annual growth rate.
                </p>
              </div>
              <div className="rounded-xl bg-primary/10 px-5 py-4 text-center min-w-36">
                <p className="text-3xl font-bold text-primary">
                  {(nationalTuitionCagr * 100).toFixed(1)}%
                </p>
                <p className="text-xs text-muted-foreground mt-1">10-year CAGR</p>
              </div>
            </div>
            <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground border-t pt-4">
              <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p>
                Historical growth is context, not a forecast. The Savings Planner keeps tuition inflation
                editable because future policy, provincial funding, institution, program, and residency can
                produce a different result. Source: Statistics Canada Table 37-10-0045-01, current dollars.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
            <MapPin className="h-5 w-5 text-primary" />
          </div>
          <h2 className="text-2xl font-semibold">Average Domestic Undergrad Tuition by Province</h2>
        </div>
        
        <Card className="shadow-sm border-border overflow-hidden">
          <div className="px-6 py-3 text-xs font-medium uppercase tracking-wider text-muted-foreground border-b bg-muted/20">
             Arranged highest to lowest based on provincial averages
          </div>
          <CardContent className="p-0">
            <div className="p-4 sm:p-6">
              {provincialData.map((d) => (
                <div key={d.province} className="grid grid-cols-1 sm:grid-cols-[minmax(150px,1fr)_minmax(0,2fr)] py-4 border-b last:border-0 border-border/50 gap-2 sm:gap-x-5 group">
                  <div className="flex justify-between sm:justify-end sm:text-right items-start gap-3">
                    <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{d.province}</span>
                    <span className="text-sm font-semibold text-foreground sm:hidden text-right">{d.label}</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-4">
                      <div className="flex-1 relative h-3 bg-muted rounded-full overflow-hidden" aria-hidden="true">
                        <div 
                          className={`absolute h-full rounded-full transition-all duration-1000 ${
                            d.province === 'Quebec' ? 'bg-gradient-to-r from-primary to-primary/30' : 'bg-primary'
                          }`}
                          style={{ 
                            left: `${(d.min / SCALE_MAX) * 100}%`, 
                            width: `${Math.max(((d.max - d.min) / SCALE_MAX) * 100, 1.5)}%` 
                          }} 
                        />
                      </div>
                      <span className="hidden sm:inline-block text-sm font-semibold text-foreground w-56 leading-snug">
                        {d.label}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {d.factor}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-muted/20 p-4 text-xs text-muted-foreground flex items-start gap-2 border-t border-border/40">
               <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
               <p>Rates are heavily influenced by provincial government regulation, funding models, and tuition freezes. Quebec and Nova Scotia apply differential tuition rates depending on residency.</p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="rounded-2xl border border-primary/20 bg-primary/5 p-6 md:p-8 shadow-sm" aria-labelledby="tuition-sources-heading">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <BookOpen className="h-5 w-5 text-primary" />
          </div>
          <div className="space-y-1">
            <h2 id="tuition-sources-heading" className="text-2xl font-semibold">Tuition rate sources</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The planning bands above are rounded ranges prepared for comparison, not a direct copy of one official table. These sources provide the current national and provincial reference points used to sense-check the ranges.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href="https://www150.statcan.gc.ca/n1/daily-quotidien/250910/dq250910d-eng.htm"
            target="_blank"
            rel="noreferrer"
            data-testid="link-tuition-source-statcan-release"
            className="group rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-card/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex items-start justify-between gap-3">
              <span className="font-semibold text-foreground group-hover:text-primary">Statistics Canada: 2025/2026 tuition release</span>
              <ExternalLink className="h-4 w-4 shrink-0 text-primary" />
            </span>
            <span className="mt-2 block text-sm text-muted-foreground">National context and average Canadian undergraduate and graduate tuition.</span>
          </a>

          <a
            href="https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3710004501"
            target="_blank"
            rel="noreferrer"
            data-testid="link-tuition-source-statcan-table"
            className="group rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-card/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex items-start justify-between gap-3">
              <span className="font-semibold text-foreground group-hover:text-primary">Statistics Canada Table 37-10-0045-01</span>
              <ExternalLink className="h-4 w-4 shrink-0 text-primary" />
            </span>
            <span className="mt-2 block text-sm text-muted-foreground">Canadian and international tuition fees by level of study and province.</span>
          </a>

          <a
            href="https://ouvert.canada.ca/data/dataset/ca84249b-2d6a-495c-846e-865a738fedc7"
            target="_blank"
            rel="noreferrer"
            data-testid="link-tuition-source-open-data"
            className="group rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-card/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex items-start justify-between gap-3">
              <span className="font-semibold text-foreground group-hover:text-primary">Government of Canada open-data record</span>
              <ExternalLink className="h-4 w-4 shrink-0 text-primary" />
            </span>
            <span className="mt-2 block text-sm text-muted-foreground">Underlying weighted-average undergraduate tuition data by geography and field of study.</span>
          </a>
        </div>

        <div className="mt-5 flex items-start gap-2 text-xs text-muted-foreground">
          <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <p>
            Statistics Canada’s 2025/2026 release was updated September 10, 2025. Rates can change by academic year, institution, program, course load, and residency. Check the school’s current fee schedule before using a figure for a savings target.
          </p>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-primary" />
          </div>
          <h2 className="text-2xl font-semibold">The Anatomy of Education Costs</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="shadow-sm md:col-span-2 hover-elevate">
            <CardHeader>
              <CardTitle className="text-lg">Tuition Variables & Fees</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-5 text-muted-foreground">
              <p>
                Base tuition is heavily influenced by three key factors beyond the provincial average:
              </p>
              <ul className="space-y-4">
                <li className="flex gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                  <div>
                    <strong className="text-foreground font-medium block mb-0.5">Field of Study</strong> 
                    High-demand and professional programs charge well above the national average. Examples include Executive MBA ($50,000+), Dentistry ($25,000+), Medicine ($15,000+), and Engineering ($8,500+).
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                  <div>
                    <strong className="text-foreground font-medium block mb-0.5">Compulsory Fees</strong> 
                    Mandatory student fees for health and dental plans, athletics, technology, and student associations add an additional <strong>$1,000 to $1,500 CAD</strong> per year on average.
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                  <div>
                    <strong className="text-foreground font-medium block mb-0.5">Residency Status</strong> 
                    Institutions in Quebec and Nova Scotia apply differential tuition rates for domestic students depending on whether they are considered in-province or out-of-province residents.
                  </div>
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card className="shadow-sm hover-elevate">
            <CardHeader>
              <CardTitle className="text-lg">Living Expenses</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm space-y-4">
              <p>
                If a student lives away from home, living expenses frequently exceed the cost of tuition itself. 
              </p>
              <div className="p-4 rounded-lg bg-muted/30 border border-border/50">
                <ul className="space-y-3 font-medium text-foreground text-sm">
                  <li className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                    Residence or off-campus rent
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                    Meal plans & groceries
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                    Textbooks & supplies
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                    Travel & transit passes
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="space-y-6 bg-card border rounded-2xl p-6 md:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-full bg-accent flex items-center justify-center">
            <TrendingUp className="h-5 w-5 text-accent-foreground" />
          </div>
          <h2 className="text-2xl font-semibold">The Impact of Inflation</h2>
        </div>
        
        <div className="prose prose-sm max-w-none text-muted-foreground">
          <p className="text-base leading-relaxed">
            Education inflation often outpaces standard consumer inflation. When planning for a child who is currently an infant, you are looking at costs nearly two decades in the future.
          </p>
          <p className="text-base leading-relaxed">
            If a 4-year undergraduate degree (including living expenses) costs roughly <strong>$20,000 per year</strong> today, an average education inflation rate of <strong>3%</strong> means that same year of schooling will cost over <strong>$34,000</strong> in 18 years. Over a four-year program, that pushes the total cost from $80,000 today to over <strong>$140,000</strong> by the time they graduate.
          </p>
        </div>
        
        <div className="mt-8 p-5 rounded-xl bg-primary/5 border border-primary/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div>
            <h3 className="font-semibold text-primary mb-1">Model Your Own Scenario</h3>
            <p className="text-sm text-muted-foreground">
              Use the savings planner to adjust current annual costs and inflation rates to match your child's expected education path.
            </p>
          </div>
          <Link href="/planner" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-10 px-6 py-2 shrink-0 gap-2">
            Open Planner <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

    </div>
  );
}
