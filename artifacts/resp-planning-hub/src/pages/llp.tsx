import { BookOpen, AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function Llp() {
  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground">Lifelong Learning Plan (LLP)</h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          An RRSP option for adult education. Understand how it differs from an RESP and when it makes sense for your financial plan.
        </p>
      </header>

      <Alert className="bg-primary/5 border-primary/20">
        <BookOpen className="h-5 w-5 text-primary" />
        <AlertTitle className="text-primary font-semibold">LLP is Not an RESP Feature</AlertTitle>
        <AlertDescription className="text-muted-foreground mt-1">
          The Lifelong Learning Plan is a provision within a Registered Retirement Savings Plan (RRSP), not an RESP. It is designed to help adults finance their own education or their spouse/common-law partner's education—not their children's.
        </AlertDescription>
      </Alert>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold">How the LLP Works</h2>
        <Card className="shadow-sm">
          <CardContent className="p-6 md:p-8 space-y-4 text-muted-foreground">
            <p>
              The LLP allows you to withdraw up to <strong>$10,000 in a calendar year</strong> from your RRSPs to finance full-time training or education for you or your spouse or common-law partner.
            </p>
            <p>
              The total maximum you can withdraw under the LLP is <strong>$20,000</strong>.
            </p>
            <div className="bg-secondary p-4 rounded-lg border border-secondary-border mt-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2 mb-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                The Catch: Repayment
              </h3>
              <p className="text-sm">
                Unlike an RESP withdrawal, LLP withdrawals are essentially an interest-free loan from your own retirement savings. You must repay these funds back into your RRSP over a period of up to 10 years. If you miss a repayment, the required amount is added to your taxable income for that year.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold">Comparing LLP and RESP</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* RESP Column */}
          <div className="border rounded-2xl overflow-hidden shadow-sm flex flex-col">
            <div className="bg-primary/10 p-4 border-b">
              <h3 className="font-bold text-lg text-primary text-center">RESP</h3>
              <p className="text-xs text-center text-muted-foreground mt-1">For your children's education</p>
            </div>
            <div className="p-6 space-y-4 flex-1 bg-card">
              <div className="flex gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                <div>
                  <h4 className="font-medium text-sm text-foreground">Government Matching</h4>
                  <p className="text-xs text-muted-foreground mt-1">20% CESG on contributions (up to limits).</p>
                </div>
              </div>
              <div className="flex gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                <div>
                  <h4 className="font-medium text-sm text-foreground">Tax Treatment</h4>
                  <p className="text-xs text-muted-foreground mt-1">Contributions are after-tax. Growth and grants are taxed in the student's hands upon withdrawal.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                <div>
                  <h4 className="font-medium text-sm text-foreground">Repayment</h4>
                  <p className="text-xs text-muted-foreground mt-1">No repayment required. Funds are meant to be spent on education.</p>
                </div>
              </div>
            </div>
          </div>

          {/* LLP Column */}
          <div className="border rounded-2xl overflow-hidden shadow-sm flex flex-col">
            <div className="bg-card border-b p-4">
              <h3 className="font-bold text-lg text-foreground text-center">LLP (via RRSP)</h3>
              <p className="text-xs text-center text-muted-foreground mt-1">For you or your spouse's education</p>
            </div>
            <div className="p-6 space-y-4 flex-1 bg-card">
              <div className="flex gap-3">
                <CheckCircle2 className="h-5 w-5 text-muted-foreground shrink-0" />
                <div>
                  <h4 className="font-medium text-sm text-foreground">No Grants</h4>
                  <p className="text-xs text-muted-foreground mt-1">No specific education grants match these funds.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <CheckCircle2 className="h-5 w-5 text-muted-foreground shrink-0" />
                <div>
                  <h4 className="font-medium text-sm text-foreground">Tax Treatment</h4>
                  <p className="text-xs text-muted-foreground mt-1">Contributions were tax-deductible initially. Withdrawals under LLP are tax-free if repaid on time.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <CheckCircle2 className="h-5 w-5 text-muted-foreground shrink-0" />
                <div>
                  <h4 className="font-medium text-sm text-foreground">Repayment</h4>
                  <p className="text-xs text-muted-foreground mt-1">Strict 10-year repayment schedule back into the RRSP to avoid tax penalties.</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      <section className="pt-4">
        <p className="text-sm text-muted-foreground text-center">
          Deciding whether to pause retirement contributions, withdraw via the LLP, or use other means to fund adult education is a complex decision. <br/>It is highly recommended to consult a financial planner.
        </p>
      </section>
    </div>
  );
}