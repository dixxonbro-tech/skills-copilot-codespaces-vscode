'use client';

import React, { createContext, useContext, useState } from 'react';

export const MastermindContext = createContext<any>(undefined);

export function MastermindProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState([]);
  const [clients, setClients] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [venues, setVenues] = useState([]);
  const [branding, setBranding] = useState({
    companyName: 'Zyntune Agency',
    logoUrl: '',
    primaryColor: '#6366f1',
  });

  const value = {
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
