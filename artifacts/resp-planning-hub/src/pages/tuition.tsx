import { GraduationCap, TrendingUp, AlertCircle, BookOpen, MapPin, Globe, Landmark, ArrowRight, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Link } from 'wouter';

const provincialData = [
  { province: "Nova Scotia", min: 9500, max: 9800, label: "$9,500 - $9,800" },
  { province: "Saskatchewan", min: 9200, max: 9500, label: "$9,200 - $9,500" },
  { province: "Ontario", min: 8200, max: 8500, label: "$8,200 - $8,500" },
  { province: "Alberta", min: 7900, max: 8300, label: "$7,900 - $8,300" },
  { province: "New Brunswick", min: 7800, max: 8200, label: "$7,800 - $8,200" },
  { province: "Prince Edward Island", min: 7200, max: 7600, label: "$7,200 - $7,600" },
  { province: "British Columbia", min: 6800, max: 7200, label: "$6,800 - $7,200" },
  { province: "Manitoba", min: 5500, max: 5800, label: "$5,500 - $5,800" },
  { province: "Newfoundland & Labrador", min: 3500, max: 4200, label: "$3,500 - $4,200" },
  { province: "Quebec", min: 3100, max: 9000, label: "$3,100 (In) / $9,000+ (Out)" },
];

const SCALE_MAX = 10000;

export default function Tuition() {
  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-16 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground">Tuition Costs & Planning</h1>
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
            <div className="p-4 sm:p-6 space-y-1">
              {provincialData.map((d) => (
                <div key={d.province} className="flex flex-col sm:flex-row sm:items-center py-2.5 border-b last:border-0 border-border/40 gap-1.5 sm:gap-4 group">
                  <div className="w-full sm:w-1/3 flex justify-between sm:justify-end sm:text-right items-center">
                    <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{d.province}</span>
                    <span className="text-sm font-medium text-foreground sm:hidden">{d.label}</span>
                  </div>
                  <div className="w-full sm:w-2/3 flex items-center gap-4">
                    <div className="flex-1 relative h-3 bg-muted rounded-full overflow-hidden">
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
                    <span className="hidden sm:inline-block text-sm font-medium text-foreground w-40 whitespace-nowrap">
                      {d.label}
                    </span>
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
