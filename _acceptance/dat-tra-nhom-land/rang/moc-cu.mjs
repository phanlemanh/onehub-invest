// moc-cu.mjs — nạp một tệp của data-api/ đúng như ở commit mốc (moc.txt), để so mã cũ với mã của cây trên cùng đầu vào.
// Dùng dưới tsx: node --import ./data-api/node_modules/tsx/dist/esm/index.mjs …
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const GOC = path.resolve(DAY, "../../..");
export const MOC = readFileSync(path.join(DAY, "moc.txt"), "utf8").trim();
let thuMuc = "";

/** @param {string} tep đường dẫn trong data-api/, vd "src/contract/listing.ts" */
export async function napMoc(tep) {
  if (!thuMuc) {
    thuMuc = mkdtempSync(path.join(os.tmpdir(), "pb44-moc-"));
    process.on("exit", () => rmSync(thuMuc, { recursive: true, force: true }));
    const goi = execFileSync("git", ["-C", GOC, "archive", MOC, "data-api"], { maxBuffer: 1 << 28 });
    execFileSync("tar", ["-x", "-C", thuMuc], { input: goi });
    symlinkSync(path.join(GOC, "data-api/node_modules"), path.join(thuMuc, "data-api/node_modules"));
  }
  return import(pathToFileURL(path.join(thuMuc, "data-api", tep)).href);
}
