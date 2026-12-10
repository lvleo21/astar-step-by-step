/**
 * Binary min-heap of open-list entries ordered by (priority, h, seq).
 * `seq` is a monotonically increasing insertion counter so equal entries
 * pop in FIFO order and the search is fully deterministic.
 */
export class PriorityQueue {
  #heap = [];

  get size() {
    return this.#heap.length;
  }

  /** @param {{cell: number, priority: number, h: number, seq: number}} entry */
  push(entry) {
    this.#heap.push(entry);
    this.#siftUp(this.#heap.length - 1);
  }

  pop() {
    const heap = this.#heap;
    if (heap.length === 0) return undefined;
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      this.#siftDown(0);
    }
    return top;
  }

  static #less(a, b) {
    const EPS = 1e-9;
    if (Math.abs(a.priority - b.priority) > EPS) return a.priority < b.priority;
    if (Math.abs(a.h - b.h) > EPS) return a.h < b.h;
    return a.seq < b.seq;
  }

  #siftUp(i) {
    const heap = this.#heap;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!PriorityQueue.#less(heap[i], heap[parent])) break;
      [heap[i], heap[parent]] = [heap[parent], heap[i]];
      i = parent;
    }
  }

  #siftDown(i) {
    const heap = this.#heap;
    for (;;) {
      const left = 2 * i + 1;
      const right = left + 1;
      let smallest = i;
      if (left < heap.length && PriorityQueue.#less(heap[left], heap[smallest])) smallest = left;
      if (right < heap.length && PriorityQueue.#less(heap[right], heap[smallest])) smallest = right;
      if (smallest === i) return;
      [heap[i], heap[smallest]] = [heap[smallest], heap[i]];
      i = smallest;
    }
  }
}
