import {
  MaintenanceTask,
  NewScheduledNotification,
  NewVehicleHealth,
  ServiceRecord,
  VehicleProfile,
} from "@/models";
import {
  EvaluatedMaintenanceTask,
  evaluateMaintenanceTask,
} from "./MaintenanceTask";

// Condition bands derived from the clamped 0-100 vehicle health score
export type VehicleConditionLabel =
  | "Excellent"
  | "Good"
  | "Fair"
  | "Needs Attention"
  | "Critical";

// Complete evaluation output for a vehicle's health score, task states, and due triggers
export interface VehicleEvaluationResult {
  vehicleId: number;
  health: NewVehicleHealth;
  tasks: EvaluatedMaintenanceTask[];
  notifications: NewScheduledNotification[];
  elapsedMs: number;
}

// Calculates penalty for an overdue task (priority * overdueFactor); non-overdue tasks incur 0
function calculateTaskPenalty(evaluated: EvaluatedMaintenanceTask): number {
  if (evaluated.status !== "Overdue" || evaluated.overdueFactor <= 0) {
    return 0;
  }

  const priority = Math.max(
    1,
    Math.min(5, Number(evaluated.task.priority) || 1),
  );
  return priority * evaluated.overdueFactor;
}

// Subtracts total penalty from 100 and clamps the resulting health score to 0-100
function calculateClampedHealthScore(totalPenalty: number): number {
  const rawScore = 100 - Math.max(0, totalPenalty);
  return Math.max(0, Math.min(100, Math.round(rawScore)));
}

// Maps a 0-100 health score to its corresponding vehicle condition label
function mapHealthConditionLabel(score: number): VehicleConditionLabel {
  if (score >= 90) return "Excellent";
  if (score >= 75) return "Good";
  if (score >= 50) return "Fair";
  if (score >= 25) return "Needs Attention";
  return "Critical";
}

// Builds notification payloads for tasks that are Upcoming, Due, or Overdue
function buildNotificationPayloads(
  evaluatedTasks: EvaluatedMaintenanceTask[],
): NewScheduledNotification[] {
  return evaluatedTasks
    .filter((item) => item.status !== "OK")
    .map((item) => ({
      task_id: item.task.task_id,
      trigger_date: item.nextDueDate,
      trigger_mileage: item.nextDueMileage,
    }));
}

// Evaluates all tasks for a vehicle, computes health score and condition, and measures runtime
export function evaluateVehicleHealth(
  vehicle: VehicleProfile,
  tasks: MaintenanceTask[],
  serviceRecords: ServiceRecord[],
  referenceDate: Date = new Date(),
): VehicleEvaluationResult {
  const startTime =
    typeof performance !== "undefined" && typeof performance.now === "function"
      ? performance.now()
      : Date.now();

  const evaluatedTasks = tasks.map((task) =>
    evaluateMaintenanceTask(vehicle, task, serviceRecords, referenceDate),
  );

  const totalPenalty = evaluatedTasks.reduce(
    (sum, item) => sum + calculateTaskPenalty(item),
    0,
  );

  const score = calculateClampedHealthScore(totalPenalty);
  const conditionLabel = mapHealthConditionLabel(score);

  const health: NewVehicleHealth = {
    vehicle_id: vehicle.vehicle_id,
    current_score: score,
    condition_label: conditionLabel,
    last_calculated: referenceDate.toISOString(),
  };

  const notifications = buildNotificationPayloads(evaluatedTasks);

  const endTime =
    typeof performance !== "undefined" && typeof performance.now === "function"
      ? performance.now()
      : Date.now();

  return {
    vehicleId: vehicle.vehicle_id,
    health,
    tasks: evaluatedTasks,
    notifications,
    elapsedMs: Number((endTime - startTime).toFixed(2)),
  };
}
