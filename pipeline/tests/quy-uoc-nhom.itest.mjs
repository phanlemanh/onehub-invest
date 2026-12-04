// quy-uoc-nhom.itest.mjs — hồ sơ quy-uoc-nhom-do-theo-nhom (GCQ1) E1 · AC-1, E2 · AC-2, E4 · AC-4, E6 · AC-6, E7 · AC-7.
//   cd pipeline && bash ../db/db-thu.sh oneinvest_suite_gcq1 --chay node --test --test-concurrency=1 tests/quy-uoc-nhom.itest.mjs
// Chạy trên DB của riêng lượt; mỗi ca trong BEGIN … ROLLBACK, 152 nạp trong giao dịch (khoá 33033). Lệnh gọi qua `chayCli` với client
// của ca (ghi trong SAVEPOINT) — mã thoát, stdout, stderr đúng như dòng lệnh, mà fixture chưa COMMIT vẫn thấy được.
import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, before, after } from "node:test";

import pg from "pg";

import { chayCli, docNguCanh, docTrangThai, khaiQuyUoc } from "../khai-so-nhom.mjs";
import { kiemTep } from "../lib/quy-uoc-nhom.mjs";
import { docCo, layMau } from "../label-sample.mjs";
import { TANG_QUY_UOC } from "../lib/eval-labels.mjs";
import { bamNamBang, chayCli as chayDo, doQuyUoc } from "../scripts/do-quy-uoc-nhom.mjs";
import { dungFixture, GOC, napMig152, quyUocA, quyUocB, quyUocC } from "./quy-uoc-nhom-fixture.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  throw new Error("quy-uoc-nhom.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*, không chạy trên oneinvest");
}

let c;
let tam;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  tam = mkdtempSync(join(tmpdir(), "gcq1-itest-"));
});
after(async () => {
  await c?.end();
  if (tam) rmSync(tam, { recursive: true, force: true });
});
const trongGiaoDich = async (fn) => { await c.query("BEGIN"); try { await fn(); } finally { await c.query("ROLLBACK"); } };
const mot = async (sql, p = []) => (await c.query(sql, p)).rows[0];
let soTep = 0;
const tep = (noiDung) => {
  const f = join(tam, `q${++soTep}.json`);
  writeFileSync(f, typeof noiDung === "string" ? noiDung : JSON.stringify(noiDung));
  return f;
};
/** Gọi lệnh như dòng lệnh; trả mã thoát và mọi dòng in ra. */
async function lenh(argv) {
  const dong = [];
  const code = await chayCli(argv, { client: c, trongGiaoDich: true, out: (s) => dong.push(String(s)), err: (s) => dong.push(String(s)) });
  return { code, ra: dong.join("\n") };
}
const soDong = async () => {
  const r = await mot(`SELECT (SELECT count(*) FROM group_writing_conventions)::int AS qu,
                              (SELECT count(*) FROM group_writing_convention_status)::int AS tt`);
  return `${r.qu}/${r.tt}`;
};

// ---------------- AC-1 ----------------

test("GCQ1-AC-1 ma trận tệp: tám ô sai thoát khác 0 gọi tên ô, không ghi; ba ô hợp lệ thoát 0; không lộ khoá nhóm", async () => {
  await trongGiaoDich(async () => {
    await napMig152(c);
    const f = await dungFixture(c);
    const { a, b, z, n, x, r } = f.cc;
    const O_SAI = [
      { ten: "thẻ chưa duyệt", noi: { quy_uoc: [{ card_code: n, gia: { ban_so_tron: "ty" } }] }, loi: `${n}.card_code` },
      { ten: "toà đích ngoài danh bạ", noi: { quy_uoc: [{ card_code: a, bi_danh_toa: [{ viet: "tòa R", toa: "R2" }] }] },
        loi: `${a}.bi_danh_toa[0].toa: toà đích ngoài danh bạ` },
      { ten: "đơn vị giá lạ", noi: { quy_uoc: [{ card_code: a, gia: { ban_so_tron: "nghin" } }] }, loi: `${a}.gia.ban_so_tron` },
      { ten: "dải tầng lạ", noi: { quy_uoc: [{ card_code: a, che_tang: [{ viet: "tầng đẹp", dai: "giua" }] }] }, loi: `${a}.che_tang[0].dai` },
      { ten: "mẫu ngoại lệ lỗi", noi: { quy_uoc: [{ card_code: a, ngoai_le: [{ mau: "([", ly_do: "x" }] }] }, loi: `${a}.ngoai_le[0].mau` },
      { ten: "khoá lạ", noi: { quy_uoc: [{ card_code: a, ma_can: [] }] }, loi: `${a}.ma_can: khoá ngoài khuôn` },
      { ten: "thẻ khai hai lần", noi: { quy_uoc: [{ card_code: a }, { card_code: a }] }, loi: `${a}.card_code: thẻ khai hai lần` },
      { ten: "thẻ 0 dự án khai bí danh", noi: { quy_uoc: [{ card_code: z, bi_danh_toa: [{ viet: "tòa A", toa: "S1.05" }] }] },
        loi: `${z}.bi_danh_toa: thẻ 0 dự án` },
      // Review Focus 4: thẻ bị bác hay nghỉ coi như chưa duyệt.
      { ten: "thẻ bị bác", noi: { quy_uoc: [{ card_code: x }] }, loi: `${x}.card_code` },
      { ten: "thẻ nghỉ", noi: { quy_uoc: [{ card_code: r }] }, loi: `${r}.card_code` },
    ];
    for (const o of O_SAI) {
      const truoc = await soDong();
      const { code, ra } = await lenh(["--quy-uoc", tep(o.noi), "--ghi"]);
      assert.notEqual(code, 0, `GCQ1-AC-1 ô «${o.ten}» thoát 0`);
      assert.ok(ra.includes(o.loi), `GCQ1-AC-1 ô «${o.ten}»: dòng lỗi không gọi tên ô ${o.loi}\n${ra}`);
      assert.equal(await soDong(), truoc, `GCQ1-AC-1 ô «${o.ten}»: số dòng bảng quy ước đổi`);
      assert.ok(!ra.includes(f.tienToKhoa), `GCQ1-AC-1 ô «${o.ten}»: stdout/stderr lộ khoá nhóm`);
    }
    const O_DUNG = [
      { ten: "hợp lệ", noi: { quy_uoc: [quyUocA(a)] } },
      { ten: "thẻ 0 dự án chỉ khai giá", noi: { quy_uoc: [{ card_code: z, gia: { ban_so_tron: "ty", thue_so_tron: null } }] } },
      { ten: "thẻ hai dự án, toà đích thuộc dự án thứ hai", noi: { quy_uoc: [{ card_code: b, bi_danh_toa: [{ viet: "tòa R", toa: "R2" }] }] } },
      { ten: "Review Focus 3: mảng rỗng", noi: { quy_uoc: [] }, khongDong: true },
    ];
    for (const o of O_DUNG) {
      const truoc = await soDong();
      const { code, ra } = await lenh(["--quy-uoc", tep(o.noi), "--ghi"]);
      assert.equal(code, 0, `GCQ1-AC-1 ô «${o.ten}» thoát ${code}\n${ra}`);
      assert.ok(!ra.includes(f.tienToKhoa), `GCQ1-AC-1 ô «${o.ten}»: stdout lộ khoá nhóm`);
      if (o.khongDong) assert.equal(await soDong(), truoc, "GCQ1 Review Focus 3: tệp rỗng mảng mà có dòng mới");
    }
  });
});

test("GCQ1-AC-1 đột biến bỏ kiểm toà đích: ô toà ngoài danh bạ chuyển xanh → ca đỏ", async () => {
  await trongGiaoDich(async () => {
    await napMig152(c);
    const f = await dungFixture(c);
    const f1 = tep({ quy_uoc: [{ card_code: f.cc.a, bi_danh_toa: [{ viet: "tòa R", toa: "R2" }] }] });
    const oToaNgoai = async (opts) => {
      await c.query("SAVEPOINT dot");
      try {
        const kq = await khaiQuyUoc(c, f1, { ghi: true, out: () => {}, ...opts });
        assert.ok(kq.loi.some((l) => l.includes("toà đích ngoài danh bạ")), "toà đích ngoài danh bạ: ô toà ngoài danh bạ chuyển xanh");
      } finally {
        await c.query("ROLLBACK TO SAVEPOINT dot");
      }
    };
    await oToaNgoai({});
    await assert.rejects(oToaNgoai({ _dotBien: "bo-kiem-toa-dich" }), /toà đích ngoài danh bạ/);
  });
});

// ---------------- AC-2 ----------------

/** Băm tính độc lập với lõi: sắp khoá, sắp phần tử theo JSON đã sắp — viết lại ở đây, không gọi bamMuc. */
function bamDocLap(muc) {
  const sap = (x) => {
    if (Array.isArray(x)) return x.map(sap).map((v) => [JSON.stringify(v), v]).sort((p, q) => (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0)).map((p) => p[1]);
    if (x && typeof x === "object") return Object.keys(x).sort().reduce((o, k) => ({ ...o, [k]: sap(x[k]) }), {});
    return x;
  };
  return createHash("sha256").update(JSON.stringify(sap(muc))).digest("hex");
}

/** Đảo thứ tự khoá và phần tử mảng của một mục (cùng nội dung). */
const dao = (m) => Object.fromEntries(Object.entries(m).reverse().map(([k, v]) => [k,
  Array.isArray(v) ? [...v].reverse().map((o) => Object.fromEntries(Object.entries(o).reverse())) : v && typeof v === "object"
    ? Object.fromEntries(Object.entries(v).reverse()) : v]));

test("GCQ1-AC-2 phiên bản: nạp đầu v1 chua_do · y nguyên 0 dòng · đổi thứ tự 0 dòng · sửa A chỉ A v2 · lịch sử · băm độc lập", async () => {
  await trongGiaoDich(async () => {
    await napMig152(c);
    const f = await dungFixture(c);
    const { a, b } = f.cc;
    const A1 = quyUocA(a), B1 = quyUocB(b);
    let r = await lenh(["--quy-uoc", tep({ quy_uoc: [A1, B1] }), "--ghi"]);
    assert.equal(r.code, 0, r.ra);
    for (const cc of [a, b]) {
      const t = await docTrangThai(c, cc);
      assert.equal(t.version, 1, `GCQ1-AC-2 ${cc}: lần một không phải version 1`);
      assert.deepEqual(t.truong, { building: "chua_do", price: "chua_do", floor: "chua_do" }, `GCQ1-AC-2 ${cc}: trường chưa về chua_do`);
      assert.deepEqual(t.dangBat, []);
    }
    const sau1 = await soDong();
    r = await lenh(["--quy-uoc", tep({ quy_uoc: [A1, B1] }), "--ghi"]);
    assert.equal(r.code, 0);
    assert.equal(await soDong(), sau1, "GCQ1-AC-2: nạp y nguyên sinh dòng mới");
    r = await lenh(["--quy-uoc", tep({ quy_uoc: [dao(B1), dao(A1)] }), "--ghi"]);
    assert.equal(await soDong(), sau1, "GCQ1-AC-2: đổi thứ tự sinh phiên bản");
    const A2 = { ...A1, bi_danh_toa: [...A1.bi_danh_toa, { viet: "toà A1", toa: "S1.05" }] };
    r = await lenh(["--quy-uoc", tep({ quy_uoc: [A2, B1] }), "--ghi"]);
    assert.equal(r.code, 0, r.ra);
    assert.equal((await docTrangThai(c, a)).version, 2, "GCQ1-AC-2: A không lên version 2");
    assert.equal((await docTrangThai(c, b)).version, 1, "GCQ1-AC-2: B đổi phiên bản khi không sửa");
    const v1 = await mot("SELECT content, content_hash FROM group_writing_conventions WHERE card_code = $1 AND version = 1", [a]);
    assert.equal(bamDocLap(v1.content), bamDocLap(A1), "GCQ1-AC-2: lịch sử mất nội dung v1 của A");
    assert.equal(v1.content_hash, bamDocLap(A1));
    const v2 = await mot("SELECT content_hash FROM group_writing_conventions WHERE card_code = $1 AND version = 2", [a]);
    assert.equal(v2.content_hash, bamDocLap(A2), "GCQ1-AC-2: băm v2 lệch băm tính độc lập");
    assert.ok(!r.ra.includes(f.tienToKhoa), "GCQ1-AC-2: stdout lộ khoá nhóm");
  });
});

test("GCQ1-AC-2 đột biến băm không xếp khoá → ca đổi thứ tự đỏ", async () => {
  await trongGiaoDich(async () => {
    await napMig152(c);
    const f = await dungFixture(c);
    const A1 = quyUocA(f.cc.a);
    const caDoiThuTu = async (opts) => {
      await c.query("SAVEPOINT dot");
      try {
        await khaiQuyUoc(c, tep({ quy_uoc: [A1] }), { ghi: true, out: () => {}, ...opts });
        const truoc = await soDong();
        await khaiQuyUoc(c, tep({ quy_uoc: [dao(A1)] }), { ghi: true, out: () => {}, ...opts });
        assert.equal(await soDong(), truoc, "đổi thứ tự sinh phiên bản");
      } finally {
        await c.query("ROLLBACK TO SAVEPOINT dot");
      }
    };
    await caDoiThuTu({});
    await assert.rejects(caDoiThuTu({ _dotBien: "khong-xep-khoa" }), /đổi thứ tự sinh phiên bản/);
  });
});

test("GCQ1-AC-2 DB chưa áp 152: không --ghi in «chưa áp 152» thoát 0; có --ghi thoát 2, không ghi", async () => {
  await trongGiaoDich(async () => {
    // DB của lượt có thể đã áp 152 (sau khi gộp): gỡ trong giao dịch để dựng đúng ca «chưa áp».
    await c.query("SELECT pg_advisory_xact_lock(33033)");
    await c.query(`DROP VIEW IF EXISTS v_quy_uoc_dang_bat; DROP TABLE IF EXISTS group_writing_convention_status;
                   DROP TABLE IF EXISTS group_writing_conventions CASCADE`);
    const f1 = tep({ quy_uoc: [] });
    let r = await lenh(["--quy-uoc", f1]);
    assert.equal(r.code, 0, r.ra);
    assert.match(r.ra, /chưa áp 152/);
    r = await lenh(["--quy-uoc", f1, "--ghi"]);
    assert.equal(r.code, 2, `GCQ1-AC-2: chưa áp 152 mà --ghi thoát ${r.code}`);
    assert.equal((await mot("SELECT to_regclass('public.group_writing_conventions') AS t")).t, null, "GCQ1-AC-2: lệnh tự dựng bảng");
  });
});

test("GCQ1 ngữ cảnh: tệp hợp lệ qua kiemTep với ngữ cảnh đọc từ DB", async () => {
  await trongGiaoDich(async () => {
    await napMig152(c);
    const f = await dungFixture(c);
    const ctx = await docNguCanh(c);
    assert.deepEqual(kiemTep({ quy_uoc: [quyUocA(f.cc.a), quyUocB(f.cc.b)] }, ctx), []);
    assert.deepEqual([...ctx.toaCuaDuAn.get(String(f.P1))].sort(), ["s1.05", "s2.03"]);
    assert.ok(![...ctx.theDaDuyet.keys()].includes(f.cc.n), "thẻ nháp lọt vào thẻ đã duyệt");
  });
});

// ---------------- AC-4 ----------------

/** Đếm độc lập trên fixture (đọc tay chữ bài a1–a6, b1–b4 với bộ đọc hiện tại): thẻ · trường · lớp → nhãn, đổi, đúng, sai. */
const KY_VONG_AC4 = (a, b) => [
  [a, "building", "chu-neu", 2, 1, 0, 1], [a, "building", "chu-rieng", 1, 1, 1, 0], [a, "building", "chu-im", 2, 2, 1, 1],
  [a, "price", "chu-neu", 3, 0, 0, 0], [a, "price", "chu-rieng", 0, 0, 0, 0], [a, "price", "chu-im", 0, 0, 0, 0],
  [b, "building", "chu-neu", 2, 0, 0, 0], [b, "building", "chu-rieng", 0, 0, 0, 0], [b, "building", "chu-im", 2, 2, 2, 0],
  [b, "price", "chu-neu", 1, 0, 0, 0], [b, "price", "chu-rieng", 0, 0, 0, 0], [b, "price", "chu-im", 3, 3, 2, 1],
];
const TRANG_THAI_AC4 = (a, b) => [
  [a, "building", "duoi_nguong", "lam-sai-chu-neu"], [a, "price", "thieu_mau", "khong-bai-doi"], [a, "floor", "thieu_mau", "chua-co-bien-dai"],
  [b, "building", "thieu_mau", "dung-het-chua-qua"], [b, "price", "thieu_mau", "dung-het-chua-qua"], [b, "floor", "thieu_mau", "chua-co-bien-dai"],
];
const rutDong = (kq, the) => kq.dong.filter((d) => the.includes(d.card_code) && d.truong !== "floor")
  .map((d) => [d.card_code, d.truong, d.lop, d.n_nhan, d.n_doi, d.n_dung, d.n_sai]);
const rutTrangThai = (kq, the) => kq.trang_thai.filter((t) => the.includes(t.card_code)).map((t) => [t.card_code, t.truong, t.trang_thai, t.ly_do]);
/** Thước «không ghi»: băm năm bảng trước = sau. */
const kiemKhongGhi = (truoc, sau) => assert.deepEqual(sau, truoc, "chạy thử đã ghi dữ liệu");

test("GCQ1-AC-4 chạy thử: dòng (thẻ × trường × lớp) bằng đếm độc lập, năm bảng không đổi, chỉ ghi đo + trạng thái, hai lần cùng số", async () => {
  await trongGiaoDich(async () => {
    await napMig152(c);
    const f = await dungFixture(c);
    const { a, b } = f.cc;
    await khaiQuyUoc(c, tep({ quy_uoc: [quyUocA(a), quyUocB(b)] }), { ghi: true, out: () => {} });
    const truoc = await bamNamBang(c);
    const dq0 = (await mot("SELECT count(*)::int AS n FROM dq_check_results WHERE check_name = 'gcq1-quy-uoc'")).n;
    const ra = [];
    const k1 = await doQuyUoc(c, { log: (s) => ra.push(s), chiThe: [a, b], runId: "gcq1-itest-1" });
    assert.deepEqual(rutDong(k1, [a, b]), KY_VONG_AC4(a, b), "GCQ1-AC-4: dòng đo lệch đếm độc lập");
    assert.deepEqual(rutTrangThai(k1, [a, b]), TRANG_THAI_AC4(a, b), "GCQ1-AC-4: trạng thái lệch");
    assert.ok(ra.includes(`${a} building chu-neu nhan=2 doi=1 dung=0 sai=1 can_duoi=0.0000`), `GCQ1-AC-4: dòng in lệch\n${ra.join("\n")}`);
    assert.ok(!ra.join("\n").includes(f.tienToKhoa), "GCQ1-AC-4: stdout lộ khoá nhóm");
    kiemKhongGhi(truoc, await bamNamBang(c));
    const dq1 = (await mot("SELECT count(*)::int AS n FROM dq_check_results WHERE check_name = 'gcq1-quy-uoc'")).n;
    assert.equal(dq1, dq0 + 1, "GCQ1-AC-4: một lượt phải ghi đúng một dòng dq_check_results");
    const k2 = await doQuyUoc(c, { log: () => {}, chiThe: [a, b], runId: "gcq1-itest-2" });
    assert.deepEqual(rutDong(k2, [a, b]), rutDong(k1, [a, b]), "GCQ1-AC-4: chạy hai lần khác số");
    assert.deepEqual(rutTrangThai(k2, [a, b]), rutTrangThai(k1, [a, b]));
    kiemKhongGhi(truoc, await bamNamBang(c));
    // Review Focus 5: đo hai lần, trạng thái giữ một dòng mỗi (phiên bản × trường).
    const n = await mot("SELECT count(*)::int AS n, count(DISTINCT (card_code, version, truong))::int AS k FROM group_writing_convention_status WHERE card_code = ANY ($1)", [[a, b]]);
    assert.deepEqual([n.n, n.k], [6, 6], "GCQ1 Review Focus 5: trạng thái nhân đôi");
    const tt = await docTrangThai(c, a);
    assert.equal(tt.truong.building, "duoi_nguong");
  });
});

test("GCQ1-AC-4 đột biến ghi một phát biểu field_assertions → «chạy thử đã ghi dữ liệu»", async () => {
  await trongGiaoDich(async () => {
    await napMig152(c);
    const f = await dungFixture(c);
    await khaiQuyUoc(c, tep({ quy_uoc: [quyUocA(f.cc.a)] }), { ghi: true, out: () => {} });
    const truoc = await bamNamBang(c);
    await doQuyUoc(c, {
      log: () => {}, chiThe: [f.cc.a],
      _dotBien: (k) => k.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
        SELECT subject_key, field, value, evidence_tier, method, method_version, 'gcq1-dot-bien', evidence, observed_at FROM field_assertions LIMIT 1`),
    });
    const sau = await bamNamBang(c);
    assert.notEqual(sau.field_assertions, truoc.field_assertions, "fixture đột biến: DB của lượt không có phát biểu nào để chép");
    assert.throws(() => kiemKhongGhi(truoc, sau), /chạy thử đã ghi dữ liệu/);
  });
});

// ---------------- AC-6 ----------------

/** Thước AC-6: phiên bản mới chưa đo thì mọi trường chua_do và không trường nào bật. */
async function kiemChuaBat(cc) {
  const t = await docTrangThai(c, cc);
  assert.deepEqual([t.truong, t.dangBat], [{ building: "chua_do", price: "chua_do", floor: "chua_do" }, []], "phiên bản mới chưa đo mà đã bật");
}

test("GCQ1-AC-6 v1 toà dat → nạp v2: mọi trường chua_do, không trường nào bật → đo v2: theo kết quả v2", async () => {
  await trongGiaoDich(async () => {
    await napMig152(c);
    const f = await dungFixture(c);
    const C = f.cc.c;
    await khaiQuyUoc(c, tep({ quy_uoc: [quyUocC(C)] }), { ghi: true, out: () => {} });
    await doQuyUoc(c, { log: () => {}, chiThe: [C] });
    let t = await docTrangThai(c, C);
    assert.equal(t.truong.building, "dat", "fixture AC-6: v1 toà chưa đạt (16/16 phải đạt ở 0,80)");
    assert.deepEqual(t.dangBat, ["building"]);
    await khaiQuyUoc(c, tep({ quy_uoc: [quyUocC(C, "S1.05")] }), { ghi: true, out: () => {} });
    assert.equal((await docTrangThai(c, C)).version, 2);
    await kiemChuaBat(C);
    const v1 = await mot("SELECT trang_thai FROM group_writing_convention_status WHERE card_code = $1 AND version = 1 AND truong = 'building'", [C]);
    assert.equal(v1.trang_thai, "dat", "GCQ1-AC-6: kết quả đo v1 bị xoá khỏi lịch sử");
    await doQuyUoc(c, { log: () => {}, chiThe: [C] });
    t = await docTrangThai(c, C);
    assert.equal(t.truong.building, "duoi_nguong", "GCQ1-AC-6: sau đo v2 trạng thái không theo kết quả v2 (16 bài đổi sai)");
    assert.deepEqual(t.dangBat, []);
  });
});

test("GCQ1-AC-6 đột biến giữ trạng thái khi lên phiên bản → «phiên bản mới chưa đo mà đã bật»", async () => {
  await trongGiaoDich(async () => {
    await napMig152(c);
    const f = await dungFixture(c);
    const C = f.cc.c;
    await khaiQuyUoc(c, tep({ quy_uoc: [quyUocC(C)] }), { ghi: true, out: () => {} });
    await doQuyUoc(c, { log: () => {}, chiThe: [C] });
    await khaiQuyUoc(c, tep({ quy_uoc: [quyUocC(C, "S1.05")] }), { ghi: true, out: () => {}, _dotBien: "giu-trang-thai" });
    await assert.rejects(kiemChuaBat(C), /phiên bản mới chưa đo mà đã bật/);
  });
});

// ---------------- AC-7 (nháp) ----------------

test("GCQ1-AC-7 nháp: qua kiểm AC-1, bí danh bằng đếm độc lập, thẻ 0 dự án không bí danh, --out trong kho thoát 2, không ghi DB", async () => {
  await trongGiaoDich(async () => {
    await napMig152(c);
    const f = await dungFixture(c);
    const { a, b, z } = f.cc;
    const truoc = await bamNamBang(c);
    const ra = [];
    const out = join(tam, "nhap.json");
    const code = await chayDo(["--nhap", "--out", out], { client: c, trongGiaoDich: true, out: (s) => ra.push(s), err: (s) => ra.push(s) });
    assert.equal(code, 0, ra.join("\n"));
    kiemKhongGhi(truoc, await bamNamBang(c));
    const nhap = JSON.parse(readFileSync(out, "utf8"));
    assert.equal(nhap.nhap, true);
    assert.deepEqual(kiemTep(nhap, await docNguCanh(c)), [], "GCQ1-AC-7: nháp không qua kiểm AC-1");
    const muc = (cc) => nhap.quy_uoc.find((m) => m.card_code === cc);
    // Đếm độc lập trên chữ fixture: A có «S1.05.08» (mã đủ S1.05), «S2.03.12» (S2.03), «s1.05», «S105»; B có «R2», «R2.10» không khớp tên.
    assert.deepEqual(muc(a).bi_danh_toa, [{ viet: "s1.05", toa: "s1.05" }, { viet: "s105", toa: "s1.05" }, { viet: "s2.03", toa: "s2.03" }]);
    assert.deepEqual(muc(b).bi_danh_toa, [{ viet: "r2", toa: "r2" }]);
    assert.deepEqual(muc(b).gia, { thue_so_tron: "trieu" }, "GCQ1-AC-7: ba bài thuê số trơn mà không khai trieu");
    assert.equal(muc(z).bi_danh_toa, undefined, "GCQ1-AC-7: thẻ 0 dự án mang bí danh toà");
    const so0 = (await mot(`SELECT count(*)::int AS n FROM group_address_cards
                             WHERE status = 'da_duyet' AND retired_at IS NULL AND cardinality(project_node_ids) = 0`)).n;
    assert.ok(ra.includes(`thẻ 0 dự án bỏ bí danh toà: ${so0}`), `GCQ1-AC-7: số thẻ bị bỏ lệch đếm độc lập ${so0}\n${ra.join("\n")}`);
    assert.ok(!readFileSync(out, "utf8").includes(f.tienToKhoa), "GCQ1-AC-7: tệp nháp lộ khoá nhóm");
    assert.ok(!ra.join("\n").includes(f.tienToKhoa), "GCQ1-AC-7: stdout lộ khoá nhóm");
    const trongKho = await chayDo(["--nhap", "--out", join(GOC, "pipeline", "nhap-gcq1.json")], { client: c, trongGiaoDich: true, out: () => {}, err: () => {} });
    assert.equal(trongKho, 2, "GCQ1-AC-7: --out trong cây kho ngoài research-local/ không thoát 2");
  });
});

// ---------------- AC-7 (lát mẫu) ----------------

/** Đếm độc lập tầng của bảy bài nhóm A (a1–a7) theo bộ đọc hiện tại, đọc tay: toà nêu a1 a2 · riêng a3 a7 · im a4 a5 a6;
 *  giá nêu a1 a2 a4 a5 a7 · riêng — · im a3 a6. */
const TANG_A = { "toa:chu-neu": 2, "toa:chu-rieng": 2, "toa:chu-im": 3, "gia:chu-neu": 5, "gia:chu-rieng": 0, "gia:chu-im": 2 };

test("GCQ1-AC-7 lát quy-uoc-nhom: --thu in số bài theo sáu tầng, 0 dòng mới; bỏ --thu ghi đúng số đã in qua câu chèn sẵn có", async () => {
  await trongGiaoDich(async () => {
    await napMig152(c);
    const f = await dungFixture(c);
    const co = docCo(["--lat", "quy-uoc-nhom", "--the", f.cc.a, "--seed", "gcq1-itest", "--thu"]);
    assert.equal(co.lat, `quy-uoc-nhom-${f.cc.a.toLowerCase()}`);
    const soDongLat = async () => (await mot("SELECT count(*)::int AS n FROM eval_label_items WHERE lat = $1", [co.lat])).n;
    const truoc = await bamNamBang(c);
    const thu = await layMau(c, { ...co, trongGiaoDich: true });
    assert.deepEqual(Object.fromEntries(Object.entries(thu.moiTang).map(([t, x]) => [t, x.co])), TANG_A, "GCQ1-AC-7: số bài theo tầng lệch đếm độc lập");
    assert.equal(thu.them, 0);
    kiemKhongGhi(truoc, await bamNamBang(c));
    assert.equal(await soDongLat(), 0, "GCQ1-AC-7: --thu mà có dòng mới");
    const ghi = await layMau(c, { ...co, thu: false, trongGiaoDich: true });
    assert.equal(ghi.chon, thu.chon, "GCQ1-AC-7: hai lượt cùng seed chọn khác số");
    assert.equal(ghi.them, ghi.chon, "GCQ1-AC-7: số dòng ghi khác số đã in");
    assert.equal(await soDongLat(), ghi.chon);
    const { rows } = await c.query("SELECT DISTINCT stratum FROM eval_label_items WHERE lat = $1", [co.lat]);
    assert.ok(rows.every((r) => TANG_QUY_UOC.includes(r.stratum)), "GCQ1-AC-7: tầng lạ trong lát");
    assert.throws(() => docCo(["--lat", "quy-uoc-nhom", "--seed", "s"]), /cần --the/);
    await assert.rejects(layMau(c, { ...docCo(["--lat", "quy-uoc-nhom", "--the", f.cc.n, "--seed", "s", "--thu"]), trongGiaoDich: true }),
      new RegExp(`${f.cc.n} không có thẻ địa chỉ đã duyệt`));
  });
});
