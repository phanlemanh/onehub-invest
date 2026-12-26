// node --test pipeline/scripts/dien-tich-suy-ra-db.test.mjs — GC2: chọn nguồn chép của dien-tich-suy-ra-db.sh (thuần, không DB).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SH = path.join(path.dirname(fileURLToPath(import.meta.url)), "dien-tich-suy-ra-db.sh");
const chay = (env) => spawnSync("bash", [SH, "chon-nguon"], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: mkdtempSync(path.join(tmpdir(), "gc2-")), ...env } });
const vai = (noi) => { const d = mkdtempSync(path.join(tmpdir(), "gc2v-")); const f = path.join(d, "hai-may.env"); writeFileSync(f, noi); return f; };

test("GC2-db/chon-nguon: env thắng · vai may-phat-trien có DB chép → oneinvest_may_thu · không vai hay không DB → oneinvest", () => {
  assert.match(chay({ GC2_NGUON: "oneinvest_x" }).stdout, /nguồn chép oneinvest_x \(từ env\)/);
  assert.match(chay({ HAI_MAY_ENV: vai("VAI=may-phat-trien\n"), GC2_CO_DB_THU: "1" }).stdout, /nguồn chép oneinvest_may_thu \(từ vai-may\)/);
  assert.match(chay({ HAI_MAY_ENV: vai("VAI=may-phat-trien\n"), GC2_CO_DB_THU: "0" }).stdout, /nguồn chép oneinvest \(từ mac-dinh\)/);
  assert.match(chay({ HAI_MAY_ENV: vai("VAI=may-thu\n"), GC2_CO_DB_THU: "1" }).stdout, /nguồn chép oneinvest \(từ mac-dinh\)/);
});

test("GC2-db/che-do-la: chế độ lạ thoát 2", () => {
  const r = spawnSync("bash", [SH, "la"], { encoding: "utf8", env: { PATH: process.env.PATH, GC2_NGUON: "oneinvest_x" } });
  assert.equal(r.status, 2);
  assert.match(r.stdout, /chế độ lạ «la»/);
});

test("GC2-db/bang-vang: phép băm không đặt bảng có thể vắng (121) trong nhánh CASE — Postgres parse cả nhánh, bản chép chưa áp 121 thì lỗi", async () => {
  const { readFileSync } = await import("node:fs");
  const sh = readFileSync(SH, "utf8");
  assert.doesNotMatch(sh, /CASE WHEN to_regclass/, "còn chặn bảng vắng bằng CASE trong một câu");
  for (const b of ["project_area_band", "offer_inferred_price_range"]) assert.match(sh, new RegExp(`for bang in [^\\n]*${b}`), `${b} chưa dò riêng`);
});

test("GC2-AC-6/o-chan: ô ≥ 30 tin thử dưới 80 % bị chặn; ô < 30 tin không phán; phần còn lại của loại dưới ngưỡng → chặn cả loại", async () => {
  const { oChan, chuChan } = await import("../lib/dien-tich-suy-ra.mjs");
  // Số đo thật vòng 2 (02/12): chỉ thuê · toà dưới ngưỡng.
  const that = [
    { kind: "sale", muc: "toa", n_thu: 774, trung: 686 }, { kind: "sale", muc: "phan_khu", n_thu: 436, trung: 379 },
    { kind: "rent_lt", muc: "toa", n_thu: 116, trung: 92 }, { kind: "rent_lt", muc: "phan_khu", n_thu: 500, trung: 430 },
    { kind: "rent_lt", muc: "truc", n_thu: 10, trung: 5 },
  ];
  assert.deepEqual(oChan(that).map((c) => c.o), ["rent_lt:toa"]);
  assert.match(chuChan(oChan(that)), /rent_lt:toa 92\/116/);
  assert.equal(chuChan([]), "không ô nào bị chặn");
  // Chiều đỏ của ngưỡng: cùng bảng, ô thuê · toà nâng lên 93/116 (80,2 %) → không chặn.
  assert.deepEqual(oChan(that.map((r) => (r.kind === "rent_lt" && r.muc === "toa" ? { ...r, trung: 93 } : r))), []);
  // Cả loại: từng ô < 30 tin (không phán riêng) mà gộp 22/40 = 55 % ≥ 30 tin → chặn ba mức của loại đó.
  const yeu = [{ kind: "rent_lt", muc: "toa", n_thu: 20, trung: 10 }, { kind: "rent_lt", muc: "phan_khu", n_thu: 20, trung: 12 }];
  assert.deepEqual(oChan(yeu).map((c) => c.o).sort(), ["rent_lt:phan_khu", "rent_lt:toa", "rent_lt:truc"]);
  // Ô dưới ngưỡng bị chặn riêng thì không kéo loại: toà 30/50 chặn, phân khu 45/50 (90 %) vẫn phát.
  assert.deepEqual(oChan([{ kind: "rent_lt", muc: "toa", n_thu: 50, trung: 30 }, { kind: "rent_lt", muc: "phan_khu", n_thu: 50, trung: 45 }]).map((c) => c.o), ["rent_lt:toa"]);
  // Ít tin thử (< 30) không phán, kể cả cả loại.
  assert.deepEqual(oChan([{ kind: "sale", muc: "toa", n_thu: 20, trung: 1 }]), []);
});

test("HT64-AC-8/cau-dem: câu đếm tin thuê trên màn mang đủ vế VISIBLE của cổng, đọc từ chính mã cổng", async () => {
  const { readFileSync } = await import("node:fs");
  const { cauDemMan } = await import("../lib/dien-tich-suy-ra.mjs");
  const app = (p) => readFileSync(new URL(`../../app/src/lib/${p}`, import.meta.url), "utf8");
  const loc = app("offers-filters.ts");
  const so = (ten) => Number(loc.match(new RegExp(`export const ${ten} = ([\\d_]+);`))[1].replaceAll("_", ""));
  const vis = app("offers-public.ts");
  const { docHangQuyen, nguonDuocPhep } = await import("../lib/quyen-nguon.mjs");
  const cong = nguonDuocPhep(docHangQuyen(app("vocab.generated.ts")), "listings", "portal");
  assert.ok(cong.length > 0, "không đọc được nguồn nào được hiện tin ở cổng");
  const veNguon = "o.source = ANY(ARRAY[${OFFER_PORTAL_SOURCES.map((s) => `'${s}'`).join(\", \")}]::text[])";
  assert.ok(vis.includes(veNguon), "vế nguồn của VISIBLE đổi hình — soát lại câu đếm");
  const cau = cauDemMan().replace(/\s+/g, " ");
  const ve = [
    "o.kind = 'rent_lt'", "o.source = 'S03'",
    "o.property_type IS NOT NULL", "o.property_type <> 'unknown'", "o.price_vnd > 0", "o.area_id IS NOT NULL",
    `o.price_vnd >= ${so("OFFER_RENT_MIN_VND")}`, `o.price_vnd < ${so("OFFER_RENT_MAX_VND")}`,
    `o.source = ANY(ARRAY[${cong.map((s) => `'${s}'`).join(", ")}]::text[])`, `o.last_seen >= now() - interval '${so("OFFER_RECENT_DAYS")} days'`,
  ];
  for (const v of ve) assert.ok(cau.includes(v), `câu đếm thiếu vế «${v}»`);
  // Vế diện tích: đúng chuỗi DIEN_TICH_DAI của cổng (tin có m² hoặc có dòng offer_area_band).
  const dai = vis.match(/const DIEN_TICH_DAI = "([^"]+)";/)[1];
  assert.ok(cau.includes(dai), "vế diện tích lệch DIEN_TICH_DAI của cổng");
  // Các vế VISIBLE khác (không phải loại, nguồn, diện tích) có mặt trong chuỗi cổng — câu đếm không bịa vế.
  for (const v of ve.slice(2, 6)) assert.ok(vis.replace(/\$\{PROPERTY_TYPE\.unknown\}/g, "unknown").includes(v), `vế «${v}» không có trong VISIBLE`);
  // Chiều đỏ: bỏ vế dải thì câu không còn EXISTS offer_area_band ở vế «có dải».
  assert.doesNotMatch(cauDemMan({ boDai: true }).replace(/\s+/g, " "), /EXISTS \(SELECT 1 FROM offer_area_band/);
});
