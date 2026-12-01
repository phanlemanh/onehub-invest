// Test thuần của HT32 chep-nguyen-db-sang-m5 (không DB, không mạng): E1 (AC-1) và E9 (AC-9).
//   node --test --test-concurrency=1 scripts/chep-db-sang-m5.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { dayBanChep, docCauHinh, docDoiSo, kiemCau, lenhSsh, loiCauHinh, KHOA_CAN } from "./chep-db-sang-m5.mjs";

// Giá trị giả — không phải giá trị thật của máy nào.
const CFG = {
  VAI: "may-thu", M5_DIA_CHI: "192.0.2.2", M5_NGUOI_DUNG: "nguoithu", KHOA_DAY: "/khoa/gia/day",
  CAU_GIAO_DIEN: "bridge9", KHOA_DUNG: "/khoa/gia/dung-khac",
};
const CAU_DUNG = () => "bridge9";

async function chayDem(cfg, giaoDien = CAU_DUNG) {
  const dem = { dump: 0, gui: 0 };
  const loi = [];
  const ma = await dayBanChep({
    cfg, giaoDien, so: null, goc: mkdtempSync(path.join(os.tmpdir(), "cdm-ac1-")),
    dump: async () => { dem.dump++; throw new Error("không tới đây"); },
    gui: async () => { dem.gui++; return { ma: 0 }; },
    out: () => {}, err: (s) => loi.push(s),
  });
  return { ma, dem, loi: loi.join("\n") };
}

test("CDM-AC-1: thiếu từng khoá trong năm khoá → thoát 2 nêu đúng tên khoá, không dump, không ssh", async () => {
  assert.deepEqual(KHOA_CAN, ["VAI", "M5_DIA_CHI", "M5_NGUOI_DUNG", "KHOA_DAY", "CAU_GIAO_DIEN"]);
  for (const k of KHOA_CAN) {
    const cfg = { ...CFG };
    delete cfg[k];
    assert.equal(loiCauHinh(cfg).khoa, k);
    const r = await chayDem(cfg);
    assert.equal(r.ma, 2, k);
    assert.match(r.loi, new RegExp(k));
    assert.deepEqual(r.dem, { dump: 0, gui: 0 }, k);
  }
});

test("CDM-AC-1: VAI=may-phat-trien → thoát 2 nêu «VAI», không dump, không ssh", async () => {
  const r = await chayDem({ ...CFG, VAI: "may-phat-trien" });
  assert.equal(r.ma, 2);
  assert.match(r.loi, /VAI/);
  assert.deepEqual(r.dem, { dump: 0, gui: 0 });
});

test("CDM-AC-1: địa chỉ M5 không trên giao diện cầu → thoát 3 «cầu Thunderbolt», không dump, không ssh", async () => {
  assert.equal(kiemCau(CFG, { giaoDien: () => "en0" }).ma, 3);
  for (const gd of [() => "en0", () => null]) {
    const r = await chayDem(CFG, gd);
    assert.equal(r.ma, 3);
    assert.match(r.loi, /cầu Thunderbolt/);
    assert.deepEqual(r.dem, { dump: 0, gui: 0 });
  }
});

test("CDM-AC-1: đối chứng dương — ssh có bốn cờ ép khoá đẩy, không chứa KHOA_DUNG", () => {
  assert.equal(loiCauHinh(CFG), null);
  const [cmd, args] = lenhSsh(CFG, "nhan " + "a".repeat(64));
  assert.equal(cmd, "ssh");
  const s = args.join(" ");
  assert.match(s, /-F \/dev\/null/);
  assert.match(s, /IdentitiesOnly=yes/);
  assert.match(s, /IdentityAgent=none/);
  assert.match(s, new RegExp(`-i ${CFG.KHOA_DAY}`));
  assert.ok(!JSON.stringify([cmd, args]).includes(CFG.KHOA_DUNG), "ssh không được chứa KHOA_DUNG");
  assert.equal(args.at(-2), `${CFG.M5_NGUOI_DUNG}@${CFG.M5_DIA_CHI}`);
});

test("CDM-AC-1: KHOA_DAY trùng khoá quản trị → thoát 2", () => {
  assert.equal(loiCauHinh({ ...CFG, KHOA_DUNG: CFG.KHOA_DAY }).khoa, "KHOA_DAY");
});

test("docCauHinh đọc KEY=value, bỏ chú thích, mở ~", () => {
  const d = mkdtempSync(path.join(os.tmpdir(), "cdm-cfg-"));
  const tep = path.join(d, "hai-may.env");
  writeFileSync(tep, "# chú thích\nVAI=may-thu\nKHOA_DAY=~/.ssh/k\nM5_DIA_CHI=\"192.0.2.2\"\n");
  assert.deepEqual(docCauHinh(tep, { nha: "/nha" }), { VAI: "may-thu", KHOA_DAY: "/nha/.ssh/k", M5_DIA_CHI: "192.0.2.2" });
  assert.deepEqual(docCauHinh(path.join(d, "khong-co")), {});
});

test("docDoiSo nhận đúng ba dạng", () => {
  assert.deepEqual(docDoiSo([]), { viec: "day" });
  assert.deepEqual(docDoiSo(["--trang-thai"]), { viec: "trang-thai" });
  assert.deepEqual(docDoiSo(["--lui"]), { viec: "lui" });
  assert.ok(docDoiSo(["--lui", "x"]).loi);
});

// ───────── E9 (AC-9): hồ sơ áp và bước cài ─────────
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { cai, docAp, dongKhoaDay, MUC_AP } from "./chep-db-sang-m5-kiem.mjs";

const PUB = "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIGtoYWdpYWRheWNob3Rlc3RjaGVwZGJzYW5nbTV4eA khoa-day-gia";
const PUB_KHAC = "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIGtoYWdpYWtoYWNjaG90ZXN0Y2hlcGRic2FuZ201eA khoa-khac";
const DONG = `restrict,command="/x/y/nhan.sh" ${PUB.split(" ").slice(0, 2).join(" ")} onehub`;
const apMau = (bo, { ky = true } = {}) => [
  "# Hồ sơ áp (giả)", ...MUC_AP.filter((m) => m !== bo).flatMap((m) => [`## ${m}`, `nội dung ${m}`, ""]), ky ? "Ký: Người Thử 2026-11-30" : "Ký:",
].join("\n");
const tepTam = (ten, noiDung) => { const d = mkdtempSync(path.join(os.tmpdir(), "cdm-ac9-")); const f = path.join(d, ten); writeFileSync(f, noiDung); return f; };
const bam = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");

test("CDM-AC-9: ap.md thiếu từng mục trong năm mục → nêu đúng tên mục", () => {
  assert.deepEqual(MUC_AP, ["lenh-ap", "so-chay-thu", "sao-luu", "cach-lui", "kiem-sau"]);
  for (const m of MUC_AP) assert.throws(() => docAp(tepTam("ap.md", apMau(m))), new RegExp(`«${m}»`));
  assert.equal(docAp(tepTam("ap.md", apMau())).daKy, true);
  assert.equal(docAp(tepTam("ap.md", apMau(null, { ky: false }))).daKy, false);
});

test("CDM-AC-9: cai với authorized_keys 0 dòng và 2 dòng khoá đẩy → nêu «authorized_keys», tệp giữ băm", () => {
  const ap = tepTam("ap.md", apMau());
  for (const [ten, noiDung] of [["0 dòng", `${PUB_KHAC}\n`], ["2 dòng", `${DONG}\n${DONG}\n`]]) {
    const ak = tepTam("authorized_keys", noiDung);
    const truoc = bam(ak);
    const goi = [];
    const loi = [];
    const ssh = (_cfg, lenh) => { goi.push(lenh); return { ma: 0, out: readFileSync(ak, "utf8"), err: "" }; };
    assert.equal(cai(CFG, { ssh, apTep: ap, pub: PUB, out: () => {}, err: (s) => loi.push(s) }), 1, ten);
    assert.match(loi.join("\n"), /authorized_keys/, ten);
    assert.equal(goi.length, 1, `${ten}: chỉ đọc, không lệnh ghi nào`);
    assert.equal(bam(ak), truoc, ten);
  }
});

test("CDM-AC-9: cai khi ap.md chưa ký → nêu «chưa ký», 0 lời gọi ssh", () => {
  let goi = 0;
  const loi = [];
  const ma = cai(CFG, { ssh: () => { goi++; return { ma: 0, out: "", err: "" }; }, apTep: tepTam("ap.md", apMau(null, { ky: false })), pub: PUB, out: () => {}, err: (s) => loi.push(s) });
  assert.equal(ma, 1);
  assert.match(loi.join("\n"), /chưa ký/);
  assert.equal(goi, 0);
});

test("CDM-AC-9: đối chứng dương — một dòng khoá đẩy, ap.md đã ký → cai dựng đúng đường command= rút từ dòng", () => {
  assert.equal(dongKhoaDay(`${PUB_KHAC}\n${DONG}\n`, PUB).duongLenh, "/x/y/nhan.sh");
  const akTxt = `${PUB_KHAC}\n${DONG}\n`;
  const shaAk = createHash("sha256").update(akTxt).digest("hex");
  const goi = [];
  const ssh = (_cfg, lenh, { input } = {}) => {
    goi.push(lenh);
    if (goi.length === 1) return { ma: 0, out: akTxt, err: "" };
    return { ma: 0, out: `sao-luu /x/y/nhan.sh.bak-cdm-x\n${createHash("sha256").update(input).digest("hex")}\n${shaAk}\n`, err: "" };
  };
  assert.equal(cai(CFG, { ssh, apTep: tepTam("ap.md", apMau()), pub: PUB, out: () => {}, err: () => {} }), 0);
  assert.equal(goi.length, 2);
  assert.match(goi[1], /f="\/x\/y\/nhan\.sh"/);
  assert.doesNotMatch(goi[1], /authorized_keys"?\s*>/, "không ghi authorized_keys");
});
