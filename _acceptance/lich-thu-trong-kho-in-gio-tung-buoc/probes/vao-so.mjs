// vao-so.mjs — ZC36-AC-4: chạy năm tệp bọc THẬT ở mọi cảnh của truoc-sau.mjs, nạp đúng dòng chúng in vào sổ, so trạng thái lượt với mã thoát.
// Chạy qua vao-so.sh (cụm PostGIS dùng một lần). Giờ trong log lùi ba tiếng: sổ chỉ kết luận «đứt» sau hai giờ.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { MUC } from "../../../pipeline/so-luot-chay/job-theo-lich.mjs";
import { napJob } from "../../../pipeline/so-luot-chay/nap.mjs";
import { CANH, chayCanh, moi, pha, ten, theoLo } from "./truoc-sau.mjs";

const KHO = path.resolve(import.meta.dirname, "../../..");
const pg = createRequire(path.join(KHO, "pipeline/package.json"))("pg");
if (!process.env.DATABASE_URL) { console.error("thiếu DATABASE_URL"); process.exit(2); }

/** Luật: thoát 0 → ok; bước hỏng → failed; thoát khác 0 mà không bước nào hỏng → incomplete; không dòng ghim nào → sổ không thấy lượt. */
const CA_BIEN = {
  "s02-ngay · hết thị trường": ["incomplete"], // giống hệt dãy của lượt bị giết lúc thu
  "thu-duoi-s06 · cắt mốc hỏng": ["failed"], // tệp bọc chỉ cảnh báo và thoát 0, có từ trước
  "thu-duoi-s06 · mở hai vùng": ["incomplete", "incomplete"], // khai báo đúng cho một vùng
};
const doiLuat = (c) => {
  const [, , , ma, day] = c;
  if (day === "") return [];
  if (/:[1-9]/.test(day)) return ["failed"];
  return [ma === 0 ? "ok" : "incomplete"];
};

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const TMP = mkdtempSync(path.join(os.tmpdir(), "zc36-so-"));
let ma = 0;
try {
  const { rows: [{ n }] } = await c.query("SELECT count(*)::int AS n FROM job_step_runs");
  assert.equal(n, 0, "ZC36-AC-4 DB không trống: chỉ chạy trên cụm dùng một lần");
  const chay = await theoLo(CANH, (x) => chayCanh(x, moi[x[0]]));
  const trangThai = async (canh, khai, ghim) => {
    const log = path.join(TMP, "x.log");
    writeFileSync(log, ghim.map((l) => `${l.replace(/ luc (\S+)$/, (_, g) => ` luc ${new Date(Date.parse(g) - 3 * 3600e3).toISOString().replace(/\.\d+Z/, "Z")}`)}\n`).join(""));
    await c.query("TRUNCATE job_step_runs, job_step_rejects");
    const kq = await napJob(c, khai, { log });
    assert.deepEqual([kq.loiMoi.length, kq.buocLa, kq.tenLa], [0, [], false], `${canh}: bộ nạp báo dòng lạ`);
    return (await c.query("SELECT status, failed_step, failed_exit_code FROM job_runs WHERE schedule = $1 ORDER BY run_key", [khai.schedule])).rows;
  };
  const lech = [];
  const dem = {};
  for (const [i, x] of CANH.entries()) {
    const canh = `${ten(x[0])} · ${x[1]}`;
    const khai = MUC.find((m) => m.schedule === ten(x[0]));
    const luot = await trangThai(canh, khai, chay[i].ghim);
    const doi = CA_BIEN[canh] ?? doiLuat(x);
    const thay = luot.map((l) => l.status);
    if (JSON.stringify(thay) !== JSON.stringify(doi)) lech.push(`${canh}: sổ ghi [${thay}], đợi [${doi}] (tệp bọc thoát ${chay[i].ma})`);
    const hong = /(\S+):([1-9]\d*)/.exec(x[4]);
    if (hong && (luot[0]?.failed_step !== hong[1] || luot[0]?.failed_exit_code !== Number(hong[2]))) lech.push(`${canh}: bước hỏng sai`);
    dem[doi[0] ?? "không thấy"] = (dem[doi[0] ?? "không thấy"] ?? 0) + 1;
  }
  assert.deepEqual(lech, [], "ZC36-AC-4 trạng thái lệch");
  // Chiều đỏ: khai «chỉ chọn vùng» là xong thì lượt S02 bị giết lúc thu ra ok — phép so phải thấy.
  const k = CANH.findIndex((x) => ten(x[0]) === "s02-ngay" && x[1] === "bị dừng giữa lúc thu");
  const s02 = MUC.find((m) => m.schedule === "s02-ngay");
  const [sai] = await trangThai("bản phá", { ...s02, shortForms: [...s02.shortForms, ["chon-vung"]] }, chay[k].ghim);
  assert.equal(sai.status, "ok", "ZC36-AC-4 chiều đỏ không dựng được");
  // Chiều đỏ thứ hai (lỗi có thật ở vòng chấm 1): ghim bước chọn bản bằng mã của lệnh, bỏ dấu «có bản hỏng» → tệp bọc thoát 1 mà sổ ra ok.
  const h = CANH.find((x) => x[1] === "bỏ bản hỏng, nạp được bản khác");
  const cu = await chayCanh(h, pha(h[0], 'buoc_ghi chon-nap "$MA_GHIM"', 'buoc_ghi chon-nap "$BUOC_RC"')[h[0]]);
  const [lot] = await trangThai("bản phá S06", MUC.find((m) => m.schedule === "thu-duoi-s06"), cu.ghim);
  assert.deepEqual([cu.ma, lot.status], [1, "ok"], "ZC36-AC-4 chiều đỏ S06 không dựng được");
  console.log(`ZC36-AC-4 đạt: ${CANH.length} cảnh, trạng thái khớp mã thoát, ${Object.keys(CA_BIEN).length} ca biên có tên · ${Object.entries(dem).map(([a, b]) => `${a} ${b}`).join(" · ")}`);
} catch (e) {
  console.error(e.message);
  ma = 1;
} finally {
  rmSync(TMP, { recursive: true, force: true });
  await c.end();
}
process.exit(ma);
