// hop-dong-thu-nap.test.mjs — BT4 E6 · AC-5: bộ nạp thật của tám nguồn đọc được mọi phiên bản khuôn bản thu còn hợp lệ.
// Mỗi cặp nguồn × phiên bản: dựng mẫu của khối thu, nạp hai lần trên DB thử, so số dòng và các ô với giá trị vàng (lib/hop-dong-thu/).
// Chạy: bash db/db-thu.sh oneinvest_suite_hop_dong --chay-trong node --test pipeline/tests/hop-dong-thu-nap.test.mjs
// Phép đo «bản làm hỏng phải bị bắt» trỏ vào bản chép: HOP_DONG_PIPE (thư mục pipeline), HOP_DONG_CHI (một cặp, vd S06@1).
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { lyDoTuChoi } from "../lib/db-thu-chot.mjs";
import { cheDoDb, docVang, dungMau, kiemCap, nhan, soatPhu, soatVang, soTenNguon } from "../lib/hop-dong-thu/nap.mjs";

const PIPE = join(dirname(fileURLToPath(import.meta.url)), "..");
const PIPE_NAP = process.env.HOP_DONG_PIPE || PIPE;
const CHI = process.env.HOP_DONG_CHI || null;

const CHE_DO = cheDoDb(process.env);
const boQua = { skip: CHE_DO.boQua ?? false };
let c, ra, soTen, dsMau, dsVang;
const hoi = async (sql, thamSo) => (await c.query(sql, thamSo)).rows;

before(async () => {
  if (CHE_DO.loi) throw new Error(`hop-dong-thu-nap: ${CHE_DO.loi}`);
  if (!CHE_DO.url) return;
  const tuChoi = lyDoTuChoi(CHE_DO.url);
  if (tuChoi) throw new Error(`hop-dong-thu-nap: ${tuChoi}`);
  c = new pg.Client({ connectionString: CHE_DO.url });
  await c.connect();
  soTen = await soTenNguon(hoi);
  ra = mkdtempSync(join(tmpdir(), "hop-dong-thu-"));
  dsMau = dungMau({ goc: join(PIPE, ".."), ra, soTen });
  dsVang = docVang();
});

// DB thử có thể là DB của trọn suite: gỡ mọi dòng của bản thu giả để ca khác không thấy.
after(async () => {
  if (ra) rmSync(ra, { recursive: true, force: true });
  if (!c) return;
  // Chạy một cặp thì chỉ gỡ dòng của nguồn ấy: phép thử làm hỏng chạy nhiều nguồn cùng lúc trên một DB.
  const cungNguon = (x) => !CHI || x.khoa === CHI.split("@")[0];
  const ban = (dsMau ?? []).filter(cungNguon).map((m) => m.duong.split("/").pop());
  const bang = (await hoi(`SELECT c.relname::text AS t FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid
     WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r' AND a.attname = 'snapshot_id' AND NOT a.attisdropped`, [])).map((r) => r.t);
  const xoa = [
    ...(dsVang ?? []).filter(cungNguon).flatMap((v) => v.bang.filter((b) => b.loc).map((b) => [b.ten, b.loc.cot, b.loc.giaTri.map(String)])),
    ...bang.filter((t) => t !== "airbnb_snapshots").map((t) => [t, "snapshot_id", ban]),
    ["airbnb_snapshots", "snapshot_id", ban],
  ];
  // Khoá ngoại giữa các bảng: lặp tới khi không câu nào còn vướng, tối đa bốn vòng.
  let con = xoa;
  for (let vong = 0; vong < 4 && con.length; vong++) {
    const vuong = [];
    for (const [t, cot, gt] of con) await c.query(`DELETE FROM "${t}" WHERE "${cot}"::text = ANY ($1::text[])`, [gt]).catch(() => vuong.push([t, cot, gt]));
    con = vuong;
  }
  await c.end();
  assert.deepEqual(con.map(([t]) => t), [], "hop-dong-thu-nap: chưa gỡ được dòng của bản thu giả");
});

test("BT4-AC-5 bộ mẫu và giá trị vàng phủ nhau hai chiều, mỗi cặp đủ ô mang nghĩa", boQua, () => {
  assert.ok(dsMau.length > 0, "không dựng được bản thu nào");
  assert.deepEqual([...soatPhu(dsMau, dsVang), ...dsVang.flatMap(soatVang)], []);
});

test("BT4-AC-5 bộ nạp thật nạp đúng mọi cặp nguồn × phiên bản, nạp lại không thêm dòng", boQua, async (t) => {
  const chon = dsVang.filter((v) => !CHI || nhan(v) === CHI);
  assert.ok(chon.length > 0, `không có cặp ${CHI ?? ""} trong giá trị vàng`);
  const loi = [];
  let dat = 0;
  for (const v of chon) {
    // Dòng của S06 v5 chỉ cập nhật tin mà v1 đã nạp, nên cặp nền nạp trước khi chỉ chạy một cặp.
    const can = [...(CHI && v.canTruoc ? [dsVang.find((x) => nhan(x) === v.canTruoc)] : []), v];
    let loiCap = [];
    for (const x of can) {
      const kq = await kiemCap({ vang: x, mau: dsMau.filter((m) => nhan(m) === nhan(x)), pipe: PIPE_NAP, dbUrl: CHE_DO.url, soTen, hoi });
      loiCap = [...loiCap, ...kq.loi];
      if (x === v && kq.loi.length === 0) t.diagnostic(kq.dong);
    }
    if (loiCap.length === 0) dat++;
    loi.push(...loiCap);
  }
  const tong = new Set(dsMau.map(nhan)).size;
  const taiBu = dsVang.find((v) => nhan(v) === "S03@6")?.taiBuAnh;
  if (!CHI && !taiBu) loi.push("S03@6: giá trị vàng chưa khai bản tải bù ảnh");
  assert.deepEqual(loi, []);
  t.diagnostic(CHI ? `bên nạp: ${CHI} nạp đúng` : `bên nạp: ${dat}/${tong} cặp và dạng tải bù ảnh S03 nạp đúng`);
});
