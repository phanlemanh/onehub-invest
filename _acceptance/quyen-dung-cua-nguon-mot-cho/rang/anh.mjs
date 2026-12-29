// anh.mjs — E5 (AC-5): quyền ảnh quyết cả lượt dựng ảnh công khai lẫn ảnh API trả. Ảnh dựng giả, model giả, thùng giả.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { cayHienTai, caySua, datQuyen, doTrong, GOC, tepTam } from "./ban-sao.mjs";
import { cay, cua, id, maTin, noi, PH } from "./cay.mjs";
import { NGUON_ANH, NGUON_TIN } from "./o-do.mjs";

const sharp = createRequire(path.join(GOC, "pipeline/package.json"))("sharp");
const KHO = tepTam("kho"), SNAP = "bt11__anh__thu";
mkdirSync(path.join(KHO, "bt11", SNAP, "media"), { recursive: true });
const c = await noi();
await cay(c, NGUON_TIN);
let n = 0;
for (const s of NGUON_TIN) {
  // Tin 1 đã có dòng ảnh công khai (API đọc); tin 2 chỉ có ảnh thô (lượt dựng đọc). S05 cũng cấy đủ: không có quyền thì không ra.
  n++;
  await c.query(`INSERT INTO media_public (media_key, originating_system_name, resource_record_key, media_order, object_key, image_width, image_height)
    VALUES ($1, $2, $3, 0, $4, 480, 360)`, [`bt11anh${String(n).padStart(15, "0")}`, s, id(s, "sale", 1), `bt11tep${String(n).padStart(15, "0")}.webp`]);
  const tep = `${SNAP}/media/${s}.jpg`;
  await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 200, g: 40 * n, b: 90 } } }).jpeg().toFile(path.join(KHO, "bt11", tep));
  await c.query(`INSERT INTO media (media_key, resource_record_key, originating_system_name, originating_system_resource_record_key, media_url, media_order, local_file)
    VALUES ($1, $2, $3, $2, $4, 0, $5)`, [`bt11_${s}`, id(s, "sale", 2), s, `https://anh.bt11.test/${s}.jpg`, tep]);
}
await c.end();

const do1 = (t) => {
  const api = doTrong(t, "data-api", "mat-api.mts", { BT11_PH: PH, BT11_MA: JSON.stringify(maTin(NGUON_TIN)) });
  const co = Object.fromEntries(["danh sách", "một tin"].map((m) => [m, api[m].filter((x) => x.anh > 0).map((x) => x.k)]));
  return { api, co, dung: doTrong(t, "pipeline", "mat-dung-anh.mjs", { BT11_KHO: KHO, BT11_NGUON_LA: "S05" }) };
};
const goc = do1(cayHienTai());
for (const s of NGUON_ANH) {
  for (const m of ["danh sách", "một tin"]) assert.deepEqual(cua(goc.co[m], s), [id(s, "sale", 1)], `sổ thật: API · ${m} không trả ảnh ${s}`);
  assert.deepEqual(cua(goc.dung.tin, s), [id(s, "sale", 2)], `sổ thật: lượt dựng không nhận ${s}`);
}
for (const m of ["danh sách", "một tin"]) assert.deepEqual(cua(goc.co[m], "S05"), [], `API · ${m} trả ảnh S05 dù không có quyền`);
assert.deepEqual(cua(goc.dung.tin, "S05"), []);
assert.match(goc.dung.tu_choi ?? "", /nguồn S05 không có quyền ảnh/, "gọi thẳng tên nguồn không có quyền mà lượt dựng vẫn chạy");
console.log(`E5 sổ thật: API có ảnh S03, S06; lượt dựng nhận S03, S06 (${goc.dung.thung} tệp vào thùng giả); S05 bị từ chối`);
let o = 0;
for (const s of NGUON_ANH) {
  const kq = do1(caySua(`anh-${s}`, (q) => datQuyen(q, s, "media", ["internal"])));
  const con = NGUON_ANH.find((k) => k !== s);
  for (const m of ["danh sách", "một tin"]) {
    assert.deepEqual(cua(kq.co[m], s), [], `${s}.media nội bộ mà API · ${m} còn ảnh`);
    assert.deepEqual(cua(kq.api[m].map((x) => x.k), s), cua(goc.api[m].map((x) => x.k), s), `${s}: tắt ảnh làm mất tin ở ${m}`);
    assert.deepEqual(cua(kq.co[m], con), cua(goc.co[m], con), `${s}: tắt làm đổi ảnh ${con} ở ${m}`);
    o++;
  }
  assert.deepEqual(cua(kq.dung.tin, s), [], `${s}.media nội bộ mà lượt dựng vẫn nhận`);
  assert.deepEqual(cua(kq.dung.tin, con), cua(goc.dung.tin, con));
  o++;
  console.log(`E5 ${s}.media → nội bộ: API 0 ảnh ${s}, tin vẫn ra; lượt dựng 0 tin ${s}; ${con} giữ nguyên`);
}
if (o !== 6) { console.error(`E5 thiếu ô: ${o}/6`); process.exit(3); }
