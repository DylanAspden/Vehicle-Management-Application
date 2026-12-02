/**
 * FILE: @/engine/MaintenanceTask.ts
 * ROLE: Per-task usage, interval threshold status (FR-05), and next due targets (FR-07).
 *
 * INPUTS NEEDED:
 * - VehicleProfile (current_mileage)
 * - MaintenanceTask (distance_interval, time_interval, priority)
 * - ServiceRecord[] (filtered/sorted by task_id for latest service baseline)
 * - referenceDate (defaults to current Date)
 *
 * MILESTONES / CODE BLOCKS:
 * [M1] Find latest service record for task (or fall back to vehicle current_mileage & 0 months)
 * [M2] Compute distanceSince & monthsSince elapsed
 * [M3] Classify status ("OK" < 0.8x, "Upcoming" >= 0.8x, "Due" >= 1.0x, "Overdue" >= 1.2x on first triggered)
 * [M4] Compute overdueFactor (1x base overdue; 2x @ 1mo/1,000km, 5x @ 3mo/2,000km, 10x @ 5mo/5,000km)
 * [M5] Compute nextDueMileage & nextDueDate
 *
 * OUTPUT: EvaluatedMaintenanceTask (status, elapsed metrics, next due targets, overdueFactor)
 */
