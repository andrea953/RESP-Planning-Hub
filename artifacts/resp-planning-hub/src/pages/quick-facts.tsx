import { Info, Users, Landmark, FileText, AlertCircle, CalendarClock, ArrowRightLeft, Wrench } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function QuickFacts() {
  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground">RESP Quick Facts</h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          Everything you need to know about Registered Education Savings Plans, government grants, and the roles involved.
        </p>
      </header>

      <Alert className="bg-primary/5 border-primary/20">
        <Info className="h-5 w-5 text-primary" />
        <AlertTitle className="text-primary font-semibold">Educational Purposes Only</AlertTitle>
        <AlertDescription className="text-muted-foreground mt-1">
          The information below is for educational purposes and is not personalized financial advice. Eligibility, limits, provincial incentives, tax treatment, and withdrawal rules vary based on your specific situation.
        </AlertDescription>
      </Alert>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" />
          Key Roles in an RESP
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">The Subscriber</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm">
              The person who opens the RESP and makes the contributions. Usually a parent, grandparent, or other family member.
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">The Beneficiary</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm">
              The future student who will receive the funds to help pay for their post-secondary education.
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">The Promoter</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm">
              The financial institution or organization where the RESP account is held and administered.
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <Landmark className="h-6 w-6 text-primary" />
          Contributions & CESG Grants
        </h2>
        <Card className="shadow-sm">
          <CardContent className="p-6 md:p-8 space-y-6">
            <div className="space-y-2">
              <h3 className="font-semibold text-xl text-foreground">Lifetime Contribution Limit</h3>
              <p className="text-muted-foreground">
                There is a <span className="font-medium text-foreground">$50,000</span> lifetime contribution limit per beneficiary. Note that there is <strong>no annual contribution limit</strong> for an RESP, meaning you can contribute as much as you want in a single year, up to the lifetime maximum.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-xl text-foreground">Canada Education Savings Grant (CESG)</h3>
              <p className="text-muted-foreground">
                The federal government matches <strong>20%</strong> of your contributions, up to an annual maximum of <strong>$500</strong> (which requires a $2,500 contribution). 
              </p>
              <ul className="list-disc list-inside text-muted-foreground mt-2 ml-4 space-y-1">
                <li>Lifetime CESG limit is <strong>$7,200</strong> per beneficiary.</li>
                <li>Unused CESG room can be carried forward, allowing you to catch up on missed grants (up to $1,000 in grants per year, requiring a $5,000 contribution).</li>
                <li>Lower-income families may qualify for an enhanced CESG rate.</li>
              </ul>
            </div>
            
            <Alert variant="destructive" className="bg-destructive/5 border-destructive/20 text-destructive-foreground mt-4">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <AlertTitle className="font-semibold">Important Age Rules</AlertTitle>
              <AlertDescription className="mt-1">
                CESG is generally only available until the end of the year the beneficiary turns 17. Furthermore, specific contribution minimums must be met before the end of the year they turn 15 to remain eligible for grants at ages 16 and 17.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <FileText className="h-6 w-6 text-primary" />
          Withdrawals (EAPs vs ROCs)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-card border rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-lg mb-2">Refund of Contributions (ROC)</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              When the beneficiary enrolls in a qualifying program, the subscriber can withdraw their original contributions tax-free. Since these were made with after-tax dollars, they do not trigger any additional tax upon withdrawal.
            </p>
          </div>
          <div className="bg-card border rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-lg mb-2">Educational Assistance Payments (EAP)</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              EAPs consist of the government grants (CESG, CLB) and the investment growth earned in the account. When withdrawn for education, these are taxed in the hands of the student, who typically has a much lower tax rate.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2.5 mt-0.5">
            <CalendarClock className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold">If education plans change</h2>
            <p className="text-muted-foreground mt-1 max-w-2xl">
              An RESP does not automatically become unusable if a beneficiary takes a different path. Depending on the plan and the family’s situation, there may be time and options to consider before closing it.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-primary" />
                Keep the plan open
              </CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm leading-relaxed">
              A beneficiary may take time before deciding whether post-secondary education is right for them. Some plans can remain open for decades, subject to the plan’s terms and current rules.
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <ArrowRightLeft className="h-4 w-4 text-primary" />
                Consider another beneficiary
              </CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm leading-relaxed">
              A sibling or another eligible family member may be able to use the RESP for education. The requirements for changing beneficiaries depend on the plan and family relationship, so confirm them before making a change.
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <Wrench className="h-4 w-4 text-primary" />
                Apprenticeships count
              </CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm leading-relaxed">
              Qualifying trade, business, and apprenticeship programs may be eligible uses for RESP funds. Program length, hours, and enrolment requirements can apply, including for part-time study.
            </CardContent>
          </Card>
        </div>

        <Card className="border-amber-200 bg-amber-50/60 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Closing or using funds outside education</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm leading-relaxed space-y-3">
            <p>
              If an RESP is closed, original contributions are generally returned without tax, while grants such as the CESG and CLB are returned to the government. Investment income may be taxable and can carry an additional tax charge, subject to the rules and exceptions that apply.
            </p>
            <p>
              A non-educational withdrawal of contributions can also trigger grant repayment. In some situations, investment income may be eligible for a transfer to an RRSP or an RDSP, but strict conditions apply, including plan age, beneficiary age, residency, available contribution room, and plan eligibility.
            </p>
            <p className="font-medium text-foreground">
              These are not one-size-fits-all decisions. Ask your RESP provider or a qualified tax and financial professional to review the account before withdrawing, transferring, or closing it.
            </p>
          </CardContent>
        </Card>
      </section>

    </div>
  );
}