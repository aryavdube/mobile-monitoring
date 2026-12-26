import { rmSync } from "node:fs";
const path = process.env.DEMO_DB || "monitoring.sqlite";
if (!path.endsWith(".sqlite")) throw Error("Expected a .sqlite demo database");
for (const suffix of ["", "-wal", "-shm", "-journal"])
  rmSync(path + suffix, { force: true });
console.log("Reset complete. The next server request will seed the demo.");
