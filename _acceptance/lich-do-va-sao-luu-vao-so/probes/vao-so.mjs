// vao-so.mjs — BT31 E5 (AC-3): chạy tệp bọc thật ở mọi cảnh do lịch gọi (canh.tsv), ghi hai luồng đúng chỗ từng lịch đang đặt (noi-ghi.json), nạp
// tệp đầu ra bằng bộ nạp thật, rồi so trạng thái và bước hỏng đầu tiên ở view job_runs với cột cuối của bảng. Gọi qua vao-so.sh.
// Thoát: 0 đạt · 1 lệch hoặc chiều đỏ lọt · 2 không phải cụm dùng một lần.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

import { MUC } from "../../../pipeline/so-luot-chay/job-theo-lich.mjs";
import { napJob } from "../../../pipeline/so-luot-chay/nap.mjs";
import { BANG, HO, LICH, chay, doc, theoLo } from "./canh-gia.mjs";

const url = process.env.DATABASE_URL ?? "";
if (!process.env.DB_THU_CONTAINER || !/@127\.0\.0\.1:(?!5433\/)\d+\/oneinvest_suite_bt31$/.test(url)) { console.error("vao-so: chỉ chạy qua vao-so.sh, trên cụm dùng một lần"); process.exit(2); }
const pg = createRequire(new URL("../../../app/package.json", import.meta.url))("pg");
const NOI = JSON.parse(readFileSync(path.join(HO, "noi-ghi.json"), "utf8"));
const CANH = BANG.filter((b) => b.tu === "lich");
const SAO_LUU = ["sao-luu-ssd", "sao-luu-ssd-kiem", "sao-luu-ssd-kiem-db"];
const that = Object.fromEntries(["do-chi-tieu-thu.sh", "sao-luu-ssd.sh"].map((t) => [t, doc(`scripts/${t}`)]));

const db = new pg.Client({ connectionString: url });
await db.connect();
const tam = mkdtempSync(path.join(os.tmpdir(), "bt31-so-"));

/** Kết quả trong sổ của từng cảnh, cùng khuôn cột cuối của canh.tsv. Chạy cảnh song song, nạp lần lượt vào sổ trống. */
async function trongSo(boc) {
  const ra = await theoLo(CANH, (b) => chay(b, boc[LICH[b.lich].tep], { gop: NOI[b.lich] === "chung" }));
  const so = {};
  for (const [i, b] of CANH.entries()) {
    assert.ok(["chung", "tach"].includes(NOI[b.lich]), `noi-ghi.json thiếu ${b.lich}`);
    assert.equal(ra[i].ma, b.maMoi, `${b.khoa}: tệp bọc thoát ${ra[i].ma}`);
    const khai = MUC.find((m) => m.schedule === b.lich), log = path.join(tam, `${b.lich}.log`);
    assert.ok(khai, `sổ chưa khai lịch ${b.lich}`);
    writeFileSync(log, ra[i].ra);
    await db.query("TRUNCATE job_step_runs, job_step_rejects");
    const kq = await napJob(db, khai, { log });
    const { rows } = await db.query("SELECT schedule, status, failed_step FROM job_runs ORDER BY started_at");
    so[b.khoa] = kq.ma !== 0 ? `nạp báo mã ${kq.ma}` : !rows.length ? "khong" : rows.map((r) => (r.schedule === b.lich ? [r.status, r.failed_step].filter(Boolean).join(" ") : `lịch lạ ${r.schedule}`)).join(" + ");
  }
  return so;
}
const lech = (so) => CANH.filter((b) => so[b.khoa] !== b.so).map((b) => ({ ...b, thay: so[b.khoa] }));

let ma = 1;
try {
  assert.deepEqual(CANH.length, 29, "số cảnh do lịch gọi");
  assert.deepEqual(lech(await trongSo(that)).map((b) => `${b.khoa}: sổ ghi «${b.thay}», đợi «${b.so}»`), [], "BT31-AC-3 sổ lệch bảng cảnh");
  // Chiều đỏ: bỏ dòng nhập hai luồng thì dòng giờ rơi vào tệp .err.log mà sổ không đọc. Mọi cảnh có lượt của ba lịch sao lưu ra 0 lượt.
  const DONG = 'case "$lenh" in chay|kiem|kiem-db) exec 2>&1 ;; esac\n';
  assert.equal(that["sao-luu-ssd.sh"].split(DONG).length, 2, "bản phá không thấy đúng một dòng nhập luồng");
  const hong = lech(await trongSo({ ...that, "sao-luu-ssd.sh": that["sao-luu-ssd.sh"].replace(DONG, "") }));
  assert.deepEqual([...new Set(hong.map((b) => b.lich))], SAO_LUU, "BT31-AC-3 chiều đỏ phải gọi tên đúng ba lịch sao lưu");
  assert.deepEqual(hong.map((b) => [b.khoa, b.thay]), CANH.filter((b) => SAO_LUU.includes(b.lich) && b.so !== "khong").map((b) => [b.khoa, "khong"]), "BT31-AC-3 chiều đỏ phải ra 0 lượt");
  console.log(`BT31-AC-3 đạt: ${CANH.length} cảnh do lịch gọi vào sổ đúng bảng, ${CANH.filter((b) => b.so === "khong").length} cảnh tự bỏ ra 0 lượt; bỏ dòng nhập luồng thì đỏ ở ${[...new Set(hong.map((b) => b.lich))].join(", ")}`);
  ma = 0;
} catch (e) {
  console.error(e.message);
} finally {
  await db.end();
  rmSync(tam, { recursive: true, force: true });
}
process.exit(ma);
