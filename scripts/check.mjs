import { readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
for (const dir of ["api", "worker", "web", "scripts", "tests"])
  for (const file of await readdir(dir)) {
    if (/\.(?:m?js)$/.test(file))
      execFileSync(process.execPath, ["--check", dir + "/" + file]);
  }
console.log("JavaScript syntax checked across the project.");
