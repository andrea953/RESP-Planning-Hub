import { Info, Users, Landmark, FileText, AlertCircle, CalendarClock, ArrowRightLeft, Wrench, UserRound, SlidersHorizontal, ExternalLink } from 'lucide-react';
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

      <nav aria-labelledby="resp-basics-contents" className="rounded-2xl border bg-card p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          <h2 id="resp-basics-contents" className="text-lg font-semibold text-foreground">On this page</h2>
        </div>
        <ol className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {[
            ['roles', 'Key roles in an RESP'],
            ['choosing-a-plan', 'Choosing an RESP plan'],
            ['contributions-and-cesg', 'Contributions and CESG grants'],
            ['withdrawals', 'Withdrawals: EAPs and contributions'],
            ['plans-change', 'If education plans change'],
            ['closing-options', 'Closing, transferring, or using funds outside education'],
            ['us-529-plans', 'Using a U.S. 529 plan at a Canadian school'],
          ].map(([id, label], index) => (
            <li key={id}>
              <a
                href={`#${id}`}
                data-testid={`link-contents-${id}`}
                className="group flex h-full items-start gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-primary/5 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="mt-0.5 font-semibold text-primary">{index + 1}.</span>
                <span className="group-hover:underline">{label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <section id="roles" className="space-y-6 scroll-mt-6">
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

      <section id="choosing-a-plan" className="space-y-6 scroll-mt-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold flex items-center gap-2">
              <SlidersHorizontal className="h-6 w-6 text-primary" />
              Choosing an RESP plan
            </h2>
            <p className="text-muted-foreground mt-2 max-w-2xl">
              Two separate choices shape an RESP: who the plan can support, and how the plan is managed. The names and features offered can vary by provider.
            </p>
          </div>
          <a
            href="https://www.canada.ca/en/services/benefits/education/education-savings.html"
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-primary hover:underline whitespace-nowrap"
          >
            Government of Canada RESP guidance
          </a>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Beneficiary structure</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <UserRound className="h-4 w-4 text-primary" />
                  Individual RESP
                </CardTitle>
                <CardDescription>One beneficiary at a time</CardDescription>
              </CardHeader>
              <CardContent className="text-muted-foreground text-sm leading-relaxed space-y-2">
                <p>
                  An individual plan is opened for one beneficiary. The beneficiary does not generally need to be related to the subscriber and may be a child or an adult saving for their own education.
                </p>
                <p>
                  It can be a straightforward fit when saving for one person or when the intended beneficiary is not related by blood or adoption.
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  Family RESP
                </CardTitle>
                <CardDescription>More than one beneficiary</CardDescription>
              </CardHeader>
              <CardContent className="text-muted-foreground text-sm leading-relaxed space-y-2">
                <p>
                  A family plan can name multiple beneficiaries, which may provide flexibility when siblings have different education paths or timelines.
                </p>
                <p>
                  Family-relationship and age rules apply. Some benefits, including the CLB and Additional CESG, have specific sibling requirements before earnings can be shared within the plan.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Management and contract structure</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="shadow-sm border-primary/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Self-directed RESP</CardTitle>
                <CardDescription>You choose and manage the investments</CardDescription>
              </CardHeader>
              <CardContent className="text-muted-foreground text-sm leading-relaxed space-y-2">
                <p>
                  A self-directed account can be structured as an individual or family RESP. The subscriber selects eligible investments and is responsible for the portfolio, contribution schedule, fees, and risk level.
                </p>
                <p>
                  It offers flexibility, but it also requires investment decisions and ongoing oversight. Confirm which grants and provincial incentives the provider supports.
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Managed RESP</CardTitle>
                <CardDescription>A professional manages the investments</CardDescription>
              </CardHeader>
              <CardContent className="text-muted-foreground text-sm leading-relaxed space-y-2">
                <p>
                  A managed RESP can be structured as an individual or family plan. A financial institution, portfolio manager, or digital investment service selects and maintains the investments based on the provider’s mandate and risk approach.
                </p>
                <p>
                  This can reduce the subscriber’s day-to-day investment decisions. Compare advisory and fund fees, investment flexibility, risk changes as school approaches, supported grants, and access to planning support.
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Group or scholarship plan</CardTitle>
                <CardDescription>A pooled plan with a defined contract</CardDescription>
              </CardHeader>
              <CardContent className="text-muted-foreground text-sm leading-relaxed space-y-2">
                <p>
                  Group plans pool many individual RESPs, often for beneficiaries of a similar age. The provider manages the investments and the contract may set a contribution schedule and rules for receiving payments.
                </p>
                <p>
                  Review enrolment, sales, scholarship, and early-termination fees carefully, along with what happens if contributions stop or the beneficiary’s education plans change.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        <Alert className="bg-primary/5 border-primary/20">
          <Info className="h-5 w-5 text-primary" />
          <AlertTitle className="text-primary font-semibold">Questions to ask the promoter</AlertTitle>
          <AlertDescription className="text-muted-foreground mt-1">
            Ask about supported grants, investment choices, total fees, contribution flexibility, beneficiary changes, early termination, withdrawal rules, and what happens to earnings if the beneficiary does not pursue eligible education.
          </AlertDescription>
        </Alert>
      </section>

      <section id="contributions-and-cesg" className="space-y-6 scroll-mt-6">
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
            
            <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-950 mt-4">
              <AlertCircle className="h-5 w-5 text-red-700" />
              <AlertTitle className="font-semibold text-red-950">Important Age Rules</AlertTitle>
              <AlertDescription className="mt-1 text-red-900">
                CESG is generally only available until the end of the year the beneficiary turns 17. Furthermore, specific contribution minimums must be met before the end of the year they turn 15 to remain eligible for grants at ages 16 and 17.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </section>

      <section id="withdrawals" className="space-y-6 scroll-mt-6">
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

      <section id="plans-change" className="space-y-6 scroll-mt-6">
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

        <div id="closing-options" className="space-y-4 scroll-mt-6">
          <h3 className="text-xl font-semibold text-foreground pt-4">Closing, transferring, or using funds outside education</h3>
          <p className="text-muted-foreground">
            If the beneficiary does not pursue post-secondary education, review options before closing the plan.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">1. Keep the RESP open</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                An RESP can generally stay open for up to 35 years after opening (with different rules for specified plans). The beneficiary may decide to go to school later.
              </CardContent>
            </Card>
            
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">2. Change the beneficiary or transfer</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                You may be able to change the beneficiary or transfer funds to another RESP, subject to beneficiary relationship rules, family-plan requirements, and incentive conditions.
              </CardContent>
            </Card>
          </div>

          <div className="mt-6 space-y-4 border border-border rounded-xl p-5 bg-card">
            <h4 className="font-semibold text-foreground">If you close the plan</h4>
            <ul className="space-y-4 text-sm text-muted-foreground">
              <li className="flex gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                <div>
                  <strong className="text-foreground">Subscriber contributions</strong> are generally returned without income tax. However, non-educational refunds can require CESG and other incentive repayment.
                </div>
              </li>
              <li className="flex gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                <div>
                  <strong className="text-foreground">Unused government grants</strong> (CESG, CLB, and applicable provincial incentives) are generally returned to the relevant government or program under their rules.
                </div>
              </li>
              <li className="flex gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                <div>
                  <strong className="text-foreground">Accumulated investment income</strong> may be paid as an Accumulated Income Payment (AIP) only when plan terms and statutory conditions are met.
                  <p className="mt-1 opacity-90">Common conditions: the recipient is a subscriber resident in Canada and it is a one-recipient payment, plus an applicable pathway such as the plan having existed at least 10 years with each living current/former beneficiary at least 21 and not EAP-eligible, the plan's required termination year, or other permitted circumstances.</p>
                </div>
              </li>
            </ul>

            <div className="bg-muted/50 p-4 rounded-lg mt-4 text-sm text-muted-foreground space-y-3">
              <p>
                <strong>AIP Taxation:</strong> An AIP is generally included in the recipient's income and normally faces an additional 20% tax (12% for Quebec residents) unless an available exception or rollover applies.
              </p>
              <p>
                <strong>RRSP Transfer:</strong> Up to $50,000 of eligible AIP earnings may be transferable directly to the subscriber's or spouse/common-law partner's RRSP, provided there is sufficient RRSP room and required conditions and forms (such as Form T1171) are met.
              </p>
              <p>
                <strong>RDSP Rollover:</strong> In limited disability-related circumstances, RESP investment earnings may be rolled to an RDSP with a common beneficiary. Grants and incentives are generally repaid. The rollover does not attract CDSG and becomes part of the taxable portion of future RDSP withdrawals.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 mt-4 text-sm font-medium">
            <a href="https://www.canada.ca/en/services/benefits/education/education-savings/managing-plan.html" target="_blank" rel="noreferrer" className="text-primary hover:underline inline-flex items-center">Managing plan (Canada.ca) <ExternalLink className="ml-1 h-3.5 w-3.5"/></a>
            <a href="https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/registered-education-savings-plans-resps/payments-resp.html" target="_blank" rel="noreferrer" className="text-primary hover:underline inline-flex items-center">RESP Payments (Canada.ca) <ExternalLink className="ml-1 h-3.5 w-3.5"/></a>
          </div>

          <Alert className="bg-primary/5 border-primary/20 mt-6">
            <AlertCircle className="h-5 w-5 text-primary" />
            <AlertTitle className="text-primary font-semibold">Professional review recommended</AlertTitle>
            <AlertDescription className="text-muted-foreground mt-1">
              These are not one-size-fits-all decisions. Ask your RESP provider or a qualified tax and financial professional to review the account before withdrawing, transferring, or closing it.
            </AlertDescription>
          </Alert>
        </div>
      </section>

      <section id="us-529-plans" className="space-y-6 mt-12 border-t pt-10 scroll-mt-6">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-indigo-100 dark:bg-indigo-900/30 p-2.5 mt-0.5 border border-indigo-200 dark:border-indigo-800">
            <Landmark className="h-5 w-5 text-indigo-700 dark:text-indigo-400" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-foreground">Using a U.S. 529 plan at a Canadian school</h2>
            <p className="text-muted-foreground mt-1 max-w-2xl">
              For U.S.-connected families, a 529 plan can sometimes be used for education in Canada, but strict cross-border rules apply.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="shadow-sm border-indigo-100 dark:border-indigo-900/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Eligible Institutions</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              A 529 distribution may qualify under U.S. federal rules when the specific Canadian institution or campus is an eligible educational institution—generally one eligible to participate in a U.S. Department of Education student-aid program. 
              <strong className="block mt-2 text-foreground">Families must verify the current school and campus federal school code before withdrawing.</strong>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-indigo-100 dark:border-indigo-900/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Qualified Expenses</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              Common federally qualified higher-education expenses can include required tuition, fees, books, supplies, and equipment. 
              <p>Computer, internet, and room-and-board treatment depends on applicable IRS conditions such as enrollment status and cost limits. Not every expense qualifies.</p>
            </CardContent>
          </Card>
        </div>

        <div className="bg-card border rounded-xl p-5 shadow-sm space-y-3 text-sm text-muted-foreground">
          <p>
            <strong className="text-foreground">Record keeping:</strong> You must match withdrawals to qualified expenses in the applicable tax year, retain all receipts, and account for exchange rates and other education assistance or tax benefits. Note that state tax rules may differ from U.S. federal treatment.
          </p>
          <p>
            <strong className="text-foreground">Canadian tax implications:</strong> Canadian tax and reporting treatment may not mirror U.S. tax-free treatment, especially for Canadian residents, dual residents, contributors, or beneficiaries. Obtain cross-border tax advice before contributing or withdrawing.
          </p>
        </div>

        <Alert className="bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-900">
          <AlertCircle className="h-5 w-5 text-amber-700 dark:text-amber-500" />
          <AlertTitle className="text-amber-900 dark:text-amber-400 font-semibold">Seek Cross-Border Tax Advice</AlertTitle>
          <AlertDescription className="text-amber-800 dark:text-amber-500/90 mt-1">
            Always obtain specialized cross-border tax advice before contributing to or withdrawing from a 529 plan if you have ties to Canada.
          </AlertDescription>
        </Alert>

        <div className="flex flex-wrap gap-4 mt-4 text-sm font-medium">
          <a href="https://www.irs.gov/newsroom/529-plans-questions-and-answers" target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center">IRS 529 Q&A <ExternalLink className="ml-1 h-3.5 w-3.5"/></a>
          <a href="https://www.irs.gov/publications/p970" target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center">IRS Publication 970 <ExternalLink className="ml-1 h-3.5 w-3.5"/></a>
          <a href="https://studentaid.gov/help-center/answers/article/how-can-i-find-federal-school-code" target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center">U.S. Federal School Code search <ExternalLink className="ml-1 h-3.5 w-3.5"/></a>
        </div>
      </section>

    </div>
  );
}