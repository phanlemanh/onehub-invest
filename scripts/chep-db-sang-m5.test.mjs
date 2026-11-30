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
