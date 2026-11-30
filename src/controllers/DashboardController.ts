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
  refreshVehicleAnalyticsAsync,
  resolveActiveVehicleAsync,
} from "./AppSessionController";

export interface DashboardOverview {
  vehicle: VehicleProfile | null;
  health: VehicleHealth | null;
  tasks: MaintenanceTask[];
  recentServices: ServiceRecord[];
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

    const tasks = await getMaintenanceTasksByVehicleId(vehicle.vehicle_id);
    return {
      ok: true,
      data: {
        vehicle,
        health: null,
        tasks,
        recentServices: [],
      },
    };
  } catch (err) {
    console.error("Failed to load dashboard overview:", err);
    return { ok: false, error: "Could not load dashboard data." };
  }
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

// Load service history records for a vehicle (newest first)
export async function getVehicleServiceHistoryAsync(
  vehicleId: number,
): Promise<ControllerResult<ServiceRecord[]>> {
  // TODO: Call getServiceRecordsByVehicleId(vehicleId) wrapped in ControllerResult
  throw new Error("TODO: implement getVehicleServiceHistoryAsync");
}

// Load attachments linked to a specific service record
export async function getServiceAttachmentsAsync(
  serviceId: number,
): Promise<ControllerResult<Attachment[]>> {
  // TODO: Call getAttachmentsByServiceId(serviceId) wrapped in ControllerResult
  throw new Error("TODO: implement getServiceAttachmentsAsync");
}

// Fetch maintenance tasks for the active vehicle shown on the Dashboard
export async function getDashboardTasksAsync(
  vehicleId: number,
): Promise<ControllerResult<MaintenanceTask[]>> {
  // TODO: Call getMaintenanceTasksByVehicleId(vehicleId) wrapped in ControllerResult
  throw new Error("TODO: implement getDashboardTasksAsync");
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
