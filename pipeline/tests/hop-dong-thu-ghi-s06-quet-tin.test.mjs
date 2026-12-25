// hop-dong-thu-ghi-s06-quet-tin.test.mjs — BT4 lần 2 (claudedp-2512-9) · ca
// «bên thu · S06 quét tin»: hàm dựng bản ghi thật (dungItemQuet) với bản ghi API
// lấy TỪ MẪU mau/s06-quet-tin/v1.json, ghi bản thu bằng hàm ghi thật vào thư mục
// tạm, lệnh kiểm BT3 phải ĐẠT; tập trường meta/tầng một payload bằng mẫu; ô tự
// tính `page` bằng giá trị ca truyền. Chỉ đọc mẫu; không gọi nguồn, không DB.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { dungItemQuet, writeSnapshot } from "../collect-chotot.mjs";

const { kiemSnapshot } = await import(new URL("../../collector/contract/kiem.mjs", import.meta.url).href);

const MAU = JSON.parse(readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "..", "..", "collector", "contract", "mau", "S06", "v1.json"),
  "utf8",
));
const mauIt = MAU.banThu.find((b) => b.ten === "ad-ban-that").items[0];

/** So tập trường meta / tầng một payload / seller — dòng đỏ nêu tên trường nguyên chữ,
 *  trường lạ đúng quy ước «trường mới … chưa ra phiên bản mới» (dot-bien E4/E5 bám hai hình ấy). */
function soKhoa(thuc, mau, duong) {
  const kT = Object.keys(thuc ?? {}).sort();
  const kM = Object.keys(mau ?? {}).sort();
  const them = kT.filter((k) => !kM.includes(k));
  const mat = kM.filter((k) => !kT.includes(k));
  if (them.length) assert.fail(`${duong}: trường mới ${them.join(", ")} chưa ra phiên bản mới — bộ ghi thêm trường phải mở phiên bản mới và sửa hợp đồng trước`);
  if (mat.length) assert.fail(`${duong}: thiếu trường bắt buộc ${mat.map((k) => `'${k}'`).join(", ")}`);
}

test("bên thu · S06 quét tin", async () => {
  // vùng + feed giả đúng khú giá trị mẫu; bản ghi API nguyên vẹn của mẫu
  const region = { cityCode: String(mauIt.meta.city), region: mauIt.meta.region };
  const feed = { cg: mauIt.meta.cg, st: String(mauIt.meta.st) };
  const item = dungItemQuet(mauIt.payload, region, feed, 1);
  assert.equal(item.source, "chotot-ads");
  assert.equal(item.kind, "ad");
  assert.equal(item.meta.page, 1, "ô tự tính page phải bằng trang ca truyền — đổi cách tính phải đỏ kèm «page»");

  const goc = mkdtempSync(join(tmpdir(), "hop-dong-s06-quet-"));
  try {
    const m = await writeSnapshot("hai-phong", [item], { discovered: 1, failed: 0, notes: [], startedAt: new Date().toISOString() }, goc);
    assert.equal(m.schemaVersion, 1);
    const duong = join(goc, "hai-phong", m.snapshotId);
    const kq = kiemSnapshot(duong, new Map([["chotot-ads", "S06"]]));
    assert.equal(kq.trangThai, "dat", kq.stdout);

    const gz = m.files.find((f) => /^items-\d+\.json\.gz$/.test(f.name));
    const { gunzipSync } = await import("node:zlib");
    const items = JSON.parse(gunzipSync(readFileSync(join(duong, gz.name))).toString("utf8"));
    assert.equal(items.length, 1, "một bản ghi mẫu → một item ad");
    soKhoa(items[0].meta, mauIt.meta, "meta quét tin");
    soKhoa(items[0].payload, mauIt.payload, "payload tầng một quét tin");
    // ô vàng chỉ-chứng của mẫu kho-rút: item0.source phải có giá trị ở bản thu thật    // ô vàng bộ ghi: meta.page là ô tự tính (trang nguồn trả)
    const vangQt = (MAU.vangThu["S06 quét tin"] ?? {})["ad.meta.page"];
    assert.equal(items[0].meta.page, vangQt, "ô vàng ad.meta.page lệch giá trị tính");
  } finally {
    rmSync(goc, { recursive: true, force: true });
  }
});

test("quét tin: gọi qua đường nối tắt vẫn nhận «chạy trực tiếp» (realpath — MỞ LẠI 2512-9)", () => {
  const thu = mkdtempSync(join(tmpdir(), "hop-dong-s06-qt-noitat-"));
  try {
    const tepBoGhi = join(dirname(fileURLToPath(import.meta.url)), "..", "collect-chotot.mjs");
    const noiTat = join(thu, "noi-tat.mjs");
    symlinkSync(tepBoGhi, noiTat);
    // vào đúng nhánh chạy-thật thì main mở DB trước mọi lời gọi (fail-closed) —
    // ca đóng DB để nó thoát 1 kèm dòng lỗi; nhánh sai cũ thoát 0 im lặng
    const r = spawnSync(process.execPath, [noiTat], {
      encoding: "utf8", timeout: 30_000,
      env: { ...process.env, DATABASE_URL: "postgres://oneinvest:oneinvest@127.0.0.1:1/khong-noi" },
    });
    assert.notEqual(r.status, 0, "qua nối tắt phải vào nhánh chạy-thật (thoát khác 0); thoát 0 im lặng là lỗi so chuỗi cũ — stderr: " + String(r.stderr ?? "").slice(0, 200));
    assert.match(String(r.stderr ?? ""), /fail-closed|ECONNREFUSED|lỗi/, "phải có dòng lỗi nối DB (chứng minh vào nhánh main)");
  } finally {
    rmSync(thu, { recursive: true, force: true });
  }
});
