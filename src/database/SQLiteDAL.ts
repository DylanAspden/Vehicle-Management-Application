import * as SQLite from "expo-sqlite";
import {
  Attachment,
  MaintenanceTask,
  NewAttachment,
  NewMaintenanceTask,
  NewScheduledNotification,
  NewServiceRecord,
  NewVehicleHealth,
  NewVehicleProfile,
  ScheduledNotification,
  ServiceRecord,
  VehicleHealth,
  VehicleProfile,
} from "@/models";

const DB_NAME = "vehicle_management.db";
let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

// Initialise the database
export async function initDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  if (!initPromise) {
    initPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync("PRAGMA foreign_keys = ON;");
      await createTables(db);
      dbInstance = db;
      return db;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }

  return initPromise;
}

// Create database tables
async function createTables(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    // VehicleProfile table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS VehicleProfile (
        vehicle_id INTEGER PRIMARY KEY AUTOINCREMENT,
        make TEXT NOT NULL,
        model TEXT NOT NULL,
        year INTEGER NOT NULL,
        current_mileage INTEGER NOT NULL DEFAULT 0,
        registration TEXT NOT NULL
      );
    `);

    // MaintenanceTask table linked to VehicleProfile
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS MaintenanceTask (
        task_id INTEGER PRIMARY KEY AUTOINCREMENT,
        vehicle_id INTEGER NOT NULL,
        task_name TEXT NOT NULL,
        distance_interval INTEGER NOT NULL,
        time_interval INTEGER NOT NULL,
        priority INTEGER NOT NULL,
        FOREIGN KEY (vehicle_id) REFERENCES VehicleProfile (vehicle_id) ON DELETE CASCADE
      );
    `);

    // ServiceRecord table linked to VehicleProfile (task_ids stored as JSON array string)
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS ServiceRecord (
        service_id INTEGER PRIMARY KEY AUTOINCREMENT,
        vehicle_id INTEGER NOT NULL,
        task_ids TEXT NOT NULL DEFAULT '[]',
        completion_date TEXT NOT NULL,
        service_mileage INTEGER NOT NULL,
        service_notes TEXT NOT NULL DEFAULT '',
        FOREIGN KEY (vehicle_id) REFERENCES VehicleProfile (vehicle_id) ON DELETE CASCADE
      );
    `);

    // Attachment table for local file URI location linked to ServiceRecord
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS Attachment (
        document_id INTEGER PRIMARY KEY AUTOINCREMENT,
        service_id INTEGER NOT NULL,
        format TEXT NOT NULL,
        file_location TEXT NOT NULL,
        FOREIGN KEY (service_id) REFERENCES ServiceRecord (service_id) ON DELETE CASCADE
      );
    `);

    // ScheduledNotification table linked to MaintenanceTask
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS ScheduledNotification (
        notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        trigger_date TEXT NOT NULL,
        trigger_mileage INTEGER NOT NULL,
        FOREIGN KEY (task_id) REFERENCES MaintenanceTask (task_id) ON DELETE CASCADE
      );
    `);

    // VehicleHealth table linked to VehicleProfile
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS VehicleHealth (
        health_id INTEGER PRIMARY KEY AUTOINCREMENT,
        vehicle_id INTEGER NOT NULL,
        current_score INTEGER NOT NULL,
        condition_label TEXT NOT NULL,
        last_calculated TEXT NOT NULL,
        FOREIGN KEY (vehicle_id) REFERENCES VehicleProfile (vehicle_id) ON DELETE CASCADE
      );
    `);
  });
}

// VehicleProfile queries
// Insert a new VehicleProfile and return with its generated vehicle_id
export async function insertVehicleProfile(
  profile: NewVehicleProfile,
): Promise<VehicleProfile> {
  const db = await initDatabase();
  const result = await db.runAsync(
    `INSERT INTO VehicleProfile (make, model, year, current_mileage, registration)
     VALUES (?, ?, ?, ?, ?);`,
    [
      profile.make,
      profile.model,
      profile.year,
      profile.current_mileage,
      profile.registration,
    ],
  );

  return {
    vehicle_id: Number(result.lastInsertRowId),
    ...profile,
  };
}

// Fetch all VehicleProfile records
export async function getAllVehicleProfiles(): Promise<VehicleProfile[]> {
  const db = await initDatabase();
  return db.getAllAsync<VehicleProfile>(
    `SELECT vehicle_id, make, model, year, current_mileage, registration
     FROM VehicleProfile
     ORDER BY vehicle_id DESC;`,
  );
}

// Update current_mileage for a specific vehicle
export async function updateVehicleMileage(
  vehicleId: number,
  currentMileage: number,
): Promise<void> {
  const db = await initDatabase();
  await db.runAsync(
    `UPDATE VehicleProfile
     SET current_mileage = ?
     WHERE vehicle_id = ?;`,
    [currentMileage, vehicleId],
  );
}

// Delete a VehicleProfile row by vehicle_id
export async function deleteVehicleProfile(vehicleId: number): Promise<void> {
  const db = await initDatabase();
  await db.runAsync(
    `DELETE FROM VehicleProfile
     WHERE vehicle_id = ?;`,
    [vehicleId],
  );
}

// MaintenanceTask Queries
// Insert a single MaintenanceTask and return it with its generated task_id
export async function insertMaintenanceTask(
  task: NewMaintenanceTask,
): Promise<MaintenanceTask> {
  const db = await initDatabase();
  const result = await db.runAsync(
    `INSERT INTO MaintenanceTask (vehicle_id, task_name, distance_interval, time_interval, priority)
     VALUES (?, ?, ?, ?, ?);`,
    [
      task.vehicle_id,
      task.task_name,
      task.distance_interval,
      task.time_interval,
      task.priority,
    ],
  );

  return {
    task_id: Number(result.lastInsertRowId),
    ...task,
  };
}

// Fetch all MaintenanceTask rows for a vehicle
export async function getMaintenanceTasksByVehicleId(
  vehicleId: number,
): Promise<MaintenanceTask[]> {
  const db = await initDatabase();
  return db.getAllAsync<MaintenanceTask>(
    `SELECT task_id, vehicle_id, task_name, distance_interval, time_interval, priority
     FROM MaintenanceTask
     WHERE vehicle_id = ?
     ORDER BY priority DESC, task_id ASC;`,
    [vehicleId],
  );
}

// Insert multiple MaintenanceTask rows in a single transaction
export async function insertMaintenanceTasksBatch(
  tasks: NewMaintenanceTask[],
): Promise<void> {
  const db = await initDatabase();
  await db.withTransactionAsync(async () => {
    for (const task of tasks) {
      await db.runAsync(
        `INSERT INTO MaintenanceTask (vehicle_id, task_name, distance_interval, time_interval, priority)
         VALUES (?, ?, ?, ?, ?);`,
        [
          task.vehicle_id,
          task.task_name,
          task.distance_interval,
          task.time_interval,
          task.priority,
        ],
      );
    }
  });
}

// Converts a raw SQLite ServiceRecord row into a typed ServiceRecord with task_ids as number[]
function normalizeServiceRecord(row: {
  service_id: number;
  vehicle_id: number;
  task_ids: string | number[];
  completion_date: string;
  service_mileage: number;
  service_notes: string;
}): ServiceRecord {
  let parsedIds: number[] = [];
  if (Array.isArray(row.task_ids)) {
    parsedIds = row.task_ids
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0);
  } else if (typeof row.task_ids === "string" && row.task_ids.trim()) {
    try {
      const raw: unknown = JSON.parse(row.task_ids);
      if (Array.isArray(raw)) {
        parsedIds = raw.map(Number).filter((n) => Number.isInteger(n) && n > 0);
      }
    } catch {
      parsedIds = [];
    }
  }

  return {
    service_id: row.service_id,
    vehicle_id: row.vehicle_id,
    task_ids: parsedIds,
    completion_date: row.completion_date,
    service_mileage: row.service_mileage,
    service_notes: row.service_notes,
  };
}

// ServiceRecord queries
// Insert a new ServiceRecord and return it with its generated service_id
export async function insertServiceRecord(
  record: NewServiceRecord,
): Promise<ServiceRecord> {
  const db = await initDatabase();
  const result = await db.runAsync(
    `INSERT INTO ServiceRecord (vehicle_id, task_ids, completion_date, service_mileage, service_notes)
     VALUES (?, ?, ?, ?, ?);`,
    [
      record.vehicle_id,
      record.task_ids ? JSON.stringify(record.task_ids) : "[]",
      record.completion_date,
      record.service_mileage,
      record.service_notes,
    ],
  );

  return {
    service_id: Number(result.lastInsertRowId),
    ...record,
  };
}

// Fetch all ServiceRecord rows for a vehicle (newest first)
export async function getServiceRecordsByVehicleId(
  vehicleId: number,
): Promise<ServiceRecord[]> {
  const db = await initDatabase();
  const rows = await db.getAllAsync<{
    service_id: number;
    vehicle_id: number;
    task_ids: string;
    completion_date: string;
    service_mileage: number;
    service_notes: string;
  }>(
    `SELECT service_id, vehicle_id, task_ids, completion_date, service_mileage, service_notes
     FROM ServiceRecord
     WHERE vehicle_id = ?
     ORDER BY completion_date DESC, service_id DESC;`,
    [vehicleId],
  );
  return rows.map(normalizeServiceRecord);
}

// Delete an Attachment row by document_id (used if file/manifest persistence fails mid-flow)
export async function deleteAttachmentById(documentId: number): Promise<void> {
  const db = await initDatabase();
  await db.runAsync(
    `DELETE FROM Attachment
     WHERE document_id = ?;`,
    [documentId],
  );
}

// Delete a service record and any attachments linked to it
export async function deleteServiceRecordById(
  serviceId: number,
): Promise<void> {
  const db = await initDatabase();
  await db.runAsync(`DELETE FROM Attachment WHERE service_id = ?;`, [
    serviceId,
  ]);
  await db.runAsync(`DELETE FROM ServiceRecord WHERE service_id = ?;`, [
    serviceId,
  ]);
}

// Delete a maintenance task and its scheduled notifications
export async function deleteMaintenanceTaskById(taskId: number): Promise<void> {
  const db = await initDatabase();
  await db.runAsync(`DELETE FROM ScheduledNotification WHERE task_id = ?;`, [
    taskId,
  ]);
  await db.runAsync(`DELETE FROM MaintenanceTask WHERE task_id = ?;`, [taskId]);
}

// VehicleHealth queries
// Fetch the VehicleHealth row for a given vehicle_id (or null if none exists yet)
export async function getVehicleHealthByVehicleId(
  vehicleId: number,
): Promise<VehicleHealth | null> {
  const db = await initDatabase();
  return db.getFirstAsync<VehicleHealth>(
    `SELECT health_id, vehicle_id, current_score, condition_label, last_calculated
     FROM VehicleHealth
     WHERE vehicle_id = ?;`,
    [vehicleId],
  );
}

// Insert or update the VehicleHealth record for a vehicle_id
export async function upsertVehicleHealth(
  health: NewVehicleHealth,
): Promise<VehicleHealth> {
  const db = await initDatabase();
  const existing = await getVehicleHealthByVehicleId(health.vehicle_id);

  if (existing) {
    await db.runAsync(
      `UPDATE VehicleHealth
       SET current_score = ?, condition_label = ?, last_calculated = ?
       WHERE vehicle_id = ?;`,
      [
        health.current_score,
        health.condition_label,
        health.last_calculated,
        health.vehicle_id,
      ],
    );

    return {
      health_id: existing.health_id,
      ...health,
    };
  }

  const result = await db.runAsync(
    `INSERT INTO VehicleHealth (vehicle_id, current_score, condition_label, last_calculated)
     VALUES (?, ?, ?, ?);`,
    [
      health.vehicle_id,
      health.current_score,
      health.condition_label,
      health.last_calculated,
    ],
  );

  return {
    health_id: Number(result.lastInsertRowId),
    ...health,
  };
}

// Misc queries
// Insert an Attachment row storing a local file URI for a ServiceRecord
export async function insertAttachment(
  attachment: NewAttachment,
): Promise<Attachment> {
  const db = await initDatabase();
  const result = await db.runAsync(
    `INSERT INTO Attachment (service_id, format, file_location)
     VALUES (?, ?, ?);`,
    [attachment.service_id, attachment.format, attachment.file_location],
  );

  return {
    document_id: Number(result.lastInsertRowId),
    ...attachment,
  };
}

// Fetch all Attachment rows for a ServiceRecord
export async function getAttachmentsByServiceId(
  serviceId: number,
): Promise<Attachment[]> {
  const db = await initDatabase();
  return db.getAllAsync<Attachment>(
    `SELECT document_id, service_id, format, file_location
     FROM Attachment
     WHERE service_id = ?
     ORDER BY document_id ASC;`,
    [serviceId],
  );
}

// Insert a ScheduledNotification row linked to a MaintenanceTask
export async function insertScheduledNotification(
  notification: NewScheduledNotification,
): Promise<ScheduledNotification> {
  const db = await initDatabase();
  const result = await db.runAsync(
    `INSERT INTO ScheduledNotification (task_id, trigger_date, trigger_mileage)
     VALUES (?, ?, ?);`,
    [
      notification.task_id,
      notification.trigger_date,
      notification.trigger_mileage,
    ],
  );

  return {
    notification_id: Number(result.lastInsertRowId),
    ...notification,
  };
}

// Fetch ScheduledNotification rows for a MaintenanceTask
export async function getScheduledNotificationsByTaskId(
  taskId: number,
): Promise<ScheduledNotification[]> {
  const db = await initDatabase();
  return db.getAllAsync<ScheduledNotification>(
    `SELECT notification_id, task_id, trigger_date, trigger_mileage
     FROM ScheduledNotification
     WHERE task_id = ?
     ORDER BY notification_id ASC;`,
    [taskId],
  );
}
