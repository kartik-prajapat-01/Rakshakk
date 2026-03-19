'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Moon, Sun, Wifi, WifiOff, Shield, Menu } from 'lucide-react';

import { useMapStore } from '@/store/useMapStore';
import { supabase } from '@/lib/supabase';

export function TopBar() {
  const { isDarkMode, toggleDarkMode, isSidebarOpen, setSidebarOpen } = useMapStore();
  const [time, setTime] = useState('');
  const [isConnected, setIsConnected] = useState(false);

  // Live clock
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  // Check Supabase connection
  useEffect(() => {
    const channel = supabase.channel('connection-check').subscribe((status) => {
      setIsConnected(status === 'SUBSCRIBED');
    });
    return () => { supabase.removeChannel(channel); };
  }, []);

  return (
    <motion.header
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="topbar"
    >
      <div className="topbar-left">
        <button
          className="sidebar-toggle"
          onClick={() => setSidebarOpen(!isSidebarOpen)}
          aria-label="Toggle sidebar"
        >
          <Menu size={18} />
        </button>
        <div className="brand">
          <Shield size={20} className="brand-icon" />
          <div className="brand-text">
            <span className="brand-name">RAKSHAK</span>
            <span className="brand-subtitle">ICCC COMMAND CENTER</span>
          </div>
        </div>
      </div>

      <div className="topbar-center">
        <div className="status-badges">
          <span className="badge badge-live">
            <span className="pulse-dot" />
            LIVE
          </span>
          <span className="badge badge-city">📍 Indore, MP</span>
        </div>
      </div>

      <div className="topbar-right">
        <div className="time-display">
          <span className="time-label">IST</span>
          <span className="time-value">{time}</span>
        </div>

        <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
          {isConnected ? <Wifi size={14} /> : <WifiOff size={14} />}
          <span>{isConnected ? 'SYNC' : 'OFFLINE'}</span>
        </div>

        <motion.button
          className="theme-toggle"
          onClick={toggleDarkMode}
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <motion.div
            key={isDarkMode ? 'dark' : 'light'}
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
          </motion.div>
          <span>{isDarkMode ? 'LIGHT' : 'DARK'}</span>
        </motion.button>
      </div>
    </motion.header>
  );
}
