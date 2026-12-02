import { VehicleProfile } from "@/models";
import {
  getAllVehicleProfiles,
  getMaintenanceTasksByVehicleId,
  getServiceRecordsByVehicleId,
  initDatabase,
  upsertVehicleHealth,
} from "@/database/SQLiteDAL";
import { evaluateVehicleHealth } from "@/engine/PredictiveHealth";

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
  } catch {
    return {
      ok: false,
      error: "Could not start the local vehicle database.",
    };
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

// Resolve the active VehicleProfile (only when explicitly selected; returns null otherwise)
export async function resolveActiveVehicleAsync(): Promise<
  ControllerResult<VehicleProfile | null>
> {
  try {
    if (activeVehicleId === null) {
      return { ok: true, data: null };
    }

    const vehicles = await getAllVehicleProfiles();
    const matched = vehicles.find((v) => v.vehicle_id === activeVehicleId);

    if (!matched) {
      activeVehicleId = null;
      return { ok: true, data: null };
    }

    return { ok: true, data: matched };
  } catch {
    return {
      ok: false,
      error: "Could not load the active vehicle profile.",
    };
  }
}

// Deselect the current selected vehicle profile
export function deselectVehicle(): void {
  setActiveVehicleId(null);
}

// Recalculate predictive health for a vehicle and persist VehicleHealth via SQLiteDAL
export async function refreshVehicleAnalyticsAsync(
  vehicleId: number,
): Promise<ControllerResult<void>> {
  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    return { ok: false, error: "Invalid vehicle selected for health check." };
  }

  try {
    const vehicles = await getAllVehicleProfiles();
    const vehicle = vehicles.find((v) => v.vehicle_id === vehicleId);

    if (!vehicle) {
      return { ok: false, error: "Vehicle profile could not be found." };
    }

    const [tasks, records] = await Promise.all([
      getMaintenanceTasksByVehicleId(vehicleId),
      getServiceRecordsByVehicleId(vehicleId),
    ]);

    const evaluation = evaluateVehicleHealth(vehicle, tasks, records);
    await upsertVehicleHealth(evaluation.health);

    return { ok: true, data: undefined };
  } catch {
    return {
      ok: false,
      error: "Could not recalculate vehicle health.",
    };
  }
}
