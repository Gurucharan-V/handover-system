'use client';

import { createContext, useContext, useState, ReactNode, useEffect } from 'react';

interface ClockContextType {
  timeOffset: number; // milliseconds
  simulatedNow: Date;
  addMinutes: (minutes: number) => void;
  addHours: (hours: number) => void;
  reset: () => void;
}

const ClockContext = createContext<ClockContextType | undefined>(undefined);

export function ClockProvider({ children }: { children: ReactNode }) {
  const [timeOffset, setTimeOffset] = useState(0);
  const [, forceUpdate] = useState(0);

  // Update simulated time every second for live clocks
  useEffect(() => {
    const interval = setInterval(() => forceUpdate(n => n + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const simulatedNow = new Date(Date.now() + timeOffset);

  const addMinutes = (minutes: number) => {
    setTimeOffset(prev => prev + minutes * 60 * 1000);
  };

  const addHours = (hours: number) => {
    setTimeOffset(prev => prev + hours * 60 * 60 * 1000);
  };

  const reset = () => {
    setTimeOffset(0);
  };

  return (
    <ClockContext.Provider value={{ timeOffset, simulatedNow, addMinutes, addHours, reset }}>
      {children}
    </ClockContext.Provider>
  );
}

export function useClock() {
  const context = useContext(ClockContext);
  if (!context) {
    throw new Error('useClock must be used within a ClockProvider');
  }
  return context;
}