// che-chua-khoa-anh.test.mjs — hồ sơ che-nguon-chua-khoa-anh (AC2 bước che chừa khoá ảnh): E1 · AC-1, E2 · AC-2 (hàm sinh khoá và
// tên tệp sạch theo từ điển), E4 · AC-4, E5 · AC-5, E6 · AC-6 (bước che và bộ chặn HT26 chừa hai ô khoá ảnh). Thuần: không DB, không
// cloud; syncOnce chạy khô với DB giả. Tên nguồn: chuỗi BỊA; thông điệp ca không in token.
//   node --test pipeline/tests/che-chua-khoa-anh.test.mjs
import { strict as assert } from "node:assert";
import { test } from "node:test";

import * as lib from "../lib/anh-cong-khai.mjs";
import { findSourceNames } from "../lib/mask-source-names.mjs";
import { banSaoMoDun } from "./fixtures/ban-sao-mo-dun.mjs";

const URL_LIB = new URL("../lib/anh-cong-khai.mjs", import.meta.url);
const KHUON_KHOA = /^[A-Za-z0-9_-]{22}$/;
const KHUON_TEP = /^[A-Za-z0-9_-]{22}\.webp$/;

// ───── AC-1, AC-2: hàm sinh ─────

// Từ điển BỊA: một tên mỗi độ dài 3 · 4 · 5 · 7 ký tự, một tên có dấu (gập thành «daqv»), một tên vắt qua đuôi «.webp».
const TU_DIEN = [
  { code: "S97", realName: "Qvx", wholeOnly: false },
  { code: "S97", realName: "Kjwz", wholeOnly: false },
  { code: "S97", realName: "Hrtmy", wholeOnly: false },
  { code: "S96", realName: "Pzgfncv", wholeOnly: false },
  { code: "S95", realName: "Đàqv", wholeOnly: false },
  { code: "S94", realName: "zq.webp", wholeOnly: false },
];
const SACH = "C".repeat(22);
const dem = (s) => s.length;

/** Chuỗi 22 ký tự đặt `bien` ở đầu, giữa hay cuối; biến thể 3 ký tự chỉ trúng khi đứng riêng nên kẹp «-». */
function oKhoa(bien, viTri) {
  const b = bien.length < 4 ? (viTri === "dau" ? `${bien}-` : viTri === "cuoi" ? `-${bien}` : `-${bien}-`) : bien;
  const con = 22 - dem(b);
  if (viTri === "dau") return b + "B".repeat(con);
  if (viTri === "cuoi") return "B".repeat(con) + b;
  const t = Math.floor(con / 2);
  return "B".repeat(t) + b + "B".repeat(con - t);
}
const hoaThuong = (s, kieu) => (kieu === "thuong" ? s.toLowerCase() : [...s].map((c, i) => (i % 2 ? c.toLowerCase() : c.toUpperCase())).join(""));

/** Bộ sinh tiêm trả lần lượt các chuỗi trong `ds` (hết thì lặp chuỗi cuối), đếm số lần gọi. */
function boSinh(ds) {
  const b = () => ds[Math.min(b.n++, ds.length - 1)];
  b.n = 0;
  return b;
}

// Ma trận viết trước: (biến thể 3 · 4 · 5 · ≥6) × (đầu · giữa · cuối) × (thường · hoa lẫn), cho cả hai hàm.
const BIEN = [["3", "qvx"], ["4", "kjwz"], ["5", "hrtmy"], ["≥6", "pzgfncv"]];
const MA_TRAN = [];
for (const [doDai, bien] of BIEN) for (const viTri of ["dau", "giua", "cuoi"]) for (const kieu of ["thuong", "hoa-lan"]) {
  MA_TRAN.push({ ten: `${doDai} ký tự · ${viTri} · ${kieu}`, ban: oKhoa(hoaThuong(bien, kieu), viTri) });
}
// Review Focus 1: tên có dấu gập thành chữ không dấu trong khoá.
MA_TRAN.push({ ten: "tên có dấu gập vào khoá", ban: oKhoa("DaQv", "giua") });

/** Một ô: trả null khi đạt, chuỗi lỗi khi không. */
function kiemO(mod, ham, khuon, ban, duoi) {
  const sinh = boSinh([ban, SACH]);
  const ra = mod[ham](TU_DIEN, { ngauNhien: sinh });
  if (findSourceNames(`${ban}${duoi}`, TU_DIEN).length === 0) return "ô hỏng: chuỗi cấy không trùng tên nguồn nào";
  if (findSourceNames(ra, TU_DIEN).length) return `${ham} trả chuỗi trùng tên nguồn — thiếu bước sinh lại`;
  if (!khuon.test(ra)) return `${ham} trả chuỗi sai khuôn`;
  if (sinh.n !== 2) return `${ham} gọi bộ sinh ${sinh.n} lần, cần đúng 2 (sinh lại một lần)`;
  return null;
}

test("AC2-AC-1 sinh lại: ma trận biến thể × vị trí × hoa thường, mỗi ô sạch đúng khuôn sau đúng 2 lần sinh", () => {
  for (const { ten, ban } of MA_TRAN) {
    assert.ok(KHUON_KHOA.test(ban), `ô ${ten}: chuỗi cấy phải đúng khuôn 22 ký tự`);
    assert.equal(kiemO(lib, "khoaCongKhai", KHUON_KHOA, ban, ""), null, `AC2-AC-1 khoaCongKhai · ${ten}`);
    assert.equal(kiemO(lib, "tenTep", KHUON_TEP, ban, ".webp"), null, `AC2-AC-1 tenTep · ${ten}`);
  }
});

test("AC2-AC-1 sinh lại: tên tệp mà tên nguồn vắt qua đuôi «.webp» cũng sinh lại", () => {
  const ban = "B".repeat(20) + "zq";
  assert.equal(findSourceNames(ban, TU_DIEN).length, 0, "phần khoá một mình không trúng");
  assert.equal(kiemO(lib, "tenTep", KHUON_TEP, ban, ".webp"), null, "AC2-AC-1 tenTep · vắt qua đuôi .webp");
});

test("AC2-AC-1 chiều đỏ: bản sao bỏ vòng sinh lại thì ô ma trận hỏng, thông điệp nêu «sinh lại»", async () => {
  const hong = await banSaoMoDun(URL_LIB, "    if (findSourceNames(s, entries).length === 0) return s;", "    return s;");
  for (const { ten, ban } of MA_TRAN) {
    for (const [ham, khuon, duoi] of [["khoaCongKhai", KHUON_KHOA, ""], ["tenTep", KHUON_TEP, ".webp"]]) {
      const loi = kiemO(hong, ham, khuon, ban, duoi);
      assert.ok(loi && loi.includes("sinh lại"), `AC2-AC-1 chiều đỏ · ${ham} · ${ten}: bản sao bỏ vòng sinh lại phải hỏng, có «${loi}»`);
    }
  }
});

test("AC2-AC-2 từ điển rỗng ném, bộ sinh không được gọi", () => {
  for (const ham of ["khoaCongKhai", "tenTep"]) {
    const sinh = boSinh([SACH]);
    assert.throws(() => lib[ham]([], { ngauNhien: sinh }), /từ điển tên nguồn rỗng/, `AC2-AC-2 ${ham}`);
    assert.equal(sinh.n, 0, `AC2-AC-2 ${ham}: không sinh khi từ điển rỗng`);
  }
});

test("AC2-AC-2 luôn trúng ném sau trần, thông điệp nêu số lần; đối chứng dương: sạch ngay → 1 lần sinh", () => {
  assert.equal(lib.TRAN_SINH, 64);
  for (const ham of ["khoaCongKhai", "tenTep"]) {
    const sinh = boSinh([oKhoa("hrtmy", "giua")]);
    assert.throws(() => lib[ham](TU_DIEN, { ngauNhien: sinh }), (e) => e.message.includes("64") && e.message.includes("sinh lại"), `AC2-AC-2 ${ham}`);
    assert.equal(sinh.n, 64, `AC2-AC-2 ${ham}: bộ sinh gọi đúng trần lần`);
    const sach = boSinh([SACH]);
    lib[ham](TU_DIEN, { ngauNhien: sach });
    assert.equal(sach.n, 1, `AC2-AC-2 ${ham}: chuỗi sạch ngay chỉ sinh một lần`);
  }
});

// ───── AC-4, AC-5, AC-6: bước che và bộ chặn HT26 ─────

const URL_SYNC = new URL("../sync-cloud.mjs", import.meta.url);
const SC = await import(URL_SYNC.href);
const { tokensFromEntries } = await import("../lib/tier-a-guard.mjs");

// Từ điển BỊA của đồng bộ: tên hai từ khai cờ + tên miền của nó (mẫu BIA của sync-cloud-che.test.mjs), tên 7 ký tự, và ba tên ngắn.
const TD_SYNC = [
  { code: "S97", realName: "Nguonbia Kappa", wholeOnly: true },
  { code: "S97", realName: "nguonbiakappa.example", wholeOnly: true },
  { code: "S96", realName: "Zetabia", wholeOnly: false },
  { code: "S95", realName: "Qvx", wholeOnly: false },
  { code: "S95", realName: "Kjwz", wholeOnly: false },
  { code: "S95", realName: "Hrtmy", wholeOnly: false },
  { code: "S94", realName: "Pzgfncv", wholeOnly: false },
];
const TOK = tokensFromEntries(TD_SYNC);
const dongMP = (o = {}) => JSON.stringify({ media_key: SACH, originating_system_name: "S03", resource_record_key: "tin-1", media_order: 0,
  object_key: `${"D".repeat(22)}.webp`, image_width: 480, image_height: 360, ...o });
const duLieu = (rows, ct = "media_public") => new Map([[ct, [...rows]]]);
const cotCua = (ct, row) => ({ [ct]: Object.keys(JSON.parse(row)) });
const che = (mod, row, ct = "media_public") => {
  const data = duLieu([row], ct);
  const dem = mod.cheDuLieu(data, TD_SYNC, { columns: cotCua(ct, row) });
  return { ra: data.get(ct)[0], dem };
};
const chan = (mod, row, ct = "media_public") => mod.assertNoSourceNames(duLieu([row], ct), TOK, { columns: cotCua(ct, row) });

// Ma trận AC-4 viết trước: ô media_key/object_key × biến thể 3 · 4 · 5 ký tự × đầu · giữa · cuối × thường · hoa lẫn.
const MA_TRAN_CHUA = [];
for (const o of ["media_key", "object_key"]) for (const [doDai, bien] of [["3", "qvx"], ["4", "kjwz"], ["5", "hrtmy"]]) {
  for (const viTri of ["dau", "giua", "cuoi"]) for (const kieu of ["thuong", "hoa-lan"]) {
    const k = oKhoa(hoaThuong(bien, kieu), viTri);
    MA_TRAN_CHUA.push({ o, ten: `${o} · ${doDai} ký tự · ${viTri} · ${kieu}`, row: dongMP({ [o]: o === "object_key" ? `${k}.webp` : k }) });
  }
}

/** Một ô AC-4: null khi đạt; chuỗi nêu ô bị đổi khi không. */
function kiemChe(mod, { o, row }) {
  const v = JSON.parse(row)[o];
  if (!findSourceNames(v, TD_SYNC).length) return "ô hỏng: giá trị cấy không trùng tên nguồn";
  const { ra, dem } = che(mod, row);
  if (JSON.parse(ra)[o] !== v) return `bước che đổi ô media_public.${o}`;
  if (dem[`media_public.${o}`]) return `bộ đếm che có media_public.${o}`;
  return null;
}

test("AC2-AC-4 bước che chừa khoá: ma trận ô × biến thể 3/4/5 × vị trí × hoa thường, hai ô giữ nguyên từng byte", () => {
  assert.equal(SC.TRAN_DOAN_CHUA, 5);
  for (const c of MA_TRAN_CHUA) {
    assert.equal(kiemChe(SC, c), null, `AC2-AC-4 ${c.ten}`);
    assert.equal(che(SC, c.row).ra, c.row, `AC2-AC-4 ${c.ten}: cả dòng giữ nguyên từng byte`);
  }
});

test("AC2-AC-4 chiều đỏ: bản sao bỏ chừa ở bước che thì ô khoá bị đổi, thông điệp nêu tên ô", async () => {
  const hong = await banSaoMoDun(URL_SYNC,
    "    if (c0 === 34 && chua[ct] && dungKhuonChua(chua, ct, k, JSON.parse(raw))) continue; // AC2: ô khoá ảnh đúng khuôn — không che\n", "");
  for (const c of MA_TRAN_CHUA) {
    const loi = kiemChe(hong, c);
    assert.ok(loi?.startsWith(`bước che đổi ô media_public.${c.o}`), `AC2-AC-4 chiều đỏ · ${c.ten}: phải nêu ô bị đổi, có «${loi}»`);
  }
});

test("AC2-AC-5 bộ chặn không ném trên khoá chừa (đoạn trùng ≤ 5 ký tự), sau che và không qua che", () => {
  for (const c of MA_TRAN_CHUA) {
    assert.doesNotThrow(() => chan(SC, c.row), `AC2-AC-5 ${c.ten}: không qua che`);
    assert.doesNotThrow(() => chan(SC, che(SC, c.row).ra), `AC2-AC-5 ${c.ten}: sau che`);
  }
});

/** Lượt đồng bộ khô trên DB giả trả đúng một dòng media_public; cloud không bao giờ được gọi. */
async function syncKho(mod, row) {
  const o = JSON.parse(row);
  const local = {
    query: async (sql) => {
      if (sql.includes("to_regclass('s03_image_offer_ids')")) return { rows: [{ ok: false, so: false }] };
      if (sql.includes("transaction_timestamp()::text")) return { rows: [{ t: "2026-12-11 00:00:00+00" }] };
      if (sql.includes("to_regclass('public.ops_audit')")) return { rows: [{ ok: false }] };
      if (sql.includes("to_regclass('stg_s16_khu')")) return { rows: [{ t: false }] };
      if (sql.includes("information_schema.columns")) {
        return { rows: Object.keys(o).map((c) => ({ t: "media_public", c, u: typeof o[c] === "number" ? "int4" : "text" })) };
      }
      if (sql.startsWith("SELECT row_to_json")) return { rows: [{ j: row }] };
      return { rows: [] };
    },
  };
  let goiCloud = 0;
  const exec = async () => { goiCloud++; throw new Error("lượt khô không được gọi cloud"); };
  try {
    return await mod.syncOnce({ local, exec, log: () => {}, kho: true, fill: ["media_public"], sourceEntries: TD_SYNC,
      kieu: "tron", so: { trangThai: "rong", bang: new Map() } });
  } finally {
    assert.equal(goiCloud, 0, "lượt khô gọi cloud");
  }
}

const DONG_SYNC = dongMP({ media_key: oKhoa("kJwZ", "giua"), object_key: `${oKhoa("hrtmy", "dau")}.webp` });

test("AC2-AC-5 syncOnce khô gửi khoá không đổi: dữ liệu lượt giữ hai ô bằng từng byte giá trị cấy", async () => {
  const r = await syncKho(SC, DONG_SYNC);
  const ra = JSON.parse(r.data.get("media_public")[0]);
  const vao = JSON.parse(DONG_SYNC);
  assert.equal(ra.media_key, vao.media_key, "AC2-AC-5 syncOnce: media_key đổi");
  assert.equal(ra.object_key, vao.object_key, "AC2-AC-5 syncOnce: object_key đổi");
});

test("AC2-AC-5 chiều đỏ: chừa ở che mà không chừa ở chặn thì lượt dừng ở pha scan", async () => {
  const hong = await banSaoMoDun(URL_SYNC, "const { j, dai } = chuaDong(ct, j0, entries, chua);", "const { j, dai } = { j: j0, dai: null };");
  await assert.rejects(syncKho(hong, DONG_SYNC), (e) => e.phase === "scan", "AC2-AC-5 chiều đỏ: lượt phải dừng ở pha scan");
});

// Ma trận AC-6 viết trước: chỗ KHÔNG được chừa. Mỗi ô: [tên, bảng, dòng, khoá bị che].
const Z = "Zetabia";
const MA_TRAN_KHONG = [
  ["resource_record_key", "media_public", dongMP({ resource_record_key: `tin-${Z}-1` }), "resource_record_key"],
  ["media_key 21 ký tự", "media_public", dongMP({ media_key: Z + "B".repeat(14) }), "media_key"],
  ["media_key 23 ký tự", "media_public", dongMP({ media_key: Z + "B".repeat(16) }), "media_key"],
  ["media_key có khoảng trắng", "media_public", dongMP({ media_key: `${Z} ${"B".repeat(14)}` }), "media_key"],
  ["media_key có ký tự ngoài base64url", "media_public", dongMP({ media_key: `${Z}.${"B".repeat(14)}` }), "media_key"],
  ["object_key đuôi .jpg", "media_public", dongMP({ object_key: `${Z}${"B".repeat(15)}.jpg` }), "object_key"],
  ["object_key không đuôi", "media_public", dongMP({ object_key: Z + "B".repeat(15) }), "object_key"],
  ["object_key đúng khuôn ở bảng khác", "media_khac", JSON.stringify({ object_key: `${Z}${"B".repeat(15)}.webp`, ghi: "x" }), "object_key"],
  ["khoá json lồng trùng tên cột", "media_public", dongMP({ chu_thich: { media_key: Z + "B".repeat(15) } }), "chu_thich"],
  ["tên nguồn trọn ở trường chữ kế ô chừa", "media_public", dongMP({ originating_system_name: "Nguonbia Kappa", media_key: oKhoa("hrtmy", "cuoi") }), "originating_system_name"],
];

test("AC2-AC-6 chỗ không chừa vẫn che: mỗi ô bị che, bộ chặn sau che không ném, cấy thẳng không qua che thì ném", () => {
  for (const [ten, ct, row, k] of MA_TRAN_KHONG) {
    const { ra, dem } = che(SC, row, ct);
    assert.notDeepEqual(JSON.parse(ra)[k], JSON.parse(row)[k], `AC2-AC-6 ${ten}: ô ${ct}.${k} phải bị che`);
    assert.ok(dem[`${ct}.${k}`] >= 1, `AC2-AC-6 ${ten}: bộ đếm che phải có ${ct}.${k}`);
    assert.doesNotThrow(() => chan(SC, ra, ct), `AC2-AC-6 ${ten}: bộ chặn sau che`);
    assert.throws(() => chan(SC, row, ct), /định danh nguồn/, `AC2-AC-6 ${ten}: cấy thẳng phải bị chặn`);
  }
});

test("AC2-AC-6 khoá đúng khuôn mang đoạn trùng ≥6 ký tự: che không sửa ô, bộ chặn ném «đoạn trùng dài»; đối chứng 5 ký tự thì qua", () => {
  for (const [o, bien] of [["media_key", "pzgfncv"], ["media_key", Z], ["object_key", "PzGfNcV"], ["object_key", Z]]) {
    const k = oKhoa(bien, "giua");
    const row = dongMP({ [o]: o === "object_key" ? `${k}.webp` : k });
    assert.equal(che(SC, row).ra, row, `AC2-AC-6 ≥6 · ${o} · ${bien}: bước che không sửa ô`);
    assert.throws(() => chan(SC, row), (e) => e.phase === "scan" && e.message.includes(`media_public.${o}`) && e.message.includes("đoạn trùng dài"),
      `AC2-AC-6 ≥6 · ${o} · ${bien}: bộ chặn phải ném nêu ô và «đoạn trùng dài»`);
    const doiChung = dongMP({ [o]: o === "object_key" ? `${oKhoa("hrtmy", "giua")}.webp` : oKhoa("hrtmy", "giua") });
    assert.doesNotThrow(() => chan(SC, doiChung), `AC2-AC-6 đối chứng 5 ký tự · ${o}`);
  }
});

test("AC2-AC-6 dòng lạ: media_key null hay số không làm phép thử khuôn ném; khoá có hai đoạn ngắn rời nhau vẫn chừa", () => {
  for (const v of [null, 12345]) {
    const row = dongMP({ media_key: v });
    assert.equal(che(SC, row).ra, row, `media_key ${v}: che giữ nguyên`);
    assert.doesNotThrow(() => chan(SC, row), `media_key ${v}: bộ chặn không ném`);
  }
  const hai = dongMP({ media_key: `hrtmy${"B".repeat(6)}kjwz${"B".repeat(7)}` });
  assert.equal(findSourceNames(JSON.parse(hai).media_key, TD_SYNC).length, 2, "khoá phải mang hai đoạn trùng");
  assert.equal(che(SC, hai).ra, hai, "hai đoạn ngắn: che giữ nguyên");
  assert.doesNotThrow(() => chan(SC, hai), "hai đoạn ngắn: bộ chặn cho qua");
});
