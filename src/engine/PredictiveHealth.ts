/**
 * FILE: @/engine/PredictiveHealth.ts
 * ROLE: Vehicle health score calculation (FR-06), notification payloads (FR-07), and evaluation runner.
 *
 * INPUTS NEEDED:
 * - VehicleProfile & MaintenanceTask[] & ServiceRecord[]
 * - EvaluatedMaintenanceTask[] (from @/engine/MaintenanceTask.ts)
 *
 * MILESTONES / CODE BLOCKS:
 * [M1] Calculate penalty per overdue task: penalty = task.priority * task.overdueFactor
 * [M2] Sum penalties & compute healthScore = Math.max(0, Math.min(100, 100 - totalPenalty))
 * [M3] Map healthScore to condition_label & build NewVehicleHealth payload
 * [M4] Build NewScheduledNotification payloads for Upcoming/Due/Overdue tasks
 * [M5] Orchestrate full vehicle evaluation & record elapsedMs (< 500ms NFR target)
 *
 * OUTPUT: VehicleEvaluationResult -> persisted via SQLiteDAL & rendered on Dashboard
 */
