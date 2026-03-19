'use client';

import { create } from 'zustand';
import type { Hotspot, AmbulanceResponse } from '@/lib/api';

export interface MapState {
  // Data
  hotspots: Hotspot[];
  selectedHotspot: Hotspot | null;
  ambulanceRoute: AmbulanceResponse | null;

  // Tracking
  selectingPointFor: 'origin' | 'dest' | null;
  dispatchForm: { current_lat: string; current_lng: string; dest_lat: string; dest_lng: string; ambulance_id: string };

  // UI
  isDarkMode: boolean;
  isXAIOpen: boolean;
  isSidebarOpen: boolean;

  // Actions
  setHotspots: (hotspots: Hotspot[]) => void;
  setSelectedHotspot: (hotspot: Hotspot | null) => void;
  setAmbulanceRoute: (route: AmbulanceResponse | null) => void;
  toggleDarkMode: () => void;
  setXAIOpen: (open: boolean) => void;
  setSidebarOpen: (open: boolean) => void;
  setSelectingPointFor: (type: 'origin' | 'dest' | null) => void;
  setDispatchForm: (form: { current_lat: string; current_lng: string; dest_lat: string; dest_lng: string; ambulance_id: string }) => void;
}

export const useMapStore = create<MapState>((set) => ({
  // Initial state — dark mode ON by default
  hotspots: [],
  selectedHotspot: null,
  ambulanceRoute: null,
  isDarkMode: true,
  isXAIOpen: false,
  isSidebarOpen: true,
  selectingPointFor: null,
  dispatchForm: {
    ambulance_id: 'AMB-104',
    current_lat: '22.7196',
    current_lng: '75.8577',
    dest_lat: '22.7533',
    dest_lng: '75.8937',
  },

  // Actions
  setHotspots: (hotspots) => set({ hotspots }),
  setSelectedHotspot: (selectedHotspot) => set({ selectedHotspot }),
  setAmbulanceRoute: (ambulanceRoute) => set({ ambulanceRoute }),
  toggleDarkMode: () => set((state) => ({ isDarkMode: !state.isDarkMode })),
  setXAIOpen: (isXAIOpen) => set({ isXAIOpen }),
  setSidebarOpen: (isSidebarOpen) => set({ isSidebarOpen }),
  setSelectingPointFor: (selectingPointFor) => set({ selectingPointFor }),
  setDispatchForm: (dispatchForm) => set({ dispatchForm }),
}));
