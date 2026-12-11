import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const children = [
  spawn(process.execPath, [resolve(root, "server/index.js")], {
    cwd: root,
    stdio: "inherit",
  }),
  spawn(
    process.execPath,
    [resolve(root, "node_modules/vite/bin/vite.js"), "--host", "127.0.0.1"],
    {
      cwd: root,
      stdio: "inherit",
    }
  ),
];

let stopping = false;

function stopChildren(exitCode) {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill();
    }
  }
}

for (const child of children) {
  child.on("error", (error) => {
    console.error(error);
    stopChildren(1);
  });
  child.on("exit", (code, signal) => {
    if (!stopping) {
      stopChildren(code ?? (signal ? 1 : 0));
    }
  });
}

process.on("SIGINT", () => stopChildren(0));
process.on("SIGTERM", () => stopChildren(0));
