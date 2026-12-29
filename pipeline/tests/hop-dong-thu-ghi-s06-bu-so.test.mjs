// hop-dong-thu-ghi-s06-bu-so.test.mjs — BT4 lần 2 (claudedp-2512-9) · ca
// «bên thu · S06 bù số»: hàm dựng bản ghi thật (dungItemsBu) với phần thiếu lấy
// theo MẪU mau/s06-so-nguoi-ban/v5.json, ghi bằng ghiSnapshotBu thật (snapRoot
// tạm) — import mô-đun KHÔNG đụng state/DB (phần đối chiếu chỉ chạy khi chạy
// trực tiếp tệp), lệnh kiểm BT3 phải ĐẠT; tập trường bằng mẫu; ô tự tính
// `phoneStatus` là hằng available. Không gọi nguồn, không DB.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { dungItemsBu, ghiSnapshotBu } from "../bu-seller-v5.mjs";

const { kiemSnapshot } = await import(new URL("../../collector/contract/kiem.mjs", import.meta.url).href);

const MAU = JSON.parse(readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "..", "..", "collector", "contract", "mau", "S06", "v5.json"),
  "utf8",
));
const mauIt = MAU.banThu.find((b) => b.ten === "ad-ban-that").items[0];

function soKhoa(thuc, mau, duong) {
  const kT = Object.keys(thuc ?? {}).sort();
  const kM = Object.keys(mau ?? {}).sort();
  const them = kT.filter((k) => !kM.includes(k));
  const mat = kM.filter((k) => !kT.includes(k));
  if (them.length) assert.fail(`${duong}: trường mới ${them.join(", ")} chưa ra phiên bản mới — bộ ghi thêm trường phải mở phiên bản mới và sửa hợp đồng trước`);
  if (mat.length) assert.fail(`${duong}: thiếu trường bắt buộc ${mat.map((k) => `'${k}'`).join(", ")}`);
}

test("bên thu · S06 bù số", async () => {
  const listId = mauIt.payload.list_id;
  const accCua = new Map([[String(listId), String(mauIt.seller.accountRef ?? "").replace(/^S06:/, "")]]);
  const at = mauIt.seller.seenAt;
  const items = dungItemsBu([[listId, { at, phone: mauIt.seller.phone }]], accCua);
  assert.equal(items.length, 1, "một tin thiếu → một item bù");
  assert.equal(items[0].seller.phoneStatus, "available", "ô tự tính phoneStatus của bù luôn available — hoán phải đỏ kèm «phoneStatus»");
  assert.equal(items[0].payload.list_id, String(listId), "mã tin viết dạng chữ (sửa nhỏ của vòng này — hợp đồng v5 khai chuỗi)");

  const goc = mkdtempSync(join(tmpdir(), "hop-dong-s06-bu-"));
  try {
    const { dir } = await ghiSnapshotBu(items, { snapRoot: goc });
    const duong = dir; // ghiSnapshotBu đã ghép vn/<snapshotId>
    const kq = kiemSnapshot(duong, new Map([["chotot-ads", "S06"]]));
    assert.equal(kq.trangThai, "dat", kq.stdout);
    const tep = readdirSync(duong).find((n) => /^items-\d+\.json\.gz$/.test(n));
    const { gunzipSync } = await import("node:zlib");
    const itemsGhi = JSON.parse(gunzipSync(readFileSync(join(duong, tep))).toString("utf8"));
    assert.equal(itemsGhi.length, 1);
    soKhoa(itemsGhi[0].payload, mauIt.payload, "payload tầng một bù số");
    soKhoa(itemsGhi[0].seller, mauIt.seller, "seller bù số");    const vangBu = (MAU.vangThu["S06 bù số"] ?? {})["ad.seller.phoneStatus"];
    assert.equal(itemsGhi[0].seller.phoneStatus, vangBu, "ô vàng seller.phoneStatus lệch giá trị tính");
  } finally {
    rmSync(goc, { recursive: true, force: true });
  }
});

test("bù số: gọi qua đường nối tắt vẫn nhận «chạy trực tiếp» (realpath — MỞ LẠI 2512-9)", () => {
  const thu = mkdtempSync(join(tmpdir(), "hop-dong-s06-noitat-"));
  try {
    const tepBoGhi = join(dirname(fileURLToPath(import.meta.url)), "..", "bu-seller-v5.mjs");
    const noiTat = join(thu, "noi-tat.mjs");
    symlinkSync(tepBoGhi, noiTat);
    // vào đúng nhánh chạy-thật thì script đụng state/DB THẬT — ca đóng DB để nó
    // thoát khác 0 kèm lỗi (không bao giờ chạm DB thật); nhánh sai cũ thoát 0 im lặng
    const r = spawnSync(process.execPath, [noiTat], {
      encoding: "utf8", timeout: 30_000,
      env: { ...process.env, DATABASE_URL: "postgres://127.0.0.1:1/khong-noi" },
    });
    assert.notEqual(r.status, 0, "qua nối tắt phải vào nhánh chạy-thật (thoát khác 0); thoát 0 im lặng là lỗi so chuỗi cũ — stderr: " + String(r.stderr ?? "").slice(0, 200));
    assert.match(String(r.stderr ?? ""), /ENOENT[^\n]*thu-so-s06\/state\.json|ECONNREFUSED/, "phải dừng ở tệp state hay ở DB (chứng minh vào nhánh main)");
  } finally {
    rmSync(thu, { recursive: true, force: true });
  }
});
