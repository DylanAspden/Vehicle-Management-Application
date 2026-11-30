import { VehicleProfile } from "@/models";
import { getAllVehicleProfiles, initDatabase } from "@/database/SQLiteDAL";

export type ControllerResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

// Active session state for the currently selected vehicle ID
let activeVehicleId: number | null = null;

// Initialize local storage/database for the active session
export async function initializeSessionAsync(): Promise<
  ControllerResult<true>
> {
  // TODO: ensure database is initialized
  throw new Error("TODO: implement initializeSessionAsync");
}

// Set or clear the active vehicle ID for the current session
export function setActiveVehicleId(vehicleId: number | null): void {
  // TODO: update activeVehicleId
  throw new Error("TODO: implement setActiveVehicleId");
}

// Read the active vehicle ID currently stored in session
export function getActiveVehicleId(): number | null {
  // TODO: return activeVehicleId
  throw new Error("TODO: implement getActiveVehicleId");
}

// Resolve the active VehicleProfile (matching activeVehicleId or falling back to first vehicle)
export async function resolveActiveVehicleAsync(): Promise<
  ControllerResult<VehicleProfile | null>
> {
  // TODO: load profiles, match activeVehicleId, or select first vehicle if available
  throw new Error("TODO: implement resolveActiveVehicleAsync");
}

// Trigger algorithm/health recalculation for a vehicle when session or data changes
export async function refreshVehicleAnalyticsAsync(
  vehicleId: number,
): Promise<ControllerResult<void>> {
  // TODO: delegate to predictive/health calculation logic and persist VehicleHealth
  throw new Error("TODO: implement refreshVehicleAnalyticsAsync");
}
