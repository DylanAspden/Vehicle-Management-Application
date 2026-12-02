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
  deleteMaintenanceTaskById,
  deleteServiceRecordById,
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
import {
  AttachmentSourceInput,
  removeSavedAttachmentAsync,
  saveAttachmentToDedicatedStorageAsync,
  validateAttachmentFileAsync,
} from "@/services/AttachmentService";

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
    await refreshVehicleAnalyticsAsync(vehicleId);
    return { ok: true, data: roundedMileage };
  } catch {
    return {
      ok: false,
      error: "Could not update the vehicle's odometer mileage.",
    };
  }
}

// Validate service log inputs before writing to storage or SQLite
export function validateServiceRecordInput(
  input: NewServiceRecord,
): ControllerResult<NewServiceRecord> {
  const vehicleId = Number(input.vehicle_id);
  const rawTaskIds = Array.isArray(input.task_ids) ? input.task_ids : [];
  const taskIds = Array.from(
    new Set(
      rawTaskIds
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  );
  const serviceMileage = Number(input.service_mileage);
  const completionDate = String(input.completion_date ?? "").trim();
  const serviceNotes = String(input.service_notes ?? "").trim();

  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    return {
      ok: false,
      error: "Select a valid vehicle before logging service.",
    };
  }

  if (taskIds.length === 0) {
    return {
      ok: false,
      error: "Select at least one maintenance task for this service.",
    };
  }

  if (!completionDate || Number.isNaN(Date.parse(completionDate))) {
    return { ok: false, error: "Enter a valid service completion date." };
  }

  if (!Number.isFinite(serviceMileage) || serviceMileage < 0) {
    return {
      ok: false,
      error: "Service mileage must be 0 km or greater.",
    };
  }

  return {
    ok: true,
    data: {
      vehicle_id: vehicleId,
      task_ids: taskIds,
      completion_date: completionDate,
      service_mileage: Math.round(serviceMileage),
      service_notes: serviceNotes,
    },
  };
}

export interface LoggedServiceResult {
  serviceRecord: ServiceRecord;
  attachment: Attachment | null;
  attachmentWarning: string | null;
  updatedMileage: number | null;
}

// Validate inputs, save ServiceRecord first, then persist & link optional Attachment safely
export async function logCompletedServiceAsync(
  input: NewServiceRecord,
  attachmentFile?: AttachmentSourceInput | null,
): Promise<ControllerResult<LoggedServiceResult>> {
  const validation = validateServiceRecordInput(input);
  if (!validation.ok) {
    return validation;
  }

  const cleanInput = validation.data;
  const hasAttachment = Boolean(attachmentFile?.uri?.trim());

  // Pre-validate attachment before writing ServiceRecord so invalid files fail fast
  if (hasAttachment && attachmentFile) {
    try {
      await validateAttachmentFileAsync(attachmentFile);
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error && err.message
            ? err.message
            : "Selected attachment is invalid.",
      };
    }
  }

  try {
    // 1. Save ServiceRecord first so we have a real service_id
    const serviceRecord = await insertServiceRecord(cleanInput);

    let attachmentRow: Attachment | null = null;
    let attachmentWarning: string | null = null;

    // 2. Save file + manifest, then link in SQLite Attachment table with rollback safety
    if (hasAttachment && attachmentFile) {
      let savedFile: Awaited<
        ReturnType<typeof saveAttachmentToDedicatedStorageAsync>
      > | null = null;

      try {
        savedFile = await saveAttachmentToDedicatedStorageAsync(
          attachmentFile,
          {
            vehicleId: cleanInput.vehicle_id,
            taskId: cleanInput.task_ids[0],
            serviceId: serviceRecord.service_id,
          },
        );

        const newAttachment: NewAttachment = {
          service_id: serviceRecord.service_id,
          format: savedFile.format,
          file_location: savedFile.fileLocation,
        };
        attachmentRow = await insertAttachment(newAttachment);
      } catch (err) {
        if (savedFile) {
          await removeSavedAttachmentAsync(
            savedFile.fileLocation,
            savedFile.recoveryEntry.storedFileName,
          ).catch(() => {});
        }
        attachmentWarning =
          err instanceof Error && err.message
            ? `Service logged, but attachment could not be saved: ${err.message}`
            : "Service logged, but attachment could not be saved.";
      }
    }

    // 3. Update vehicle odometer if logged service mileage is higher
    let updatedMileage: number | null = null;
    const vehicles = await getAllVehicleProfiles();
    const vehicle = vehicles.find(
      (v) => v.vehicle_id === cleanInput.vehicle_id,
    );
    if (vehicle && cleanInput.service_mileage > vehicle.current_mileage) {
      await updateVehicleMileage(
        cleanInput.vehicle_id,
        cleanInput.service_mileage,
      );
      updatedMileage = cleanInput.service_mileage;
    }

    await refreshVehicleAnalyticsAsync(cleanInput.vehicle_id);

    return {
      ok: true,
      data: {
        serviceRecord,
        attachment: attachmentRow,
        attachmentWarning,
        updatedMileage,
      },
    };
  } catch {
    return {
      ok: false,
      error: "Could not save the service record.",
    };
  }
}

// Recalculate and persist health/schedule state for the active vehicle, then return updated health
export async function recalculateActiveVehicleHealthAsync(
  vehicleId: number,
): Promise<ControllerResult<VehicleHealth | null>> {
  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    return { ok: false, error: "Invalid vehicle selected for health check." };
  }

  try {
    const refreshRes = await refreshVehicleAnalyticsAsync(vehicleId);
    if (!refreshRes.ok) {
      return { ok: false, error: refreshRes.error };
    }

    const health = await getVehicleHealthByVehicleId(vehicleId);
    return { ok: true, data: health };
  } catch {
    return {
      ok: false,
      error: "Could not recalculate vehicle health.",
    };
  }
}

// Load attachments linked to a specific service record
export async function getServiceAttachmentsAsync(
  serviceId: number,
): Promise<ControllerResult<Attachment[]>> {
  if (!Number.isInteger(serviceId) || serviceId <= 0) {
    return { ok: false, error: "Invalid service record selected." };
  }

  try {
    const attachments = await getAttachmentsByServiceId(serviceId);
    return { ok: true, data: attachments };
  } catch {
    return {
      ok: false,
      error: "Could not load attachments for this service record.",
    };
  }
}

// Deferred notification helpers (kept stubbed until notification scheduling is added)
export async function getTaskNotificationsAsync(
  _taskId: number,
): Promise<ControllerResult<ScheduledNotification[]>> {
  return { ok: true, data: [] };
}

export async function createTaskNotificationAsync(
  _notification: NewScheduledNotification,
): Promise<ControllerResult<ScheduledNotification>> {
  throw new Error("Notification scheduling deferred.");
}

// Delete a service record (and clean up any linked local attachment files)
export async function deleteServiceRecordAsync(
  serviceId: number,
  vehicleId?: number,
): Promise<ControllerResult<void>> {
  if (!Number.isInteger(serviceId) || serviceId <= 0) {
    return { ok: false, error: "Invalid service record selected." };
  }

  try {
    const linkedAttachments = await getAttachmentsByServiceId(serviceId);
    for (const att of linkedAttachments) {
      const fileName = att.file_location.split("/").pop() ?? "";
      await removeSavedAttachmentAsync(att.file_location, fileName).catch(
        () => {},
      );
    }

    await deleteServiceRecordById(serviceId);

    if (vehicleId && Number.isInteger(vehicleId) && vehicleId > 0) {
      await refreshVehicleAnalyticsAsync(vehicleId);
    }

    return { ok: true, data: undefined };
  } catch {
    return { ok: false, error: "Could not delete the service record." };
  }
}

// Delete a maintenance task for a vehicle
export async function deleteMaintenanceTaskAsync(
  taskId: number,
  vehicleId?: number,
): Promise<ControllerResult<void>> {
  if (!Number.isInteger(taskId) || taskId <= 0) {
    return { ok: false, error: "Invalid maintenance task selected." };
  }

  try {
    await deleteMaintenanceTaskById(taskId);

    if (vehicleId && Number.isInteger(vehicleId) && vehicleId > 0) {
      await refreshVehicleAnalyticsAsync(vehicleId);
    }

    return { ok: true, data: undefined };
  } catch {
    return { ok: false, error: "Could not delete the maintenance task." };
  }
}
