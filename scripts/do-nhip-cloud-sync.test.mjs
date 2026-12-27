// node --test scripts/do-nhip-cloud-sync.test.mjs
// HT10 cloud-sync-tang-dan-va-tran E11: lệnh đo nhịp trên đoạn log THẬT đã ghim của TT1 (scripts/fixtures/thuoc-dang-den/
// cloud-sync-trich.txt, cắt từ pipeline/logs/cloud-sync.log 30/11, không soạn tay) và trên dòng «kieu tang-dan» sinh bằng chính hàm
// runMain in (dongXong). Số đối chiếu bằng bộ đếm độc lập (regex riêng, không dùng hàm của lệnh).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { docLuot, NGUONG, phanVi, tomTat } from "./do-nhip-cloud-sync.mjs";
import { dongXong } from "../pipeline/sync-cloud.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const LOG = path.join(DIR, "fixtures/thuoc-dang-den/cloud-sync-trich.txt");
const SCRIPT = path.join(DIR, "do-nhip-cloud-sync.mjs");

/** Bộ đếm độc lập: giờ xong, giờ bắt đầu (từ mã run) và pha lỗi, bằng regex riêng. */
function demDocLap(text) {
  const xong = [];
  const giay = [];
  const loi = {};
  for (const d of text.split("\n")) {
    const m = d.match(/^sync xong (\S+Z) \(run (\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)-/);
    if (m) {
      const t = Date.parse(m[1]);
      xong.push(t);
      // tới COMMIT: trừ hai pha sau tráo, đọc bằng regex riêng
      let sau = 0;
      for (const x of d.matchAll(/(?:^|[;·] )(?:so-ghi|gate) ([\d.]+)s/g)) sau += Number(x[1]);
      giay.push((t - Date.UTC(+m[2], +m[3] - 1, +m[4], +m[5], +m[6], +m[7])) / 1000 - sau);
    }
    const f = d.match(/^SYNC FAIL \[(\w+)\]/);
    if (f) loi[f[1]] = (loi[f[1]] ?? 0) + 1;
  }
  xong.sort((a, b) => a - b);
  const kc = xong.slice(1).map((t, i) => (t - xong[i]) / 1000).sort((a, b) => a - b);
  const p50 = kc.length ? kc[Math.ceil(kc.length / 2) - 1] : null;
  return { so: xong.length, loi, p50, cuoi: new Date(xong.at(-1)), giay };
}

/** Một đoạn log tăng dần: n lượt, mỗi lượt `giay` s, lượt sau bắt đầu `cach` s sau lượt trước xong. Dòng sinh bằng dongXong. */
function doanTangDan(n, { batDau = Date.parse("2026-12-03T00:00:00Z"), giay = 60, cach = 60, timings = { read: 20 }, kieu = () => "tang-dan" } = {}) {
  const d = [];
  let t = batDau;
  for (let i = 0; i < n; i++) {
    const s = new Date(t);
    const id = `${s.toISOString().replace(/\D/g, "").slice(0, 14)}-a1b2c${i % 10}`;
    d.push(`sync bắt đầu ${s.toISOString()}`);
    d.push(dongXong({ runId: id, total: 1150000, counts: { sale_offers: 168590 }, timings, kieu: kieu(i) }, s, new Date(t + giay * 1000)));
    t += (giay + cach) * 1000;
  }
  return d.join("\n");
}

test("HT10-AC-11/log-that: số lượt, SYNC FAIL theo pha, p50 khoảng cách khớp bộ đếm độc lập; lượt trọn ~37′ → thoát 1 nêu p50 khoảng cách", () => {
  const text = readFileSync(LOG, "utf8");
  const dl = demDocLap(text);
  assert.ok(dl.so >= 50, "đoạn log thật phải có ≥ 50 lượt");
  const r = tomTat(text, { gio: 24 * 60, den: dl.cuoi });
  assert.equal(r.soLuot.tron, dl.so, "dòng đời trước HT10 tính là trọn");
  assert.equal(r.soLuot["tang-dan"], 0);
  assert.deepEqual(r.loi, dl.loi);
  assert.equal(r.khoang.p50, dl.p50);
  assert.equal(r.giay.tron.p50, phanVi(dl.giay, 50));
  assert.equal(r.ma, 1);
  assert.match(r.vuot.join("; "), /p50 khoảng cách \d+ s > 120 s/);
  console.log(`log thật: ${dl.so} lượt, p50 khoảng cách ${dl.p50} s, lỗi ${JSON.stringify(dl.loi)}`);
});

test("HT10-AC-11/tang-dan-2p: lượt tăng dần 60 s cách 2′ → thoát 0; đối chứng: cùng bộ đếm, cách 5′ → thoát 1", () => {
  const nhanh = doanTangDan(30);
  const r = tomTat(nhanh, { gio: 24, den: new Date(Date.parse("2026-12-03T02:00:00Z")) });
  assert.equal(r.soLuot["tang-dan"], 30);
  assert.equal(r.soLuot.tron, 0);
  assert.equal(r.khoang.p50, 120);
  assert.equal(r.giay["tang-dan"].p90, 60);
  assert.equal(r.ma, 0, r.vuot.join("; "));
  assert.equal(demDocLap(nhanh).p50, 120, "bộ đếm độc lập cùng số");
  const cham = doanTangDan(30, { cach: 240 });
  const c = tomTat(cham, { gio: 24, den: new Date(Date.parse("2026-12-03T03:00:00Z")) });
  assert.equal(c.ma, 1);
  assert.equal(c.khoang.p50, demDocLap(cham).p50);
  // lượt tăng dần dài quá trần 100 s → thoát 1 nêu trần
  const dai = tomTat(doanTangDan(10, { giay: 130, cach: 0 }), { gio: 24, den: new Date(Date.parse("2026-12-03T01:00:00Z")) });
  assert.match(dai.vuot.join("; "), /p90 lượt tăng dần 130 s > trần 100 s/);
  // dòng kieu tron do runMain in cũng được đọc đúng kiểu
  const tron = dongXong({ runId: "20261203030000-ffffff", total: 1, counts: {}, timings: {}, kieu: "tron" }, new Date("2026-12-03T03:00:00Z"), new Date("2026-12-03T03:06:40Z"));
  assert.deepEqual(docLuot(tron).map((l) => [l.kieu, l.giay]), [["tron", 400]]);
});

test("HT10-AC-11/toi-commit-va-khoang-tang-dan: thời lượng trừ so-ghi, gate; khoảng tới lượt trọn không tính vào ngưỡng 2′", () => {
  // Lượt 130 s mà 45 s là ghi sổ + leak gate sau COMMIT → 85 s tới COMMIT, dưới trần 100 s (M5.MSA S4 vòng 1 #7).
  // cach −10 s: lượt sau bắt đầu 120 s sau lượt trước bắt đầu, nên khoảng xong–xong 120 s, không vượt ngưỡng 2′.
  const r = tomTat(doanTangDan(10, { giay: 130, cach: -10, timings: { read: 20, swap: 30, "so-ghi": 5, gate: 40 } }), { gio: 24, den: new Date(Date.parse("2026-12-03T01:00:00Z")) });
  assert.equal(r.giay["tang-dan"].p90, 85);
  assert.equal(r.vuot.length, 0, r.vuot.join("; "));
  // Đối chứng: không trừ pha sau COMMIT thì cùng đoạn log vượt trần.
  assert.ok(docLuot(doanTangDan(1, { giay: 130, timings: { "so-ghi": 5, gate: 40 } }))[0].giayToan > NGUONG.tranTangDan);
  // Lượt trọn chen mỗi 10 lượt, cách 10′: khoảng tới lượt trọn không kéo p50 lượt tăng dần (60 s xong, 60 s nghỉ → 120 s).
  const xen = doanTangDan(30, { kieu: (i) => (i % 10 === 9 ? "tron" : "tang-dan") });
  const x = tomTat(xen, { gio: 24, den: new Date(Date.parse("2026-12-03T02:00:00Z")) });
  assert.equal(x.soLuot.tron, 3);
  assert.equal(x.khoangTangDan.p50, 120);
  assert.equal(x.ma, 0, x.vuot.join("; "));
});

test("HT10-AC-11/cli: --log --den in bảng và thoát theo kết luận; cửa sổ rỗng thoát 2; cờ lạ thoát 2", () => {
  const dl = demDocLap(readFileSync(LOG, "utf8"));
  const a = spawnSync(process.execPath, [SCRIPT, "--log", LOG, "--gio", "48", "--den", dl.cuoi.toISOString()], { encoding: "utf8" });
  assert.equal(a.status, 1, a.stderr);
  assert.match(a.stdout, /kết luận: vượt — p50 khoảng cách/);
  const tep = path.join(mkdtempSync(path.join(tmpdir(), "do-nhip-")), "log.txt");
  writeFileSync(tep, doanTangDan(20));
  const b = spawnSync(process.execPath, [SCRIPT, "--log", tep, "--den", "2026-12-03T01:00:00Z", "--json"], { encoding: "utf8" });
  assert.equal(b.status, 0, b.stdout + b.stderr);
  assert.equal(JSON.parse(b.stdout).soLuot["tang-dan"], 20);
  const c = spawnSync(process.execPath, [SCRIPT, "--log", tep, "--den", "2020-01-01T00:00:00Z"], { encoding: "utf8" });
  assert.equal(c.status, 2);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "--la"], { encoding: "utf8" }).status, 2);
});

// ---- HT85 bat-lai-dong-bo-tang-dan (AC-9) ----
const LOG_0512 = path.join(DIR, "fixtures/dong-bo-tang-dan/cloud-sync-0512.txt");
/** Ba dòng mới của sync-cloud (HT85), đúng chữ mã in. Bộ đọc nào của nhật ký cũng phải coi chúng là dòng thường. */
const BA_DONG_MOI = [
  "  đổi kiểu: tron (đổi 200001 dòng, quá 200000); trần 1500 s",
  "  kiểu lượt: tron (cloud khác sổ: sale_offers 7 so 6); trần 1500 s",
  "  kiểu lượt: tron (lượt trước hỏng ở pha gate); trần 1500 s",
];
const chayLenh = (...co) => spawnSync(process.execPath, [SCRIPT, "--log", ...co], { encoding: "utf8" });

test("HT85-AC-9/nguong: nhật ký thật 05/12 cộng lượt cách 15 phút: --khoang-giay 1200 --tran-giay 240 thì đạt, ngưỡng mặc định thì vượt như HT10; cờ không phải số thoát 2", () => {
  const that = readFileSync(LOG_0512, "utf8");
  assert.equal(docLuot(that).filter((l) => l.kieu === "tang-dan").length, 7, "đoạn thật có bảy lượt tăng dần");
  const tep = path.join(mkdtempSync(path.join(tmpdir(), "ht85-nhip-")), "log.txt");
  writeFileSync(tep, `${that}${doanTangDan(12, { batDau: Date.parse("2026-12-05T15:05:00Z"), giay: 200, cach: 700 })}\n`);
  const cua = ["--den", "2026-12-05T18:10:00Z", "--gio", "12.5"];
  const dat = chayLenh(tep, ...cua, "--khoang-giay", "1200", "--tran-giay", "240");
  assert.equal(dat.status, 0, dat.stdout + dat.stderr);
  const cu = chayLenh(tep, ...cua);
  assert.equal(cu.status, 1);
  assert.match(cu.stdout, /p50 khoảng cách lượt tăng dần \d+ s > 120 s/);
  assert.match(cu.stdout, /p90 lượt tăng dần \d+ s > trần 100 s/);
  for (const sai of [["--khoang-giay", "x"], ["--tran-giay", "0"], ["--tran-giay", "-5"], ["--khoang-giay", ""], ["--tran-giay"]]) {
    const r = chayLenh(tep, ...sai);
    assert.equal(r.status, 2, sai.join(" "));
    assert.match(r.stderr, new RegExp(`${sai[0]} phải là số giây`));
  }
});

test("HT85-AC-9/dong-moi: ba dòng mới không thành lượt xong hay lượt hỏng; chiều đỏ: dòng mở bằng «sync xong» thì số lượt lệch", () => {
  const goc = readFileSync(LOG_0512, "utf8").split("\n");
  const chen = goc.flatMap((d) => (d.startsWith("  kiểu lượt:") ? [d, ...BA_DONG_MOI] : [d])).join("\n");
  const cua = { gio: 24, den: new Date("2026-12-05T15:00:00Z") };
  assert.deepEqual(tomTat(chen, cua), tomTat(goc.join("\n"), cua));
  const mau = goc.find((d) => d.startsWith("sync xong"));
  const doi = goc.flatMap((d) => (d.startsWith("  kiểu lượt:") ? [d, `${mau.split(":").slice(0, 3).join(":")}: đổi quá nhiều`] : [d])).join("\n");
  assert.notDeepEqual(tomTat(doi, cua).soLuot, tomTat(goc.join("\n"), cua).soLuot, "đối chứng: phép so không thấy dòng giả lượt xong");
});
