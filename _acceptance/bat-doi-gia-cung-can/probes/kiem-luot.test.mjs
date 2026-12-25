// GT17: kiem-luot.sh phải nhận một lượt nạp trọn và từ chối mọi lượt chưa ghi được gì dù đã in dòng BẬT. Thuần, không DB.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const LENH = fileURLToPath(new URL("kiem-luot.sh", import.meta.url));
const buoc = (ten, ma = 0) => `JOB STEP [zalo-import-daily] bước ${ten} mã ${ma} giây 4 nhanh 1 luc 2026-12-23T15:20:00Z`;
const BUOC = ["truoc-lan-claude", "transform-zalo", "phuong-tu-du-an", "transform-media", "refresh-bait-gap", "xep-hang-gia"];
const GOM = "gom hai tầng: BẬT · 230631 bài · từ điển phân khu 76 cụm", GIA = "đổi giá (GT6): BẬT · 21698 tin hai tầng → 21459 tin";
const chay = (dong, mong) => {
  const d = mkdtempSync(join(tmpdir(), "gt17-luot-"));
  try {
    writeFileSync(join(d, "l.log"), dong.join("\n") + "\n");
    const r = spawnSync("bash", [LENH, join(d, "l.log"), mong], { encoding: "utf8" });
    return [r.status, r.stdout + r.stderr];
  } finally { rmSync(d, { recursive: true, force: true }); }
};
const du = BUOC.map((b) => buoc(b));
for (const [mong, dong] of [["chang-mot", [GOM, ...du]], ["chang-hai", [GOM, GIA, ...du]], ["tat", du]]) {
  test(`GT17 lượt trọn ở ${mong} → 0`, () => assert.deepEqual(chay(dong, mong)[0], 0, chay(dong, mong)[1]));
}
for (const [ten, dong, mong, cau] of [
  ["có dòng BẬT nhưng bước gom đụng khoá rồi lùi", [GOM, GIA, buoc("transform-zalo", 1), "BỎ LƯỢT [zalo-import-daily] bước transform-zalo: đụng khoá — lượt sau làm", ...du.filter((x) => !x.includes("transform-zalo"))], "chang-hai", "BỎ LƯỢT"],
  ["hạng giá đụng khoá", [GOM, ...du.slice(0, 5), buoc("xep-hang-gia", 1), "BỎ LƯỢT [zalo-import-daily] bước xep-hang-gia: đụng khoá — lượt sau làm"], "chang-mot", "BỎ LƯỢT"],
  ["khoá thư mục bận", ["⏭ bỏ lượt (khoá x bận — lượt khác đang nạp)"], "chang-mot", "bỏ lượt"],
  ["bước hỏng vì lỗi khác", [GOM, ...du.slice(0, 5), buoc("xep-hang-gia", 1), "JOB FAIL [zalo-import-daily] bước xep-hang-gia mã 1"], "chang-mot", "JOB FAIL"],
  ["thiếu một bước", [GOM, ...du.slice(0, 5)], "chang-mot", "xep-hang-gia"],
  ["chặng một mà gom chưa bật", du, "chang-mot", "gom hai tầng: BẬT"],
  ["chặng hai mà đổi giá chưa bật", [GOM, ...du], "chang-hai", "đổi giá (GT6): BẬT"],
  ["chặng một mà đổi giá đã bật", [GOM, GIA, ...du], "chang-mot", "đổi giá (GT6): BẬT"],
  ["lùi mà gom còn bật", [GOM, ...du], "tat", "gom hai tầng: BẬT"],
]) {
  test(`GT17 từ chối: ${ten}`, () => {
    const [ma, ra] = chay(dong, mong);
    assert.equal(ma, 1, ra);
    assert.ok(ra.includes("ĐỎ") && ra.includes(cau), ra);
  });
}
test("GT17 thiếu nhật ký hay chặng lạ → thoát 2", () => {
  assert.equal(spawnSync("bash", [LENH, "/khong/co.log", "chang-mot"]).status, 2);
  assert.equal(chay(du, "chang-ba")[0], 2);
});
