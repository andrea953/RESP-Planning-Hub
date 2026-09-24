import { type ReactNode } from 'react';
import { ClerkProvider, SignIn, SignUp, useAuth } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Link, Redirect, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Shell } from '@/components/layout/Shell';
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
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

if (!clerkPubKey) throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY');

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || '/'
    : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
    socialButtonsPlacement: 'top' as const,
  },
  variables: {
    colorPrimary: '#8155e7',
    colorForeground: '#1b2337',
    colorMutedForeground: '#626d84',
    colorDanger: '#dc3545',
    colorBackground: '#ffffff',
    colorInput: '#ffffff',
    colorInputForeground: '#1b2337',
    colorNeutral: '#d8dae3',
    fontFamily: 'Inter, sans-serif',
    borderRadius: '0.625rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-white rounded-2xl w-[440px] max-w-full overflow-hidden border border-slate-200 shadow-lg',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'text-[#1b2337]',
    headerSubtitle: 'text-[#626d84]',
    socialButtonsBlockButtonText: 'text-[#1b2337]',
    formFieldLabel: 'text-[#1b2337]',
    footerActionLink: 'text-[#8155e7]',
    footerActionText: 'text-[#626d84]',
    dividerText: 'text-[#626d84]',
    identityPreviewEditButton: 'text-[#8155e7]',
    formFieldSuccessText: 'text-[#1b2337]',
    logoBox: 'mx-auto',
    logoImage: 'h-12',
    socialButtonsBlockButton: 'border border-slate-200 bg-white',
    formButtonPrimary: 'bg-[#8155e7] text-white',
    formFieldInput: 'bg-white text-[#1b2337] border-slate-200',
    footerAction: 'text-[#626d84]',
    dividerLine: 'bg-slate-200',
    alert: 'text-[#1b2337]',
    alertText: 'text-[#1b2337]',
    otpCodeFieldInput: 'bg-white text-[#1b2337]',
    formFieldRow: 'text-[#1b2337]',
    main: 'bg-white',
  },
};

function SignInPage() {
  return <div className="min-h-[100dvh] flex items-center justify-center bg-background p-4">
    <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
  </div>;
}
function SignUpPage() {
  return <div className="min-h-[100dvh] flex items-center justify-center bg-background p-4">
    <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
  </div>;
}
function Protected({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <Shell><p>Loading workspace…</p></Shell>;
  if (!isSignedIn) return <Shell><div className="mx-auto max-w-lg rounded-2xl border bg-card p-8 text-center space-y-4">
    <h1 className="text-2xl font-bold">Advisor sign-in required</h1>
    <p className="text-muted-foreground">Sign in to open your private client files and saved planners.</p>
    <Link href="/sign-in"><Button>Sign in with Google</Button></Link>
  </div></Shell>;
  return <Shell>{children}</Shell>;
}
function HomeRoute() {
  const { isLoaded, isSignedIn } = useAuth();
  if (isLoaded && isSignedIn) return <Redirect to="/clients" />;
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
function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  return <ClerkProvider
    publishableKey={clerkPubKey}
    proxyUrl={clerkProxyUrl}
    appearance={clerkAppearance}
    signInUrl={`${basePath}/sign-in`}
    signUpUrl={`${basePath}/sign-up`}
    localization={{
      signIn: { start: { title: 'Welcome back', subtitle: 'Sign in to your Modern Cents workspace' } },
      signUp: { start: { title: 'Create your advisor account', subtitle: 'Start saving private client plans' } },
    }}
    routerPush={(to) => setLocation(stripBase(to))}
    routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
  ><Routes /></ClerkProvider>;
}
export default function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider>
    <WouterRouter base={basePath}><ClerkProviderWithRoutes /></WouterRouter>
    <Toaster />
  </TooltipProvider></QueryClientProvider>;
}