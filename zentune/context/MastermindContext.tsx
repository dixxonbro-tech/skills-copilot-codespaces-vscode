'use client';

import React, { createContext, useContext, useState } from 'react';

export type UserRole = 'Mastermind' | 'Coordinator' | 'DJ';
export type PlanTier = 'Z.1' | 'Z.3';

export const MastermindContext = createContext<any>(undefined);

export function MastermindProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<UserRole>('Mastermind');
  const [tier, setTier] = useState<PlanTier>('Z.1'); // Default to capacity-based tier
  const [ztBalance, setZtBalance] = useState<number>(5); // Starts with 5 ZT
  
  const [activeEvent, setActiveEvent] = useState<string>('all');
  const [events, setEvents] = useState([
    { id: '1', name: 'Smith-Johnson Wedding', date: 'Oct 15, 2026' },
    { id: '2', name: 'TechNova Corporate Retreat', date: 'Nov 02, 2026' },
    { id: '3', name: 'Gala of the Stars', date: 'Dec 10, 2026' },
  ]);
  const [clients, setClients] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [venues, setVenues] = useState([]);
  const [branding, setBranding] = useState({
    companyName: 'Zyntune Agency',
    logoUrl: '',
    primaryColor: '#6366f1',
  });

  const value = {
    role,
    setRole,
    tier,
    setTier,
    ztBalance,
    setZtBalance,
    activeEvent,
    setActiveEvent,
    events,
    clients,
    vendors,
    venues,
    branding,
    updateBranding: (updates: any) => setBranding(prev => ({ ...prev, ...updates })),
    addNotification: (n: any) => console.log('Notification:', n),
    // Add more mock functions as needed by the components
  };

  return (
    <MastermindContext.Provider value={value}>
      {children}
    </MastermindContext.Provider>
  );
}

export function useMastermind() {
  const context = useContext(MastermindContext);
  if (!context) {
    // Return a mock if used outside provider for safety during migration
    return {
      role: 'Mastermind',
      setRole: () => {},
      tier: 'Z.1',
      setTier: () => {},
      ztBalance: 0,
      setZtBalance: () => {},
      activeEvent: 'all',
      setActiveEvent: () => {},
      events: [],
      clients: [],
      vendors: [],
      venues: [],
      branding: { companyName: 'Zyntune Agency' },
      addNotification: () => {},
    };
  }
  return context;
}
