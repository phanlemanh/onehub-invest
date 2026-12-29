// sync-cloud-rieng-pg.test.mjs — PL22 duong-theo-tung-tin (E6, E7, E8): đường đẩy riêng tin S03 và khoá chung với lượt đồng bộ thường, giữa hai DB
// của cụm PostGIS dùng một lần; không lời gọi nào ra khỏi máy. CHỈ chạy trong cụm ấy:
//   bash db/db-thu.sh oneinvest_suite_pl22 --chay-trong node --test --test-concurrency=1 pipeline/sync-cloud-rieng-pg.test.mjs
// Tên nguồn, khoá cloud trong tệp này là giả.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as SC from "./sync-cloud.mjs";
import {
  BAT, chay, dauSo, dotBien, dungCum, FILL_CLOUD, lechHaiPhia, moCap, moLocal, NGAY2, NGAY3_1000, q, t, TRONG_CUM, TU_DIEN, urlDb,
} from "./tests/cum-cloud.mjs";

dungCum();
const DIR = path.dirname(fileURLToPath(import.meta.url));
const GOC_KHO = path.resolve(DIR, "..");
const tam = [];
after(() => tam.forEach((d) => rmSync(d, { recursive: true, force: true })));
const thuMuc = (ten) => {
  const d = mkdtempSync(path.join(tmpdir(), ten));
  tam.push(d);
  return d;
};

test("PL22-AC-0 chạy trong cụm dùng một lần, không có khoá cloud trong môi trường", () => {
  assert.ok(TRONG_CUM, "thiếu DB_THU_CONTAINER/DATABASE_URL: chạy bằng bash db/db-thu.sh oneinvest_suite_pl22 --chay-trong …");
  for (const k of ["SUPABASE_MGMT_TOKEN", "SYNC_SWAP_PASSWORD", "SYNC_SWAP_URL"]) assert.equal(process.env[k], undefined, `môi trường còn ${k}`);
});

// ---------------------------------------------------------------- dùng chung
const BA = SC.BANG_RIENG;
const id = (n) => `offer_s${n}`;
const ids = (tu, den) => Array.from({ length: den - tu + 1 }, (_, i) => id(tu + i));
const HOM_NAY = new Date().toISOString().slice(0, 10); // vị từ hiện của cổng đòi tin thấy trong 45 ngày

/** Tin S03 đủ trường để hiện trên cổng; `dai` là tin thiếu diện tích mà có dải, `toa` là nơi gắn. */
async function themTin(c, ten, { dt = 60, khu = "vn-a", dai = false, toa = null, hang = true, ...them } = {}) {
  const cot = { offer_id: ten, kind: "sale", first_seen: `${HOM_NAY}T00:00:00Z`, last_seen: `${HOM_NAY}T00:00:00Z`, area_id: khu, price_vnd: 3000000000, area_m2: dt,
    property_type: "apartment", bedrooms: 2, source: "S03", post_ids: [`bai-${ten}`], ...them };
  const k = Object.keys(cot);
  await c.query(`INSERT INTO sale_offer_records (${k.map(q).join(", ")}) VALUES (${k.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(cot));
  if (hang) await c.query("INSERT INTO offer_price_rank (offer_id, kind, run_id, computed_at) VALUES ($1, 'sale', 'r0', (SELECT max(computed_at) FROM offer_price_rank))", [ten]);
  if (dai) await c.query("INSERT INTO offer_area_band (offer_id, area_low, area_high, muc, n, rule_id) VALUES ($1, 40, 50, 'toa', 3, 'dtsr-toa')", [ten]);
  if (toa) await c.query("INSERT INTO offer_registry_link (offer_id, muc, building_key, xung_dot) VALUES ($1, 'toa', $2, false)", [ten, toa]);
}
/** Nhiều tin một lần cho các ca đếm số tin rút. */
const themNhieu = (c, tu, den) => c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, area_id, price_vnd, area_m2, property_type, source)
  SELECT 'offer_s' || i, 'sale', $3, $3, 'vn-a', 3000000000, 60, 'apartment', 'S03' FROM generate_series($1::int, $2::int) i`, [tu, den, `${HOM_NAY}T00:00:00Z`]);
const nghi = (c, ten) => c.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id = ANY($1)", [ten]);
const gia = (c, ten, vnd) => c.query("UPDATE sale_offer_records SET price_vnd = $2 WHERE offer_id = $1", [ten, vnd]);
const themToa = (c, khoa) => c.query("INSERT INTO registry_buildings (building_key) VALUES ($1)", [khoa]);

/** View máy thu thay bằng bảng thường để ca tự đặt dòng; cloud có khoá chính như cloud thật (cloud mẫu chép từ view nên chưa có). */
async function thanhBang(cap, bang, cot) {
  // Đổi tên chứ không xoá: view khác (hồ sơ dự án) còn đọc view cũ.
  await cap.lc.query(`ALTER VIEW ${q(bang)} RENAME TO cu_${bang}`);
  await cap.lc.query(`CREATE TABLE ${q(bang)} AS SELECT * FROM cu_${bang} WITH NO DATA`);
  await cap.admin.query(`ALTER TABLE public.${q(bang)} ADD PRIMARY KEY (${q(cot)})`);
}
/** Cặp có mười hai tin S03 (và sáu tin S06), hai toà, đã qua một lượt đồng bộ trọn. */
async function capS03(chuan = null, o = {}) {
  const cap = await moCap();
  await thanhBang(cap, "offer_area_band", "offer_id");
  await thanhBang(cap, "offer_registry_link", "offer_id");
  await thanhBang(cap, "registry_buildings", "building_key");
  await themToa(cap.lc, "toa-1");
  for (let i = 1; i <= 12; i++) await themTin(cap.lc, id(i), { dai: [2, 8, 9].includes(i), dt: [2, 8, 9].includes(i) ? null : 60, toa: i <= 3 ? "toa-1" : null });
  await chuan?.(cap);
  await xong(cap, o, "tron");
  return cap;
}
async function xong(cap, o, kieu, khop = null) {
  const r = await chay(cap, o);
  assert.equal(r.code, 0, r.log.slice(-900));
  assert.equal(r.kq.kieu, kieu, r.log.slice(0, 900));
  if (khop) assert.match(r.log, khop);
  return r;
}
/** Một lượt đẩy riêng. `goi` là số lời gọi cloud, gồm cả câu hoán đổi. */
async function day(cap, { mod = SC, env = BAT, now = NGAY2, swapConn = cap.swapConn(), local = null, ...thu } = {}) {
  const out = [];
  let kq = null;
  const truoc = cap.ghiMgmt.length + cap.ghiPg.length;
  const code = await mod.runRieng({ local: local ?? (await moLocal(cap)), exec: cap.exec, swapConn, out: (s) => out.push(s), err: (s) => out.push(s), onKetQua: (r) => (kq = r),
    sourceEntries: TU_DIEN, env, now, ...thu });
  const log = out.join("\n");
  assert.doesNotMatch(log, /^(?:sync xong|SYNC FAIL|sync bắt đầu)/m, "dòng của đường riêng trùng khuôn nhật ký lượt thường");
  return { code, log, kq, goi: cap.ghiMgmt.length + cap.ghiPg.length - truoc };
}
async function dayXong(cap, gui, rut, o = {}) {
  const r = await day(cap, o);
  assert.equal(r.code, 0, r.log.slice(-900));
  assert.equal(r.kq.nhuong, undefined, r.log.slice(-900));
  assert.deepEqual([r.kq.guiTin.toSorted(), r.kq.rutTin.toSorted()], [gui.toSorted(), rut.toSorted()], r.log.slice(-900));
  return r;
}
async function dayNhuong(cap, khop, o = {}) {
  const r = await day(cap, o);
  assert.equal(r.code, 0, r.log.slice(-900));
  assert.match(r.log, khop);
  assert.match(r.log, /^đẩy riêng nhường: /m);
  assert.deepEqual([r.goi, r.kq.gui, r.kq.rut], [0, 0, 0], `nhường mà vẫn gọi cloud: ${r.log}`);
  return r;
}
const cloudCo = async (cap, bang, khoa = "offer_id") => (await cap.admin.query(`SELECT ${q(khoa)} k FROM public.${q(bang)} ORDER BY 1`)).rows.map((r) => r.k);
/** Ba bảng trên cloud, trọn từng dòng dạng chữ. */
const baBang = async (cap) => Object.fromEntries(await Promise.all(BA.map(async (b) => {
  const { rows } = await cap.admin.query(`SELECT x.offer_id k, to_jsonb(x) - 'retired_at' - 'updated_at' j FROM public.${q(b)} x ORDER BY 1`);
  return [b, Object.fromEntries(rows.map((r) => [r.k, r.j]))];
})));
/** Mã giao dịch của từng dòng ở mọi bảng đồng bộ: dòng không bị đụng thì mã đứng yên. */
async function dauDong(cap, bo = []) {
  const o = {};
  for (const b of FILL_CLOUD) {
    const { rows } = await cap.admin.query(`SELECT xmin::text x, ctid::text c, to_jsonb(b) ->> 'offer_id' o FROM public.${q(b)} b ORDER BY ctid`);
    o[b] = rows.filter((r) => !(BA.includes(b) && bo.includes(r.o))).map((r) => `${r.c}:${r.x}`).join(",");
  }
  return o;
}
/** Sau đường riêng: lượt thường kế vẫn tăng dần, không gửi lại gì của ba bảng, rồi hai phía bằng nhau. */
async function sach(cap, o = {}) {
  const r = await xong(cap, o, "tang-dan");
  for (const b of BA) assert.deepEqual([r.kq.soGui[b] ?? 0, r.kq.soXoa[b] ?? 0], [0, 0], `lượt thường kế gửi lại ${b}`);
  assert.deepEqual(await lechHaiPhia(cap), [], "hai phía lệch");
  return r;
}
async function localMoc(cap, moc) {
  const c = await moLocal(cap);
  return new Proxy(c, {
    get(o, k) {
      if (k !== "query") return typeof o[k] === "function" ? o[k].bind(o) : o[k];
      return async (sql, ...p) => (await moc(String(sql))) ?? o.query(sql, ...p);
    },
  });
}
function swapMoc(cap, { truoc, sau, noi }) {
  const that = cap.swapConn();
  return {
    async connect() {
      await noi?.();
      const c = await that.connect();
      return { query: async (s) => { await truoc?.(s); const r = await c.query(s); await sau?.(s); return r; }, lui: c.lui, dong: c.dong };
    },
  };
}
const DUT = () => new Error("Connection terminated unexpectedly");

/** Chạy một tệp TypeScript của app hay data-api trên DB `db`, trả JSON dòng cuối. */
function chayTs(noi, ma, db) {
  return new Promise((ok, loi) => {
    const tsx = path.join(GOC_KHO, noi, "node_modules/tsx/dist/loader.mjs");
    const p = spawn(process.execPath, ["--import", pathToFileURL(tsx).href, "--input-type=module", "-e", ma],
      { cwd: path.join(GOC_KHO, noi), env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "test", DATABASE_URL: urlDb(db) }, timeout: 60_000, killSignal: "SIGKILL" });
    let ra = "";
    let er = "";
    p.stdout.on("data", (d) => (ra += d));
    p.stderr.on("data", (d) => (er += d));
    p.on("close", (code) => (code === 0 ? ok(JSON.parse(ra.trim().split("\n").at(-1))) : loi(new Error(`${noi} thoát ${code}: ${er.slice(-900)}`))));
  });
}
/** Tin mà cổng Invest cho hiện, theo đúng vị từ của app, trên DB đóng vai cloud. */
const tinCongHien = (cap) => chayTs("app", `
  const m = await import(${JSON.stringify(pathToFileURL(path.join(GOC_KHO, "app/src/lib/offers-public.ts")).href)});
  const d = await import(${JSON.stringify(pathToFileURL(path.join(GOC_KHO, "app/src/lib/db.ts")).href)});
  const { VISIBLE, apDai } = m.default ?? m;
  const pool = d.pool ?? d.default.pool;
  const { rows } = await pool.query("SELECT o.offer_id FROM sale_offers o WHERE " + await apDai(VISIBLE) + " ORDER BY 1");
  console.log(JSON.stringify(rows.map((r) => r.offer_id)));
  process.exit(0);`, cap.ten);
/** Khoá tin trong danh sách của data-api, gọi route thật trên cùng DB. */
const tinApi = (cap) => chayTs("data-api", `
  const { default: app } = await import(${JSON.stringify(pathToFileURL(path.join(GOC_KHO, "data-api/src/app.ts")).href)});
  const { pool } = await import(${JSON.stringify(pathToFileURL(path.join(GOC_KHO, "data-api/src/db/client.ts")).href)});
  const r = await app.request("/v1/listings?kind=sale&limit=200");
  const j = await r.json();
  if (r.status !== 200) throw new Error(JSON.stringify(j));
  console.log(JSON.stringify(j.data.map((x) => x.listingKey)));
  process.exit(0);`, cap.ten);

/** Cùng một thay đổi trên hai cặp giống nhau: đường riêng và lượt thường phải để lại ba bảng y hệt trên cloud. */
async function haiDuong(doi, gui, rut, { chuan = null } = {}) {
  const [a, b] = [await capS03(chuan), await capS03(chuan)];
  for (const cap of [a, b]) await doi(cap.lc);
  const truoc = await dauDong(a, [...gui, ...rut]);
  const r = await dayXong(a, gui, rut);
  assert.deepEqual(await dauDong(a, [...gui, ...rut]), truoc, "có dòng khác đổi trên cloud");
  await xong(b, {}, "tang-dan");
  assert.deepEqual(await baBang(a), await baBang(b), "dòng của đường riêng khác dòng của lượt thường");
  return { cap: a, r };
}

// ---------------------------------------------------------------- AC-4
t("PL22-AC-4/moi: tin mới tới cloud bằng đúng dòng lượt thường gửi, qua vị từ hiện của cổng và có trong danh sách API", async () => {
  const { cap, r } = await haiDuong(async (c) => { await themTin(c, id(20), { toa: "toa-1", seller_name: "Lan", seller_phone: "+84900000001" }); }, [id(20)], []);
  assert.match(r.log, /^ĐẨY RIÊNG S03 xong \S+ \(run \S+\): gửi 1 tin, rút 0 tin, /m);
  for (const b of ["sale_offers", "offer_registry_link"]) assert.ok((await cloudCo(cap, b)).includes(id(20)), b);
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM sync_stage.rows")).rows[0].n, 0, "còn dòng nạp tạm trên cloud");
  assert.ok((await tinCongHien(cap)).includes(id(20)), "tin mới không qua vị từ hiện của cổng");
  assert.ok((await tinApi(cap)).includes(id(20)), "tin mới không có trong danh sách của API");
  await sach(cap);
});

t("PL22-AC-4/doi-gia: tin đổi giá", async () => {
  const { cap } = await haiDuong((c) => gia(c, id(5), 2900000000), [id(5)], []);
  assert.equal((await cap.admin.query("SELECT price_vnd::text v FROM sale_offers WHERE offer_id = $1", [id(5)])).rows[0].v, "2900000000");
  await sach(cap);
});

t("PL22-AC-4/nghi: tin nghỉ rời cloud cùng dải và nơi gắn của nó", async () => {
  const { cap } = await haiDuong((c) => nghi(c, [id(2)]), [], [id(2)]);
  for (const b of BA) assert.ok(!(await cloudCo(cap, b)).includes(id(2)), `${b} còn dòng của tin nghỉ`);
  assert.ok(!(await tinCongHien(cap)).includes(id(2)));
  await sach(cap);
});

t("PL22-AC-4/bi-nhap: tin bị nhập rời đi, tin giữ lại đổi, trong cùng một lượt", async () => {
  const { cap } = await haiDuong(async (c) => {
    await c.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'doi_khoa', superseded_by = $2 WHERE offer_id = $1", [id(3), id(4)]);
    await c.query("UPDATE sale_offer_records SET post_ids = $2, n_reposts = 2 WHERE offer_id = $1", [id(4), [`bai-${id(3)}`, `bai-${id(4)}`]]);
  }, [id(4)], [id(3)]);
  await sach(cap);
});

t("PL22-AC-4/khong-doi: không gì đổi thì không gọi cloud; tin S06 đổi cũng không kéo đường riêng gọi", async () => {
  const cap = await capS03();
  await gia(cap.lc, id(5), 2900000000);
  await dayXong(cap, [id(5)], []); // lượt đầu học cột cloud nhận
  await cap.lc.query("UPDATE sale_offer_records SET price_vnd = 5 WHERE offer_id = 'o1'");
  const so = await dauSo(cap);
  const r = await day(cap);
  assert.equal(r.code, 0, r.log);
  assert.match(r.log, /^đẩy riêng: không có gì đổi, /m);
  assert.equal(r.goi, 0, `không gì đổi mà gọi cloud ${r.goi} lần`);
  assert.deepEqual(await dauSo(cap), so);
});

t("PL22-AC-4/chi-co-dai: tin thiếu diện tích vừa có dải thì hiện; chiều đỏ bỏ bảng dải khỏi đường riêng thì không hiện", async () => {
  const dung = async (mod) => {
    const cap = await capS03();
    await themTin(cap.lc, id(21), { dt: null, dai: true });
    const r = await day(cap, { mod });
    assert.equal(r.code, 0, r.log.slice(-900));
    return { cap, hien: (await tinCongHien(cap)).includes(id(21)) };
  };
  const lanh = await dung(SC);
  assert.ok(lanh.hien, "tin chỉ có dải không hiện trên cổng");
  await sach(lanh.cap);
  const mut = await dotBien([['Object.freeze(["sale_offers", "offer_area_band", "offer_registry_link"])', 'Object.freeze(["sale_offers", "offer_registry_link"])']]);
  assert.equal((await dung(mut)).hien, false, "đối chứng: bỏ dải khỏi đường riêng mà tin vẫn hiện — ca không phân biệt");
});

t("PL22-AC-4/khu-vuc-chua-co: tin mới trỏ khu vực cloud chưa có thì hoãn cả dải, tin khác vẫn lên; lượt thường đưa nốt", async () => {
  const cap = await capS03();
  await cap.lc.query("INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-moi', 'ward', 'Moi', 'VN')");
  await themTin(cap.lc, id(22), { khu: "vn-moi", dt: null, dai: true });
  await themTin(cap.lc, id(23));
  const r = await dayXong(cap, [id(23)], []);
  assert.deepEqual(r.kq.hoan, { khu_vuc: 1, toa: 0 });
  assert.match(r.log, /hoãn tới lượt thường: 1 tin \(khu vực chưa có trên cloud\), 0 nơi gắn/);
  for (const b of BA) assert.ok(!(await cloudCo(cap, b)).includes(id(22)), `${b} có dòng của tin hoãn`);
  // Chỉ còn phần hoãn: không gọi cloud nữa.
  const lai = await day(cap);
  assert.deepEqual([lai.code, lai.goi], [0, 0], lai.log);
  await xong(cap, {}, "tang-dan");
  assert.ok((await cloudCo(cap, "offer_area_band")).includes(id(22)));
  await sach(cap);
});

t("PL22-AC-4/khu-vuc-chua-co-tin-cu: tin đang có trên cloud chuyển sang khu vực chưa có, mất dải: đứng nguyên cả ba bảng, không rút", async () => {
  const cap = await capS03();
  const truoc = await baBang(cap);
  await cap.lc.query("INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-moi', 'ward', 'Moi', 'VN')");
  await cap.lc.query("UPDATE sale_offer_records SET area_id = 'vn-moi', area_m2 = 45 WHERE offer_id = $1", [id(2)]);
  await cap.lc.query("DELETE FROM offer_area_band WHERE offer_id = $1", [id(2)]);
  await gia(cap.lc, id(5), 2800000000);
  const r = await dayXong(cap, [id(5)], []);
  assert.deepEqual(r.kq.hoan, { khu_vuc: 1, toa: 0 });
  const sau = await baBang(cap);
  for (const b of BA) assert.deepEqual(sau[b][id(2)], truoc[b][id(2)], `${b}: tin hoãn bị đổi nửa chừng`);
  await xong(cap, {}, "tang-dan");
  await sach(cap);
});

t("PL22-AC-4/toa-chua-co: nơi gắn trỏ toà cloud chưa có thì hoãn riêng nơi gắn, tin vẫn lên; lượt thường đưa nốt", async () => {
  const cap = await capS03();
  await themToa(cap.lc, "toa-2");
  await themTin(cap.lc, id(24), { toa: "toa-2" });
  await themTin(cap.lc, id(25), { toa: "toa-1" });
  const r = await dayXong(cap, [id(24), id(25)], []);
  assert.deepEqual(r.kq.hoan, { khu_vuc: 0, toa: 1 });
  const noi = await cloudCo(cap, "offer_registry_link");
  assert.deepEqual([noi.includes(id(24)), noi.includes(id(25))], [false, true]);
  await xong(cap, {}, "tang-dan");
  assert.ok((await cloudCo(cap, "offer_registry_link")).includes(id(24)));
  await sach(cap);
});

// ---------------------------------------------------------------- AC-5
/** Phán quyết của một lượt: xong hay dừng ở pha nào. */
const phan = (r) => (r.code === 0 ? "xong" : r.log.match(/(?:SYNC FAIL|ĐẨY RIÊNG HỎNG) \[([a-z-]+)\]/)?.[1]);
const TIN_ANH = async (c) => {
  await themTin(c, id(30));
  await c.query("INSERT INTO s03_image_post_reads (post_id, label_id, label_post_id, model, prompt_version, file_sha256, rule_version, outcome) VALUES ($1, 1, $1, 'thu', 'v1', '{}', 'v1', 'accepted')", [`bai-${id(30)}`]);
  assert.equal((await c.query("SELECT count(*)::int n FROM s03_image_offer_ids")).rows[0].n, 1, "tiền đề: tin phải là tin đọc từ ảnh");
};
const TEN_NGUON = (c) => themTin(c, id(31), { seller_name: "Nguonthu Gia", phuong_raw: "gan Nguonthu Gia" });
const COT_CAM = async (c, cap) => {
  await themTin(c, id(32));
  await cap.admin.query("ALTER TABLE public.sale_offers ADD COLUMN gender text");
};
const MAT_NUA = (c) => nghi(c, ids(1, 10));
/** Mỗi thứ cấm: cấy vào hai cặp giống nhau, chạy hai đường. Trả { rieng, thuong, cap }. */
async function camHaiDuong(cay, { mod = SC, ...o } = {}) {
  const [a, b] = [await capS03(), await capS03()];
  for (const cap of [a, b]) await cay(cap.lc, cap);
  const truoc = await baBang(a);
  const rieng = await day(a, { mod, ...o });
  return { a, b, truoc, rieng, thuong: await chay(b, { mod, ...o }) };
}
const chuCloud = async (cap) => JSON.stringify(await baBang(cap));

t("PL22-AC-5/ten-nguon: tên nguồn ở tên người bán và chữ tin: hai đường che như nhau, không chữ nào tới cloud; tắt che thì cả hai dừng ở pha soát", async () => {
  const { a, b, rieng, thuong } = await camHaiDuong(TEN_NGUON);
  assert.deepEqual([phan(rieng), phan(thuong)], ["xong", "xong"], rieng.log.slice(-600));
  assert.doesNotMatch(await chuCloud(a), /nguonthu/i);
  assert.deepEqual(await baBang(a), await baBang(b));
  assert.equal((await baBang(a)).sale_offers[id(31)].seller_name, null);
  const tat = await camHaiDuong(TEN_NGUON, { che: false });
  assert.deepEqual([phan(tat.rieng), phan(tat.thuong)], ["scan", "scan"]);
  assert.deepEqual(await baBang(tat.a), tat.truoc, "soát đỏ mà cloud vẫn đổi");
});

t("PL22-AC-5/tin-anh: tin chỉ đọc từ ảnh ở lại máy ở cả hai đường", async () => {
  const { a, b, rieng, thuong } = await camHaiDuong(TIN_ANH);
  assert.deepEqual([phan(rieng), phan(thuong)], ["xong", "xong"], rieng.log.slice(-600));
  for (const cap of [a, b]) for (const bang of BA) assert.ok(!(await cloudCo(cap, bang)).includes(id(30)), bang);
});

t("PL22-AC-5/cot-cam: cloud có cột giới tính ở bảng tin: cả hai đường dừng trước khi gửi", async () => {
  const { a, truoc, rieng, thuong } = await camHaiDuong(COT_CAM);
  assert.deepEqual([phan(rieng), phan(thuong)], ["gate", "gate"], rieng.log.slice(-600));
  assert.deepEqual(Object.keys((await baBang(a)).sale_offers), Object.keys(truoc.sale_offers));
});

t("PL22-AC-5/mat-nua: mất quá nửa số tin: cả hai đường không gửi", async () => {
  const { a, truoc, rieng, thuong } = await camHaiDuong(MAT_NUA);
  assert.deepEqual([phan(rieng), phan(thuong)], ["shrink", "shrink"], rieng.log.slice(-600));
  assert.deepEqual(await baBang(a), truoc);
  assert.equal((await dauSo(a)).meta.chan, undefined, "dấu chặn là của lượt thường");
});

const ANON = async (c, cap) => { await themTin(c, id(33)); await cap.admin.query("GRANT SELECT ON public.sale_offers TO anon"); };
const MA_S16 = async (c) => {
  await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('pl22-thu-s16', 'vn', 'S16', '{}') ON CONFLICT DO NOTHING");
  await c.query("INSERT INTO stg_s16_khu (snapshot_id, du_an, khu_id) VALUES ('pl22-thu-s16', 'x', 'KHUS16X9')");
  await themTin(c, id(34), { block_raw: "KHUS16X9" });
};
/** Bảng thô nằm sẵn trên cloud: chỉ lớp soát sau khi ghi thấy. */
const BANG_THO = async (c, cap) => { await themTin(c, id(35)); await cap.admin.query("CREATE TABLE public.stg_pl22_ro AS SELECT 1 AS a"); };

t("PL22-AC-5/anon-s16-bang-tho: cloud mở quyền đọc cho khách, tin mang mã S16, cloud có bảng thô: hai đường dừng cùng pha, cùng thời điểm", async () => {
  for (const [ten, cay, pha, khop, ma, len] of [
    ["quyền đọc của khách", ANON, "gate", /trước khi gửi.*anon/, id(33), false],
    ["mã S16", MA_S16, "scan", /SYNC FAIL|ĐẨY RIÊNG HỎNG/, id(34), false],
    ["bảng thô", BANG_THO, "gate", /sau tráo.*stg_pl22_ro=1/, id(35), true],
  ]) {
    const { a, b, rieng, thuong } = await camHaiDuong(cay);
    for (const [duong, cap, r] of [["riêng", a, rieng], ["thường", b, thuong]]) {
      assert.equal(phan(r), pha, `${ten}, đường ${duong}: ${r.log.slice(-600)}`);
      assert.match(r.log, khop, `${ten}, đường ${duong}`);
      assert.equal((await cloudCo(cap, "sale_offers")).includes(ma), len, `${ten}, đường ${duong}: tin mới trên cloud`);
    }
  }
});

t("PL22-AC-5/ban-pha: gỡ từng lớp khỏi đường riêng thì đường riêng ra đúng phán quyết sai của lớp ấy, lượt thường không đổi", async () => {
  // [lớp, chữ cũ, chữ mới, cấy, tham số, phán quyết đúng, phán quyết khi gỡ lớp, dấu trên cloud khi gỡ lớp, thay thêm]. Phán quyết khi gỡ ghim cụ thể:
  // bản phá làm hỏng lượt vì chuyện khác thì ca đỏ, không được tính là đã bắt.
  const co = (ma) => async (cap) => (await cloudCo(cap, "sale_offers")).includes(ma);
  const khong = (dk) => async (cap) => !(await dk(cap));
  const PHA = [
    // Hai lớp trước khi gửi còn lớp soát sau khi ghi: lượt vẫn dừng ở gate, nhưng tin đã lên cloud mất rồi.
    ["cột cấm", "    await gatePii(exec); // NT2", "    if (!rieng) await gatePii(exec); // NT2", COT_CAM, {}, "gate", "gate", co(id(32))],
    ["quyền đọc của khách", "    await gateAnon(exec); // AU1", "    if (!rieng) await gateAnon(exec); // AU1", ANON, {}, "gate", "gate", co(id(33))],
    ["mã S16", "  const hitS16 = soatDuLieu(data, s16Tok);", "  const hitS16 = rieng ? null : soatDuLieu(data, s16Tok);", MA_S16, {}, "scan", "xong", co(id(34))],
    ["bảng thô", "leaks = await Promise.race([leakGate(exec), cat]);", "leaks = rieng ? [] : await Promise.race([leakGate(exec), cat]);", BANG_THO, {}, "gate", "xong", co(id(35))],
    ["che tên nguồn", "  if (che) {\n", "  if (che && !rieng) {\n", TEN_NGUON, {}, "xong", "scan", khong(co(id(31)))],
    ["soát tên nguồn", "  assertNoSourceNames(data, tokens, { columns });", "  if (!rieng) assertNoSourceNames(data, tokens, { columns });", TEN_NGUON, { che: false }, "scan", "xong",
      async (cap) => /nguonthu/i.test(await chuCloud(cap))],
    ["mất quá nửa", "  if (xet.chan.length) {", "  if (xet.chan.length && !rieng) {", MAT_NUA, {}, "shrink", "xong", khong(co(id(1))),
      ["    if (!v.ok) throw", "    if (!v.ok && !rieng) throw"]], // lớp này có hai chốt: theo khoá sổ và theo tổng dòng
    ["tin đọc từ ảnh", "coAnh && IMAGE_ONLY_ROWS[table],", "coAnh && !chiS03 && IMAGE_ONLY_ROWS[table],", TIN_ANH, {}, "xong", "xong", co(id(30))],
  ];
  for (const [lop, cu, moi, cay, o, dung, sai, dau, ...them] of PHA) {
    const { a, rieng, thuong } = await camHaiDuong(cay, { mod: await dotBien([[cu, moi], ...them]), ...o });
    assert.equal(phan(thuong), dung, `${lop}: bản phá đụng cả lượt thường: ${thuong.log.slice(-400)}`);
    assert.equal(phan(rieng), sai, `${lop}: gỡ lớp mà đường riêng không ra phán quyết sai của lớp ấy: ${rieng.log.slice(-600)}`);
    assert.ok(await dau(a), `${lop}: gỡ lớp mà cloud không mang dấu của lớp ấy`);
  }
});

test("PL22-AC-5/tinh: mỗi lớp soát gọi đúng một lần trong thân lượt chung của hai đường", () => {
  const goc = readFileSync(path.join(DIR, "sync-cloud.mjs"), "utf8");
  const than = goc.slice(goc.indexOf("async function chayLuot("), goc.indexOf("/** Đường chạy của tiến trình sync"));
  assert.ok(than.length > 5000, "tiền đề: phải thấy thân lượt");
  // Bỏ qua lớp nào ở đường riêng thì ca cấy và ca bản phá ở trên thấy; ở đây chỉ giữ rằng không có lời gọi thứ hai cho một đường.
  const LOP = ["await gateAnon(exec)", "await gatePii(exec)", "cheCotNguoiBan(", "soatDuLieu(data, s16Tok)", "cheDuLieu(data, entries", "assertNoSourceNames(data, tokens", "xetChan({", "shrinkVerdict({", "leakGate(exec)"];
  for (const l of LOP) assert.equal(than.split(l).length - 1, 1, `${l}: phải gọi đúng một lần`);
});

t("PL22-AC-5/rut-100: đúng 100 tin nghỉ thì gửi", async () => {
  const cap = await capS03((c) => themNhieu(c.lc, 100, 399));
  await nghi(cap.lc, ids(100, 199));
  await dayXong(cap, [], ids(100, 199));
  await sach(cap);
});

t("PL22-AC-5/rut-101: 101 tin nghỉ thì không gọi cloud, in số; lượt thường quyết", async () => {
  const cap = await capS03((c) => themNhieu(c.lc, 100, 399));
  await gia(cap.lc, id(5), 2700000000);
  await dayXong(cap, [id(5)], []);
  await nghi(cap.lc, ids(100, 200));
  await themTin(cap.lc, id(26));
  await dayNhuong(cap, /phải rút 101 tin, quá 100: để lượt đồng bộ thường quyết/);
  await xong(cap, {}, "tang-dan");
  await sach(cap);
});

t("PL22-AC-5/mat-40-phan-tram-ba-luot: ba lượt liền mỗi lượt mất 40% số tin: cả ba không gửi", async () => {
  const cap = await capS03((c) => themNhieu(c.lc, 100, 399));
  await gia(cap.lc, id(5), 2700000000);
  await dayXong(cap, [id(5)], []);
  const truoc = await baBang(cap);
  let [tu, con] = [100, 300];
  for (let i = 0; i < 3; i++) {
    const mat = Math.floor(con * 0.4);
    await nghi(cap.lc, ids(tu, tu + mat - 1));
    [tu, con] = [tu + mat, con - mat];
    await dayNhuong(cap, new RegExp(`phải rút ${tu - 100} tin, quá 100`));
  }
  assert.deepEqual(await baBang(cap), truoc);
});

// ---------------------------------------------------------------- AC-6
const DIEM = {
  "đang đọc": (cap, lam) => localMoc(cap, async (s) => { if (/FROM "sale_offers"/.test(s) && /^SELECT row_to_json/.test(s)) await lam(); }).then((local) => ({ local })),
  "trước hoán đổi": async (cap, lam) => ({ swapConn: swapMoc(cap, { noi: lam }) }),
  "trong hoán đổi": async (cap, lam) => ({
    moc: { suaTrao: (s) => s.replace("\nINSERT INTO sync_stage.swaps", "\nSELECT pg_sleep(3);\nINSERT INTO sync_stage.swaps") },
    // Câu hoán đổi đang chạy trên cloud lúc bên kia được gọi.
    swapConn: (() => {
      const that = cap.swapConn();
      return { connect: async () => { const c = await that.connect(); return { query: async (s) => { const p = c.query(s); await lam(); return p; }, lui: c.lui, dong: c.dong }; } };
    })(),
  }),
};
const motLan = (fn) => {
  let da = false;
  return async () => { if (!da) { da = true; await fn(); } };
};
for (const kieu of ["tang-dan", "tron"]) {
  t(`PL22-AC-6/thuong-truoc-${kieu}: lượt thường đang chạy ở từng điểm thì đường riêng nhường, không gọi cloud; lượt nhanh kế gửi phần còn thiếu`, async () => {
    const co = { co: { tron: kieu === "tron" } };
    let n = 40;
    for (const [diem, dung] of Object.entries(DIEM)) {
      const cap = await capS03();
      let r = null;
      const moi = id(n++);
      const o = await dung(cap, motLan(async () => {
        await themTin(cap.lc, moi);
        await nghi(cap.lc, [id(6)]);
        r = await dayNhuong(cap, /lượt đồng bộ khác đang chạy/);
      }));
      await xong(cap, { ...co, ...o }, kieu);
      assert.ok(r, `${diem}: đường riêng chưa được gọi`);
      const sau = await day(cap);
      assert.equal(sau.code, 0, sau.log);
      assert.ok((await cloudCo(cap, "sale_offers")).includes(moi), `${diem}: lượt nhanh kế không đưa tin mới lên`);
      assert.ok(!(await cloudCo(cap, "sale_offers")).includes(id(6)), `${diem}: lượt nhanh kế không rút tin nghỉ`);
      await sach(cap);
    }
  });

  t(`PL22-AC-6/rieng-truoc-${kieu}: đường riêng đang chạy ở từng điểm thì lượt thường chờ, không đọc, không gửi trước khi nó xong`, async () => {
    for (const [diem, dung] of Object.entries(DIEM)) {
      const cap = await capS03();
      await themTin(cap.lc, id(50));
      let thuong = null;
      let docSom = 0;
      let rXong = false;
      const o = await dung(cap, motLan(async () => {
        const local = await localMoc(cap, (s) => void (/^SELECT row_to_json/.test(s) && !rXong && docSom++));
        thuong = chay(cap, { local, co: { tron: kieu === "tron" } });
        await new Promise((ok) => setTimeout(ok, 1500));
      }));
      const r = await day(cap, { ...o, onKetQua: () => { rXong = true; } });
      assert.equal(r.code, 0, r.log.slice(-900));
      assert.match(r.log, /^ĐẨY RIÊNG S03 xong /m, `${diem}: ${r.log.slice(-600)}`);
      const w = await thuong;
      assert.equal(w.code, 0, w.log.slice(-900));
      assert.equal(w.kq.kieu, kieu, w.log.slice(0, 900));
      assert.match(w.log, /chờ lượt đồng bộ khác \d/, `${diem}: lượt thường không chờ`);
      assert.equal(docSom, 0, `${diem}: lượt thường đọc máy thu khi đường riêng còn chạy`);
      await sach(cap);
    }
  });
}

t("PL22-AC-8/bat-tat: bật chạy hai lượt đẩy riêng rồi tắt, lượt đồng bộ kế chạy cách cũ, nhận cả tin đổi sau khi tắt, cloud bằng máy thu", async () => {
  const cap = await capS03();
  await themTin(cap.lc, id(50));
  await dayXong(cap, [id(50)], []);
  await gia(cap.lc, id(3), 2500000000);
  await nghi(cap.lc, [id(4)]);
  await dayXong(cap, [id(3)], [id(4)]);
  // Tắt: không còn lượt đẩy riêng nào. Tin mới, tin đổi, tin nghỉ từ đây đi bằng lượt thường.
  await themTin(cap.lc, id(51));
  await gia(cap.lc, id(5), 2400000000);
  await nghi(cap.lc, [id(6)]);
  const r = await xong(cap, {}, "tang-dan");
  assert.deepEqual([r.kq.soGui.sale_offers, r.kq.soXoa.sale_offers], [2, 1], "lượt thường gửi lại phần đường riêng đã đẩy, hay bỏ sót phần đổi sau khi tắt");
  assert.deepEqual(await lechHaiPhia(cap), []);
  const co = await cloudCo(cap, "sale_offers");
  for (const [n, mong] of [[50, true], [51, true], [4, false], [6, false]]) assert.equal(co.includes(id(n)), mong, id(n));
});

t("PL22-AC-6/cho-qua-han: lượt thường chờ quá hạn thì dừng ở pha khoá, chưa gọi hoán đổi, không để cờ; lượt kế vẫn tăng dần", async () => {
  const cap = await capS03();
  const giu = await moLocal(cap);
  await giu.query(`SELECT pg_advisory_lock(${SC.KHOA_CLOUD_MAY_THU})`);
  const r = await chay(cap, { choKhoaS: 1 });
  assert.equal(r.code, 1);
  assert.match(r.log, /SYNC FAIL \[khoa\] .*chờ quá 1 s/);
  await giu.query(`SELECT pg_advisory_unlock(${SC.KHOA_CLOUD_MAY_THU})`);
  await sach(cap);
});

t("PL22-AC-6/dut: đứt trước lúc cloud ghi thì lượt kế nào cũng đi tiếp; đứt sau lúc ghi thì đường riêng nhường, lượt thường chép trọn; không để cờ", async () => {
  const cap = await capS03();
  await themTin(cap.lc, id(27));
  const a = await day(cap, { swapConn: swapMoc(cap, { truoc: () => { throw DUT(); } }) });
  assert.equal(phan(a), "swap", a.log);
  assert.deepEqual([(await dauSo(cap)).meta.hong, (await dauSo(cap)).meta.thu_lai], [undefined, undefined]);
  await dayXong(cap, [id(27)], []);
  await sach(cap);
  await themTin(cap.lc, id(28));
  const b = await day(cap, { swapConn: swapMoc(cap, { sau: () => { throw DUT(); } }) });
  assert.equal(phan(b), "swap", b.log);
  assert.equal((await dauSo(cap)).meta.hong, undefined);
  const c = await day(cap);
  assert.match(c.log, /đẩy riêng nhường: mã lượt trên cloud khác sổ/);
  assert.equal(c.kq.gui, 0);
  await xong(cap, {}, "tron", /mã lượt trên cloud khác sổ/);
  await sach(cap);
});

t("PL22-AC-6/loi-hoan-doi: cloud lùi giao dịch thì không để cờ, cloud không đổi, lượt thường kế vẫn tăng dần", async () => {
  const cap = await capS03();
  const truoc = await baBang(cap);
  await themTin(cap.lc, id(27));
  const r = await day(cap, { moc: { suaTrao: (s) => s.replace("\nEND $tang$;", "\n  PERFORM 1 / 0;\nEND $tang$;") } });
  assert.equal(phan(r), "swap", r.log);
  assert.deepEqual(await baBang(cap), truoc);
  assert.equal((await dauSo(cap)).meta.hong, undefined);
  await xong(cap, {}, "tang-dan");
  await sach(cap);
});

t("PL22-AC-6/ghi-so-hong: cloud đã nhận mà sổ không ghi được: lượt thường kế chép trọn, hai phía bằng nhau", async () => {
  const cap = await capS03();
  await themTin(cap.lc, id(27));
  const local = await localMoc(cap, (s) => { if (/^INSERT INTO cloud_sync_ledger /.test(s.trim())) throw new Error("đĩa đầy (thử)"); });
  const r = await day(cap, { local });
  assert.match(r.log, /ghi sổ băm hỏng/);
  await xong(cap, {}, "tron", /mã lượt trên cloud khác sổ/);
  await sach(cap);
});

t("PL22-AC-6/soat-sau-ghi: soát sau khi ghi mà đỏ thì để cờ, lượt thường kế chép trọn", async () => {
  const cap = await capS03();
  await themTin(cap.lc, id(27));
  let daTrao = false;
  const r = await day({ ...cap, exec: async (s, o) => { if (daTrao) throw new Error("soát hỏng (thử)"); return cap.exec(s, o); } }, { swapConn: swapMoc(cap, { sau: () => { daTrao = true; } }) });
  assert.equal(phan(r), "gate", r.log);
  await xong(cap, {}, "tron", /lượt trước hỏng ở pha gate/);
  await sach(cap);
});

t("PL22-AC-6/nhuong-roi-khong-bai-moi: lượt A có tin mới, tin nghỉ mà bị nhường hay đẩy hỏng; lượt B không có bài mới vẫn đưa đủ, rút đủ", async () => {
  const doi = async (cap) => { await themTin(cap.lc, id(29)); await nghi(cap.lc, [id(7)]); };
  const cap = await capS03();
  const giu = await moLocal(cap);
  await giu.query(`SELECT pg_advisory_lock(${SC.KHOA_CLOUD_MAY_THU})`);
  await doi(cap);
  await dayNhuong(cap, /lượt đồng bộ khác đang chạy/);
  await giu.query(`SELECT pg_advisory_unlock(${SC.KHOA_CLOUD_MAY_THU})`);
  await dayXong(cap, [id(29)], [id(7)]);
  await sach(cap);
  const cap2 = await capS03();
  await doi(cap2);
  const h = await day(cap2, { swapConn: swapMoc(cap2, { truoc: () => { throw DUT(); } }) });
  assert.equal(h.code, 1);
  await dayXong(cap2, [id(29)], [id(7)]);
  await sach(cap2);
});

t("PL22-AC-6/khong-dung-co: chưa đối soát ngày thì đường riêng vẫn gửi và không thay việc đối soát; lệnh ép chép trọn thì nhường; cờ của lượt thường nguyên vẹn", async () => {
  const cap = await capS03();
  await themTin(cap.lc, id(27));
  await dayXong(cap, [id(27)], [], { now: NGAY3_1000 });
  await xong(cap, { now: NGAY3_1000 }, "tron", /đối soát ngày 2026-12-03/);
  await cap.lc.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('ep_tron', '2026-12-03T00:00:00.000Z')");
  await themTin(cap.lc, id(28));
  const truoc = (await dauSo(cap)).meta;
  await dayNhuong(cap, /ép một lượt trọn/, { now: NGAY3_1000 });
  assert.deepEqual((await dauSo(cap)).meta, truoc);
  await dayNhuong(cap, /CLOUD_SYNC_KIEU/, { env: { CLOUD_SYNC_TRON_GIO: "03" } });
});

t("PL22-AC-6/thieu-khoa-cloud: bảng con không có khoá chính trên cloud thì nhường, không xoá trọn bảng ấy", async () => {
  const cap = await capS03();
  await cap.admin.query("ALTER TABLE public.offer_area_band DROP CONSTRAINT offer_area_band_pkey");
  const truoc = await baBang(cap);
  await themTin(cap.lc, id(27));
  const r = await day(cap);
  assert.match(r.log, /đẩy riêng nhường: cloud thiếu khoá chính ở offer_area_band/);
  assert.deepEqual(await baBang(cap), truoc);
});

// ---------------------------------------------------------------- lệnh `day` và tiến trình
const KHOA_GIA = `khoa-gia-pl22-${"y".repeat(12)}`;
/** Chạy lan-nhanh-s03.mjs (hay một đoạn mã) như máy thu chạy: thư mục nhà giả, `fetch` thay bằng DB đóng vai cloud. `truoc` là mã chạy trong fetch giả. */
function tienTrinh(cap, { doi = ["day"], ma = null, truoc = "", nhatKy = null } = {}) {
  const n = thuMuc("pl22-nha-");
  mkdirSync(path.join(n, ".oneinvest"));
  writeFileSync(path.join(n, ".oneinvest/cloud.env"), `SUPABASE_MGMT_TOKEN=${KHOA_GIA}\nCLOUD_SYNC_KIEU=tang-dan\nCLOUD_SYNC_TRAN_GIAY=240\n`, { mode: 0o600 });
  const dem = path.join(n, "so-loi-goi");
  writeFileSync(dem, "");
  const giaTep = path.join(n, "fetch-gia.mjs");
  writeFileSync(giaTep, `import { createRequire } from "node:module";
import { appendFileSync } from "node:fs";
const pg = createRequire(${JSON.stringify(path.join(DIR, "package.json"))})("pg");
globalThis.fetch = async (url, { body }) => {
  appendFileSync(${JSON.stringify(dem)}, "1\\n");
  const sql = JSON.parse(body).query;
  ${truoc}
  const c = new pg.Client({ connectionString: ${JSON.stringify(urlDb(cap.ten))} });
  await c.connect();
  try {
    const r = await c.query(sql);
    const rows = Array.isArray(r) ? ([...r].reverse().find((x) => x.rows?.length)?.rows ?? []) : r.rows;
    if (/^BEGIN;/.test(sql) && globalThis.SAU_GHI) await globalThis.SAU_GHI();
    return new Response(JSON.stringify(rows), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ message: "ERROR:  " + e.code + ": " + e.message }), { status: 400 });
  } finally {
    await c.end();
  }
};\n`);
  const chayGi = ma ? ["--input-type=module", "-e", ma] : [path.join(DIR, "lan-nhanh-s03.mjs"), ...doi];
  return new Promise((ok) => {
    let ra = "";
    const p = spawn(process.execPath, ["--import", pathToFileURL(giaTep).href, ...chayGi], { cwd: DIR, env: { PATH: process.env.PATH, HOME: n, DATABASE_URL: urlDb(cap.may), S03_NHAT_KY_DAY: nhatKy ?? path.join(n, "day-rieng.jsonl") }, timeout: 60_000, killSignal: "SIGTERM" });
    p.stdout.on("data", (d) => (ra += d));
    p.stderr.on("data", (d) => (ra += d));
    p.on("close", (code, tin) => {
      assert.ok(!ra.includes(KHOA_GIA), "nhật ký in giá trị khoá");
      ok({ code, tin, log: ra, goi: readFileSync(dem, "utf8").split("\n").length - 1 });
    });
  });
}
// Tiến trình con đọc từ điển che từ sổ nguồn của DB thử, nên lượt thường trong các ca này cũng đọc từ đó.
const TU_SO = { sourceEntries: undefined };
const congTac = (cap, cheDo) => cap.lc.query("INSERT INTO ops_audit (actor, action, env, detail) VALUES ('thu', 's03:lan-nhanh', 'local', $1)", [JSON.stringify({ che_do: cheDo })]);

t("PL22-AC-6/lenh-day: lệnh đẩy chạy như một tiến trình: công tắc tat, nap thì 0 lời gọi; day thì tin lên, chạy lại thì 0 lời gọi", async () => {
  const cap = await capS03(null, TU_SO);
  await themTin(cap.lc, id(27));
  for (const cheDo of [null, "nap"]) {
    if (cheDo) await congTac(cap, cheDo);
    const r = await tienTrinh(cap);
    assert.deepEqual([r.code, r.goi], [0, 0], r.log);
    assert.match(r.log, new RegExp(`công tắc đang ở ${cheDo ?? "tat"}, không đẩy`));
  }
  await congTac(cap, "day");
  const a = await tienTrinh(cap);
  assert.equal(a.code, 0, a.log.slice(-900));
  assert.match(a.log, /^ĐẨY RIÊNG S03 xong \S+ \(run \S+\): gửi 1 tin, rút 0 tin/m);
  assert.ok(a.goi > 5, "tiền đề: lời gọi cloud phải đi qua fetch giả");
  const b = await tienTrinh(cap);
  assert.deepEqual([b.code, b.goi], [0, 0], b.log);
  // Nhật ký cho thước: chỉ lượt đã đưa tin lên mới có dòng; ghi hỏng thì chỉ cảnh báo, lượt vẫn xong.
  const tep = path.join(thuMuc("pl22-nk-"), "sau", "day-rieng.jsonl");
  const dongNk = () => readFileSync(tep, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  await themTin(cap.lc, id(28));
  await nghi(cap.lc, [id(27)]);
  const d = await tienTrinh(cap, { nhatKy: tep });
  assert.equal(d.code, 0, d.log.slice(-900));
  assert.equal((await tienTrinh(cap, { nhatKy: tep })).code, 0);
  const [nk, ...du] = dongNk();
  assert.equal(du.length, 0, "lượt không gửi gì mà có dòng nhật ký");
  assert.deepEqual([nk.gui, nk.rut], [[id(28)], [id(27)]]);
  assert.match(d.log, new RegExp(`\\(run ${nk.run}\\)`));
  assert.ok(Date.parse(nk.bat_dau) < Date.parse(nk.xong));
  await themTin(cap.lc, id(29));
  const h = await tienTrinh(cap, { nhatKy: DIR }); // thư mục: không ghi được
  assert.equal(h.code, 0, h.log.slice(-900));
  assert.match(h.log, /JOB WARN \[day-rieng\] không ghi được nhật ký đẩy \(EISDIR\)/);
  await sach(cap, TU_SO);
});

t("PL22-AC-6/giet: tiến trình đẩy bị SIGKILL trước lúc gửi, rồi sau lúc cloud ghi: khoá tự nhả, lượt thường kế xong, hai phía bằng nhau", async () => {
  const cap = await capS03(null, TU_SO);
  await congTac(cap, "day");
  await themTin(cap.lc, id(27));
  const chet = `process.kill(process.pid, "SIGKILL"); await new Promise(() => {});`;
  const a = await tienTrinh(cap, { truoc: `if (/^BEGIN;/.test(sql)) { ${chet} }` });
  assert.equal(a.tin, "SIGKILL", a.log.slice(-600));
  await xong(cap, TU_SO, "tang-dan");
  await sach(cap, TU_SO);
  await themTin(cap.lc, id(28));
  const b = await tienTrinh(cap, { truoc: `globalThis.SAU_GHI = async () => { ${chet} };` });
  assert.equal(b.tin, "SIGKILL", b.log.slice(-600));
  assert.ok((await cloudCo(cap, "sale_offers")).includes(id(28)), "tiền đề: cloud phải đã nhận");
  await xong(cap, TU_SO, "tron", /mã lượt trên cloud khác sổ/);
  await sach(cap, TU_SO);
});

t("PL22-AC-6/treo: lời gọi cloud không bao giờ trả lời thì tiến trình đẩy tự dừng, nhả khoá; lượt thường kế xong", async () => {
  const cap = await capS03(null, TU_SO);
  await congTac(cap, "day");
  await themTin(cap.lc, id(27));
  const ma = `
    import pg from "pg";
    import { day } from ${JSON.stringify(pathToFileURL(path.join(DIR, "lan-nhanh-s03.mjs")).href)};
    const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await c.connect();
    process.exitCode = await day(c, { dbUrl: process.env.DATABASE_URL, tranCungS: 4 });
    await c.end();`;
  const r = await tienTrinh(cap, { ma, truoc: "await new Promise(() => {});" });
  assert.equal(r.code, 1, r.log.slice(-600));
  assert.match(r.log, /ĐẨY RIÊNG HỎNG \[tran\] .*quá 4 s, dừng tiến trình để nhả khoá/);
  await xong(cap, TU_SO, "tang-dan");
  await sach(cap, TU_SO);
});

// ---------------------------------------------------------------- thước đăng đến Invest (AC-9, E11)
const PHUT = 60_000;
const doi = (ms) => new Promise((ok) => setTimeout(ok, ms));
const SHA_THUOC_TRUOC = "c69f28aa8638b89f818e1bcb004984bddad1e034"; // 460 ngay trước PL22 (BT11 vào main, PR 893)
const thayMot = (s, a, b) => {
  assert.equal(s.split(a).length, 2, `460 không còn đúng một chỗ «${a}»`);
  return s.replace(a, () => b);
};

t("PL22-AC-9/duong-toi-truoc: giờ hiện từng tin theo đường tới trước, nhật ký do hai bộ đẩy thật ghi; tin kẹt được đếm; nhật ký chỉ có lượt thường thì số như trước vòng", async () => {
  const T = await import("../scripts/thuoc-dang-den-invest.mjs");
  const V = await import("../scripts/thuoc-vong-phut/thuoc-vong-phut.mjs");
  const cap = await capS03(null, TU_SO);
  await congTac(cap, "day");
  await cap.lc.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('pl22-snap', 'pl22', 'S03', '{}'::jsonb)");
  const dir = thuMuc("pl22-thuoc-");
  const tepSync = path.join(dir, "cloud-sync.log");
  const tepDay = path.join(dir, "day-rieng.jsonl");
  writeFileSync(tepSync, "");
  const vao = {}; // giờ vào máy từng tin, đáp án của mốc đầu
  /** Tin có bài vào máy `phut` phút trước, dữ kiện đầu tiên ghi lúc này. */
  const tin = async (n, phut = 40, them = {}) => {
    vao[id(n)] = new Date(Date.now() - phut * PHUT);
    await cap.lc.query("INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, posted_at) VALUES ($1, 'pl22-snap', 'tin thử', $2)", [`bai-${id(n)}`, vao[id(n)]]);
    await themTin(cap.lc, id(n), them);
    await cap.lc.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, observed_at)
      VALUES ('Property', $1, 'property_type', 'apartment', 'observed', 'parser', now())`, [`S03:bai-${id(n)}`]);
  };
  /** Một lượt đồng bộ thường, dòng nhật ký nối vào tệp như tệp bọc làm. Mã lượt chỉ tới giây nên chờ qua giây của dữ kiện. */
  const thuong = async () => {
    await doi(1100);
    const r = await xong(cap, TU_SO, "tang-dan");
    writeFileSync(tepSync, `${readFileSync(tepSync, "utf8")}${r.log}\n`);
    return T.docLuotSync(readFileSync(tepSync, "utf8")).at(-1).xong;
  };
  const dongDay = () => T.docTepRieng(tepDay);
  /** Một lượt đẩy riêng như tiến trình thật; trả giờ xong ghi trong nhật ký, sau khi kiểm đúng các tin đã gửi. */
  const rieng = async (gui) => {
    const truoc = dongDay().length;
    const r = await tienTrinh(cap, { nhatKy: tepDay });
    assert.equal(r.code, 0, r.log.slice(-900));
    assert.equal(dongDay().length, truoc + 1, r.log.slice(-900));
    assert.deepEqual(dongDay().at(-1).gui.toSorted(), gui.map(id).toSorted());
    return dongDay().at(-1).xong;
  };

  const mong = {};
  await thuong();
  // a: đẩy riêng trước, lượt thường sau
  await tin(41);
  mong[id(41)] = await rieng([41]);
  const r1 = await thuong();
  assert.ok(mong[id(41)] < r1);
  // b: lượt thường trước; về sau đổi giá nên đẩy riêng cũng gửi, không được kéo giờ hiện về sau
  await tin(42);
  mong[id(42)] = await thuong();
  await gia(cap.lc, id(42), 2900000000);
  await rieng([42]);
  // d: lượt đẩy hỏng lúc hoán đổi, không để lại dòng nào; lượt thường đưa lên
  await tin(43);
  const truocHong = dongDay().length;
  const hong = await tienTrinh(cap, { nhatKy: tepDay, truoc: `if (/^BEGIN;/.test(sql)) return new Response(JSON.stringify({ message: "ERROR:  40001: thu" }), { status: 400 });` });
  assert.notEqual(hong.code, 0, "tiền đề: lượt đẩy phải hỏng");
  assert.equal(dongDay().length, truocHong, "lượt hỏng mà có dòng nhật ký");
  mong[id(43)] = await thuong();
  // e bị hoãn vì khu vực chưa có trên cloud, f đi trong cùng lượt đẩy: e chỉ hiện từ lượt thường
  await cap.lc.query("INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-moi', 'ward', 'Moi', 'VN')");
  await tin(44, 40, { khu: "vn-moi" });
  await tin(45);
  mong[id(45)] = await rieng([45]);
  mong[id(44)] = await thuong();

  const ngays = T.cuaSo({ soNgay: 1 });
  const hangSo = T.docHangSoVisible();
  const vaoThuoc = { ngays, luot: T.docLuotSync(readFileSync(tepSync, "utf8")), rieng: dongDay(), hangSo };
  const SQL = readFileSync(path.join(DIR, "sql/460_thuoc-do-tre.sql"), "utf8");
  /** Từng tin theo câu đo: thêm mã tin vào phần chiếu cuối và bỏ câu tổng kết. */
  const tungTin = async (o = {}, goc = SQL) => {
    const sql = thayMot(goc, "SELECT m.nguon, m.hien_duoc, m.dang", "SELECT m.ma, m.nguon, m.hien_duoc, m.dang");
    const { params } = T.cauDo({ ...vaoThuoc, ...o, sql });
    const { rows } = await T.chayChiDoc(cap.lc, `${sql.slice(0, sql.lastIndexOf("\nSELECT nguon, to_char(ngay"))}\nSELECT ma, dang, hien FROM t WHERE hien_duoc`, params);
    return new Map(rows.map((r) => [r.ma, r]));
  };
  const lech = (co) => Object.keys(mong).filter((k) => +(co.get(k)?.hien ?? 0) !== +mong[k]);
  const co = await tungTin();
  assert.deepEqual([...co.keys()].toSorted(), Object.keys(mong).toSorted());
  assert.deepEqual(lech(co), []);
  // Chiều đỏ: bỏ nhánh đẩy riêng thì sai đúng hai tin đi đường ấy; coi mọi lượt đẩy là có mọi tin thì sai tin bị hoãn.
  assert.deepEqual(lech(await tungTin({ rieng: [] })), [id(41), id(45)]);
  assert.deepEqual(lech(await tungTin({ rieng: dongDay().map((l) => ({ ...l, gui: Object.keys(mong) })) })), [id(44)]);
  assert.deepEqual(lech(await tungTin({}, thayMot(SQL, "THEN least(", "THEN greatest("))), [id(41), id(42), id(45)], "lấy đường tới sau");

  // Mốc đầu bằng m0 của thước vòng phút, từng tin
  const luc = new Date();
  const vp = await V.doVongPhut(cap.lc, { ngays, luot: vaoThuoc.luot, luc, homNay: T.ngayVN(luc), promptVersion: V.docPromptVersion(), hangSo });
  const m0 = new Map(vp.rows.map((r) => [r.offer_id, +r.m0]));
  for (const k of Object.keys(mong)) assert.deepEqual([+co.get(k).dang, m0.get(k)], [+vao[k], +vao[k]], `mốc đầu của ${k}`);

  // Nhật ký chỉ có lượt thường: mọi số bằng câu đo trước vòng
  const cu = spawnSync("git", ["show", `${SHA_THUOC_TRUOC}:pipeline/sql/460_thuoc-do-tre.sql`], { cwd: GOC_KHO, encoding: "utf8" });
  assert.equal(cu.status, 0, cu.stderr);
  assert.ok(!cu.stdout.includes("$12"), "tiền đề: câu cũ chưa biết đẩy riêng");
  const bang = async (o) => { const q = T.cauDo({ ...vaoThuoc, ...o }); return (await T.chayChiDoc(cap.lc, q.sql, q.params)).rows; };
  const boKet = (rows) => rows.map(({ ket_30: _, ...r }) => r);
  assert.deepEqual(boKet(await bang({ rieng: [] })), boKet(await bang({ sql: cu.stdout })));
  assert.notDeepEqual(boKet(await bang({})), boKet(await bang({ sql: cu.stdout })), "tiền đề: có đẩy riêng thì số phải khác");

  // Tin kẹt: chưa có thì 0; một tin vào máy 40 phút trước chưa lên và một tin vừa vào thì đúng 1
  const tong = async (cot) => (await T.doTre(cap.lc, vaoThuoc)).filter((d) => d.nguon === "S03").reduce((a, d) => a + d[cot], 0);
  assert.deepEqual([await tong("n"), await tong("ket_30")], [5, 0]);
  await doi(1100);
  await tin(46);
  await tin(47, 1);
  assert.deepEqual([await tong("n"), await tong("cho_sync"), await tong("ket_30")], [5, 2, 1]);

  // Lệnh thật: đọc nhật ký đẩy riêng cạnh nhật ký sync, thước mới, dòng làm giàu nằm riêng, mã thoát không theo thước vòng phút
  const lenh = (...doiSo) => spawnSync(process.execPath, [path.join(GOC_KHO, "scripts/thuoc-dang-den-invest.mjs"), "--so-ngay", "1", ...doiSo],
    { encoding: "utf8", timeout: 100_000, env: { PATH: process.env.PATH, HOME: dir, DATABASE_URL: urlDb(cap.may), CLOUD_SYNC_LOG: tepSync } });
  const j = lenh("--json");
  assert.deepEqual(JSON.parse(j.stdout), JSON.parse(JSON.stringify(await T.doTre(cap.lc, vaoThuoc))), j.stderr);
  const b = lenh();
  assert.equal(b.status, j.status);
  assert.match(b.stdout, /^Thước đăng → hiện trên Invest \(phút\): S03 p50 ≤ 10′, p90 ≤ 30′ · S06 p50 ≤ 30′, p90 ≤ 120′$/m);
  const [tren, duoi] = b.stdout.split("\n\n");
  assert.doesNotMatch(tren, /làm giàu/i);
  assert.match(duoi, /^Làm giàu S03, báo riêng \(vào máy → đã làm giàu có trên API, theo thước vòng phút\):$/m);
  for (const ngay of ngays) assert.match(duoi, new RegExp(`^  ${ngay}  n=\\d+  p50 \\S.*p90 \\S`, "m"));
});
