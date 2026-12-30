import { workerData, parentPort } from 'node:worker_threads';
import { reserve } from '../src/lib/server/studio.ts';
const ready = new Int32Array(workerData.gate);
parentPort!.postMessage('ready');
Atomics.wait(ready, 0, 0);
try {
  const booking = reserve(workerData.visitor, workerData.form);
  parentPort!.postMessage({ booking });
} catch (error) {
  parentPort!.postMessage({ error: (error as Error).message });
}
