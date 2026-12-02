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
import { dungFixture, napMig152, quyUocA, quyUocB } from "./quy-uoc-nhom-fixture.mjs";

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
