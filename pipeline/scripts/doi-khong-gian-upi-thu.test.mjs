// doi-khong-gian-upi-thu.test.mjs — PB37 đổi không gian tên mã nhà (data-api-doi-khong-gian-ma-nha) AC-7: phần thuần của script
// chạy thử (bảng hồ sơ từ json, soát hồ sơ lệch, rào máy, bản lùi chiều đỏ, so ba pha). Không DB, không mạng.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  BON_COT, LOI_RAO_DB, MOC_DONG, MOC_MO, TIEN_TO_CU, TIEN_TO_MOI,
  docVaiMay, dungBang, phaLui, raoDbTam, raoMay, soBaPha, soatHoSo, tenAnToan, thayBang,
} from "./doi-khong-gian-upi-thu.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const bon = (a, b, c, d) => ({ buildings_upi: a, fa_value: b, fa_value_key: c, sor_provenance: d });
const VIEW = { offer_building: 7330, offer_registry_link: 31024, registry_buildings: 938 };

const JSON_MAU = {
  sha: "0123456789abcdef0123456789abcdef01234567",
  luc: "2026-12-14T10:00:00Z",
  may: "M5",
  truoc: { cu: bon(938, 79132, 79132, 5424), moi: bon(0, 0, 0, 0), view: { ...VIEW }, so_bang: 361, tong_so_dong: 12345678 },
  sau: { cu: bon(0, 0, 0, 0), moi: bon(938, 79132, 79132, 5424), view: { ...VIEW }, so_bang: 361, tong_so_dong: 12345678,
    check_moi: true, trigger_bat: true },
  sau_lui: { cu: bon(938, 79132, 79132, 5424), moi: bon(0, 0, 0, 0), view: { ...VIEW }, so_bang: 361, tong_so_dong: 12345678,
    bam_khop: { buildings: true, field_assertions: true, sale_offer_records: true }, check_cu_tro_lai: true, trigger_bat: true },
  giay_giao_dich: 12.3,
  giay_lui: 11.8,
  quet_truoc: [{ bang: "buildings", cot: "upi", so: 938 }],
  quet_sau: [],
};

const hoSo = (bang) => `# Hồ sơ\n\nchữ trước\n\n${MOC_MO}\n${bang}\n${MOC_DONG}\n\nchữ sau\n`;

test("PB37-AC-7 không chép tay tiền tố trong script", () => {
  const nd = readFileSync(path.join(GOC, "pipeline/scripts/doi-khong-gian-upi-thu.mjs"), "utf8");
  assert.equal(TIEN_TO_MOI, ["urn", "vnre", "upi", ""].join(":"));
  assert.ok(!nd.includes(TIEN_TO_CU), "script chứa tiền tố cũ trơn");
  assert.ok(!nd.includes(TIEN_TO_MOI), "script chứa tiền tố mới trơn");
});

test("PB37-AC-7 json mẫu → bảng markdown", () => {
  const b = dungBang(JSON_MAU);
  assert.equal(b, dungBang(structuredClone(JSON_MAU)), "cùng json phải ra cùng chữ");
  assert.match(b, /^Máy viết từ `probes\/chay-thu\.json`/);
  assert.ok(b.includes("sha `0123456789abcdef0123456789abcdef01234567`"));
  assert.ok(b.includes("| `buildings.upi` | 938 | 0 | 0 | 938 | 938 | 0 |"));
  assert.ok(b.includes("| `field_assertions.value` | 79 132 | 0 | 0 | 79 132 | 79 132 | 0 |"));
  assert.ok(b.includes("| `sale_offer_records.field_provenance` | 5 424 | 0 | 0 | 5 424 | 5 424 | 0 |"));
  assert.ok(b.includes("| view `offer_registry_link` | 31 024 | 31 024 | 31 024 |"));
  assert.ok(b.includes("| tổng số dòng mọi bảng | 12 345 678 | 12 345 678 | 12 345 678 |"));
  assert.ok(b.includes("| thời gian giao dịch 172 (giây) | 12.3 |"));
  assert.ok(b.includes("| quét mọi cột text, jsonb, mảng sau áp: số ô mang tiền tố cũ | 0 |"));
  assert.ok(b.includes("| băm dòng đổi sau lùi = trước áp (`buildings` · `field_assertions` · `sale_offer_records`) | khớp · khớp · khớp |"));
  for (const [, ten] of BON_COT) assert.ok(b.includes(`| \`${ten}\` |`), `thiếu hàng ${ten}`);
  // Không tên bảng stg_* nào vào bảng.
  assert.ok(!/stg_/.test(b));
});

test("PB37-AC-7 thay bảng giữa hai dấu mốc, soát hồ sơ", () => {
  const md = thayBang(hoSo("_Chưa chạy._"), dungBang(JSON_MAU));
  assert.ok(md.startsWith("# Hồ sơ\n\nchữ trước\n\n"));
  assert.ok(md.endsWith(`${MOC_DONG}\n\nchữ sau\n`));
  assert.equal(soatHoSo(md, JSON_MAU), null, "hồ sơ vừa viết phải khớp json");
  assert.equal(thayBang(md, dungBang(JSON_MAU)), md, "viết lại lần hai không đổi");
  assert.throws(() => thayBang("# không dấu mốc\n", "x"), /PB37 hồ sơ áp thiếu dấu mốc/);
  assert.equal(soatHoSo("# không dấu mốc\n", JSON_MAU), "PB37 hồ sơ áp thiếu dấu mốc số chạy thử");
});

test("PB37-AC-7 sửa một ô → hồ sơ lệch số chạy thử", () => {
  const md = thayBang(hoSo(""), dungBang(JSON_MAU));
  // Sửa ô «Sau áp · mới» của buildings.upi trong hồ sơ.
  const sua = md.replace("| `buildings.upi` | 938 | 0 | 0 | 938 | 938 | 0 |", "| `buildings.upi` | 938 | 0 | 0 | 937 | 938 | 0 |");
  assert.notEqual(sua, md);
  assert.equal(soatHoSo(sua, JSON_MAU), "PB37 hồ sơ áp lệch số chạy thử: `buildings.upi` / Sau áp · mới");
  // Sửa json thay vì hồ sơ: cùng ô bị gọi tên.
  const j = structuredClone(JSON_MAU);
  j.sau_lui.view.offer_building = 7331;
  assert.equal(soatHoSo(md, j), "PB37 hồ sơ áp lệch số chạy thử: view `offer_building` / Sau lùi");
  assert.equal(soatHoSo(thayBang(md, dungBang({ ...JSON_MAU, giay_lui: 1 })), JSON_MAU),
    "PB37 hồ sơ áp lệch số chạy thử: thời gian giao dịch lùi (giây) / Kết quả");
  // Hồ sơ còn chỗ giữ «chưa chạy» mà json đã có → lệch.
  assert.match(soatHoSo(hoSo("_Chưa chạy._"), JSON_MAU), /^PB37 hồ sơ áp lệch số chạy thử: /);
});

test("PB37-AC-7 rào máy", () => {
  const nguon = "oneinvest_may_thu";
  assert.equal(raoMay({ vai: "may-phat-trien", databaseUrl: "", dbThuNguon: nguon }), null);
  assert.equal(raoMay({ vai: "may-phat-trien", databaseUrl: undefined, dbThuNguon: nguon }), null);
  // Vai khác may-phat-trien (máy thu, thiếu tệp vai) → từ chối.
  assert.equal(raoMay({ vai: "may-thu", databaseUrl: "", dbThuNguon: nguon }), LOI_RAO_DB);
  assert.equal(raoMay({ vai: undefined, databaseUrl: "", dbThuNguon: nguon }), LOI_RAO_DB);
  assert.equal(LOI_RAO_DB, "PB37 chạy thử: DATABASE_URL trỏ DB máy thu");
  // DATABASE_URL trỏ DB máy thu hay bản chép của nó, hay máy chủ ngoài → từ chối.
  // Mỗi URL một dòng bảng ca (khuôn dòng dữ liệu mà rào DT-AC-7 của scripts/db-thu.test.mjs nhận là ca, không phải chuỗi nối).
  // Tài khoản ghép lúc chạy: luật CKNG-1 (scripts/chuoi-ket-noi-gia.test.mjs) cấm tài khoản viết thẳng khi máy khác localhost.
  const TK = ["oneinvest", "oneinvest"].join(":");
  const URL_TU_CHOI = [
    ["postgres://oneinvest:oneinvest@localhost:5433/oneinvest"],
    [`postgres://${TK}@127.0.0.1:5433/oneinvest_may_thu`],
    [`postgres://${TK}@db.example.invalid:5432/oneinvest_suite_x`],
    ["postgres://u:p@localhost:5433/oneinvest_suite_x?host=/tmp"],
    ["khong-phai-url"],
  ];
  for (const [u] of URL_TU_CHOI) assert.equal(raoMay({ vai: "may-phat-trien", databaseUrl: u, dbThuNguon: nguon }), LOI_RAO_DB, u);
  // Nguồn chép của db-thu không phải bản chép DB máy thu.
  assert.match(raoMay({ vai: "may-phat-trien", databaseUrl: "", dbThuNguon: "oneinvest" }), /DB_THU_NGUON/);
  assert.match(raoMay({ vai: "may-phat-trien", databaseUrl: "", dbThuNguon: undefined }), /DB_THU_NGUON/);
  // --trong-db chỉ trên DB tạm của lượt.
  assert.equal(raoDbTam({ vai: "may-phat-trien", databaseUrl: "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_pb37thu_4242" }), null);
  assert.equal(raoDbTam({ vai: "may-thu", databaseUrl: "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_pb37thu_4242" }), LOI_RAO_DB);
  assert.equal(raoDbTam({ vai: "may-phat-trien", databaseUrl: URL_TU_CHOI[0][0] }), LOI_RAO_DB);
  assert.equal(raoDbTam({ vai: "may-phat-trien", databaseUrl: undefined }), LOI_RAO_DB);
  assert.match(raoDbTam({ vai: "may-phat-trien", databaseUrl: "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_khac_1" }),
    /chỉ chạy trên DB tạm oneinvest_suite_pb37thu_\*/);
});

test("PB37-AC-7 đọc tệp vai máy", () => {
  const v = docVaiMay("# chú thích\nVAI=may-phat-trien\r\nexport DB_THU_NGUON=\"oneinvest_may_thu\"\nKHAC='x' # đuôi\n");
  assert.equal(v.VAI, "may-phat-trien");
  assert.equal(v.DB_THU_NGUON, "oneinvest_may_thu");
  assert.equal(v.KHAC, "x");
  assert.deepEqual(docVaiMay(""), {});
});

test("PB37-AC-7 bản lùi chiều đỏ bỏ đúng bước field_provenance", () => {
  const lui = readFileSync(path.join(GOC, "_acceptance/data-api-doi-khong-gian-ma-nha/lui/lui.sql"), "utf8");
  const pha = phaLui(lui);
  const cau = (s) => s.replace(/--[^\n]*/g, "");
  assert.ok(cau(lui).includes("sale_offer_records"));
  assert.ok(!cau(pha).includes("sale_offer_records"), "bản pha còn chạm sale_offer_records");
  // Phần còn lại giữ nguyên: hai UPDATE kia, hai CHECK cũ, COMMIT.
  assert.ok(cau(pha).includes("UPDATE buildings") && cau(pha).includes("UPDATE field_assertions"));
  assert.ok(cau(pha).includes("buildings_upi_khop_khoa") && /COMMIT;\s*$/.test(pha));
  assert.throws(() => phaLui("BEGIN;\nCOMMIT;\n"), /--pha-lui: mẫu .* khớp 0 lần/);
});

test("PB37-AC-7 lui.sql đảo đúng từng UPDATE của 172", () => {
  const m172 = readFileSync(path.join(GOC, "db/migrations/172_doi_khong_gian_upi.sql"), "utf8");
  const lui = readFileSync(path.join(GOC, "_acceptance/data-api-doi-khong-gian-ma-nha/lui/lui.sql"), "utf8");
  const updates = (s) => [...s.matchAll(/^UPDATE (\w+)\n\s+SET (\w+) = ([^\n]+)\n([\s\S]*?);/gm)].map((m) => ({ bang: m[1], cot: m[2], gt: m[3], dk: m[4] }));
  const a = updates(m172);
  const b = updates(lui);
  assert.deepEqual(a.map((u) => `${u.bang}.${u.cot}`), ["buildings.upi", "field_assertions.value", "sale_offer_records.field_provenance"]);
  assert.deepEqual(b.map((u) => `${u.bang}.${u.cot}`), a.map((u) => `${u.bang}.${u.cot}`));
  // Đổi vai hai tiền tố và độ dài tiền tố (15 ↔ 13) trong 172 phải ra đúng câu lùi.
  const dao = (s) => s.replaceAll(TIEN_TO_CU, "\u0001").replaceAll(TIEN_TO_MOI, TIEN_TO_CU).replaceAll("\u0001", TIEN_TO_MOI)
    .replace(`substr(upi, ${TIEN_TO_CU.length + 1})`, "X").replace(`substr(value, ${TIEN_TO_CU.length + 1})`, "Y");
  const chuan = (s) => s.replace(`substr(upi, ${TIEN_TO_MOI.length + 1})`, "X").replace(`substr(value, ${TIEN_TO_MOI.length + 1})`, "Y");
  for (let i = 0; i < a.length; i++) {
    assert.equal(chuan(b[i].gt), dao(a[i].gt), `câu lùi ${b[i].bang}`);
    assert.equal(chuan(b[i].dk.replace(/\s+/g, " ")), dao(a[i].dk.replace(/\s+/g, " ")), `điều kiện lùi ${b[i].bang}`);
  }
  // Hai CHECK cũ chép nguyên chữ từ 088 và 082.
  const m088 = readFileSync(path.join(GOC, "db/migrations/088_iso_tinh.sql"), "utf8");
  const m082 = readFileSync(path.join(GOC, "db/migrations/082_danh_ba_vat_the.sql"), "utf8");
  const khuon = m088.match(/CHECK \(upi ~ '[^']+'\)/)[0];
  const khop = m082.match(/CONSTRAINT buildings_upi_khop_khoa (CHECK \([^\n]+\))\n/)[1];
  assert.ok(lui.includes(`ADD CONSTRAINT buildings_upi_khuon\n  ${khuon};`));
  assert.ok(lui.includes(`ADD CONSTRAINT buildings_upi_khop_khoa ${khop};`));
});

test("PB37-AC-7 so ba pha", () => {
  const pha = (cu, moi, soDong = { "public.buildings": 938, "public.stg_x": 5 }) => ({ cu, moi, view: { ...VIEW }, soDong: { ...soDong } });
  const dauVao = () => ({
    truoc: pha(bon(938, 79132, 79132, 5424), bon(0, 0, 0, 0)),
    sau: pha(bon(0, 0, 0, 0), bon(938, 79132, 79132, 5424)),
    sauLui: pha(bon(938, 79132, 79132, 5424), bon(0, 0, 0, 0)),
    bamTruoc: { buildings: "a", field_assertions: "b", sale_offer_records: "c" },
    bamSauLui: { buildings: "a", field_assertions: "b", sale_offer_records: "c" },
    quetSau: [],
    checkTruoc: { buildings_upi_khuon: "CU1", buildings_upi_khop_khoa: "CU2" },
    checkSau: { buildings_upi_khuon: `CHECK ${TIEN_TO_MOI}`, buildings_upi_khop_khoa: `CHECK ${TIEN_TO_MOI}` },
    checkSauLui: { buildings_upi_khuon: "CU1", buildings_upi_khop_khoa: "CU2" },
    triggerSau: { buildings_chi_them_dong: "O", field_assertions_guard: "O" },
    triggerSauLui: { buildings_chi_them_dong: "O", field_assertions_guard: "O" },
  });
  assert.deepEqual(soBaPha(dauVao()), []);
  // Chiều đỏ --pha-lui: băm field_provenance lệch đứng đầu các lỗi pha lùi.
  const d = dauVao();
  d.bamSauLui.sale_offer_records = "khac";
  d.sauLui.cu.sor_provenance = 0;
  d.sauLui.moi.sor_provenance = 5424;
  const loi = soBaPha(d);
  assert.equal(loi[0], "PB37 lùi lệch băm: sale_offer_records.field_provenance");
  assert.ok(loi.includes("PB37 lùi lệch số: sale_offer_records.field_provenance"));
  // Còn tiền tố cũ, quét sau có ô, bảng stg lệch số dòng (tên che), trigger tắt.
  const e = dauVao();
  e.sau.cu.fa_value = 3;
  e.quetSau = [{ bang: "stg_ten_that", cot: "raw", so: 1 }];
  e.sau.soDong["public.stg_x"] = 6;
  e.triggerSau.field_assertions_guard = "D";
  const l2 = soBaPha(e);
  assert.ok(l2.includes("PB37 còn tiền tố cũ sau áp: field_assertions.value (3 dòng)"));
  assert.ok(l2.some((x) => x.startsWith("PB37 quét sau áp còn tiền tố cũ: stg_#")));
  assert.ok(l2.some((x) => /^PB37 số dòng bảng lệch sau áp: stg_#[0-9a-f]{8}$/.test(x)));
  assert.ok(l2.includes("PB37 rào chỉ-thêm tắt sau áp: field_assertions_guard"));
  assert.ok(!l2.join("\n").includes("stg_ten_that") && !l2.join("\n").includes("stg_x"), "tên bảng stg lọt vào thông điệp");
  assert.equal(tenAnToan("public.buildings"), "public.buildings");
  assert.equal(tenAnToan("buildings"), "buildings");
});
