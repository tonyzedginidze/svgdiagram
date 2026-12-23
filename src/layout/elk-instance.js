import ELK from "elkjs/lib/elk-api.js";
import ELKBundled from "elkjs/lib/elk.bundled.js";
import { fileURLToPath } from "node:url";

// One ELK engine serves every layout. In Bun it runs in an unref'd Web Worker; in Node.js (which has no global Worker)
// it uses the bundled in-process engine so CLI runs exit cleanly.
let engine;
export function elk() {
  if (!engine) {
    engine = typeof Worker === "function"
      ? new ELK({
          workerUrl: fileURLToPath(import.meta.resolve("elkjs/lib/elk-worker.min.js")),
          workerFactory: (url) => {
            const worker = new Worker(url);
            worker.unref();
            return worker;
          },
        })
      : new ELKBundled();
  }
  return engine;
}
