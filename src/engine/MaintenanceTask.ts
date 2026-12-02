import { MaintenanceTask, ServiceRecord, VehicleProfile } from "@/models";

// Possible maintenance states based on distance or time progress against a task's interval
export type MaintenanceStatus = "OK" | "Upcoming" | "Due" | "Overdue";

// Full evaluation output for a single maintenance task
export interface EvaluatedMaintenanceTask {
  task: MaintenanceTask;
  status: MaintenanceStatus;
  distanceSince: number;
  monthsSince: number;
  nextDueMileage: number;
  nextDueDate: string;
  overdueFactor: number;
}

// Parses a YYYY-MM-DD date string safely in local time to avoid UTC day-shift bugs
function parseIsoDateLocal(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    const parsed = new Date(isoDate);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

// Finds the latest service log containing this task_id and calculates elapsed km and months since then
export function calculateTaskElapsed(
  vehicle: VehicleProfile,
  task: MaintenanceTask,
  records: ServiceRecord[],
  referenceDate: Date = new Date(),
): {
  distanceSince: number;
  monthsSince: number;
  baselineMileage: number;
  baselineDateIso: string | null;
} {
  const taskRecords = records
    .filter(
      (r) => Array.isArray(r.task_ids) && r.task_ids.includes(task.task_id),
    )
    .sort((a, b) => {
      const dateDiff =
        new Date(b.completion_date).getTime() -
        new Date(a.completion_date).getTime();
      return dateDiff !== 0 ? dateDiff : b.service_id - a.service_id;
    });

  const latestTaskRecord = taskRecords[0];

  if (!latestTaskRecord) {
    return {
      distanceSince: 0,
      monthsSince: 0,
      baselineMileage: vehicle.current_mileage,
      baselineDateIso: null,
    };
  }

  const distanceSince = Math.max(
    0,
    vehicle.current_mileage - latestTaskRecord.service_mileage,
  );
  const lastDate = parseIsoDateLocal(latestTaskRecord.completion_date);
  const msDiff = lastDate
    ? Math.max(0, referenceDate.getTime() - lastDate.getTime())
    : 0;
  const monthsSince = lastDate ? msDiff / (1000 * 60 * 60 * 24 * 30.4375) : 0;

  return {
    distanceSince,
    monthsSince,
    baselineMileage: latestTaskRecord.service_mileage,
    baselineDateIso: latestTaskRecord.completion_date,
  };
}

// Classifies task status using whichever interval ratio (distance or time) hits the threshold first
function classifyTaskStatus(
  distanceSince: number,
  distanceInterval: number,
  monthsSince: number,
  timeInterval: number,
): MaintenanceStatus {
  const distanceRatio =
    distanceInterval > 0 ? distanceSince / distanceInterval : 0;
  const timeRatio = timeInterval > 0 ? monthsSince / timeInterval : 0;
  const maxRatio = Math.max(distanceRatio, timeRatio);

  if (maxRatio >= 1.2) return "Overdue";
  if (maxRatio >= 1.0) return "Due";
  if (maxRatio >= 0.8) return "Upcoming";
  return "OK";
}

// Calculates the overdue multiplier for tasks in the "Overdue" state
function calculateOverdueFactor(
  status: MaintenanceStatus,
  distanceSince: number,
  distanceInterval: number,
  monthsSince: number,
  timeInterval: number,
): number {
  if (status !== "Overdue") return 0;

  const overdueKm = Math.max(0, distanceSince - distanceInterval);
  const overdueMonths = Math.max(0, monthsSince - timeInterval);

  let factor = 1;

  if (overdueKm >= 5000 || overdueMonths >= 5) {
    factor = Math.max(factor, 10);
  } else if (overdueKm >= 2000 || overdueMonths >= 3) {
    factor = Math.max(factor, 5);
  } else if (overdueKm >= 1000 || overdueMonths >= 1) {
    factor = Math.max(factor, 2);
  }

  return factor;
}

// Calculates the next due odometer reading and ISO due date from the baseline
function calculateNextDueTargets(
  task: MaintenanceTask,
  baselineMileage: number,
  baselineDateIso: string | null,
  referenceDate: Date,
): { nextDueMileage: number; nextDueDate: string } {
  const nextDueMileage = baselineMileage + Math.max(0, task.distance_interval);

  const baseDate = baselineDateIso
    ? (parseIsoDateLocal(baselineDateIso) ?? referenceDate)
    : referenceDate;
  const dueDate = new Date(baseDate);
  dueDate.setMonth(dueDate.getMonth() + Math.max(0, task.time_interval));

  return {
    nextDueMileage,
    nextDueDate: dueDate.toISOString().slice(0, 10),
  };
}

// Runs the per-task evaluation pipeline in order: elapsed -> status -> overdue factor -> next due targets
export function evaluateMaintenanceTask(
  vehicle: VehicleProfile,
  task: MaintenanceTask,
  records: ServiceRecord[],
  referenceDate: Date = new Date(),
): EvaluatedMaintenanceTask {
  const { distanceSince, monthsSince, baselineMileage, baselineDateIso } =
    calculateTaskElapsed(vehicle, task, records, referenceDate);

  const status = classifyTaskStatus(
    distanceSince,
    task.distance_interval,
    monthsSince,
    task.time_interval,
  );

  const overdueFactor = calculateOverdueFactor(
    status,
    distanceSince,
    task.distance_interval,
    monthsSince,
    task.time_interval,
  );

  const { nextDueMileage, nextDueDate } = calculateNextDueTargets(
    task,
    baselineMileage,
    baselineDateIso,
    referenceDate,
  );

  return {
    task,
    status,
    distanceSince,
    monthsSince,
    nextDueMileage,
    nextDueDate,
    overdueFactor,
  };
}
