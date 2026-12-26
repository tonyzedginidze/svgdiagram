import assert from "node:assert/strict";
import { availableParallelism, constants, getPriority, setPriority } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { localizedExample, renderDiagram } from "../dist/sdk.js";

async function checkExample(language, design) {
  const parameters = localizedExample(design, language);
  assert.ok(parameters?.title);
  const rendered = await renderDiagram({ design, parameters, language });
  assert.ok(rendered.svg.includes('lang="' + language + '"'));
  assert.ok(Buffer.byteLength(rendered.svg) <= 2000000);
  assert.deepEqual(rendered.repairs, []);
  const visible = rendered.svg.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ");
  assert.doesNotMatch(visible, /Schematic (shape|areas)|Equal-width periods|Very negative|Ordinal feelings|LEG 1/);
  if (["zh-Hans", "zh-Hant", "ja", "ko"].includes(language)) {
    assert.doesNotMatch(visible, /\b(VS|Total|ONLY|SHARED|to)\b/);
  }
}

if (!isMainThread) {
  const { language, designs } = workerData;
  // Keep the worker alive while a render awaits a dynamic import, including
  // when the runtime has no other pending events (Bun 1.5).
  parentPort.ref();
  try {
    for (const design of designs) {
      try {
        await checkExample(language, design);
      } catch (error) {
        throw new Error(`${language} / ${design}: ${error.message}`, { cause: error });
      }
      parentPort.postMessage(design);
    }
  } finally {
    parentPort.unref();
  }
}

export async function verifyExamples(language, designs) {
  const total = designs.length;
  const pending = new Set(designs);
  assert.ok(total > 0 && pending.size === total, "Expected unique template IDs");
  const count = Math.min(2, availableParallelism(), total);
  const workers = new Set();
  const started = Date.now();
  let lastReport = started;
  if (getPriority() < constants.priority.PRIORITY_BELOW_NORMAL) setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
  console.log(`[render] ${language} 0/${total} (${count} ${count === 1 ? "worker" : "workers"})`);

  // Split each language evenly because CJK fonts take longer to embed.
  try {
    await Promise.all(Array.from({ length: count }, (_, index) => new Promise((resolve, reject) => {
      const slice = designs.filter((_, i) => i % count === index);
      const worker = new Worker(new URL(import.meta.url), { workerData: { language, designs: slice } });
      workers.add(worker);
      worker.on("message", design => {
        if (!pending.delete(design)) return reject(new Error(`Unexpected result: ${language} / ${design}`));
        const now = Date.now();
        if (!pending.size || now - lastReport >= 5_000) {
          console.log(`[render] ${language} ${total - pending.size}/${total} (${Math.round((now - started) / 1000)}s)`);
          lastReport = now;
        }
      });
      worker.once("error", reject);
      worker.once("exit", code => {
        workers.delete(worker);
        if (code === 0) resolve();
        else reject(new Error(`${language} worker exited with code ${code}`));
      });
    })));
    assert.equal(pending.size, 0, `Missing ${language} renders: ${[...pending].join(", ")}`);
  } finally {
    // Only interrupt unfinished workers. In Bun, terminate() on an exited worker can wait forever.
    await Promise.all(Array.from(workers, worker => worker.terminate()));
  }
}
