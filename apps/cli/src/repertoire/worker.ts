/** Worker of `repertoire-report.ts` (started through `worker-boot.mjs`): one job per message. */
import { parentPort } from "node:worker_threads";
import { type RepertoireJob, runRepertoireJob } from "./measure.js";

parentPort?.on("message", (job: RepertoireJob) => {
  try {
    parentPort?.postMessage({ ok: true, result: runRepertoireJob(job) });
  } catch (e) {
    parentPort?.postMessage({ ok: false, error: e instanceof Error ? e.stack : String(e) });
  }
});
