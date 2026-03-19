'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useMapStore } from '@/store/useMapStore';
import type { AmbulanceResponse } from '@/lib/api';

// Fix default marker icons for webpack
delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const DARK_TILE_URL = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
const LIGHT_TILE_URL = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
const TILE_ATTRIBUTION = '© <a href="https://www.openstreetmap.org/copyright">OSM</a> © <a href="https://carto.com/">CARTO</a>';

// Indore, MP coordinates
const DEFAULT_CENTER: [number, number] = [22.7196, 75.8577];
const DEFAULT_ZOOM = 13;

interface LeafletMapProps {
  features: GeoJSON.Feature[];
  isDarkMode: boolean;
}

export default function LeafletMap({ features, isDarkMode }: LeafletMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const polygonLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const previewLayerRef = useRef<L.LayerGroup | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { setSelectedHotspot, setXAIOpen, ambulanceRoute, selectingPointFor, setSelectingPointFor, dispatchForm, setDispatchForm } = useMapStore();

  // Initialize map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false,
      attributionControl: true,
    });

    // Custom zoom control position
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Tile layer
    const tile = L.tileLayer(DARK_TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);
    tileRef.current = tile;

    // Layers for polygons, routes, and preview
    const polygonLayer = L.layerGroup().addTo(map);
    const routeLayer = L.layerGroup().addTo(map);
    const previewLayer = L.layerGroup().addTo(map);
    polygonLayerRef.current = polygonLayer;
    routeLayerRef.current = routeLayer;
    previewLayerRef.current = previewLayer;

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle map click for coordinate selection
  useEffect(() => {
    if (!mapRef.current) return;
    
    const map = mapRef.current;
    
    // Cleanup previous listener
    map.off('click');
    
    if (selectingPointFor) {
      document.body.style.cursor = 'crosshair';
      
      map.on('click', (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        
        if (selectingPointFor === 'origin') {
          setDispatchForm({ ...dispatchForm, current_lat: lat.toFixed(5), current_lng: lng.toFixed(5) });
        } else if (selectingPointFor === 'dest') {
          setDispatchForm({ ...dispatchForm, dest_lat: lat.toFixed(5), dest_lng: lng.toFixed(5) });
        }
        
        setSelectingPointFor(null);
        document.body.style.cursor = 'default';
      });
    } else {
      document.body.style.cursor = 'default';
    }
  }, [selectingPointFor, dispatchForm, setDispatchForm, setSelectingPointFor]);

  // React to dark mode changes
  useEffect(() => {
    if (!tileRef.current || !mapRef.current) return;
    const url = isDarkMode ? DARK_TILE_URL : LIGHT_TILE_URL;
    tileRef.current.setUrl(url);
  }, [isDarkMode]);

  // Render hotspot polygons
  useEffect(() => {
    if (!polygonLayerRef.current) return;
    polygonLayerRef.current.clearLayers();

    features.forEach((feature) => {
      const props = feature.properties || {};
      try {
        // Outer glow layer (larger, blurred)
        const glowLayer = L.geoJSON(feature, {
          style: {
            color: '#ff0000',
            weight: 8,
            opacity: 0.15,
            fillColor: '#ff0000',
            fillOpacity: 0.05,
          },
        });

        // Main polygon layer
        const mainLayer = L.geoJSON(feature, {
          style: {
            color: '#ff2222',
            weight: 2,
            opacity: 0.9,
            fillColor: '#ff1a1a',
            fillOpacity: 0.18,
            dashArray: undefined,
          },
        });

        mainLayer.on('click', () => {
          setSelectedHotspot({
            cluster_id: props.cluster_id,
            incident_count: props.incident_count,
            centroid_lng: props.centroid_lng,
            centroid_lat: props.centroid_lat,
            risk_zone_wkt: '',
            avg_severity: props.avg_severity,
          });
          setXAIOpen(true);
        });

        mainLayer.on('mouseover', function (e) {
          const layer = e.target as L.GeoJSON;
          layer.setStyle({ fillOpacity: 0.35, weight: 3 });
          // Add a popup tooltip
          const latlng = e.latlng;
          L.popup({ closeButton: false, className: 'map-tooltip' })
            .setLatLng(latlng)
            .setContent(
              `<div class="map-popup">
                <div class="popup-title">⚠️ Hazard Zone #${props.cluster_id}</div>
                <div class="popup-meta">${props.incident_count} incidents · Severity ${(props.avg_severity ?? 0).toFixed(1)}</div>
                <div class="popup-action">Click for AI Brief →</div>
              </div>`
            )
            .openOn(mapRef.current!);
        });

        mainLayer.on('mouseout', function (e) {
          const layer = e.target as L.GeoJSON;
          layer.setStyle({ fillOpacity: 0.18, weight: 2 });
          mapRef.current?.closePopup();
        });

        polygonLayerRef.current!.addLayer(glowLayer);
        polygonLayerRef.current!.addLayer(mainLayer);
      } catch (e) {
        console.error('[LeafletMap] Failed to render polygon:', e);
      }
    });
  }, [features, setSelectedHotspot, setXAIOpen]);

  // Fetch actual road route from OSRM
  const fetchOSRMRoute = async (origin: [number, number], dest: [number, number]): Promise<[number, number][]> => {
    try {
      // OSRM expects Lng,Lat
      const url = `https://router.project-osrm.org/route/v1/driving/${origin[1]},${origin[0]};${dest[1]},${dest[0]}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.routes && data.routes.length > 0) {
        // GeoJSON returns coordinates as [lng, lat], Leaflet wants [lat, lng]
        return data.routes[0].geometry.coordinates.map((coord: [number, number]) => [coord[1], coord[0]]);
      }
    } catch (e) {
      console.error('[LeafletMap] Failed to fetch OSRM route:', e);
    }
    return [origin, dest]; // Fallback to straight line
  };

  // Render preview route when both coordinates are available but not dispatched yet
  useEffect(() => {
    let isActive = true;

    const updatePreviewRoute = async () => {
      if (!previewLayerRef.current || !mapRef.current) return;
      
      if (ambulanceRoute) {
        previewLayerRef.current.clearLayers();
        return; // Don't show preview if active route exists
      }

      if (
        dispatchForm?.current_lat &&
        dispatchForm?.current_lng &&
        dispatchForm?.dest_lat &&
        dispatchForm?.dest_lng
      ) {
        const origin: [number, number] = [parseFloat(dispatchForm.current_lat), parseFloat(dispatchForm.current_lng)];
        const dest: [number, number] = [parseFloat(dispatchForm.dest_lat), parseFloat(dispatchForm.dest_lng)];

        if (!isNaN(origin[0]) && !isNaN(origin[1]) && !isNaN(dest[0]) && !isNaN(dest[1])) {
          const latlngs = await fetchOSRMRoute(origin, dest);
          if (!isActive) return;

          previewLayerRef.current.clearLayers();

          // Draw dashed preview line
          const previewLine = L.polyline(latlngs, {
            color: '#44aaff', // bright blue for preview
            weight: 4,
            opacity: 0.8,
            dashArray: '10, 10',
            className: 'ambulance-route-preview',
          });
          
          previewLayerRef.current.addLayer(previewLine);

          // Preview Origin marker
          const originIcon = L.divIcon({
            html: '<div class="ambulance-marker origin-marker" style="filter: hue-rotate(180deg);">📍</div>',
            className: '',
            iconSize: [32, 32],
            iconAnchor: [16, 16],
          });
          previewLayerRef.current.addLayer(L.marker(origin, { icon: originIcon }));

          // Preview Dest marker
          const destIcon = L.divIcon({
            html: '<div class="ambulance-marker dest-marker" style="filter: hue-rotate(180deg);">🎯</div>',
            className: '',
            iconSize: [32, 32],
            iconAnchor: [16, 16],
          });
          previewLayerRef.current.addLayer(L.marker(dest, { icon: destIcon }));

          // Fit map bounds
          const bounds = L.latLngBounds(latlngs).pad(0.3);
          mapRef.current.fitBounds(bounds, { animate: true, duration: 1 });
        }
      } else {
        previewLayerRef.current.clearLayers();
      }
    };

    updatePreviewRoute();

    return () => { isActive = false; };
  }, [dispatchForm, ambulanceRoute]);

  // Render ambulance route
  useEffect(() => {
    let isActive = true;
    
    const updateActiveRoute = async () => {
      if (!routeLayerRef.current || !mapRef.current) return;
      routeLayerRef.current.clearLayers();

      if (!ambulanceRoute) return;
      await renderAmbulanceRoute(ambulanceRoute, routeLayerRef.current, isActive);
    };

    updateActiveRoute();
    
    return () => { isActive = false; };
  }, [ambulanceRoute]);

  const renderAmbulanceRoute = async (route: AmbulanceResponse, layer: L.LayerGroup, isActive: boolean) => {
    // Fallback to defaults, but try to use values from form if they match the dispatch payload effectively
    let origin: [number, number] = [22.7196, 75.8577];
    let dest: [number, number] = [22.7533, 75.8937];
    
    // We can extract what was sent via the active form state
    if (dispatchForm?.current_lat) origin = [parseFloat(dispatchForm.current_lat), parseFloat(dispatchForm.current_lng)];
    if (dispatchForm?.dest_lat) dest = [parseFloat(dispatchForm.dest_lat), parseFloat(dispatchForm.dest_lng)];

    const latlngs = await fetchOSRMRoute(origin, dest);
    if (!isActive) return;

    const isClear = route.is_route_clear;

    if (isClear) {
      // Green solid animated polyline indicating road path
      const line = L.polyline(latlngs, {
        color: '#00ff88',
        weight: 5,
        opacity: 0.9,
        className: 'ambulance-route-clear',
      });
      layer.addLayer(line);
    } else {
      // Orange dotted rerouted line indicating road path
      const line = L.polyline(latlngs, {
        color: '#ff8800',
        weight: 5,
        opacity: 0.85,
        dashArray: '12, 10',
        className: 'ambulance-route-rerouted',
      });
      layer.addLayer(line);
    }

    // Origin marker
    const originIcon = L.divIcon({
      html: `<div class="ambulance-marker origin-marker">🚑</div>`,
      className: '',
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
    layer.addLayer(L.marker(origin, { icon: originIcon }));

    // Destination marker
    const destIcon = L.divIcon({
      html: `<div class="ambulance-marker dest-marker">🏥</div>`,
      className: '',
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
    layer.addLayer(L.marker(dest, { icon: destIcon }));

    // Fit map to route bounds
    const bounds = L.latLngBounds(latlngs).pad(0.3);
    mapRef.current?.fitBounds(bounds, { animate: true, duration: 1 });
  };

  return (
    <div
      ref={containerRef}
      id="rakshak-map"
      className="leaflet-map-root"
      style={{ width: '100%', height: '100%' }}
    />
  );
}
