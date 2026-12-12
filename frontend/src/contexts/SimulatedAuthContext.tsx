import { createContext, useContext, useState, type ReactNode } from 'react';
import type { UserRole } from '../components/layout/navigationItems';

export interface SimulatedSession {
  name: string;
  role: UserRole;
}

interface SimulatedAuthContextValue {
  session: SimulatedSession | null;
  isAuthenticated: boolean;
  login: (session: SimulatedSession) => void;
  logout: () => void;
}

const SESSION_STORAGE_KEY = 'warung_sembako_simulated_session';

const SimulatedAuthContext = createContext<SimulatedAuthContextValue | undefined>(undefined);

function readStoredSession(): SimulatedSession | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('name' in parsed) ||
      !('role' in parsed)
    ) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    const candidate = parsed as { name: unknown; role: unknown };
    if (
      typeof candidate.name !== 'string' ||
      candidate.name.trim().length === 0 ||
      (candidate.role !== 'OWNER' && candidate.role !== 'KEEPER')
    ) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    return {
      name: candidate.name.trim(),
      role: candidate.role,
    };
  } catch {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}

export function SimulatedAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SimulatedSession | null>(() => readStoredSession());

  const login = (nextSession: SimulatedSession) => {
    const normalized: SimulatedSession = {
      name: nextSession.name.trim(),
      role: nextSession.role,
    };
    setSession(normalized);
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(normalized));
    }
  };

  const logout = () => {
    setSession(null);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  };

  return (
    <SimulatedAuthContext.Provider
      value={{
        session,
        isAuthenticated: session !== null,
        login,
        logout,
      }}
    >
      {children}
    </SimulatedAuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSimulatedAuth(): SimulatedAuthContextValue {
  const context = useContext(SimulatedAuthContext);
  if (!context) {
    throw new Error('useSimulatedAuth must be used within a SimulatedAuthProvider');
  }
  return context;
}
