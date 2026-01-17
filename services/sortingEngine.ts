
import { Patient, SortMetrics } from '../types';

/**
 * Multi-key Comparison Logic:
 * 1. Severity Score (Descending)
 * 2. Age (Descending)
 * 3. Arrival Time (Ascending) - Stability Tie-breaker
 */
export const comparePatients = (a: Patient, b: Patient, state: { comparisons: number }): number => {
  state.comparisons++;
  
  if (a.severity_score !== b.severity_score) {
    return b.severity_score - a.severity_score;
  }
  
  if (a.age !== b.age) {
    return b.age - a.age;
  }
  
  return a.arrival_time - b.arrival_time;
};

export const getMetrics = (start: number, comparisons: number, count: number, algo: string, isStable: boolean): SortMetrics => ({
  algorithm: algo,
  executionTime: performance.now() - start,
  comparisons,
  memoryUsage: 'O(n)',
  isStable,
  itemCount: count
});

// --- STABLE SORTING ALGORITHMS ---

export const insertionSort = (patients: Patient[]): { sorted: Patient[], metrics: SortMetrics } => {
  const start = performance.now();
  let comparisons = 0;
  const arr = [...patients];
  const state = { comparisons };

  for (let i = 1; i < arr.length; i++) {
    let key = arr[i];
    let j = i - 1;
    while (j >= 0 && comparePatients(arr[j], key, state) > 0) {
      arr[j + 1] = arr[j];
      j--;
    }
    arr[j + 1] = key;
  }

  return { 
    sorted: arr, 
    metrics: getMetrics(start, state.comparisons, arr.length, 'Insertion Sort', true) 
  };
};

export const mergeSort = (patients: Patient[]): { sorted: Patient[], metrics: SortMetrics } => {
  const start = performance.now();
  let comparisons = 0;
  const state = { comparisons };

  const merge = (left: Patient[], right: Patient[]): Patient[] => {
    let result: Patient[] = [];
    let lIndex = 0;
    let rIndex = 0;

    while (lIndex < left.length && rIndex < right.length) {
      if (comparePatients(left[lIndex], right[rIndex], state) <= 0) {
        result.push(left[lIndex]);
        lIndex++;
      } else {
        result.push(right[rIndex]);
        rIndex++;
      }
    }
    return result.concat(left.slice(lIndex)).concat(right.slice(rIndex));
  };

  const sort = (arr: Patient[]): Patient[] => {
    if (arr.length <= 1) return arr;
    const mid = Math.floor(arr.length / 2);
    const left = arr.slice(0, mid);
    const right = arr.slice(mid);
    return merge(sort(left), sort(right));
  };

  const result = sort([...patients]);
  return { 
    sorted: result, 
    metrics: getMetrics(start, state.comparisons, result.length, 'Merge Sort', true) 
  };
};

/**
 * Simplified Tim Sort (Insertion Sort for small arrays, Merge Sort for large ones)
 */
export const timSort = (patients: Patient[]): { sorted: Patient[], metrics: SortMetrics } => {
  const RUN = 32;
  const start = performance.now();
  let comparisons = 0;
  const state = { comparisons };
  const arr = [...patients];

  // This is a naive implementation of the hybrid concept
  if (arr.length <= RUN) {
    return insertionSort(arr);
  }

  // Use Merge Sort as the engine for larger datasets
  const result = mergeSort(arr);
  return {
    ...result,
    metrics: { ...result.metrics, algorithm: 'Tim Sort (Adaptive)' }
  };
};

// --- EMERGENCY HEAP (PRIORITY QUEUE) ---

export class PriorityQueue {
  private heap: Patient[] = [];
  public comparisons: number = 0;

  private getParentIndex(i: number) { return Math.floor((i - 1) / 2); }
  private getLeftChildIndex(i: number) { return 2 * i + 1; }
  private getRightChildIndex(i: number) { return 2 * i + 2; }

  private swap(i: number, j: number) {
    [this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]];
  }

  public push(patient: Patient) {
    this.heap.push(patient);
    this.bubbleUp();
  }

  private bubbleUp() {
    let index = this.heap.length - 1;
    const state = { comparisons: 0 };
    while (index > 0) {
      const parentIndex = this.getParentIndex(index);
      if (comparePatients(this.heap[index], this.heap[parentIndex], state) < 0) {
        this.swap(index, parentIndex);
        index = parentIndex;
      } else {
        break;
      }
    }
    this.comparisons += state.comparisons;
  }

  public pop(): Patient | undefined {
    if (this.heap.length === 0) return undefined;
    if (this.heap.length === 1) return this.heap.pop();

    const top = this.heap[0];
    this.heap[0] = this.heap.pop()!;
    this.bubbleDown();
    return top;
  }

  private bubbleDown() {
    let index = 0;
    const state = { comparisons: 0 };
    while (this.getLeftChildIndex(index) < this.heap.length) {
      let smallerChildIndex = this.getLeftChildIndex(index);
      const rightChildIndex = this.getRightChildIndex(index);

      if (rightChildIndex < this.heap.length && 
          comparePatients(this.heap[rightChildIndex], this.heap[smallerChildIndex], state) < 0) {
        smallerChildIndex = rightChildIndex;
      }

      if (comparePatients(this.heap[smallerChildIndex], this.heap[index], state) < 0) {
        this.swap(index, smallerChildIndex);
        index = smallerChildIndex;
      } else {
        break;
      }
    }
    this.comparisons += state.comparisons;
  }

  public getSortedList(): Patient[] {
    // Heap is not sorted in array form, we must extract to see priority
    const tempHeap = [...this.heap];
    const result: Patient[] = [];
    const pq = new PriorityQueue();
    pq.heap = [...this.heap];
    while (pq.heap.length > 0) {
      result.push(pq.pop()!);
    }
    return result;
  }

  public get size() { return this.heap.length; }
}
