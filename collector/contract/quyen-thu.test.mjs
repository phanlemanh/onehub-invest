// quyen-thu.test.mjs — BT12 nấc 1 (claudedp-2612-4): 13 ca của E5 cho NGƯỜI ĐỌC
// quyền thu. Tệp quyền mẫu dựng theo bảng «Tệp quyền» của thiết kế (không tên thật,
// không source_ids); QUYEN_THU_TEP + HOME luôn trong thư mục tạm — không bao giờ
// đọc hay ghi tệp quyền thật; DATABASE_URL trỏ một cổng đóng để chứng người đọc
// không mở DB. Người đọc không pg, không build, không mạng — chạy được cả Linux.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const NGUOI_DOC = join(dirname(fileURLToPath(import.meta.url)), "quyen-thu.mjs");
const GIO = 3600 * 1000;

/** Tệp quyền mẫu, khuôn thiết kế: schemaVersion 1 + phat_luc + nguon.<S0x>.{chay,ly_do,don_vi[]}. */
function quyenMau({ phatLuc, boS01 = false, boS05 = false } = {}) {
  const n = {};
  if (!boS01) n.S01 = { chay: true, ly_do: "", don_vi: [] };
  n.S07 = { chay: false, ly_do: "nguon-paused", don_vi: [] }; // nguồn tạm dừng (khóa chuẩn S0x)
  if (!boS05)
    n.S05 = {
      chay: true,
      ly_do: "",
      don_vi: [
        { khoa: "nhom-mau-1", chay: true, ly_do: "", tham_so: { cityCode: "mau-1" } },
        { khoa: "nhom-mau-2", chay: false, ly_do: "nhom-paused", tham_so: {} },
      ],
    };
  n.S06 = { chay: true, ly_do: "", don_vi: [] };
  return { schemaVersion: 1, phat_luc: phatLuc ?? new Date().toISOString(), nguon: n };
}

function cayThu({ noiDung, tenTep = "quyen-thu.json" } = {}) {
  const goc = mkdtempSync(join(tmpdir(), "qt-doc-"));
  const home = join(goc, "nha");
  mkdirSync(home, { recursive: true });
  const tep = join(goc, tenTep);
  if (noiDung !== undefined) writeFileSync(tep, noiDung);
  return { goc, tep, don: () => rmSync(goc, { recursive: true, force: true }) };
}

/** Gọi người đọc một lần với môi trường cô lập; trả {status, stdout, dong}. */
function goi(args, { tep, now } = {}) {
  const env = {
    ...process.env,
    QUYEN_THU_TEP: tep ?? "/khong-ton-tai-quyen.json",
    HOME: tmpdir(),
    DATABASE_URL: "postgres://oneinvest:oneinvest@127.0.0.1:1/khong-noi",
  };
  if (now !== undefined) env.QUYEN_THU_NOW_MS = String(now);
  const r = spawnSync(process.execPath, [NGUOI_DOC, ...args], { encoding: "utf8", env, timeout: 20_000 });
  let dong = null;
  try {
    dong = JSON.parse((r.stdout ?? "").trim().split("\n").filter(Boolean).pop() ?? "null");
  } catch {
    dong = null;
  }
  return { status: r.status, stdout: r.stdout ?? "", dong };
}

test("QT-1 nguồn bật → thoát 0, run true, tuoi_giay >= 0", () => {
  const cay = cayThu({ noiDung: JSON.stringify(quyenMau()) });
  try {
    const r = goi(["S01"], { tep: cay.tep });
    assert.equal(r.status, 0);
    assert.equal(r.dong.code, 0);
    assert.equal(r.dong.run, true);
    assert.ok(r.dong.tuoi_giay >= 0);
    assert.ok(!/nhom-mau/.test(r.stdout), "không in khóa đơn vị");
  } finally {
    cay.don();
  }
});

test("QT-2 nguồn tạm dừng → thoát 3, run false, ly_do từ tệp", () => {
  const cay = cayThu({ noiDung: JSON.stringify(quyenMau()) });
  try {
    const r = goi(["S07"], { tep: cay.tep });
    assert.equal(r.status, 3);
    assert.equal(r.dong.code, 3);
    assert.equal(r.dong.run, false);
    assert.equal(r.dong.ly_do, "nguon-paused");
  } finally {
    cay.don();
  }
});

test("QT-3 nguồn vắng trong tệp → thoát 3, nguon-khong-co", () => {
  const cay = cayThu({ noiDung: JSON.stringify(quyenMau()) });
  try {
    const r = goi(["S99"], { tep: cay.tep });
    assert.equal(r.status, 3);
    assert.equal(r.dong.ly_do, "nguon-khong-co");
  } finally {
    cay.don();
  }
});

test("QT-4 đơn vị được thu → thoát 0", () => {
  const cay = cayThu({ noiDung: JSON.stringify(quyenMau()) });
  try {
    const r = goi(["S05", "--don-vi", "nhom-mau-1"], { tep: cay.tep });
    assert.equal(r.status, 0);
    assert.equal(r.dong.run, true);
  } finally {
    cay.don();
  }
});

test("QT-5 đơn vị tạm dừng → thoát 3, ly_do từ tệp", () => {
  const cay = cayThu({ noiDung: JSON.stringify(quyenMau()) });
  try {
    const r = goi(["S05", "--don-vi", "nhom-mau-2"], { tep: cay.tep });
    assert.equal(r.status, 3);
    assert.equal(r.dong.ly_do, "nhom-paused");
  } finally {
    cay.don();
  }
});

test("QT-6 đơn vị vắng → thoát 3, don-vi-khong-co", () => {
  const cay = cayThu({ noiDung: JSON.stringify(quyenMau()) });
  try {
    const r = goi(["S05", "--don-vi", "nhom-khong-co"], { tep: cay.tep });
    assert.equal(r.status, 3);
    assert.equal(r.dong.ly_do, "don-vi-khong-co");
  } finally {
    cay.don();
  }
});

test("QT-7 tệp vắng → thoát 2, quyen-vang", () => {
  const r = goi(["S01"], { tep: "/khong-ton-tai-quyen.json" });
  assert.equal(r.status, 2);
  assert.equal(r.dong.ly_do, "quyen-vang");
});

test("QT-8 JSON hỏng → thoát 2, quyen-hong", () => {
  const cay = cayThu({ noiDung: "{ khong phai json" });
  try {
    const r = goi(["S01"], { tep: cay.tep });
    assert.equal(r.status, 2);
    assert.equal(r.dong.ly_do, "quyen-hong");
  } finally {
    cay.don();
  }
});

test("QT-9 phiên bản lạ → thoát 2, phien-ban-la", () => {
  const q = quyenMau();
  q.schemaVersion = 2;
  const cay = cayThu({ noiDung: JSON.stringify(q) });
  try {
    const r = goi(["S01"], { tep: cay.tep });
    assert.equal(r.status, 2);
    assert.equal(r.dong.ly_do, "phien-ban-la");
  } finally {
    cay.don();
  }
});

test("QT-10 giờ ở tương lai → thoát 2, gio-tuong-lai", () => {
  const q = quyenMau({ phatLuc: new Date(Date.now() + GIO).toISOString() });
  const cay = cayThu({ noiDung: JSON.stringify(q) });
  try {
    const r = goi(["S01"], { tep: cay.tep });
    assert.equal(r.status, 2);
    assert.equal(r.dong.ly_do, "gio-tuong-lai");
  } finally {
    cay.don();
  }
});

test("QT-11 tuổi ngay dưới hạn → thoát 0", () => {
  const q = quyenMau({ phatLuc: new Date(Date.now() - 23 * GIO).toISOString() });
  const cay = cayThu({ noiDung: JSON.stringify(q) });
  try {
    const r = goi(["S01"], { tep: cay.tep });
    assert.equal(r.status, 0);
    assert.ok(r.dong.tuoi_giay >= 23 * 3600 - 2, `tuổi phải quanh 23 giờ (${r.dong.tuoi_giay})`);
  } finally {
    cay.don();
  }
});

test("QT-12 tuổi ngay trên hạn → thoát 2, quyen-qua-han", () => {
  const q = quyenMau({ phatLuc: new Date(Date.now() - 25 * GIO).toISOString() });
  const cay = cayThu({ noiDung: JSON.stringify(q) });
  try {
    const r = goi(["S01"], { tep: cay.tep });
    assert.equal(r.status, 2);
    assert.equal(r.dong.ly_do, "quyen-qua-han");
    assert.ok(r.dong.tuoi_giay >= 25 * 3600 - 2);
  } finally {
    cay.don();
  }
});

test("QT-13 liệt đơn vị được thu → đúng tập bật kèm tham số, không in khóa của đơn vị dừng", () => {
  const cay = cayThu({ noiDung: JSON.stringify(quyenMau()) });
  try {
    const r = goi(["S05", "--don-vi-chay"], { tep: cay.tep });
    assert.equal(r.status, 0);
    const ds = JSON.parse((r.stdout ?? "").trim().split("\n").filter(Boolean).pop());
    assert.deepEqual(ds, [{ khoa: "nhom-mau-1", tham_so: { cityCode: "mau-1" } }]);
  } finally {
    cay.don();
  }
});

test("QT-14 import không chạy gì (không in, không thoát sớm)", async () => {
  const mod = await import(`${NGUOI_DOC}?lan-thu=${Date.now()}`);
  assert.equal(typeof mod.docQuyen, "function");
  // thuần: tệp hỏng → quyen-hong; không ném
  const q = mod.docQuyen("{ hong", { nguon: "S01" });
  assert.equal(q.code, 2);
});

// BT12 2612-17 (E9): tệp sai khuôn là «không đọc được» (mã 2, quyen-hong) — không
// được lẫn thành «nguồn tạm dừng» (mã 3, thoát 0): bên phát đổi tên một trường thì
// mọi nguồn ngừng thu mà không ai biết. Kiểm đúng nguồn được hỏi.
test("QT-16 tệp sai khuôn từng dòng (mục 1) → mã 2 quyen-hong, hỏi đúng lối", () => {
  const cacTruongHop = [
    ["nguon của tệp vắng", ["S01"], (q) => { delete q.nguon; }],
    ["nguon không phải đối tượng (chuỗi)", ["S01"], (q) => { q.nguon = "S01"; }],
    ["nguon là mảng", ["S01"], (q) => { q.nguon = []; }],
    ["nguồn có mặt không phải đối tượng", ["S01"], (q) => { q.nguon.S01 = "chay"; }],
    ["nguồn có mặt là null", ["S01"], (q) => { q.nguon.S01 = null; }],
    ["chay không phải boolean (chuỗi)", ["S01"], (q) => { q.nguon.S01.chay = "true"; }],
    ["chay vắng", ["S01"], (q) => { delete q.nguon.S01.chay; }],
    ["don_vi không phải mảng", ["S05", "--don-vi", "nhom-mau-1"], (q) => { q.nguon.S05.don_vi = "nhóm"; }],
    ["đơn vị thiếu khoa", ["S05", "--don-vi", "nhom-mau-1"], (q) => { delete q.nguon.S05.don_vi[0].khoa; }],
    ["khoa rỗng", ["S05", "--don-vi", "nhom-mau-1"], (q) => { q.nguon.S05.don_vi[0].khoa = ""; }],
    ["khoa không phải chữ", ["S05", "--don-vi", "nhom-mau-1"], (q) => { q.nguon.S05.don_vi[0].khoa = 7; }],
    ["đơn vị chay không phải boolean", ["S05", "--don-vi", "nhom-mau-1"], (q) => { q.nguon.S05.don_vi[0].chay = 1; }],
  ];
  for (const [ten, args, sua] of cacTruongHop) {
    const q = quyenMau();
    sua(q);
    const cay = cayThu({ noiDung: JSON.stringify(q) });
    try {
      const r = goi(args, { tep: cay.tep });
      assert.equal(r.status, 2, `${ten} — thoát 2 (được ${r.status}; stdout ${r.stdout.trim()})`);
      assert.equal(r.dong?.code, 2, ten);
      assert.equal(r.dong?.ly_do, "quyen-hong", ten);
    } finally {
      cay.don();
    }
  }
});

test("QT-17 kiểm đúng nguồn được hỏi: lỗi khuôn ở nguồn khác không làm nguồn được hỏi hỏng", () => {
  const q = quyenMau();
  q.nguon.S05.don_vi = "nhóm"; // sai khuôn ở S05
  const cay = cayThu({ noiDung: JSON.stringify(q) });
  try {
    const r = goi(["S01"], { tep: cay.tep });
    assert.equal(r.status, 0, `S01 vẫn được thu (được ${r.status}) — kiểm đúng nguồn được hỏi`);
  } finally {
    cay.don();
  }
});

test("QT-18 chiều đúng: don_vi vắng → hợp lệ; mảng rỗng → --don-vi-chay [] thoát 0", () => {
  // don_vi vắng: nguồn không chia đơn vị — hợp lệ, nguồn bật vẫn được thu
  const q1 = quyenMau();
  delete q1.nguon.S01.don_vi;
  const cay1 = cayThu({ noiDung: JSON.stringify(q1) });
  try {
    const r1 = goi(["S01"], { tep: cay1.tep });
    assert.equal(r1.status, 0, `don_vi vắng vẫn hợp lệ (được ${r1.status})`);
  } finally { cay1.don(); }
  // mảng rỗng: --don-vi-chay in [] thoát 0 (danh sách rỗng đúng khuôn)
  const q2 = quyenMau();
  q2.nguon.S05.don_vi = [];
  const cay2 = cayThu({ noiDung: JSON.stringify(q2) });
  try {
    const r2 = goi(["S05", "--don-vi-chay"], { tep: cay2.tep });
    assert.equal(r2.status, 0, `mảng rỗng thoát 0 (được ${r2.status})`);
    assert.deepEqual(JSON.parse(r2.stdout.trim().split("\n").filter(Boolean).pop()), []);
  } finally { cay2.don(); }
});
