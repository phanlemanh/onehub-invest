// home-thu.mjs (ma-album-s03, GS 03/12) — E2, E3 nạp mô-đun của runtime OpenClaw đang cài: đường runtime là đường tuyệt đối chốt
// TRƯỚC, rồi cả tiến trình chuyển sang HOME thử, nên mô-đun nạp sau đó không thấy ~/.openclaw thật qua HOME hay homedir().
// Phải import tệp này trước khi `await import` mô-đun runtime.
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";

const HOME_THAT = homedir();
export const RUNTIME_DIR = process.env.OPENCLAW_RUNTIME_DIR ?? join(HOME_THAT, ".openclaw/runtime/current");
if (!isAbsolute(RUNTIME_DIR)) throw new Error("OPENCLAW_RUNTIME_DIR phải là đường tuyệt đối");

export const HOME_THU = realpathSync(mkdtempSync(join(tmpdir(), "mas3-home-thu-"))); // đường thật: tmpdir() trên macOS là lối tắt
for (const k of Object.keys(process.env)) if (k.startsWith("OPENCLAW_")) delete process.env[k];
process.env.HOME = HOME_THU;
process.env.OPENCLAW_STATE_DIR = join(HOME_THU, ".openclaw");
if (homedir() !== HOME_THU) throw new Error("homedir() chưa trỏ HOME thử");
process.on("exit", () => rmSync(HOME_THU, { recursive: true, force: true }));
