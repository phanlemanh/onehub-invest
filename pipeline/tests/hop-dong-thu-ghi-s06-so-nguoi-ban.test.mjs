// hop-dong-thu-ghi-s06-so-nguoi-ban.test.mjs — BT4 lần 2 (claudedp-2512-9) · ca
// «bên thu · S06 số người bán»: hàm dựng bản ghi v5 thật (dungItemSoNguoiBan) với
// kết quả lấy từ MẪU mau/s06-so-nguoi-ban/v5.json, ghi bằng hàm ghi thật (SNAP_ROOT
// tạm qua S06_SNAP_ROOT đặt TRƯỚC import — gocThuSo khóa lúc nạp), lệnh kiểm BT3
// phải ĐẠT; tập trường payload/seller bằng mẫu; ô tự tính `phoneStatus`. Không
// gọi nguồn, không DB.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const thu = mkdtempSync(join(tmpdir(), "hop-dong-s06-v5-"));
process.env.S06_SNAP_ROOT = join(thu, "bản-v5"); // phải tuyệt đối — đặt TRƯỚC nạp mô-đun
const { dungItemSoNguoiBan, ghiSnapshot } = await import("../thu-so-s06.mjs");

const { kiemSnapshot } = await import(new URL("../../collector/contract/kiem.mjs", import.meta.url).href);

const MAU = JSON.parse(readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "..", "..", "collector", "contract", "mau", "S06", "v5.json"),
  "utf8",
));
const mauIt = MAU.banThu.find((b) => b.ten === "ad-ban-that").items[0];
// Mẫu ghi nguồn bằng ký hiệu {TEN}; nguồn thật đọc ở đúng dòng main() ghi, để ca phủ cả dòng ấy.
const source = readFileSync(new URL("../thu-so-s06.mjs", import.meta.url), "utf8").match(/^ {10}source: "([a-z]+-ads)",$/m)[1];

function soKhoa(thuc, mau, duong) {
  const kT = Object.keys(thuc ?? {}).sort();
  const kM = Object.keys(mau ?? {}).sort();
  const them = kT.filter((k) => !kM.includes(k));
  const mat = kM.filter((k) => !kT.includes(k));
  if (them.length) assert.fail(`${duong}: trường mới ${them.join(", ")} chưa ra phiên bản mới — bộ ghi thêm trường phải mở phiên bản mới và sửa hợp đồng trước`);
  if (mat.length) assert.fail(`${duong}: thiếu trường bắt buộc ${mat.map((k) => `'${k}'`).join(", ")}`);
}

test("bên thu · S06 số người bán", async () => {
  const v = { list_id: mauIt.payload.list_id, account_id: String(mauIt.seller.accountRef ?? "").replace(/^S06:/, "") };
  const kq = { status: "co-so", phone: mauIt.seller.phone };
  const item = dungItemSoNguoiBan(v, kq, { source });
  assert.equal(item.source, "chotot-ads");
  assert.equal(item.kind, "ad");
  assert.equal(item.seller.phoneStatus, "available", "ô tự tính phoneStatus: có số → available — hoán phải đỏ kèm «phoneStatus»");

  const goc = join(thu, "bản-v5");
  try {
    const sid = await ghiSnapshot([item], "vn");
    const duong = join(goc, "vn", sid);
    const kq = kiemSnapshot(duong, new Map([["chotot-ads", "S06"]]));
    assert.equal(kq.trangThai, "dat", kq.stdout);
    const tep = readdirSync(duong).find((n) => /^items-\d+\.json\.gz$/.test(n));
    const { gunzipSync } = await import("node:zlib");
    const items = JSON.parse(gunzipSync(readFileSync(join(duong, tep))).toString("utf8"));
    assert.equal(items.length, 1);
    assert.ok(items[0].meta === undefined, "v5 là item mỏng — không có meta");
    soKhoa(items[0].payload, mauIt.payload, "payload tầng một số người bán");
    soKhoa(items[0].seller, mauIt.seller, "seller số người bán");
    // ô tự tính chiều hai: không có số → error
    const err = dungItemSoNguoiBan(v, { status: "khong-nut", phone: null }, { source });
    assert.equal(err.seller.phoneStatus, "error", "không có số → error — hoán phải đỏ kèm «phoneStatus»");    const vangSn = (MAU.vangThu["S06 số người bán"] ?? {})["ad.seller.phoneStatus"];
    assert.equal(items[0].seller.phoneStatus, vangSn, "ô vàng seller.phoneStatus lệch giá trị tính");
  } finally {
    rmSync(thu, { recursive: true, force: true });
  }
});
