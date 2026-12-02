import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { setAuthTokenGetter } from '@workspace/api-client-react';
import { useLocation } from 'wouter';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { auth, googleAuthProvider } from './firebase';

interface AuthState {
  isLoaded: boolean;
  isSignedIn: boolean;
  userId: string | null;
  user: User | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  isLoaded: false,
  isSignedIn: false,
  userId: null,
  user: null,
  signInWithGoogle: async () => {},
  signOutUser: async () => {},
});

// Register Bearer token provider so all API calls attach the fresh Firebase ID token in memory.
setAuthTokenGetter(async () => {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  return currentUser.getIdToken();
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setIsLoaded(true);
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleAuthProvider);
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        isLoaded,
        isSignedIn: Boolean(user),
        userId: user?.uid ?? null,
        user,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAppAuth() {
  const state = useContext(AuthContext);
  return {
    isLoaded: state.isLoaded,
    isSignedIn: state.isSignedIn,
    userId: state.userId,
    user: state.user,
    signInWithGoogle: state.signInWithGoogle,
    signOutUser: state.signOutUser,
  };
}

export function AppUserButton() {
  const { user, signOutUser } = useContext(AuthContext);
  const [, setLocation] = useLocation();
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  const initials = (user.displayName || user.email || 'A')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutUser();
      setLocation('/');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-2 min-w-0">
      {user.photoURL ? (
        <img
          src={user.photoURL}
          alt={user.displayName || 'Advisor'}
          referrerPolicy="no-referrer"
          className="h-8 w-8 rounded-full border object-cover shrink-0"
        />
      ) : (
        <span className="h-8 w-8 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center shrink-0">
          {initials}
        </span>
      )}
      <Button
        variant="ghost"
        size="icon"
        disabled={busy}
        onClick={handleSignOut}
        title="Sign out"
        aria-label="Sign out"
        className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
      >
        <LogOut className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function AppSignIn() {
  const { isSignedIn, signInWithGoogle } = useContext(AuthContext);
  const [, setLocation] = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isSignedIn) {
      setLocation('/clients');
    }
  }, [isSignedIn, setLocation]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInWithGoogle();
      setLocation('/clients');
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError(null);
      } else if (code === 'auth/popup-blocked') {
        setError('Please allow pop-ups in your browser to sign in with Google.');
      } else {
        setError('Could not complete Google sign-in. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-card rounded-2xl w-[440px] max-w-full border p-8 shadow-lg text-center space-y-6">
      <img
        src={`${import.meta.env.BASE_URL}modern-cents-logo.png`}
        alt="Modern Cents"
        className="h-10 mx-auto object-contain"
      />
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold text-foreground">Welcome back</h1>
        <p className="text-sm text-muted-foreground">
          Sign in with Google to open your private Modern Cents advisor workspace
        </p>
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        type="button"
        size="lg"
        className="w-full gap-3"
        disabled={busy}
        onClick={handleGoogleSignIn}
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M21.35 11.1H12v2.98h5.35c-.23 1.5-1.74 4.4-5.35 4.4-3.22 0-5.85-2.67-5.85-5.98S8.78 6.52 12 6.52c1.84 0 3.07.78 3.77 1.46l2.57-2.48C16.7 3.96 14.56 3 12 3 7.03 3 3 7.03 3 12s4.03 9 9 9c5.19 0 8.64-3.65 8.64-8.79 0-.59-.06-1.04-.29-1.11z"
          />
        </svg>
        {busy ? 'Signing in…' : 'Sign in with Google'}
      </Button>
    </div>
  );
}

export function AppSignUp() {
  return <AppSignIn />;
}
