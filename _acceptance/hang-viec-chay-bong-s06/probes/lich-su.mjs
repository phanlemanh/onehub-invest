#!/usr/bin/env node
// lich-su.mjs — BT7 E4 (AC-4). Gọi từ lich-su.sh. Đầu ra chỉ có số đếm: bản chép mang tên nguồn.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { CHUOI } from "../../../pipeline/hang-viec/chuoi.mjs";
import { docSnap } from "../../../pipeline/hang-viec/dot.mjs";
import { phatLai } from "../../../pipeline/hang-viec/phat-lai.mjs";
import { docLog } from "../../../pipeline/so-luot-chay/doc.mjs";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const KHO = path.resolve(DAY, "../../..");
const goc = process.argv[2];
const [snap, log] = [path.join(goc, "snap"), path.join(goc, "lenh-cu.log")];
if (!existsSync(snap) || !existsSync(log)) {
  console.error("HVB-AC-4 thiếu bản chép manifest và log: chưa đo được");
  process.exit(3);
}
const DUNG = { snapshots: 746, batches: 354, runs: 116, runsByRegions: { 2: 10, 3: 24, 5: 10, 6: 72 }, loadMatch: 115, loadFailed: 1, stepRuns: 73, stepMatch: 73, unclear: 0, outOfSchedule: 4, skipped: 234 };
const tam = mkdtempSync(path.join(tmpdir(), "hvb-lich-su-"));
/** Lệnh `--phat-lai` thật, ba pha. */
const lenh = (tep) => execFileSync(process.execPath, [path.join(KHO, "pipeline/hang-viec/bong.mjs"), "--phat-lai", "--snap", snap, "--log", tep], { encoding: "utf8" })
  .trim().split("\n").map((d) => JSON.parse(d));
const suaLog = (sua) => {
  const dong = readFileSync(log, "utf8").split("\n");
  sua(dong);
  const f = path.join(tam, "log");
  writeFileSync(f, dong.join("\n"), { mode: 0o600 });
  return lenh(f);
};
try {
  const rieng = JSON.parse(execFileSync("python3", ["-I", path.join(DAY, "dem-rieng.py"), snap, log], { encoding: "utf8" }));
  assert.deepEqual(rieng, DUNG, "bộ đếm riêng khác số của hồ sơ");
  const pha = lenh(log);
  assert.deepEqual(pha.map((p) => p.phase), [3.8, 8.8, 13.8]);
  for (const { phase, missed, early, ...so } of pha) {
    assert.deepEqual(so, rieng, `phát lại khác bộ đếm riêng ở pha ${phase}`);
    assert.equal(missed, 0, `bỏ sót ở pha ${phase}`);
    assert.equal(early, 0, `có quyết định trước giờ xong của snapshot trong nó ở pha ${phase}`);
  }

  // Chiều đỏ 1: hai dòng nạp liền nhau của lượt cuối đổi chỗ.
  const NAP = (d) => d.startsWith("manifest ok: ") && d.includes("__");
  const dao = suaLog((d) => {
    const j = d.findLastIndex(NAP);
    const i = d.findLastIndex((x, k) => k < j && NAP(x));
    assert.ok(!d.slice(i, j).some((x) => x.startsWith("regions ")), "hai dòng nạp không cùng một lượt");
    [d[i], d[j]] = [d[j], d[i]];
  });
  // Chiều đỏ 2: bỏ dòng của một bước chế biến giữa.
  const bo = suaLog((d) => {
    const i = d.findLastIndex((x) => x.startsWith(`JOB STEP [${CHUOI.job}] bước ${CHUOI.steps[2]} `));
    assert.ok(i >= 0, "không thấy dòng bước để bỏ");
    d.splice(i, 1);
  });
  for (const [ten, ds] of [["đảo hai dòng nạp", dao], ["bỏ một dòng bước", bo]]) for (const p of ds) assert.equal(p.unclear, 1, `chiều đỏ lọt: ${ten}, pha ${p.phase}`);
  // Chiều đỏ 3: ép danh sách hai vùng đầu cho mọi lượt.
  const buf = readFileSync(log);
  const hai = /^regions \(source_groups\): (.*)$/m.exec(buf.toString("utf8"))[1].split(", ");
  assert.equal(hai.length, 2);
  const ep = phatLai({ tho: docSnap(snap, CHUOI), buf, so: new Map(docLog(buf, CHUOI.job).rows.map((r) => [r.lineHash, r])), chuoi: CHUOI, pha: 3.8, dsCoDinh: hai });
  assert.notEqual(ep.loadMatch, DUNG.loadMatch, "chiều đỏ lọt: ép danh sách vùng mà số khớp không đổi");
  // Chiều đỏ 4: thiếu bản chép.
  assert.equal(spawnSync("bash", [path.join(DAY, "lich-su.sh")], { env: { ...process.env, HVB_LICH_SU: path.join(tam, "khong-co") }, stdio: "ignore" }).status, 3, "thiếu bản chép mà không thoát 3");
  console.log(`HVB-AC-4 đạt: ba pha nhịp cùng số với bộ đếm riêng · ${JSON.stringify(DUNG)} · bỏ sót 0 · quyết sớm 0 · chiều đỏ: đảo nạp 1 không rõ, bỏ bước 1 không rõ, ép hai vùng còn ${ep.loadMatch} khớp, thiếu bản chép thoát 3`);
} catch (e) {
  console.error(`HVB-AC-4 đỏ: ${e.message.split("\n").slice(0, 25).join("\n")}`);
  process.exitCode = 1;
} finally {
  rmSync(tam, { recursive: true, force: true });
}
