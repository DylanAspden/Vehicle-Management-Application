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
  try {
    await initDatabase();
    return { ok: true, data: true };
  } catch (err) {
    console.error("Failed to initialize session:", err);
    return { ok: false, error: "Could not initialize local database." };
  }
}

// Set or clear the active vehicle ID for the current session
export function setActiveVehicleId(vehicleId: number | null): void {
  activeVehicleId = vehicleId;
}

// Read the active vehicle ID currently stored in session
export function getActiveVehicleId(): number | null {
  return activeVehicleId;
}

// Resolve the active VehicleProfile (matching activeVehicleId or falling back to first vehicle)
export async function resolveActiveVehicleAsync(): Promise<
  ControllerResult<VehicleProfile | null>
> {
  try {
    const vehicles = await getAllVehicleProfiles();
    if (vehicles.length === 0) {
      activeVehicleId = null;
      return { ok: true, data: null };
    }

    const matched =
      activeVehicleId !== null
        ? vehicles.find((v) => v.vehicle_id === activeVehicleId)
        : undefined;

    const resolved = matched ?? vehicles[0];
    activeVehicleId = resolved.vehicle_id;
    return { ok: true, data: resolved };
  } catch (err) {
    console.error("Failed to resolve active vehicle:", err);
    return { ok: false, error: "Could not load active vehicle profile." };
  }
}

// Trigger algorithm/health recalculation for a vehicle when session or data changes
export async function refreshVehicleAnalyticsAsync(
  vehicleId: number,
): Promise<ControllerResult<void>> {
  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    return { ok: false, error: "Invalid vehicle ID for analytics refresh." };
  }
  // TODO: Call predictive maintenance / health calculation and persist VehicleHealth via DAL
  return { ok: true, data: undefined };
}
