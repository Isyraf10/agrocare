export interface Plot {
  plot_id: string;
  farmer_id: string;
  plot_name: string;
  district: string;
  area_hectares: number;
  review_status: string;
  boundary_coordinates: number[][];
  centroid_lat: number;
  centroid_lng: number;
  created_at: string;
}

export interface PlotCreateInput {
  plot_name: string;
  district: string;
  area_hectares?: number;
  boundary_coordinates: number[][];
}

export interface CropCycle {
  cycle_id: string;
  plot_id: string;
  plot_name: string;
  district: string;
  crop_type: string;
  planted_tonnes: number;
  plant_date: string;
  est_harvest_date: string;
  cycle_status: string;
  created_at: string;
}

export interface CycleCreateInput {
  plot_id: string;
  crop_type: string;
  planted_tonnes: number;
  plant_date: string;
  est_harvest_date: string;
}

export interface MilestoneRecord {
  milestone_id: string;
  cycle_id: string;
  plot_id: string;
  plot_name: string;
  crop_type: string;
  stage_name: string;
  photo_url: string | null;
  latitude: number;
  longitude: number;
  captured_at: string;
  is_offline_synced: boolean;
  verification_status: "VERIFIED" | "REJECTED_SPOOF_RISK" | string;
  distance_meters: number;
  within_geofence: boolean;
  within_freshness_window: boolean;
  created_at: string;
}

export interface MilestoneCreateInput {
  cycle_id: string;
  stage_name: string;
  photo_url: string | null;
  latitude: number;
  longitude: number;
  captured_at: string;
  is_offline_synced: boolean;
}

export interface PendingMilestone {
  localId?: number;
  cycleId: string;
  plotName: string;
  cropType: string;
  stageName: string;
  photoDataUrl: string | null;
  latitude: number;
  longitude: number;
  capturedAt: string;
  isOfflineSynced: boolean;
  syncError: string | null;
}

export interface DistrictQuota {
  quota_id: string;
  officer_id: string;
  district: string;
  crop_type: string;
  season: string;
  max_quota_tonnes: number;
  current_planted_tonnes: number;
  utilization_percent: number;
}
