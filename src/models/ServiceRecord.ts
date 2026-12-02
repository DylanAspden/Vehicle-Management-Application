export interface ServiceRecord {
  service_id: number;
  vehicle_id: number;
  task_ids: number[];
  completion_date: string;
  service_mileage: number;
  service_notes: string;
}

export type NewServiceRecord = Omit<ServiceRecord, "service_id">;
