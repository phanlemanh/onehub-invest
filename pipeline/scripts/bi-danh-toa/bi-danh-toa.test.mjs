// bi-danh-toa.test.mjs — DA75 bi-danh-toa-con-thieu: hàm thuần của luật gắn (AC-1 phạm vi Smart City, AC-2 hệ dự án con,
// AC-3 chặn đơn vị giống tên toà). Danh bạ dựng bằng chính `danhBaDuAn` mà bộ đọc DB dùng, từ dòng có khuôn của câu SQL.
//   node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { napDotBien } from "./dot-bien.mjs";
import { MUC, docHoSo, lechSo, lenhDienTap, loiHoSo, noiAp } from "./ho-so-ap.mjs";

import { KHU_SLUG } from "../../lib/mau-hai-khu.mjs";
import { xetBai, xetTin } from "../../lib/ghep-tin-danh-muc.mjs";
import { DU_AN_GAN, HE_DU_AN_CON, danhBaDuAn, docDauVao, tinhGan } from "../../lib/ghep-tin-danh-muc-doc.mjs";

const OP1 = "1", SC = "4", MW = "592";
const toa = (key, vung, ...ten) => ({ key, upi: `upi-${key}`, vung, ten });
const nut = (id, parent_id, name, aliases = []) => ({ id, parent_id, name, aliases, nghi: false });

// Danh bạ cấy, cùng khuôn với hàng của docDanhBa: OP1 có phân khu S1 và toà S1.02; Smart City có phân khu Sapphire và toà S1.02
// riêng; Masteri Waterfront (dự án con, chưa có cha) có toà H2, M2, M3.
const toaMw = [toa("mw-h2", MW, "H2"), toa("mw-m2", MW, "M2"), toa("mw-m3", MW, "M3")];
const nutMw = nut(MW, null, "Masteri Waterfront", ["masteri waterfront"]);
const dungOp1 = ({ con = true, quaCha = false } = {}) => danhBaDuAn(OP1,
  [nut("11", OP1, "S1"), ...(con ? [quaCha ? { ...nutMw, parent_id: OP1 } : nutMw] : [])],
  [toa("op1-s102", "11", "S1.02"), ...(con ? toaMw : [])], new Set(con && !quaCha ? [MW] : []));
const dungSc = () => danhBaDuAn(SC, [nut("41", SC, "Sapphire")], [toa("sc-s102", "41", "S1.02")]);
const tin = (du_an, post) => ({ offer_id: `o-${post}`, du_an, property_type: "apartment", post_ids: [post] });

// Client giả cho docDauVao: trả dòng cấy theo đúng tham số mà từng câu SQL truyền (slug, id dự án, id vùng), để ca đo đường thật
// DU_AN_GAN → docDanhBa → tinhGan chứ không dựng danh bạ bằng tay.
function clientGia({ duAn, nutCay, toaCay, tinCay, baiCay }) {
  return { async query(sql, p = []) {
    const s = sql.replace(/\s+/g, " ");
    if (s.includes("FROM asset_nodes WHERE node_type = 'project' AND slug = ANY ($1) AND id <>")) {
      return { rows: duAn.filter((d) => p[0].includes(d.slug) && d.id !== String(p[1])).map(({ id }) => ({ id })) };
    }
    if (s.includes("FROM asset_nodes WHERE node_type = 'project' AND slug = ANY ($1)")) return { rows: duAn.filter((d) => p[0].includes(d.slug)) };
    if (s.includes("WITH RECURSIVE con")) {
      const ra = new Map(), mo = nutCay.filter((n) => n.parent_id === String(p[0]) || p[1].includes(n.id));
      while (mo.length) { const n = mo.shift(); if (ra.has(n.id)) continue; ra.set(n.id, n); mo.push(...nutCay.filter((x) => x.parent_id === n.id)); }
      return { rows: [...ra.values()] };
    }
    if (s.includes("FROM buildings b")) return { rows: toaCay.filter((t) => p[0].map(String).includes(t.vung)) };
    if (s.includes("FROM sale_offers")) return { rows: tinCay };
    if (s.includes("FROM stg_zalo_posts")) return { rows: baiCay.filter((b) => p[0].includes(b.post_id)) };
    if (s.includes("field = 'block_raw'")) return { rows: baiCay.filter((b) => p[0].includes(`S03:${b.post_id}`)).flatMap((b) => b.cot.map((value) => ({ post_id: b.post_id, value }))) };
    if (s.includes("FROM silver_labels")) return { rows: [] };
    throw new Error(`clientGia: câu chưa cấy: ${s.slice(0, 80)}`);
  } };
}

test("BDT-1: Smart City nằm trong phạm vi luật gắn, gắn đúng toà của chính nó", async () => {
  assert.equal(Object.keys(KHU_SLUG).length, 2, "KHU_SLUG của mẫu nhãn giữ hai khu");
  // Đường thật: dự án lấy theo DU_AN_GAN từ DB (giả), danh bạ dựng bằng docDanhBa, luật chạy bằng tinhGan.
  const g = clientGia({
    duAn: [{ id: OP1, slug: KHU_SLUG.op1 }, { id: "16", slug: KHU_SLUG.gp }, { id: SC, slug: "vinhomes-smart-city" }],
    nutCay: [{ ...nut("11", OP1, "S1") }, { ...nut("41", SC, "Sapphire") }],
    toaCay: [toa("op1-s102", "11", "S1.02"), toa("sc-s102", "41", "S1.02")],
    tinCay: [{ ...tin(SC, "p1"), kind: "sale" }, { ...tin(OP1, "p9"), kind: "sale" }],
    baiCay: [{ post_id: "p1", snapshot_id: "s", agent_id: "a", text: "Bán căn S1.02 view hồ", group_name: "g", cot: ["S1.02"] },
      { post_id: "p9", snapshot_id: "s", agent_id: "a", text: "Bán căn S1.02 view hồ", group_name: "g", cot: ["S1.02"] }],
  });
  const { theoTin } = tinhGan(await docDauVao(g));
  const kqSc = theoTin.get("o-p1");
  const kiem = (kq) => assert.ok(kq && kq.status === "gan", "Smart City ngoai-pham-vi");
  kiem(kqSc);
  assert.deepEqual({ status: kqSc.status, muc: kqSc.muc, k: kqSc.k }, { status: "gan", muc: "toa", k: "sc-s102" },
    "tin Smart City ghi S1.02 phải gắn toà S1.02 của Smart City, không gắn toà S1.02 của OP1");
  assert.equal(theoTin.get("o-p9")?.k, "op1-s102", "tin OP1 ghi S1.02 vẫn gắn toà S1.02 của OP1");
  // Đối chứng: phạm vi không có Smart City thì tin Smart City không được gắn — đúng lỗi 0/474 của câu giao.
  const khong = tinhGan(await docDauVao(g, { duAnGan: [KHU_SLUG.op1, KHU_SLUG.gp] })).theoTin.get("o-p1");
  assert.throws(() => kiem(khong), /Smart City ngoai-pham-vi/, "chiều đỏ: bỏ Smart City khỏi phạm vi");
  assert.deepEqual([...DU_AN_GAN].sort(), [KHU_SLUG.op1, KHU_SLUG.gp, "vinhomes-smart-city"].sort(), "danh sách dự án của luật gắn có đúng ba slug");
});

test("BDT-2: dự án con của hệ thành vùng con của dự án cha", () => {
  assert.deepEqual([...HE_DU_AN_CON[KHU_SLUG.op1]], ["s09-masteri-waterfront-d6e2befe"]);
  assert.deepEqual([...HE_DU_AN_CON["vinhomes-smart-city"]], ["s09-lumiere-evergreen-e5a58aa1"]);
  const bai = new Map([["p2", { cot: ["H2"], chu: "Bán căn H2 tầng 12", banDoc: null }]]);
  const doc = (p) => bai.get(p);
  for (const [ten, d] of [["hằng", dungOp1()], ["parent_id", dungOp1({ quaCha: true })]]) {
    const kq = xetTin(tin(OP1, "p2"), doc, new Map([[OP1, d]]));
    assert.deepEqual(kq.gop, { status: "gan", muc: "toa", k: "mw-h2" }, `hệ qua ${ten}: tin OP1 ghi H2 phải gắn toà H2 của Masteri Waterfront`);
    assert.equal(d.cha.get(MW), null, `hệ qua ${ten}: dự án con treo thẳng dưới dự án cha`);
  }
  // Dự án con khai trong hằng mà danh bạ đang treo dưới nút khác (cha lệch): trong hệ vẫn treo thẳng dưới dự án cha.
  const lech = danhBaDuAn(OP1, [nut("11", OP1, "S1"), { ...nutMw, parent_id: "999" }], [toa("op1-s102", "11", "S1.02"), ...toaMw], new Set([MW]));
  assert.equal(lech.cha.get(MW), null, "dự án con của hằng phải treo thẳng dưới dự án cha dù parent_id trỏ nút khác");
  // Vế «tin của chính dự án con không đổi kết quả» đo trên câu SQL thật ở tests/bi-danh-toa.itest.mjs (BDT-2 trên DB, t8).
});

test("BDT-2: đường thật HE_DU_AN_CON → docDauVao → tinhGan: hằng, parent_id, cả hai; bỏ hệ thì đỏ", async () => {
  const cay = (cha) => clientGia({
    duAn: [{ id: OP1, slug: KHU_SLUG.op1 }, { id: MW, slug: HE_DU_AN_CON[KHU_SLUG.op1][0] }],
    nutCay: [nut("11", OP1, "S1"), { ...nutMw, parent_id: cha }],
    toaCay: [toa("op1-s102", "11", "S1.02"), ...toaMw],
    tinCay: [{ ...tin(OP1, "p2"), kind: "sale" }],
    baiCay: [{ post_id: "p2", snapshot_id: "s", agent_id: "a", text: "Bán căn H2 tầng 12", group_name: "g", cot: ["H2"] }],
  });
  const chay = async (cha, opts) => { const vao = await docDauVao(cay(cha), opts); return { vao, kq: tinhGan(vao).theoTin.get("o-p2") }; };
  const kiem = (kq) => assert.ok(kq?.status === "gan" && kq.muc === "toa" && kq.k === "mw-h2", "H2 ngoai-danh-ba");
  for (const [ten, cha, opts] of [["hằng", null, {}], ["parent_id, không hằng", OP1, { heDuAn: {} }], ["hằng và parent_id", OP1, {}]]) {
    const { vao, kq } = await chay(cha, opts);
    kiem(kq);
    const d = vao.danhBa.get(OP1);
    assert.equal(d.cha.get(MW), null, `${ten}: dự án con treo thẳng dưới dự án cha`);
  }
  const { kq } = await chay(null, { heDuAn: {} });
  assert.throws(() => kiem(kq), /H2 ngoai-danh-ba/, "chiều đỏ: bỏ dự án con khỏi hệ");
  assert.equal(kq.ly_do, "ngoai-danh-ba");
});

// Ma trận viết trước: mỗi phần tử một chữ bài, model đọc cùng tên toà; đơn vị không được ra toà, tên toà thật phải ra toà.
const MA_TRAN = Object.freeze([
  ["75 m2", "M2", false], ["75m2", "M2", false], ["50tr/m2", "M2", false], ["3 m3", "M3", false], ["43m m2", "M2", false],
  ["toà M2", "M2", true], ["M2-1508", "M2", true], ["M2 tầng 12", "M2", true], ["căn 1508 M2", "M2", true],
]);

test("BDT-3: tên giống đơn vị diện tích, thể tích không tính là tên toà", async () => {
  assert.equal(MA_TRAN.length, 9);
  const kiem = (xet, d, [chu, ten, laToa]) => {
    const banDoc = { label_id: "1", model: "thu", building: { v: ten, cc: "chu_bai", trich_ok: true, trich: chu } };
    const kq = xet({ cot: [], chu: `Bán căn ${chu} view hồ`, banDoc }, d);
    if (laToa) assert.equal(kq.k, `mw-${ten.toLowerCase()}`, `«${chu}» phải ra toà ${ten}`);
    else assert.notEqual(kq.muc, "toa", `${chu} la don vi, khong phai toa`);
  };
  for (const dong of MA_TRAN) kiem(xetBai, dungOp1(), dong);
  // Chiều đỏ, từng phần tử âm: chính mã luật bỏ phần chặn đơn vị. «75m2» viết liền còn một lớp chặn thứ hai (mẫu tên đòi không dính
  // chữ, số đứng trước), nên chỉ đỏ khi bỏ cả hai lớp; nó không đo riêng luật chặn đơn vị.
  const BO_DON_VI = ["export const boDonVi = (s) => s.replace(DON_VI, (m) => m.replace(/M[23]$/, \" \"));", "export const boDonVi = (s) => s;"];
  const BO_DINH = ["return new RegExp(`(?<![A-Z0-9.])${dau", "return new RegExp(`${dau"];
  const dPhaCua = (m) => m.dungDanhBa({ toa: toaMw.map((b) => ({ key: b.key, upi: b.upi, vung_id: null, ten: b.ten })), vung: [] });
  const motLop = await napDotBien("ghep-tin-danh-muc.mjs", [BO_DON_VI]);
  const haiLop = await napDotBien("ghep-tin-danh-muc.mjs", [BO_DON_VI, BO_DINH]);
  kiem(motLop.xetBai, dPhaCua(motLop), ["toà M2", "M2", true]);
  const HAI_LOP = new Set(["75m2"]);
  const am = MA_TRAN.filter(([, , laToa]) => !laToa);
  assert.equal(am.length, 5);
  for (const dong of am) {
    const m = HAI_LOP.has(dong[0]) ? haiLop : motLop;
    assert.throws(() => kiem(m.xetBai, dPhaCua(m), dong), new RegExp(`${dong[0].replace("/", "\\/")} la don vi, khong phai toa`), `phần tử «${dong[0]}» không đỏ được`);
  }
  for (const x of HAI_LOP) kiem(motLop.xetBai, dPhaCua(motLop), [x, "M2", false]);
});

test("BDT-5: dự án con ở trong cây nhưng không là đích mức vùng", async () => {
  // Bài chỉ nêu tên dự án con: DB chỉ nhận nút phân khu, nên ghi nút dự án làm hỏng cả lượt (t1, t5).
  const doc = { v: "Masteri Waterfront", cc: "chu_bai", trich_ok: true, trich: "Masteri Waterfront" };
  const BAI = [
    ["ô tên toà", { cot: ["Masteri Waterfront"], chu: "Bán căn đẹp", banDoc: null }],
    ["chữ và model", { cot: [], chu: "Bán căn Masteri Waterfront", banDoc: { label_id: "1", subzone: doc } }],
  ];
  const kiem = (kq) => assert.equal(kq.ly_do, "du-an-con", `bai chi neu du an con ra ${kq.muc ?? kq.ly_do}`);
  for (const [cach, d] of [["hằng", dungOp1()], ["parent_id", danhBaDuAn(OP1, [nut("11", OP1, "S1"), { ...nutMw, parent_id: OP1, node_type: "project" }], toaMw)]]) {
    for (const [ten, b] of BAI) kiem(xetBai(b, d), `${cach} · ${ten}`);
    // Toà dưới dự án con vẫn gắn, và đi lên được dự án con.
    assert.equal(xetBai({ cot: ["H2"], chu: "Bán căn", banDoc: null }, d).k, "mw-h2", `${cach}: toà của dự án con phải gắn`);
    assert.equal(d.vungCuaToa.get("mw-h2"), MW, `${cach}: toà đi lên dự án con`);
    // Phân khu thật vẫn là đích.
    if (d.cha.has("11")) assert.equal(xetBai({ cot: ["S1"], chu: "Bán căn", banDoc: null }, d).k, "11", `${cach}: phân khu vẫn gắn`);
  }
});

test("BDT-8: đọc hồ sơ áp — mục rỗng, số sửa, lệnh còn trỏ máy thu đều đỏ đúng câu", () => {
  const md = readFileSync(new URL("../../../_acceptance/bi-danh-toa-con-thieu/ho-so-ap.md", import.meta.url), "utf8");
  assert.equal(loiHoSo(md), null);
  for (const [k, ten] of Object.entries(MUC)) {
    assert.equal(loiHoSo(md.replace(`## ${ten}\n`, "")), `thieu muc: ${k}`);
    const i = md.indexOf(`\n## ${ten}\n`) + `\n## ${ten}\n`.length, j = md.indexOf("\n## ", i);
    assert.match(String(loiHoSo(md.slice(0, i) + (j < 0 ? "" : md.slice(j)))), new RegExp(`^muc rong: ${k}`), `mất thân mục ${k}`);
  }
  const so = docHoSo(md)["so chay thu"].so;
  assert.deepEqual(lechSo(so, so), []);
  for (const k of Object.keys(so)) assert.equal(lechSo({ ...so, [k]: so[k] + 50 }, so).length, 1, `sửa ${k} phải đỏ`);
  assert.equal(lechSo({ ...so, la: 1 }, so).length, 1, "khoá thừa phải đỏ");
  const noi = noiAp(md), { dbThu } = noi;
  const o = { cay: "/tmp/cay", db: "oneinvest_suite_x", saoLuu: "/tmp/s.json", noi };
  for (const l of Object.values(docHoSo(md)).flatMap((m) => m.lenh)) {
    const ra = lenhDienTap(l, o);
    assert.ok(!/~\/|5433\/oneinvest(?!_suite_)/.test(ra) && !ra.includes(`${dbThu} `), `còn trỏ máy thu: ${ra}`);
  }
  assert.throws(() => lenhDienTap("cd ~/dev/onehub-invest && node x.mjs", o), /phải khai rõ DATABASE_URL/);
  // Lệnh chưa thay hết: chuỗi DB máy thu còn ở chỗ khác ngoài DATABASE_URL=… → từ chối.
  assert.throws(() => lenhDienTap(`cd ~/dev/onehub-invest && DATABASE_URL=${dbThu} node x.mjs ${dbThu}`, o), /còn trỏ máy thu/);
  assert.throws(() => lenhDienTap(docHoSo(md)["cach lui"].lenh[1], { ...o, db: "oneinvest" }), /oneinvest_suite_/);
  assert.throws(() => lenhDienTap(docHoSo(md)["cach lui"].lenh[1], { ...o, noi: undefined }), /thiếu nơi áp/);
});

test("BDT-8b: hồ sơ là nguồn duy nhất của chuỗi DB máy thu (DT-AC-7) — thiếu dòng khai thì ném, không rơi về mặc định", () => {
  const md = readFileSync(new URL("../../../_acceptance/bi-danh-toa-con-thieu/ho-so-ap.md", import.meta.url), "utf8");
  const thieuDb = md.replace(/^- DB máy thu: .*\n/m, ""), thieuCay = md.replace(/^- Cây: .*\n/m, "");
  assert.notEqual(thieuDb, md, "hồ sơ phải có dòng «- DB máy thu: …»");
  assert.throws(() => noiAp(thieuDb), /hồ sơ thiếu dòng khai «DB máy thu: …»/);
  assert.throws(() => noiAp(thieuCay), /hồ sơ thiếu dòng khai «Cây: …»/);
  assert.equal(loiHoSo(thieuDb), "hồ sơ thiếu dòng khai «DB máy thu: …»");
  assert.throws(() => noiAp(md.replace(/^(- DB máy thu: )`[^`]*`/m, "$1`oneinvest`")), /không phải chuỗi postgres/);
  // Hồ sơ khai máy chủ khác thì lệnh cũ (còn chuỗi cũ) không được qua: khai và lệnh phải khớp từng ký tự.
  const khac = { cay: "~/dev/onehub-invest", dbThu: "postgres://a:a@h:6543/oneinvest" };
  const lenh = docHoSo(md)["lenh kiem sau"].lenh[0];
  assert.throws(() => lenhDienTap(lenh, { cay: "/tmp/cay", db: "oneinvest_suite_x", saoLuu: "/tmp/s.json", noi: khac }), /phải khai rõ DATABASE_URL/);
  assert.match(lenhDienTap(lenh.replace(noiAp(md).dbThu, khac.dbThu), { cay: "/tmp/cay", db: "oneinvest_suite_x", saoLuu: "/tmp/s.json", noi: khac }), /DATABASE_URL=postgres:\/\/a:a@h:6543\/oneinvest_suite_x /);
  // Giá trị đọc từ hồ sơ chỉ để thay và so chuỗi: mô-đun không mở kết nối DB.
  const ma = readFileSync(new URL("./ho-so-ap.mjs", import.meta.url), "utf8");
  assert.ok(!/from ["']pg["']|import\(["']pg["']\)|new \w*\.?Client\(|\.connect\(/.test(ma), "ho-so-ap.mjs không được nối DB");
  assert.ok(!/postgres:\/\/\w+:\w+@/.test(ma), "ho-so-ap.mjs không giữ chuỗi kết nối nào");
});
