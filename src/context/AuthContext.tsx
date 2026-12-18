'use client';

import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';

export interface User {
  id: string;
  staffId: string;
  name: string;
  role: string;
  department?: string;
  shift?: 'DAY' | 'NIGHT' | null;
}

interface AuthContextType {
  user: User | null;
  users: User[];
  login: (userId: string) => void;
  loginWithUser: (user: User) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let active = true;

    async function initAuth() {
      let fetchedUsers: User[] = [];
      try {
        const res = await fetch('/api/users');
        if (res.ok) {
          const data = await res.json();
          fetchedUsers = data.users || [];
          if (active) setUsers(fetchedUsers);
        }
      } catch (err) {
        console.error('Failed to load users:', err);
      }

      const saved = localStorage.getItem('handover-user');
      if (saved && active) {
        try {
          const parsed = JSON.parse(saved) as User;
          const matched = fetchedUsers.find(u => u.id === parsed.id || (parsed.staffId && u.staffId === parsed.staffId));
          if (matched) {
            setUser(matched);
            localStorage.setItem('handover-user', JSON.stringify(matched));
          } else {
            localStorage.removeItem('handover-user');
          }
        } catch {
          localStorage.removeItem('handover-user');
        }
      }

      if (active) setIsLoading(false);
    }

    initAuth();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoading && !user && pathname !== '/') {
      router.replace('/');
    }
  }, [isLoading, user, pathname, router]);

  const loginWithUser = (found: User) => {
    setUser(found);
    localStorage.setItem('handover-user', JSON.stringify(found));
  };

  const login = (userId: string) => {
    const found = users.find(u => u.id === userId);
    if (found) {
      loginWithUser(found);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('handover-user');
    router.push('/');
  };

  return (
    <AuthContext.Provider value={{ user, users, login, loginWithUser, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
