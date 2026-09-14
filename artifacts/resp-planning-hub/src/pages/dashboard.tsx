import { Link } from 'wouter';
import { ArrowRight, Calculator, GraduationCap, Lightbulb, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="space-y-4">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
          Welcome to your <span className="text-primary">RESP Planning Hub</span>.
        </h1>
        <p className="text-xl text-muted-foreground leading-relaxed max-w-2xl">
          Turn your child's distant education goals into an understandable, actionable plan. We've built this space to give you clarity and confidence in saving for the future.
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card rounded-2xl p-8 border shadow-sm hover-elevate transition-all flex flex-col items-start gap-4">
          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <Calculator className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-semibold">Interactive Savings Planner</h2>
          <p className="text-muted-foreground leading-relaxed flex-1">
            Model different contribution scenarios, see how government grants accelerate your growth, and project your total education funding gap.
          </p>
          <Link href="/planner">
            <Button className="mt-4 rounded-full px-6" size="lg">
              Start Planning <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="bg-card rounded-2xl p-8 border shadow-sm hover-elevate transition-all flex flex-col items-start gap-4">
          <div className="h-12 w-12 rounded-xl bg-accent text-accent-foreground flex items-center justify-center">
            <Lightbulb className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-semibold">Master the Basics</h2>
          <p className="text-muted-foreground leading-relaxed flex-1">
            Understand how Registered Education Savings Plans work, learn the rules around CESG matching, and clarify the roles involved in an RESP.
          </p>
          <Link href="/quick-facts">
            <Button variant="outline" className="mt-4 rounded-full px-6" size="lg">
              Read Quick Facts <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-secondary p-6 rounded-2xl border border-secondary-border">
          <GraduationCap className="h-8 w-8 text-primary mb-4" />
          <h3 className="font-medium text-lg mb-2">Provincial Tuition Comparison</h3>
          <p className="text-sm text-muted-foreground mb-4">
            See how inflation impacts the cost of higher education by the time your child enrolls. This compares average domestic tuition across every supplied Canadian province.
          </p>
          <Link href="/tuition" className="text-sm font-medium text-primary hover:underline flex items-center">
            View provincial chart <ArrowRight className="ml-1 h-3 w-3" />
          </Link>
        </div>

        <div className="bg-secondary p-6 rounded-2xl border border-secondary-border">
          <Wallet className="h-8 w-8 text-primary mb-4" />
          <h3 className="font-medium text-lg mb-2">Withdrawal Planner</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Plan your RESP withdrawals to minimize taxes and fully fund education.
          </p>
          <Link href="/withdrawals" className="text-sm font-medium text-primary hover:underline flex items-center">
            Plan withdrawals <ArrowRight className="ml-1 h-3 w-3" />
          </Link>
        </div>
        
        <div className="bg-muted p-6 rounded-2xl border border-muted-border flex flex-col justify-center">
          <h3 className="font-medium text-lg mb-2 text-foreground">Need Personalized Advice?</h3>
          <p className="text-sm text-muted-foreground mb-4">
            This tool provides educational projections. For a holistic financial plan tailored to your family's unique situation, consult your Modern Cents advisor.
          </p>
          <a
            href="https://www.moderncents.ca/contact/"
            target="_blank"
            rel="noreferrer"
            className="block w-full"
          >
            <Button variant="secondary" className="w-full rounded-full">
              Contact Planner
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}