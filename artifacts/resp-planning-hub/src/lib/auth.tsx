import { createContext, useContext, useState, type ReactNode } from 'react';
import { ClerkProvider, SignIn, SignUp, useAuth as useClerkAuth, UserButton } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { useLocation } from 'wouter';
import { LogOut, User } from 'lucide-react';
import { Button } from '@/components/ui/button';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const clerkPubKey = publishableKeyFromHost(
  typeof window !== 'undefined' ? window.location.hostname : '',
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

export const isClerkEnabled = Boolean(clerkPubKey);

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
    logoImageUrl: `${typeof window !== 'undefined' ? window.location.origin : ''}${basePath}/logo.svg`,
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

interface LocalAuthState {
  isLoaded: boolean;
  isSignedIn: boolean;
  userId: string | null;
  signInLocal: () => void;
  signOutLocal: () => void;
}

const LocalAuthContext = createContext<LocalAuthState>({
  isLoaded: true,
  isSignedIn: true,
  userId: 'local-advisor',
  signInLocal: () => {},
  signOutLocal: () => {},
});

function LocalAuthProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('local-advisor-signed-out') !== '1';
    } catch {
      return true;
    }
  });

  const signInLocal = () => {
    try {
      sessionStorage.removeItem('local-advisor-signed-out');
    } catch {
      // ignore storage errors
    }
    setSignedIn(true);
  };

  const signOutLocal = () => {
    try {
      sessionStorage.setItem('local-advisor-signed-out', '1');
    } catch {
      // ignore storage errors
    }
    setSignedIn(false);
  };

  return (
    <LocalAuthContext.Provider
      value={{
        isLoaded: true,
        isSignedIn: signedIn,
        userId: signedIn ? 'local-advisor' : null,
        signInLocal,
        signOutLocal,
      }}
    >
      {children}
    </LocalAuthContext.Provider>
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();

  if (!isClerkEnabled || !clerkPubKey) {
    return <LocalAuthProvider>{children}</LocalAuthProvider>;
  }

  return (
    <ClerkProvider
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
    >
      {children}
    </ClerkProvider>
  );
}

export function useAppAuth(): { isLoaded: boolean; isSignedIn: boolean; userId: string | null } {
  if (isClerkEnabled) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const auth = useClerkAuth();
    return {
      isLoaded: auth.isLoaded,
      isSignedIn: Boolean(auth.isSignedIn),
      userId: auth.userId ?? null,
    };
  }
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const local = useContext(LocalAuthContext);
  return {
    isLoaded: local.isLoaded,
    isSignedIn: local.isSignedIn,
    userId: local.userId,
  };
}

export function AppUserButton() {
  const local = useContext(LocalAuthContext);
  if (isClerkEnabled) {
    return <UserButton />;
  }
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={local.signOutLocal}
      title="Sign out of local advisor session"
      aria-label="Sign out of local advisor session"
      className="h-8 w-8 rounded-full bg-primary/10 text-primary hover:bg-primary/20"
    >
      <User className="h-4 w-4" />
    </Button>
  );
}

export function AppSignIn() {
  const [, setLocation] = useLocation();
  const local = useContext(LocalAuthContext);

  if (isClerkEnabled) {
    return <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />;
  }

  return (
    <div className="bg-card rounded-2xl w-[440px] max-w-full border p-8 shadow-lg text-center space-y-5">
      <img src={`${import.meta.env.BASE_URL}modern-cents-logo.png`} alt="Modern Cents" className="h-10 mx-auto object-contain" />
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-foreground">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Continue in local advisor preview mode</p>
      </div>
      <Button
        className="w-full"
        onClick={() => {
          local.signInLocal();
          setLocation('/clients');
        }}
      >
        Continue as Advisor
      </Button>
      {local.isSignedIn && (
        <Button
          variant="ghost"
          size="sm"
          className="w-full gap-2 text-muted-foreground"
          onClick={local.signOutLocal}
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      )}
    </div>
  );
}

export function AppSignUp() {
  if (isClerkEnabled) {
    return <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />;
  }
  return <AppSignIn />;
}
