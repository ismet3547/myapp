import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../node_modules/supabase/dist/supabase.js", import.meta.url));
const types = execFileSync(process.execPath,[cli,"gen","types","typescript","--schema","public,private"],{encoding:"utf8",maxBuffer:8*1024*1024});
if (!types.includes("export type Database")) throw new Error("Supabase did not generate database types.");
writeFileSync("src/lib/database.types.ts",types.replace(/[ \t]+$/gm,""));
