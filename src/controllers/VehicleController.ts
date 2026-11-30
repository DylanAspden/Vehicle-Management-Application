import {
  MaintenanceTask,
  NewMaintenanceTask,
  NewVehicleProfile,
  VehicleProfile,
} from "@/models";
import {
  getAllVehicleProfiles,
  getMaintenanceTasksByVehicleId,
  insertMaintenanceTasksBatch,
  insertVehicleProfile,
  updateVehicleMileage,
} from "@/database/SQLiteDAL";
import {
  ControllerResult,
  setActiveVehicleId,
  resolveActiveVehicleAsync,
  initializeSessionAsync,
} from "./AppSessionController";
import defaultTaskPreset from "@/maintenancePresets/defaultMaintenanceTasks.json";
export interface VehiclesTabState {
  vehicles: VehicleProfile[];
  activeVehicleId: number | null;
}

// Load all vehicles and resolve the currently active vehicle ID in one controller call
export async function loadVehiclesTabStateAsync(): Promise<
  ControllerResult<VehiclesTabState>
> {
  try {
    const vehicles = await getAllVehicleProfiles();
    const activeRes = await resolveActiveVehicleAsync();
    if (!activeRes.ok) {
      return { ok: false, error: activeRes.error };
    }

    return {
      ok: true,
      data: {
        vehicles,
        activeVehicleId: activeRes.data ? activeRes.data.vehicle_id : null,
      },
    };
  } catch (err) {
    console.error("Failed to load vehicles tab state:", err);
    return { ok: false, error: "Could not load vehicles." };
  }
}

// Initialize session and load vehicles + active vehicle ID for the Vehicles screen
export async function prepareVehiclesScreenAsync(): Promise<
  ControllerResult<VehiclesTabState>
> {
  const sessionRes = await initializeSessionAsync();
  if (!sessionRes.ok) {
    return { ok: false, error: sessionRes.error };
  }

  return loadVehiclesTabStateAsync();
}

// Sanitize and validate raw vehicle profile inputs from the UI
function validateAndSanitizeVehicleInput(
  input: NewVehicleProfile,
): ControllerResult<NewVehicleProfile> {
  const make = input.make.trim();
  const model = input.model.trim();
  const registration = input.registration.trim().toUpperCase();
  const year = Number(input.year);
  const current_mileage = Number(input.current_mileage);

  if (!make || !model || !registration) {
    return {
      ok: false,
      error: "Make, model, and registration are required.",
    };
  }

  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    return {
      ok: false,
      error: "Enter a valid vehicle year.",
    };
  }

  if (!Number.isFinite(current_mileage) || current_mileage < 0) {
    return {
      ok: false,
      error: "Current mileage must be 0 or greater.",
    };
  }

  return {
    ok: true,
    data: {
      make,
      model,
      year,
      current_mileage: Math.round(current_mileage),
      registration,
    },
  };
}

// Factory helper: map default JSON maintenance preset entries to a specific vehicle_id
function mapDefaultTasksToVehicle(vehicleId: number): NewMaintenanceTask[] {
  const rawList = Array.isArray(defaultTaskPreset)
    ? defaultTaskPreset
    : defaultTaskPreset.tasks;
  return rawList.map((item) => ({
    vehicle_id: vehicleId,
    task_name: String(item.task_name).trim(),
    distance_interval: Number(item.distance_interval),
    time_interval: Number(item.time_interval),
    priority: Number(item.priority),
  }));
}

// Fetch all stored vehicle profiles for the Vehicles tab list
export async function listVehicleProfilesAsync(): Promise<
  ControllerResult<VehicleProfile[]>
> {
  try {
    const profiles = await getAllVehicleProfiles();
    return { ok: true, data: profiles };
  } catch (err) {
    console.error("Failed to load vehicle profiles:", err);
    return { ok: false, error: "Failed to load vehicles from database." };
  }
}

// Validate input, create vehicle profile, seed default tasks, and set active vehicle
export async function createVehicleProfileAsync(
  input: NewVehicleProfile,
): Promise<ControllerResult<VehicleProfile>> {
  const checked = validateAndSanitizeVehicleInput(input);
  if (!checked.ok) {
    return checked;
  }

  try {
    const created = await insertVehicleProfile(checked.data);
    const seedTasks = mapDefaultTasksToVehicle(created.vehicle_id);
    await insertMaintenanceTasksBatch(seedTasks);
    setActiveVehicleId(created.vehicle_id);
    return { ok: true, data: created };
  } catch (err) {
    console.error("Failed to create vehicle profile:", err);
    return { ok: false, error: "Failed to save vehicle profile to database." };
  }
}

// Set the active vehicle for the Dashboard when the user taps "Select" on a list item
export function selectActiveVehicleForDashboard(
  vehicleId: number,
): ControllerResult<number> {
  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    return { ok: false, error: "Invalid vehicle selection." };
  }
  setActiveVehicleId(vehicleId);
  return { ok: true, data: vehicleId };
}

// Fetch a single vehicle profile by ID (for the detail/edit screen)
export async function getVehicleProfileByIdAsync(
  vehicleId: number,
): Promise<ControllerResult<VehicleProfile | null>> {
  // TODO: Fetch matching VehicleProfile by vehicleId via DAL
  throw new Error("TODO: implement getVehicleProfileByIdAsync");
}

// Update changed fields on an existing vehicle profile (from the detail/edit screen)
export async function updateVehicleProfileAsync(
  vehicleId: number,
  updates: Partial<NewVehicleProfile>,
): Promise<ControllerResult<VehicleProfile>> {
  // TODO: Validate changed fields and update VehicleProfile row in SQLiteDAL
  throw new Error("TODO: implement updateVehicleProfileAsync");
}

// Update odometer mileage for a specific vehicle
export async function updateVehicleMileageAsync(
  vehicleId: number,
  currentMileage: number,
): Promise<ControllerResult<number>> {
  // TODO: Validate mileage >= 0, call updateVehicleMileage(vehicleId, currentMileage), and return updated mileage
  throw new Error("TODO: implement updateVehicleMileageAsync");
}

// Delete a vehicle profile by ID (and clear activeVehicleId if it was active)
export async function deleteVehicleProfileAsync(
  vehicleId: number,
): Promise<ControllerResult<void>> {
  // TODO: Delete VehicleProfile via SQLiteDAL; if activeVehicleId === vehicleId, clear or fallback active vehicle
  throw new Error("TODO: implement deleteVehicleProfileAsync");
}

// Load maintenance tasks linked to a specific vehicle (for detail/edit or task view)
export async function getVehicleMaintenanceTasksAsync(
  vehicleId: number,
): Promise<ControllerResult<MaintenanceTask[]>> {
  // TODO: Return getMaintenanceTasksByVehicleId(vehicleId) wrapped in ControllerResult
  throw new Error("TODO: implement getVehicleMaintenanceTasksAsync");
}
