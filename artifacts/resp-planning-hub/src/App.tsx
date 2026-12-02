import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Link, Redirect, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Shell } from '@/components/layout/Shell';
import { AuthProvider, AppSignIn, AppSignUp, isClerkEnabled, useAppAuth } from '@/lib/auth';
import { ClientWorkspaceProvider } from '@/lib/client-workspace';
import NotFound from '@/pages/not-found';
import Dashboard from '@/pages/dashboard';
import QuickFacts from '@/pages/quick-facts';
import Planner from '@/pages/planner';
import Tuition from '@/pages/tuition';
import WithdrawalPlanner from '@/pages/withdrawal-planner';
import Clients from '@/pages/clients';
import SharedClient from '@/pages/shared-client';

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function SignInPage() {
  return <div className="min-h-[100dvh] flex items-center justify-center bg-background p-4">
    <AppSignIn />
  </div>;
}
function SignUpPage() {
  return <div className="min-h-[100dvh] flex items-center justify-center bg-background p-4">
    <AppSignUp />
  </div>;
}
function Protected({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAppAuth();
  if (!isLoaded) return <Shell><p>Loading workspace…</p></Shell>;
  if (!isSignedIn) return <Shell><div className="mx-auto max-w-lg rounded-2xl border bg-card p-8 text-center space-y-4">
    <h1 className="text-2xl font-bold">Advisor sign-in required</h1>
    <p className="text-muted-foreground">Sign in to open your private client files and saved planners.</p>
    <Link href="/sign-in"><Button>Sign in</Button></Link>
  </div></Shell>;
  return <Shell>{children}</Shell>;
}
function HomeRoute() {
  const { isLoaded, isSignedIn } = useAppAuth();
  if (isClerkEnabled && isLoaded && isSignedIn) return <Redirect to="/clients" />;
  return <Shell><Dashboard /></Shell>;
}
function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}
function Routes() {
  return <ClientWorkspaceProvider><RoutedErrorBoundary><Switch>
    <Route path="/" component={HomeRoute} />
    <Route path="/sign-in/*?" component={SignInPage} />
    <Route path="/sign-up/*?" component={SignUpPage} />
    <Route path="/share/:token" component={SharedClient} />
    <Route path="/quick-facts"><Shell><QuickFacts /></Shell></Route>
    <Route path="/tuition"><Shell><Tuition /></Shell></Route>
    <Route path="/clients"><Protected><Clients /></Protected></Route>
    <Route path="/planner"><Protected><Planner /></Protected></Route>
    <Route path="/withdrawals"><Protected><WithdrawalPlanner /></Protected></Route>
    <Route><Shell><NotFound /></Shell></Route>
  </Switch></RoutedErrorBoundary></ClientWorkspaceProvider>;
}
export default function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider>
    <WouterRouter base={basePath}><AuthProvider><Routes /></AuthProvider></WouterRouter>
    <Toaster />
  </TooltipProvider></QueryClientProvider>;
}