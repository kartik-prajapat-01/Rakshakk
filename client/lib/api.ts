const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Interfaces
export interface Hotspot {
  cluster_id: number;
  incident_count: number;
  centroid_lng: number;
  centroid_lat: number;
  risk_zone_wkt: string;
  avg_severity: number;
}

export interface TelemetryPayload {
  latitude: number;
  longitude: number;
  category?: string;
}

export interface AIBriefResponse {
  spatial_risk_score: number;
  color_code: string;
  ai_tactical_briefing: string;
}

export interface AmbulancePayload {
  ambulance_id: string;
  current_lat: number;
  current_lng: number;
  dest_lat: number;
  dest_lng: number;
}

export interface AmbulanceResponse {
  ambulance_id: string;
  distance_km: number;
  is_route_clear: boolean;
  adjusted_eta_minutes: number;
  clearance_status: string;
  green_wave_active: boolean;
  iot_actuation_status: string;
}

// API Functions
export async function fetchHotspots(): Promise<Hotspot[]> {
  const response = await fetch(`${API_URL}/api/v1/hotspots`);
  if (!response.ok) throw new Error(`Failed to fetch hotspots: ${response.statusText}`);
  return response.json();
}

export async function postTelemetry(payload: TelemetryPayload): Promise<unknown> {
  const response = await fetch(`${API_URL}/api/v1/telemetry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error(`Telemetry ingestion failed: ${response.statusText}`);
  return response.json();
}

export async function getAIBrief(lat: number, lng: number, category = 'user_ping'): Promise<AIBriefResponse> {
  const response = await fetch(`${API_URL}/api/v1/ai-tactical-brief`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ latitude: lat, longitude: lng, category }),
  });
  if (!response.ok) throw new Error(`AI briefing failed: ${response.statusText}`);
  return response.json();
}

export async function trackAmbulance(payload: AmbulancePayload): Promise<AmbulanceResponse> {
  const response = await fetch(`${API_URL}/api/v1/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error(`Ambulance tracking failed: ${response.statusText}`);
  return response.json();
}
