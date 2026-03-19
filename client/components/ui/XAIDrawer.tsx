'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Brain, AlertTriangle, RefreshCw, Loader2 } from 'lucide-react';
import { useMapStore } from '@/store/useMapStore';
import { getAIBrief } from '@/lib/api';

function SkeletonLine({ width = '100%' }: { width?: string }) {
  return (
    <div className="skeleton-line" style={{ width }} />
  );
}

function SkeletonBlock() {
  return (
    <div className="skeleton-block">
      <SkeletonLine />
      <SkeletonLine width="90%" />
      <SkeletonLine width="75%" />
      <div style={{ marginTop: '1rem' }} />
      <SkeletonLine />
      <SkeletonLine width="85%" />
    </div>
  );
}

const RISK_KEYWORDS = [
  'CRITICAL', 'SEVERE', 'HIGH RISK', 'IMMEDIATE', 'EVACUATE', 'DANGER',
  'cleared', 'MOBILIZE', 'DEPLOY', 'ALERT', 'escalate', 'Red', 'Yellow',
];

function highlightText(text: string) {
  const parts = text.split(new RegExp(`(${RISK_KEYWORDS.join('|')})`, 'gi'));
  return parts.map((part, i) => {
    const isKeyword = RISK_KEYWORDS.some((kw) =>
      kw.toLowerCase() === part.toLowerCase()
    );
    return isKeyword ? (
      <mark key={i} className="ai-highlight">{part}</mark>
    ) : (
      <span key={i}>{part}</span>
    );
  });
}

export function XAIDrawer() {
  const { isXAIOpen, selectedHotspot, setXAIOpen } = useMapStore();
  const [briefing, setBriefing] = useState<{
    spatial_risk_score: number;
    color_code: string;
    ai_tactical_briefing: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBrief = async () => {
    if (!selectedHotspot) return;
    setLoading(true);
    setError(null);
    setBriefing(null);
    try {
      const data = await getAIBrief(
        selectedHotspot.centroid_lat,
        selectedHotspot.centroid_lng,
        'fire'
      );
      setBriefing(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to fetch AI brief');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isXAIOpen && selectedHotspot) {
      fetchBrief();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isXAIOpen, selectedHotspot]);

  const riskColor =
    briefing?.color_code === 'Red'
      ? '#ff2222'
      : briefing?.color_code === 'Yellow'
      ? '#ff8800'
      : '#00ff88';

  return (
    <AnimatePresence>
      {isXAIOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="xai-backdrop"
            onClick={() => setXAIOpen(false)}
          />

          {/* Drawer */}
          <motion.aside
            key="drawer"
            initial={{ x: 420, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 420, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="xai-drawer"
          >
            {/* Header */}
            <div className="xai-header">
              <div className="xai-title">
                <Brain size={18} className="xai-icon" />
                <div>
                  <div className="xai-title-main">RAKSHAK-AI BRIEF</div>
                  <div className="xai-title-sub">Tactical Intelligence Engine</div>
                </div>
              </div>
              <button className="xai-close" onClick={() => setXAIOpen(false)}>
                <X size={18} />
              </button>
            </div>

            {/* Zone Info */}
            {selectedHotspot && (
              <div className="xai-zone-info">
                <div className="xai-zone-header">
                  <AlertTriangle size={14} />
                  <span>HAZARD ZONE #{selectedHotspot.cluster_id}</span>
                </div>
                <div className="xai-zone-meta">
                  <span>{selectedHotspot.incident_count} incidents</span>
                  <span>·</span>
                  <span>Avg severity: {(selectedHotspot.avg_severity ?? 0).toFixed(1)}</span>
                  <span>·</span>
                  <span>{selectedHotspot.centroid_lat.toFixed(4)}°N, {selectedHotspot.centroid_lng.toFixed(4)}°E</span>
                </div>
              </div>
            )}

            {/* Content */}
            <div className="xai-content">
              {loading && (
                <div className="xai-loading">
                  <div className="xai-loading-header">
                    <Loader2 size={16} className="spin" />
                    <span>Rakshak-AI is analyzing the zone...</span>
                  </div>
                  <SkeletonBlock />
                </div>
              )}

              {error && (
                <div className="xai-error">
                  <AlertTriangle size={20} />
                  <p>{error}</p>
                  <button className="retry-btn" onClick={fetchBrief}>
                    <RefreshCw size={14} />
                    RETRY ANALYSIS
                  </button>
                </div>
              )}

              {briefing && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="xai-briefing"
                >
                  {/* Risk Score */}
                  <div className="risk-score-ring" style={{ borderColor: riskColor, boxShadow: `0 0 20px ${riskColor}40` }}>
                    <div className="risk-score-value" style={{ color: riskColor }}>
                      {briefing.spatial_risk_score}
                    </div>
                    <div className="risk-score-label">RISK SCORE</div>
                    <div className="risk-code" style={{ color: riskColor }}>
                      {briefing.color_code?.toUpperCase()}
                    </div>
                  </div>

                  {/* AI Text */}
                  <div className="ai-label">
                    <Brain size={12} />
                    <span>AI TACTICAL BRIEFING</span>
                  </div>
                  <div className="ai-text">
                    {highlightText(briefing.ai_tactical_briefing)}
                  </div>

                  <div className="ai-footer">
                    <span>Generated by Gemini 2.5 Flash</span>
                    <span>·</span>
                    <span>{new Date().toLocaleTimeString('en-IN', { hour12: false })}</span>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
