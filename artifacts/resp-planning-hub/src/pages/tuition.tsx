import { GraduationCap, TrendingUp, AlertCircle, BookOpen } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function Tuition() {
  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground">Tuition Costs & Planning</h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          Understanding the real cost of post-secondary education and how inflation impacts your savings goals over time.
        </p>
      </header>

      <Alert className="bg-primary/5 border-primary/20">
        <AlertCircle className="h-5 w-5 text-primary" />
        <AlertTitle className="text-primary font-semibold">Educational Purposes Only</AlertTitle>
        <AlertDescription className="text-muted-foreground mt-1">
          Costs vary drastically by institution, province, and program. The figures discussed here are averages intended for educational planning, not definitive financial forecasts.
        </AlertDescription>
      </Alert>

      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-primary" />
          </div>
          <h2 className="text-2xl font-semibold">The Anatomy of Education Costs</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Tuition & Fees</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm space-y-4">
              <p>
                Tuition is often the largest single expense, but it is highly variable. Professional programs (like engineering, medicine, or dentistry) typically cost significantly more than general arts or science degrees.
              </p>
              <p>
                Additionally, mandatory student fees (health, dental, athletics, transit passes) can add hundreds or thousands of dollars to the base tuition bill each year.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Living Expenses</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm space-y-4">
              <p>
                If a student lives away from home, living expenses frequently exceed the cost of tuition itself. 
              </p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Residence or off-campus rent</li>
                <li>Meal plans or groceries</li>
                <li>Textbooks and supplies</li>
                <li>Travel and transportation</li>
              </ul>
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
        
        <div className="mt-8 p-4 rounded-xl bg-secondary border border-secondary-border">
          <h3 className="font-medium text-foreground mb-2">How to Use This Information</h3>
          <p className="text-sm text-muted-foreground">
            Head over to the <a href="/planner" className="text-primary hover:underline font-medium">Savings Planner</a>. You can adjust the "Current Annual Cost" and "Tuition Inflation" inputs to model different scenarios—whether your child studies locally while living at home, or moves across the country for a specialized program.
          </p>
        </div>
      </section>

    </div>
  );
}