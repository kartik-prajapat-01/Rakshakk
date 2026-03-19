'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchHotspots } from '@/lib/api';
import { useMapStore } from '@/store/useMapStore';
import { useRealtime } from '@/hooks/useRealtime';
import { wktToFeature } from '@/lib/wktParser';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

// Dynamic import to avoid SSR issues with Leaflet
const LeafletMap = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="map-loading-screen">
      <LoadingSpinner size={40} text="Initializing Command Map..." />
    </div>
  ),
});

export function MapContainer() {
  const { setHotspots, isDarkMode } = useMapStore();

  // Initialize realtime subscription
  useRealtime();

  const { data: hotspots = [], isLoading } = useQuery({
    queryKey: ['hotspots'],
    queryFn: fetchHotspots,
    refetchInterval: 30000,
    staleTime: 10000,
  });

  // Sync hotspots into global store
  useEffect(() => {
    if (hotspots.length > 0) {
      setHotspots(hotspots);
    }
  }, [hotspots, setHotspots]);

  // Parse WKT → GeoJSON features (memoized)
  const features = useMemo(() => {
    return hotspots
      .filter((h) => h.risk_zone_wkt)
      .map((h) =>
        wktToFeature(h.risk_zone_wkt, {
          cluster_id: h.cluster_id,
          incident_count: h.incident_count,
          avg_severity: h.avg_severity,
          centroid_lat: h.centroid_lat,
          centroid_lng: h.centroid_lng,
        })
      )
      .filter(Boolean) as GeoJSON.Feature[];
  }, [hotspots]);

  return (
    <div className="map-container">
      {isLoading && (
        <div className="map-fetch-indicator">
          <LoadingSpinner size={14} text="Fetching hotspots..." />
        </div>
      )}
      <LeafletMap features={features} isDarkMode={isDarkMode} />
    </div>
  );
}
