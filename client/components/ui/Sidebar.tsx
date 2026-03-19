'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation } from '@tanstack/react-query';
import { AlertTriangle, Activity, Truck, ChevronDown, ChevronUp, Zap, MapPin, Target, Search } from 'lucide-react';
import toast from 'react-hot-toast';

import { fetchHotspots, trackAmbulance, postTelemetry } from '@/lib/api';
import { useMapStore } from '@/store/useMapStore';

function MetricCard({
  icon,
  value,
  label,
  variant = 'default',
}: {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  variant?: 'red' | 'green' | 'orange' | 'default';
}) {
  const variantClass = `metric-card metric-card--${variant}`;
  return (
    <div className={variantClass}>
      <div className="metric-icon">{icon}</div>
      <div className="metric-body">
        <div className="metric-value">{value}</div>
        <div className="metric-label">{label}</div>
      </div>
    </div>
  );
}

export function Sidebar() {
  const { isSidebarOpen, hotspots, ambulanceRoute, setAmbulanceRoute, dispatchForm, setDispatchForm, selectingPointFor, setSelectingPointFor } = useMapStore();
  const [dispatchOpen, setDispatchOpen] = useState(true);
  const [originAddress, setOriginAddress] = useState('');
  const [destAddress, setDestAddress] = useState('');
  const [isGeocoding, setIsGeocoding] = useState<string | null>(null);
  const [telemetryForm, setTelemetryForm] = useState({ latitude: '', longitude: '', category: 'user_ping' });

  const handleGeocode = async (type: 'origin' | 'dest', query: string) => {
    if (!query) return;
    setIsGeocoding(type);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Indore')}`);
      const data = await res.json();
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        if (type === 'origin') {
          setDispatchForm({ ...dispatchForm, current_lat: parseFloat(lat).toFixed(5), current_lng: parseFloat(lon).toFixed(5) });
          toast.success('Origin coordinates found!');
        } else {
          setDispatchForm({ ...dispatchForm, dest_lat: parseFloat(lat).toFixed(5), dest_lng: parseFloat(lon).toFixed(5) });
          toast.success('Destination coordinates found!');
        }
      } else {
        toast.error('Address not found in Indore region.');
      }
    } catch (err) {
      toast.error('Failed to geocode address.');
    } finally {
      setIsGeocoding(null);
    }
  };

  const { data: hotspotsData } = useQuery({
    queryKey: ['hotspots'],
    queryFn: fetchHotspots,
    refetchInterval: 30000,
  });

  const activeCount = hotspotsData?.length ?? hotspots.length ?? 0;
  const highRisk = hotspotsData?.filter((h) => (h.avg_severity ?? 0) >= 7).length ?? 0;

  const dispatchMutation = useMutation({
    mutationFn: trackAmbulance,
    onSuccess: (data) => {
      setAmbulanceRoute(data);
      toast.success(`🚑 ${data.ambulance_id} dispatched — ETA: ${data.adjusted_eta_minutes} min`, {
        style: { background: '#0a1f0a', color: '#00ff88', border: '1px solid #00ff8840', fontFamily: 'monospace' },
      });
    },
    onError: (err: Error) => {
      toast.error(`Dispatch failed: ${err.message}`, {
        style: { background: '#1a0a0a', color: '#ff4444', border: '1px solid #ff444440', fontFamily: 'monospace' },
      });
    },
  });

  const telemetryMutation = useMutation({
    mutationFn: postTelemetry,
    onSuccess: () => {
      toast.success('📡 Telemetry data sent successfully', {
        style: { background: '#0a1f0a', color: '#00ff88', border: '1px solid #00ff8840', fontFamily: 'monospace' },
      });
      setTelemetryForm({ latitude: '', longitude: '', category: 'user_ping' });
    },
    onError: (err: Error) => {
      toast.error(`Telemetry failed: ${err.message}`, {
        style: { background: '#1a0a0a', color: '#ff4444', border: '1px solid #ff444440', fontFamily: 'monospace' },
      });
    },
  });

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    dispatchMutation.mutate({
      ambulance_id: dispatchForm.ambulance_id,
      current_lat: parseFloat(dispatchForm.current_lat),
      current_lng: parseFloat(dispatchForm.current_lng),
      dest_lat: parseFloat(dispatchForm.dest_lat),
      dest_lng: parseFloat(dispatchForm.dest_lng),
    });
  };

  const handleTelemetry = (e: React.FormEvent) => {
    e.preventDefault();
    telemetryMutation.mutate({
      latitude: parseFloat(telemetryForm.latitude),
      longitude: parseFloat(telemetryForm.longitude),
      category: telemetryForm.category,
    });
  };

  return (
    <AnimatePresence>
      {isSidebarOpen && (
        <motion.aside
          initial={{ x: -300, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -300, opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="sidebar"
        >
          <div className="sidebar-section">
            <h2 className="sidebar-section-title">
              <Activity size={14} />
              SITUATIONAL AWARENESS
            </h2>
            <div className="metrics-grid">
              <MetricCard
                icon={<AlertTriangle size={18} />}
                value={activeCount}
                label="ACTIVE ZONES"
                variant="red"
              />
              <MetricCard
                icon={<Zap size={18} />}
                value={highRisk}
                label="HIGH RISK"
                variant="orange"
              />
              <MetricCard
                icon={<MapPin size={18} />}
                value={activeCount > 0 ? 'RED' : 'GREEN'}
                label="THREAT LEVEL"
                variant={activeCount > 0 ? 'red' : 'green'}
              />
              <MetricCard
                icon={<Truck size={18} />}
                value={ambulanceRoute ? 1 : 0}
                label="UNITS ACTIVE"
                variant="green"
              />
            </div>
          </div>

          {/* Corridor Status */}
          {ambulanceRoute && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="sidebar-section corridor-status"
            >
              <h2 className="sidebar-section-title">
                <Truck size={14} />
                CORRIDOR STATUS
              </h2>
              <div className={`corridor-badge ${ambulanceRoute.is_route_clear ? 'clear' : 'blocked'}`}>
                {ambulanceRoute.is_route_clear ? '🟢 ROUTE CLEAR' : '🟠 REROUTING'}
              </div>
              <p className="corridor-detail">{ambulanceRoute.clearance_status}</p>
              <div className="corridor-meta">
                <span>ETA: <strong>{ambulanceRoute.adjusted_eta_minutes} min</strong></span>
                <span>Dist: <strong>{ambulanceRoute.distance_km} km</strong></span>
              </div>
              {ambulanceRoute.green_wave_active && (
                <div className="green-wave-indicator">
                  <Zap size={12} />
                  GREEN WAVE ACTIVE — IUDX Signal Pre-emption ON
                </div>
              )}
            </motion.div>
          )}

          {/* Dispatch Form */}
          <div className="sidebar-section">
            <button
              className="section-collapse-btn"
              onClick={() => setDispatchOpen(!dispatchOpen)}
            >
              <span className="sidebar-section-title">
                <Truck size={14} />
                DISPATCH AMBULANCE
              </span>
              {dispatchOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            <AnimatePresence>
              {dispatchOpen && (
                <motion.form
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleDispatch}
                  className="dispatch-form"
                >
                  <div className="form-field">
                    <label>Unit ID</label>
                    <input
                      value={dispatchForm.ambulance_id}
                      onChange={(e) => setDispatchForm({ ...dispatchForm, ambulance_id: e.target.value })}
                      placeholder="AMB-104"
                    />
                  </div>
                  
                  <div className="dispatch-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.2rem' }}>
                    <span style={{ fontFamily: 'var(--text-mono)', fontSize: '0.65rem', color: 'var(--accent-blue)', fontWeight: 700 }}>ORIGIN</span>
                    <button 
                      type="button" 
                      onClick={() => setSelectingPointFor(selectingPointFor === 'origin' ? null : 'origin')}
                      style={{ background: selectingPointFor === 'origin' ? 'var(--accent-green)' : 'transparent', color: selectingPointFor === 'origin' ? '#000' : 'var(--accent-blue)', border: '1px solid var(--accent-blue)', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.55rem', fontFamily: 'var(--text-mono)', cursor: 'pointer' }}
                    >
                      <Target size={12} /> {selectingPointFor === 'origin' ? 'SELECTING...' : 'MAP SELECT'}
                    </button>
                  </div>
                  <div className="form-field" style={{ display: 'flex', flexDirection: 'row', gap: '0.5rem' }}>
                    <input
                      value={originAddress}
                      onChange={(e) => setOriginAddress(e.target.value)}
                      placeholder="Search address (e.g. Rajwada)"
                      style={{ flex: 1 }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleGeocode('origin', originAddress); } }}
                    />
                    <button 
                      type="button" 
                      onClick={() => handleGeocode('origin', originAddress)}
                      disabled={isGeocoding === 'origin'}
                      style={{ background: '#111', border: '1px solid #333', color: '#fff', padding: '0 0.6rem', borderRadius: '4px', cursor: 'pointer' }}
                    >
                      <Search size={14} />
                    </button>
                  </div>
                  <div className="form-row">
                    <div className="form-field">
                      <label>Lat</label>
                      <input
                        value={dispatchForm.current_lat}
                        onChange={(e) => setDispatchForm({ ...dispatchForm, current_lat: e.target.value })}
                        placeholder="22.7196"
                      />
                    </div>
                    <div className="form-field">
                      <label>Lng</label>
                      <input
                        value={dispatchForm.current_lng}
                        onChange={(e) => setDispatchForm({ ...dispatchForm, current_lng: e.target.value })}
                        placeholder="75.8577"
                      />
                    </div>
                  </div>

                  <div className="dispatch-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.2rem' }}>
                    <span style={{ fontFamily: 'var(--text-mono)', fontSize: '0.65rem', color: 'var(--accent-orange)', fontWeight: 700 }}>DESTINATION</span>
                    <button 
                      type="button" 
                      onClick={() => setSelectingPointFor(selectingPointFor === 'dest' ? null : 'dest')}
                      style={{ background: selectingPointFor === 'dest' ? 'var(--accent-orange)' : 'transparent', color: selectingPointFor === 'dest' ? '#000' : 'var(--accent-orange)', border: '1px solid var(--accent-orange)', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.55rem', fontFamily: 'var(--text-mono)', cursor: 'pointer' }}
                    >
                      <Target size={12} /> {selectingPointFor === 'dest' ? 'SELECTING...' : 'MAP SELECT'}
                    </button>
                  </div>
                  <div className="form-field" style={{ display: 'flex', flexDirection: 'row', gap: '0.5rem' }}>
                    <input
                      value={destAddress}
                      onChange={(e) => setDestAddress(e.target.value)}
                      placeholder="Search address (e.g. Vijay Nagar)"
                      style={{ flex: 1 }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleGeocode('dest', destAddress); } }}
                    />
                    <button 
                      type="button" 
                      onClick={() => handleGeocode('dest', destAddress)}
                      disabled={isGeocoding === 'dest'}
                      style={{ background: '#111', border: '1px solid #333', color: '#fff', padding: '0 0.6rem', borderRadius: '4px', cursor: 'pointer' }}
                    >
                      <Search size={14} />
                    </button>
                  </div>
                  <div className="form-row">
                    <div className="form-field">
                      <label>Lat</label>
                      <input
                        value={dispatchForm.dest_lat}
                        onChange={(e) => setDispatchForm({ ...dispatchForm, dest_lat: e.target.value })}
                        placeholder="22.7533"
                      />
                    </div>
                    <div className="form-field">
                      <label>Lng</label>
                      <input
                        value={dispatchForm.dest_lng}
                        onChange={(e) => setDispatchForm({ ...dispatchForm, dest_lng: e.target.value })}
                        placeholder="75.8937"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="dispatch-btn"
                    disabled={dispatchMutation.isPending}
                  >
                    {dispatchMutation.isPending ? (
                      <span className="btn-loading">
                        <span className="spinner" />
                        DISPATCHING...
                      </span>
                    ) : (
                      <>
                        <Zap size={14} />
                        DISPATCH & ACTIVATE CORRIDOR
                      </>
                    )}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Telemetry Form */}
          <div className="sidebar-section">
            <h2 className="sidebar-section-title">
              <MapPin size={14} />
              TELEMETRY INPUT
            </h2>
            <form onSubmit={handleTelemetry} className="dispatch-form">
              <div className="form-field">
                <label>Category</label>
                <select
                  value={telemetryForm.category}
                  onChange={(e) => setTelemetryForm({ ...telemetryForm, category: e.target.value })}
                >
                  <option value="user_ping">User Ping</option>
                  <option value="emergency">Emergency</option>
                  <option value="incident">Incident</option>
                </select>
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label>Latitude</label>
                  <input
                    value={telemetryForm.latitude}
                    onChange={(e) => setTelemetryForm({ ...telemetryForm, latitude: e.target.value })}
                    placeholder="22.7196"
                    type="number"
                    step="0.00001"
                  />
                </div>
                <div className="form-field">
                  <label>Longitude</label>
                  <input
                    value={telemetryForm.longitude}
                    onChange={(e) => setTelemetryForm({ ...telemetryForm, longitude: e.target.value })}
                    placeholder="75.8577"
                    type="number"
                    step="0.00001"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="dispatch-btn"
                disabled={telemetryMutation.isPending}
              >
                {telemetryMutation.isPending ? (
                  <span className="btn-loading">
                    <span className="spinner" />
                    SENDING...
                  </span>
                ) : (
                  <>
                    <MapPin size={14} />
                    SEND TELEMETRY
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Hotspot List */}
          {hotspotsData && hotspotsData.length > 0 && (
            <div className="sidebar-section">
              <h2 className="sidebar-section-title">
                <AlertTriangle size={14} />
                ACTIVE HOTSPOTS
              </h2>
              <div className="hotspot-list">
                {hotspotsData.slice(0, 5).map((h) => (
                  <div key={h.cluster_id} className="hotspot-item">
                    <div className="hotspot-dot" style={{
                      background: h.avg_severity >= 7 ? '#ff2222' : '#ff8800',
                    }} />
                    <div className="hotspot-info">
                      <span className="hotspot-cluster">Zone #{h.cluster_id}</span>
                      <span className="hotspot-meta">{h.incident_count} incidents · Sev {(h.avg_severity ?? 0).toFixed(1)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
