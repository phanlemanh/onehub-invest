// hop-dong-thu-ghi-s06-duoi-tin.test.mjs — BT4 lần 2 (claudedp-2512-9) · ca
// «bên thu · S06 đuôi tin»: vòng thu đuôi THẬT (thuDuoi) với nguồn giả lấy từ
// MẪU mau/s06-quet-tin/v1.json, ghi bản thu bằng ghiSnapshot thật vào thư mục
// tạm, lệnh kiểm BT3 phải ĐẠT; tập trường bằng mẫu; ô tự tính `page` là trang
// nguồn trả. Chỉ đọc mẫu; không gọi nguồn ngoài tham số, không DB.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { taoItemS06, thuDuoi, ghiSnapshot } from "../collect-s06-duoi.mjs";

const { kiemSnapshot } = await import(new URL("../../collector/contract/kiem.mjs", import.meta.url).href);

const MAU = JSON.parse(readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "..", "..", "collector", "contract", "mau", "S06", "v1.json"),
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

test("bên thu · S06 đuôi tin", async () => {
  const ad = mauIt.payload;
  const layTrang = async (so) => (so === 1 ? [ad] : []); // trang 1: một tin mới; trang 2: hết
  const trongStg = async () => new Set();
  const taoItem = taoItemS06({
    city: String(mauIt.meta.city),
    cg: mauIt.meta.cg,
    st: String(mauIt.meta.st),
    region: mauIt.meta.region,
  });
  const { tinMoi, lyDoDung } = await thuDuoi({ moc: { daCo: [] }, layTrang, trongStg, taoItem });
  assert.equal(tinMoi.length, 1, "một tin mới → một item đuôi");
  assert.ok(lyDoDung, "vòng phải dừng có lý do (hết trang)");
  assert.equal(tinMoi[0].meta.page, 1, "ô tự tính page phải bằng trang nguồn trả — đổi cách tính phải đỏ kèm «page»");

  const goc = mkdtempSync(join(tmpdir(), "hop-dong-s06-duoi-"));
  try {
    const m = await ghiSnapshot({ goc, city: "hai-phong", items: tinMoi, coverage: { startedAt: new Date().toISOString() } });
    assert.equal(m.schemaVersion, 1);
    const duong = join(goc, "snapshots", "hai-phong", m.snapshotId);
    const kq = kiemSnapshot(duong, new Map([["chotot-ads", "S06"]]));
    assert.equal(kq.trangThai, "dat", kq.stdout);
    const tep = readdirSync(duong).find((n) => /^items-\d+\.json\.gz$/.test(n));
    const { gunzipSync } = await import("node:zlib");
    const items = JSON.parse(gunzipSync(readFileSync(join(duong, tep))).toString("utf8"));
    assert.equal(items.length, 1);
    soKhoa(items[0].meta, mauIt.meta, "meta đuôi tin");
    soKhoa(items[0].payload, mauIt.payload, "payload tầng một đuôi tin");    const vangDt = (MAU.vangThu["S06 đuôi tin"] ?? {})["ad.meta.page"];
    assert.equal(items[0].meta.page, vangDt, "ô vàng ad.meta.page lệch giá trị tính");
  } finally {
    rmSync(goc, { recursive: true, force: true });
  }
});
