import {
  Attachment,
  MaintenanceTask,
  NewAttachment,
  NewScheduledNotification,
  NewServiceRecord,
  ScheduledNotification,
  ServiceRecord,
  VehicleHealth,
  VehicleProfile,
} from "@/models";
import {
  getAllVehicleProfiles,
  getAttachmentsByServiceId,
  getMaintenanceTasksByVehicleId,
  getScheduledNotificationsByTaskId,
  getServiceRecordsByVehicleId,
  getVehicleHealthByVehicleId,
  insertAttachment,
  insertScheduledNotification,
  insertServiceRecord,
  updateVehicleMileage,
} from "@/database/SQLiteDAL";
import {
  ControllerResult,
  initializeSessionAsync,
  refreshVehicleAnalyticsAsync,
  resolveActiveVehicleAsync,
} from "./AppSessionController";

export interface DashboardOverview {
  vehicle: VehicleProfile | null;
  health: VehicleHealth | null;
  tasks: MaintenanceTask[];
  recentServices: ServiceRecord[];
}

// Load the full Dashboard overview for the currently active vehicle (or null if none selected)
export async function loadActiveDashboardAsync(): Promise<
  ControllerResult<DashboardOverview>
> {
  try {
    const activeRes = await resolveActiveVehicleAsync();
    if (!activeRes.ok) {
      return { ok: false, error: activeRes.error };
    }

    const vehicle = activeRes.data;
    if (!vehicle) {
      return {
        ok: true,
        data: {
          vehicle: null,
          health: null,
          tasks: [],
          recentServices: [],
        },
      };
    }

    const [health, tasks, recentServices] = await Promise.all([
      getVehicleHealthByVehicleId(vehicle.vehicle_id),
      getMaintenanceTasksByVehicleId(vehicle.vehicle_id),
      getServiceRecordsByVehicleId(vehicle.vehicle_id),
    ]);

    return {
      ok: true,
      data: {
        vehicle,
        health,
        tasks,
        recentServices,
      },
    };
  } catch {
    return {
      ok: false,
      error: "Could not load dashboard data from the database.",
    };
  }
}

// Initialize session/DB and load the active vehicle's Dashboard overview
export async function prepareDashboardScreenAsync(): Promise<
  ControllerResult<DashboardOverview>
> {
  const sessionRes = await initializeSessionAsync();
  if (!sessionRes.ok) {
    return { ok: false, error: sessionRes.error };
  }

  return loadActiveDashboardAsync();
}

// Fetch maintenance tasks for the active vehicle shown on the Dashboard
export async function getDashboardTasksAsync(
  vehicleId: number,
): Promise<ControllerResult<MaintenanceTask[]>> {
  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    return { ok: false, error: "Invalid vehicle selected." };
  }

  try {
    const tasks = await getMaintenanceTasksByVehicleId(vehicleId);
    return { ok: true, data: tasks };
  } catch {
    return {
      ok: false,
      error: "Could not load maintenance tasks for this vehicle.",
    };
  }
}

// Load service history records for a vehicle (newest first)
export async function getVehicleServiceHistoryAsync(
  vehicleId: number,
): Promise<ControllerResult<ServiceRecord[]>> {
  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    return { ok: false, error: "Invalid vehicle selected." };
  }

  try {
    const records = await getServiceRecordsByVehicleId(vehicleId);
    return { ok: true, data: records };
  } catch {
    return {
      ok: false,
      error: "Could not load service history for this vehicle.",
    };
  }
}

// Validate and update odometer mileage for a specific vehicle (must be strictly greater than current mileage)
export async function updateVehicleMileageAsync(
  vehicleId: number,
  currentMileage: number,
): Promise<ControllerResult<number>> {
  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    return { ok: false, error: "No active vehicle selected." };
  }

  const parsedMileage = Number(currentMileage);
  if (!Number.isFinite(parsedMileage) || parsedMileage < 0) {
    return {
      ok: false,
      error: "Enter a valid odometer reading of 0 km or greater.",
    };
  }

  const roundedMileage = Math.round(parsedMileage);

  try {
    const vehicles = await getAllVehicleProfiles();
    const existing = vehicles.find((v) => v.vehicle_id === vehicleId);

    if (!existing) {
      return { ok: false, error: "Vehicle profile could not be found." };
    }

    if (roundedMileage <= existing.current_mileage) {
      return {
        ok: false,
        error: `New mileage must be greater than the current reading (${existing.current_mileage.toLocaleString()} km).`,
      };
    }

    await updateVehicleMileage(vehicleId, roundedMileage);
    return { ok: true, data: roundedMileage };
  } catch {
    return {
      ok: false,
      error: "Could not update the vehicle's odometer mileage.",
    };
  }
}

// Validate service log inputs (mileage, task link, and ISO completion timestamp) before saving
function validateServiceRecordInput(
  input: NewServiceRecord,
  currentVehicleMileage: number,
): ControllerResult<NewServiceRecord> {
  // TODO: Validate task_id > 0, completion_date ISO string, and service_mileage >= 0
  throw new Error("TODO: implement validateServiceRecordInput");
}

// Convert stored ISO date-time strings into display-ready strings for Dashboard cards/history
function formatDashboardTimestamp(isoTimestamp: string): string {
  // TODO: Parse ISO string safely and return human-readable date/time for UI display
  throw new Error("TODO: implement formatDashboardTimestamp");
}

// Recalculate and persist health/schedule state for the active vehicle, then return updated health
export async function recalculateActiveVehicleHealthAsync(
  vehicleId: number,
): Promise<ControllerResult<VehicleHealth | null>> {
  // TODO: Trigger refreshVehicleAnalyticsAsync(vehicleId) and fetch updated VehicleHealth via DAL
  throw new Error("TODO: implement recalculateActiveVehicleHealthAsync");
}

// Log a completed ServiceRecord, optional Attachment, and refresh vehicle health
export async function logCompletedServiceAsync(
  input: NewServiceRecord,
  attachment?: Omit<NewAttachment, "service_id">,
): Promise<ControllerResult<ServiceRecord>> {
  // TODO: Validate input -> insertServiceRecord -> optional insertAttachment -> update mileage if needed -> recalculate health
  throw new Error("TODO: implement logCompletedServiceAsync");
}

// Load attachments linked to a specific service record
export async function getServiceAttachmentsAsync(
  serviceId: number,
): Promise<ControllerResult<Attachment[]>> {
  // TODO: Call getAttachmentsByServiceId(serviceId) wrapped in ControllerResult
  throw new Error("TODO: implement getServiceAttachmentsAsync");
}

// Fetch scheduled notifications/triggers for a maintenance task
export async function getTaskNotificationsAsync(
  taskId: number,
): Promise<ControllerResult<ScheduledNotification[]>> {
  // TODO: Call getScheduledNotificationsByTaskId(taskId) wrapped in ControllerResult
  throw new Error("TODO: implement getTaskNotificationsAsync");
}

// Record a scheduled notification trigger for a maintenance task
export async function createTaskNotificationAsync(
  notification: NewScheduledNotification,
): Promise<ControllerResult<ScheduledNotification>> {
  // TODO: Validate trigger date/mileage and call insertScheduledNotification(notification)
  throw new Error("TODO: implement createTaskNotificationAsync");
}
