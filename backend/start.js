import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = process.argv.includes("--dev");

const SERVICES = [
  { name: "gateway", dir: path.join(__dirname, "gateway") },
  { name: "auth", dir: path.join(__dirname, "services", "auth") },
  { name: "chat", dir: path.join(__dirname, "services", "chat") },
  { name: "agent", dir: path.join(__dirname, "services", "agent") },
  { name: "billing", dir: path.join(__dirname, "services", "billing") },
];

const children = [];
let shuttingDown = false;

/**
 * Forward a child stream line-by-line with a service name prefix.
 */
function pipeWithPrefix(stream, target, prefix) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      target.write(`[${prefix}] ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buffer.length > 0) {
      target.write(`[${prefix}] ${buffer}\n`);
    }
  });
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill("SIGTERM");
    }
  }
  setTimeout(() => process.exit(exitCode), 300).unref();
}

/**
 * Launch all backend microservices and manage graceful shutdown.
 */
function startAll() {
  for (const svc of SERVICES) {
    const nodemonBin = path.join(svc.dir, "node_modules", "nodemon", "bin", "nodemon.js");
    const args = isDev && fs.existsSync(nodemonBin) ? [nodemonBin, "index.js"] : ["index.js"];

    const child = spawn(process.execPath, args, {
      cwd: svc.dir,
      stdio: ["ignore", "pipe", "pipe"],
    });

    pipeWithPrefix(child.stdout, process.stdout, svc.name);
    pipeWithPrefix(child.stderr, process.stderr, svc.name);

    child.on("exit", (code) => {
      if (!shuttingDown && code !== 0) {
        process.stderr.write(`[${svc.name}] exited with code ${code}\n`);
        shutdown(code ?? 1);
      }
    });

    children.push(child);
  }
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

startAll();
