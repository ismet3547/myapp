import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
const url = process.argv[2];
if (!url || !["127.0.0.1","localhost"].includes(new URL(url).hostname)) {
  console.error("Pass a representative local profile URL.");
  process.exit(1);
}
mkdirSync("test-results",{recursive:true});
const result = spawnSync("npx",["--yes","lighthouse@13.6.0",url,"--only-categories=performance,accessibility","--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage","--output=json","--output-path=./test-results/lighthouse.json"],{stdio:"inherit"});
process.exit(result.status ?? 1);
