import { type ReactNode, useState } from 'react';
import { AppUserButton, useAppAuth } from '@/lib/auth';
import { Link, useLocation } from 'wouter';
import { 
  Home, 
  Users,
  Lightbulb, 
  Calculator, 
  GraduationCap, 
  Wallet,
  Printer,
  Menu,
  X
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useClientWorkspace } from '@/lib/client-workspace';

interface ShellProps {
  children: ReactNode;
}

const navItems = [
  { href: '/', label: 'Overview', icon: Home },
  { href: '/clients', label: 'Client Files', icon: Users },
  { href: '/quick-facts', label: 'RESP Basics', icon: Lightbulb },
  { href: '/tuition', label: 'Provincial Tuition', icon: GraduationCap },
  { href: '/planner', label: 'Savings Planner', icon: Calculator },
  { href: '/withdrawals', label: 'Withdrawal Planner', icon: Wallet },
];

export function Shell({ children }: ShellProps) {
  const { isSignedIn, user } = useAppAuth();
  const { client, hasUnsavedChanges } = useClientWorkspace();
  const [location] = useLocation();
  const visibleNav = navItems.filter(item => isSignedIn || item.href !== '/clients');
  const logo = `${import.meta.env.BASE_URL}modern-cents-logo.png`;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const printCurrentPage = () => window.print();
  const currentPageTitle = navItems.find((item) => item.href === location)?.label ?? 'RESP Planning Hub';

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-card border-b z-20 print:hidden">
        <div className="flex items-center gap-2">
          <img src={logo} alt="Modern Cents" className="h-8 object-contain" />
          <span className="font-semibold text-foreground">Planning Hub</span>
        </div>
        <div className="flex items-center gap-1">
          {isSignedIn && <AppUserButton />}
          <Button variant="ghost" size="icon" onClick={printCurrentPage} aria-label="Print or save this page as a PDF">
            <Printer className="h-5 w-5 text-foreground" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}>
            {mobileMenuOpen ? <X className="h-6 w-6 text-foreground" /> : <Menu className="h-6 w-6 text-foreground" />}
          </Button>
        </div>
      </div>

      {/* Mobile Navigation Overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-[65px] bg-background z-10 p-4 flex flex-col gap-2 overflow-y-auto print:hidden">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors cursor-pointer",
                    isActive 
                      ? "bg-primary/10 text-primary" 
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r bg-card h-[100dvh] sticky top-0 print:hidden">
        <div className="p-6">
          <div className="flex flex-col items-start gap-3">
            <img src={logo} alt="Modern Cents Logo" className="h-10 object-contain" />
            <h1 className="font-semibold text-lg text-foreground mt-2">RESP Planning Hub</h1>
          </div>
        </div>

        <nav className="flex-1 px-4 flex flex-col gap-2">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors cursor-pointer",
                    isActive 
                      ? "bg-primary/10 text-primary" 
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>
        
        <div className="p-6 mt-auto">
          {hasUnsavedChanges && <p role="status" className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            Unsaved plan edits are held in this tab. Return to each plan and save before signing out or closing the tab.
          </p>}
          {client && <p className="mb-4 rounded-lg bg-primary/10 p-3 text-sm font-medium text-primary break-words">Open file: {client.name}</p>}
          {isSignedIn ? (
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground truncate" title={user?.email || 'Advisor account'}>
                {user?.displayName || user?.email || 'Advisor account'}
              </span>
              <AppUserButton />
            </div>
          ) : (
            <Link href="/sign-in"><Button className="mb-4 w-full">Advisor sign in</Button></Link>
          )}
          <Button variant="outline" className="w-full mb-5 gap-2" onClick={printCurrentPage}>
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </Button>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Educational purposes only. Not personalized financial advice. Eligibility and limits vary.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="print-content flex-1 flex flex-col overflow-y-auto w-full max-w-[1200px] mx-auto p-4 md:p-8 lg:p-12">
        <header className="print-document-header hidden" aria-hidden="true">
          <div className="flex items-center gap-4">
            <img src={logo} alt="" className="print-brand-logo h-11 w-auto object-contain" />
            <div>
              <p className="text-lg font-bold text-foreground">RESP Planning Hub</p>
              <p className="text-sm text-muted-foreground">{currentPageTitle}</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Modern Cents · Educational planning document</p>
        </header>
        {children}
        <footer className="print-document-footer hidden" aria-hidden="true">
          <strong>Modern Cents · RESP Planning Hub</strong><br />
          Educational use only. Not personalized financial, tax, or legal advice. Confirm current rules before acting.
        </footer>
      </main>
    </div>
  );
}