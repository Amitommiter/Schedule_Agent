import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const apiDir = path.join(root, "src", "app", "api");
const stashDir = path.join(root, ".hosting-api-stash");
const outDir = path.join(root, "out");

let stashed = false;

try {
  fs.rmSync(outDir, { recursive: true, force: true });

  if (fs.existsSync(apiDir)) {
    if (fs.existsSync(stashDir)) {
      throw new Error("Found unexpected .hosting-api-stash directory; aborting.");
    }
    fs.renameSync(apiDir, stashDir);
    stashed = true;
  }

  execFileSync("npx", ["next", "build"], {
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_STATIC_EXPORT: "1",
    },
  });
} finally {
  if (stashed && fs.existsSync(stashDir)) {
    fs.renameSync(stashDir, apiDir);
  }
}
