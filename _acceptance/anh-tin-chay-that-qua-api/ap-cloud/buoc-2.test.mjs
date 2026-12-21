// PB40 bước 2 — test thuần (không mạng, không cloud): kỳ vọng thùng, rào trước áp, đường lệnh với lời gọi giả, khoá không in.
import assert from "node:assert/strict";
import { test } from "node:test";

import { BIEN, chay, docEnvText, MIME, noiDungEnv, soThung, THUNG, TRAN, truocAp, URL_GOC } from "./buoc-2.mjs";

const RONG = { thung: [], so_object: 0, so_object_thung: 0, rls_objects: true, chinh_sach: [], trigger: [] };
const DUNG = { ...RONG, thung: [{ id: THUNG, public: true, limit: TRAN, mime: MIME }] };

test("soThung: thùng đúng thì rỗng; mỗi chỗ phá gọi đúng tên khoá", () => {
  assert.deepEqual(soThung(DUNG), []);
  const pha = (t, khac = {}) => soThung({ ...DUNG, ...khac, thung: t === null ? [] : [{ ...DUNG.thung[0], ...t }] });
  assert.match(pha(null).join(), /không có thùng/);
  assert.match(pha({ public: false }).join(), /public = false/);
  assert.match(pha({ limit: null }).join(), /thiếu trần cỡ tệp/);
  assert.match(pha({ limit: 52428800 }).join(), /file_size_limit 52428800/);
  assert.match(pha({ mime: ["image/webp", "image/png"] }).join(), /allowed_mime_types/);
  assert.match(pha({ mime: null }).join(), /allowed_mime_types null/);
  assert.match(pha({}, { rls_objects: false }).join(), /RLS = false/);
  assert.match(pha({}, { chinh_sach: [{ ten: "cho anon ghi", lenh: "INSERT" }] }).join(), /cho anon ghi/);
  assert.match(pha({}, { so_object_thung: 1 }).join(), /1 tệp ≠ 0/);
  assert.deepEqual(soThung({ ...DUNG, so_object_thung: 3 }, { soTep: null }), []);
});

test("truocAp: cloud như đo 16/12 thì áp được; có thùng, RLS tắt, có chính sách thì chặn", () => {
  assert.deepEqual(truocAp(RONG), []);
  assert.match(truocAp(DUNG).join(), /đã có thùng/);
  assert.match(truocAp({ ...RONG, rls_objects: false }).join(), /không bật RLS/);
  assert.match(truocAp({ ...RONG, chinh_sach: [{ ten: "x", lenh: "ALL" }] }).join(), /chính sách Storage: x/);
});

test("noiDungEnv: đủ ba biến, đọc lại khớp; thiếu khoá thì ném", () => {
  const e = docEnvText(noiDungEnv({ khoa: "eyJ.gia.tri" }));
  assert.deepEqual(e, { SUPABASE_URL: URL_GOC, SUPABASE_SERVICE_ROLE_KEY: "eyJ.gia.tri", SUPABASE_BUCKET_ANH: THUNG });
  assert.throws(() => noiDungEnv({ khoa: "" }), /thiếu khoá/);
});

function gia({ truoc = RONG, coTep = false, httpOk = true } = {}) {
  const vet = [], out = [];
  let tep = null;
  const KHOA = "eyJ-khoa-bi-mat-khong-duoc-in-0123456789";
  const d = {
    sql: async () => { vet.push("doc"); return [{ r: truoc }]; },
    khoaApi: async (t) => { vet.push(`khoa:${t}`); return KHOA; },
    http: async (url, o = {}) => { vet.push(`${o.method ?? "GET"} ${url.replace(URL_GOC, "")}`); return { ok: httpOk, status: httpOk ? 200 : 400, headers: new Map() }; },
    tepEnv: {
      co: () => coTep || tep !== null,
      doc: () => docEnvText(tep ?? noiDungEnv({ khoa: KHOA })),
      ghi: (t) => { vet.push("ghi-tep"); tep = t; },
      xoa: () => { vet.push("xoa-tep"); tep = null; },
    },
    ghiAnh: () => { vet.push("anh"); return "/anh.json"; },
    log: (s) => out.push(String(s)), loi: (s) => out.push(String(s)),
  };
  return { d, vet, out, KHOA };
}

test("chay ap/lui: thiếu lời thì 2 và không gọi gì; có thùng thì dừng trước khi lấy khoá; ca dương đúng thứ tự; khoá không in", async () => {
  for (const l of ["ap", "lui"]) {
    const g = gia();
    assert.equal(await chay([l], g.d), 2);
    assert.deepEqual(g.vet, []);
  }
  const c = gia({ truoc: DUNG });
  assert.equal(await chay(["ap", "--da-co-loi-manh"], c.d), 1);
  assert.deepEqual(c.vet, ["doc", "anh"]);

  const p = gia({ truoc: { ...RONG, chinh_sach: [{ ten: "mo", lenh: "INSERT" }] } });
  assert.equal(await chay(["ap", "--da-co-loi-manh"], p.d), 1);
  assert.deepEqual(p.vet, ["doc", "anh"]);

  const o = gia();
  assert.equal(await chay(["ap", "--da-co-loi-manh"], o.d), 0);
  assert.deepEqual(o.vet, ["doc", "anh", "khoa:service_role", "ghi-tep", "POST /storage/v1/bucket"]);
  assert.ok(!o.out.join("\n").includes(o.KHOA), "khoá lọt ra log");

  const t = gia({ coTep: true });
  assert.equal(await chay(["ap", "--da-co-loi-manh"], t.d), 0);
  assert.deepEqual(t.vet, ["doc", "anh", "POST /storage/v1/bucket"], "tệp khoá có sẵn thì không lấy khoá lại");

  const f = gia({ httpOk: false });
  assert.equal(await chay(["ap", "--da-co-loi-manh"], f.d), 1);

  const l = gia({ truoc: DUNG, coTep: true });
  assert.equal(await chay(["lui", "--da-co-loi-manh"], l.d), 0);
  assert.deepEqual(l.vet, ["doc", "anh", `POST /storage/v1/bucket/${THUNG}/empty`, `DELETE /storage/v1/bucket/${THUNG}`, "xoa-tep"]);
  assert.ok(!l.out.join("\n").includes(l.KHOA));
});

test("kiem-sau --bo-qua-so-tep: thùng đã có N ảnh thì ca cuối đòi về đúng N, không đòi 0; lệch thì đỏ", async () => {
  const chayVoi = async (truoc, sau) => {
    let lan = 0, xoa = false;
    const sql = async () => [{ r: { ...DUNG, so_object_thung: lan++ === 0 ? truoc : sau } }];
    const http = async (url, o = {}) => {
      const m = o.method ?? "GET";
      if (m === "DELETE") { xoa = true; return { ok: true, status: 200, headers: new Map() }; }
      if (m === "POST") return { ok: false, status: 400, headers: new Map() };
      const coTep = url.endsWith("pb40-kiem-thu.webp") && !xoa;
      return { ok: coTep, status: coTep ? 200 : 404, headers: new Map([["content-type", "image/webp"]]) };
    };
    const env = Object.fromEntries(BIEN.map((b) => [b, b === "SUPABASE_BUCKET_ANH" ? THUNG : "x"]));
    const log = [];
    const ma = await chay(["kiem-sau", "--bo-qua-so-tep"], { sql, http, khoaApi: async () => "anon", tepEnv: { doc: () => env }, webp: async () => Buffer.from("w"), day: async () => {}, log: (s) => log.push(s) });
    return { ma, log: log.join("\n") };
  };
  const dat = await chayVoi(7823, 7823);
  assert.equal(dat.ma, 0, dat.log);
  assert.match(dat.log, /ĐẠT {2}thùng về lại số tệp trước kiểm \(7823\)/);
  const lech = await chayVoi(7823, 7824);
  assert.equal(lech.ma, 1);
  assert.match(lech.log, /ĐỎ {3}thùng về lại số tệp trước kiểm \(7823\) — 7824 tệp/);
});
