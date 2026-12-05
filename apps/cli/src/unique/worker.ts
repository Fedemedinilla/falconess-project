/** Worker of `unique-report.ts` (started through `worker-boot.mjs`): one job per message. */
import { parentPort } from "node:worker_threads";
import { runUniqueJob, type UniqueJob } from "./measure.js";

parentPort?.on("message", (job: UniqueJob) => {
  try {
    parentPort?.postMessage({ ok: true, result: runUniqueJob(job) });
  } catch (e) {
    parentPort?.postMessage({ ok: false, error: e instanceof Error ? e.stack : String(e) });
  }
});
