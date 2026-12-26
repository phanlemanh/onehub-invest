// DA83 E2 — ba bản chép của luật «phân khu trả ra» (app, data-api, pipeline) chạy trên cùng 85 nút của evidence/do-nen.json cộng ca dựng.
// Danh sách đúng là rang/ten-da-duyet.json (người duyệt chốt), không lấy từ đầu ra của bản nào. Không DB.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";

const GOC = new URL("../../../", import.meta.url);
const doc = (p) => readFileSync(new URL(p, GOC), "utf8");
const TEP = { app: "app/src/lib/phan-khu-tra-ra.ts", "data-api": "data-api/src/lib/phan-khu-tra-ra.ts", pipeline: "pipeline/lib/phan-khu-tra-ra.mjs" };
const BA = {};
for (const [ten, p] of Object.entries(TEP)) BA[ten] = await import(new URL(p, GOC).href);

const NEN = JSON.parse(doc("_acceptance/phan-khu-thay-cum/evidence/do-nen.json")).nut;
const DUYET = JSON.parse(doc("_acceptance/phan-khu-thay-cum/rang/ten-da-duyet.json")).ten;
const DU_AN = Object.keys(DUYET);
const nutCua = (da) => NEN.filter((n) => String(n.du_an_id) === da);
const xep = (a) => [...a].sort();

/** Ca dựng: dự án 9001, đủ cả cụm có tên riêng mà dữ liệu thật chưa có. Kỳ vọng viết tay: [mã nút, trang tin, data-api]. */
const n = (id, name, parent_id = 9001, them = {}) => ({ id, name, aliases: [name.toLowerCase()], node_type: "subzone", parent_id, nghi: false, ...them });
const DUNG = [n(1, "Times City"), n(2, "Park Hill Premium", 1), n(3, "T18", 1), n(4, "TMDV12"), n(5, "nhà để xe"), n(6, "Khu Cũ", 9001, { nghi: true }), n(7, "Toà Lẻ", 9001, { node_type: "building" })];
const CHO_DUNG = [[1, "Times City", "Times City"], [2, "Park Hill Premium", "Park Hill Premium"], [3, "Times City", "Times City"], [4, null, null], [5, null, null], [6, null, null], [7, "Toà Lẻ", null]];

/** Lệch của danh sách tên: mỗi bản so với danh sách đã duyệt, thông điệp gọi tên bản và dự án. */
function lechDanhSach(ba) {
  const loi = [];
  for (const [ten, ban] of Object.entries(ba)) {
    for (const da of DU_AN) {
      const ra = ban.tenPhanKhuCuaDuAn(nutCua(da));
      const thua = ra.filter((t) => !DUYET[da].includes(t)), thieu = DUYET[da].filter((t) => !ra.includes(t));
      if (thua.length || thieu.length || ra.length !== DUYET[da].length) loi.push(`bản ${ten} lệch ở dự án ${da}: thừa [${thua}], thiếu [${thieu}]`);
    }
  }
  return loi;
}

test("DA83-ba-ban/danh-sach: ba bản ra đúng 13, 12, 8, 8, 11 tên đã duyệt, cùng thứ tự", () => {
  assert.deepEqual(DU_AN.map((d) => DUYET[d].length), [13, 12, 8, 8, 11]);
  assert.deepEqual(lechDanhSach(BA), []);
  for (const da of DU_AN) {
    const goc = BA.pipeline.tenPhanKhuCuaDuAn(nutCua(da));
    assert.deepEqual(xep(goc), xep(DUYET[da]));
    for (const ten of ["app", "data-api"]) assert.deepEqual(BA[ten].tenPhanKhuCuaDuAn(nutCua(da)), goc, `bản ${ten} khác thứ tự ở dự án ${da}`);
  }
  for (const ban of Object.values(BA)) assert.deepEqual(ban.tenPhanKhuCuaDuAn(DUNG), ["Park Hill Premium", "Times City"]);
});

test("DA83-ba-ban/tung-nut: 85 nút nền cộng 7 ca dựng, app và data-api cùng kết quả; ba nút building ra tên ở app, rỗng ở data-api", () => {
  let so = 0;
  const TOA = { "21": "Lumiere Boulevard", "22": "Lumiere Riverside", "23": "The Beverly" };
  for (const x of NEN) {
    const cay = nutCua(String(x.du_an_id));
    const app = BA.app.tenPhanKhuTrangTin(x.id, cay), api = BA["data-api"].phanKhuCuaNut(x.id, cay);
    if (x.node_type === "building") assert.deepEqual([app, api], [TOA[x.id], null], `nút ${x.id}`);
    else {
      assert.equal(app, api, `nút ${x.id} «${x.name}»`);
      assert.ok(app === null || DUYET[x.du_an_id].includes(app), `nút ${x.id} ra «${app}», ngoài danh sách đã duyệt`);
      assert.equal(BA.pipeline.phanKhuCuaNut(x.id, cay), api, `nút ${x.id} ở bản pipeline`);
    }
    so++;
  }
  for (const [id, app, api] of CHO_DUNG) {
    assert.deepEqual([BA.app.tenPhanKhuTrangTin(id, DUNG), BA["data-api"].phanKhuCuaNut(id, DUNG)], [app, api], `ca dựng ${id}`);
    so++;
  }
  assert.equal(NEN.filter((x) => x.node_type === "subzone").length, 82);
  assert.equal(so, 85 + CHO_DUNG.length);
});

test("DA83-ba-ban/cum-that: S1, S2 ra The Sapphire; R1 của Ocean Park 1 ra The Zenpark; R1 của Smart City rỗng", () => {
  const hoi = (id, da) => BA["data-api"].phanKhuCuaNut(id, nutCua(da));
  assert.deepEqual([hoi(41, "1"), hoi(42, "1"), hoi(40, "1"), hoi(425, "4"), hoi(393, "1")], ["The Sapphire", "The Sapphire", "The Zenpark", null, null]);
});

test("DA83-ba-ban/chieu-do: lần lượt mỗi bản thiếu «Technopark» → đỏ, gọi đúng tên bản và dự án 1", async () => {
  for (const [ten, p] of Object.entries(TEP)) {
    const nguon = doc(p);
    assert.equal(nguon.split(', "technopark"').length, 2, `${p}: chỗ thay phải có đúng một lần`);
    const hong = nguon.replace(', "technopark"', "");
    const js = p.endsWith(".ts") ? stripTypeScriptTypes(hong) : hong;
    const ban = await import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
    assert.deepEqual(lechDanhSach({ ...BA, [ten]: ban }), [`bản ${ten} lệch ở dự án 1: thừa [Technopark], thiếu []`]);
  }
});
