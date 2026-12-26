import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const [action, ...args] = process.argv.slice(2);
const { name, version } = JSON.parse(await readFile("package.json", "utf8"));
const filename = `${name}-${version}.tgz`;
const releases = resolve("releases");
const archive = join(releases, filename);
const checksum = join(releases, `${name}-${version}.sha256`);

function npm(...commands) {
  execFileSync(process.execPath, [process.env.npm_execpath, ...commands], { stdio: "inherit" });
}

async function digest(path) {
  const hash = createHash("sha256").update(await readFile(path)).digest("hex");
  return `${hash}  ${filename}\n`;
}

async function prepare() {
  await mkdir(releases, { recursive: true });
  // An interrupted or failed rerun must not approve an earlier archive by mistake.
  await rm(checksum, { force: true });
  const stage = await mkdtemp(join(releases, ".check-"));
  try {
    npm("run", "build");
    npm("pack", "--silent", "--ignore-scripts", "--pack-destination", stage);
    const candidate = join(stage, filename);
    const hash = await digest(candidate);
    const unpacked = join(stage, "package");

    // Test the shipped files. The unpacked package can use the checkout's node_modules.
    execFileSync("tar", ["-xzf", candidate, "-C", stage], { stdio: "inherit" });
    await cp("test", join(unpacked, "test"), { recursive: true });
    execFileSync(process.execPath, ["--test", "test/oss.test.mjs"], { cwd: unpacked, stdio: "inherit" });

    if (await digest(candidate) !== hash) throw new Error("Archive changed during validation");
    await rename(candidate, archive);
    await writeFile(checksum, hash);
    console.log(`Verified releases/${filename}. Run npm run release:publish when ready.`);
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

async function publish(dryRun) {
  try {
    const expected = await readFile(checksum, "utf8");
    if (await digest(archive) !== expected) throw new Error("Release checksum mismatch. Run npm run release:prepare again.");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    throw new Error(`No verified release for ${name}@${version}. Run npm run release:prepare first.`);
  }
  console.log(`Verified ${filename} against its SHA-256 checksum.`);
  if (dryRun) console.log("Dry run only. Nothing will be uploaded.");
  npm("publish", archive, "--access", "public", "--loglevel=warn", ...(dryRun ? ["--dry-run"] : []));
}

try {
  if (action === "prepare" && !args.length) {
    await prepare();
  } else if (action === "publish" && args.every(arg => arg === "--dry-run")) {
    await publish(args.length > 0 || process.env.npm_config_dry_run === "true");
  } else {
    throw new Error("Use npm run release:prepare or npm run release:publish [-- --dry-run]");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
