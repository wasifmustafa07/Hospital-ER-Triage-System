
export enum QueueType {
  EMERGENCY = 'Emergency',
  NORMAL = 'Normal',
  OBSERVATION = 'Observation'
}

export interface Patient {
  patient_id: number;
  severity_score: number;
  arrival_time: number; // Timestamp in ms
  age: number;
  queue_type: QueueType;
  displayName: string; // To help visualize stability
}

export interface SortMetrics {
  algorithm: string;
  executionTime: number; // in ms
  comparisons: number;
  memoryUsage: string;
  isStable: boolean;
  itemCount: number;
}

export enum AlgorithmType {
  MERGE_SORT = 'Merge Sort',
  INSERTION_SORT = 'Insertion Sort',
  TIM_SORT = 'Tim Sort',
  HEAP_SORT = 'Heap Sort (Priority Queue)'
}
