'use client';

import { useEffect, useState } from 'react';
import { TopBar } from '@/components/ui/TopBar';
import { Sidebar } from '@/components/ui/Sidebar';
import { XAIDrawer } from '@/components/ui/XAIDrawer';
import { MapContainer } from '@/components/map/MapContainer';
import { useMapStore } from '@/store/useMapStore';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';

export default function CommandCenter() {
  const { isDarkMode } = useMapStore();
  const [isLoading, setIsLoading] = useState(true);

  // Apply dark/light class to body for CSS variable switching
  useEffect(() => {
    const body = document.documentElement;
    if (isDarkMode) {
      body.classList.remove('light-mode');
    } else {
      body.classList.add('light-mode');
    }
  }, [isDarkMode]);

  // Simulate initial loading
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-content">
          <LoadingSpinner size={48} />
          <h2>Initializing Command Center...</h2>
          <p>Loading system components</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="dashboard">
        <TopBar />
        <div className="dashboard-body">
          <Sidebar />
          <MapContainer />
          <XAIDrawer />
        </div>
      </div>
    </ErrorBoundary>
  );
}
