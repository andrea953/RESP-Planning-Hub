import { type ReactNode, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { 
  Home, 
  Lightbulb, 
  Calculator, 
  GraduationCap, 
  Wallet,
  Menu,
  X
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface ShellProps {
  children: ReactNode;
}

const navItems = [
  { href: '/', label: 'Overview', icon: Home },
  { href: '/quick-facts', label: 'RESP Basics', icon: Lightbulb },
  { href: '/planner', label: 'Savings Planner', icon: Calculator },
  { href: '/tuition', label: 'Provincial Tuition', icon: GraduationCap },
  { href: '/withdrawals', label: 'Withdrawal Planner', icon: Wallet },
];

export function Shell({ children }: ShellProps) {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-card border-b z-20">
        <div className="flex items-center gap-2">
          <img src="/modern-cents-logo.png" alt="Modern Cents" className="h-8 object-contain" />
          <span className="font-semibold text-foreground">Planning Hub</span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X className="h-6 w-6 text-foreground" /> : <Menu className="h-6 w-6 text-foreground" />}
        </Button>
      </div>

      {/* Mobile Navigation Overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-[65px] bg-background z-10 p-4 flex flex-col gap-2 overflow-y-auto">
          {navItems.map((item) => {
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
      <aside className="hidden md:flex flex-col w-64 border-r bg-card h-[100dvh] sticky top-0">
        <div className="p-6">
          <div className="flex flex-col items-start gap-3">
            <img src="/modern-cents-logo.png" alt="Modern Cents Logo" className="h-10 object-contain" />
            <h1 className="font-semibold text-lg text-foreground mt-2">RESP Planning Hub</h1>
          </div>
        </div>

        <nav className="flex-1 px-4 flex flex-col gap-2">
          {navItems.map((item) => {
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
          <p className="text-xs text-muted-foreground leading-relaxed">
            Educational purposes only. Not personalized financial advice. Eligibility and limits vary.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-y-auto w-full max-w-[1200px] mx-auto p-4 md:p-8 lg:p-12">
        {children}
      </main>
    </div>
  );
}