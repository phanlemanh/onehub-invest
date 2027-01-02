#!/usr/bin/env node
// that.mjs <mot-don-vi|khop|ngay-ap|nhanh|vong-doi> — DO5, các phép đo trên bản chép DB máy thu (DB của riêng lượt). Bản chép đã có 194 thì lùi trước để có
// trạng thái «trước khi áp». Thoát 0 đạt · 1 đỏ · 2 không kết luận được.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { loadavg } from "node:os";
import { ghiAnhChup } from "../../../pipeline/bac-du-lieu.mjs";
import { doHangNgay } from "../../../pipeline/do-hang-ngay.mjs";
import { kiemThan } from "../../../pipeline/tests/gia-gan-can.mjs";
import { napPhiaTinTuHoi, soMotDonVi, sql194, sqlLui } from "../../../pipeline/tests/noi-can-fixture.mjs";
import { oBacGiam } from "../../../scripts/lib/bao-cao-ngay.mjs";
import { KhongKetLuan, git, khoang, phepDo } from "./chung.mjs";
import { demHam, demRieng, lechCan, theoBac } from "./dem-rieng.mjs";

let c, hang, can;
const thu = async (fn) => { await c.query("SAVEPOINT t"); try { return await fn(); } finally { await c.query("ROLLBACK TO SAVEPOINT t"); await c.query("RELEASE SAVEPOINT t"); } };   // không RELEASE thì điểm lưu lồng bên trong che điểm lưu bên ngoài
const than = async () => Promise.all(["unit_data_level()", "data_level_units()"].map(async (h) => (await hang("SELECT pg_get_functiondef($1::regprocedure) AS d", [h]))[0].d));
const soDau = async () => (await hang("SELECT count(*)::int AS n FROM ops_audit WHERE action = 'thang-bac:noi-can'"))[0].n;
const ngayChep = async () => (await hang("SELECT max(last_seen)::text AS l FROM sale_offer_records WHERE source = 'S03'"))[0].l;
/** Đưa DB về trạng thái trước khi áp; 194 chưa có thì không đổi gì. */
const veTruoc = async () => { await c.query(sqlLui({ trongGiaoDich: true })); };
const ap = async () => { await c.query(sql194()); console.log(`thân hàm đang đo: ${await kiemThan(c)}`); };

async function motDonVi() {
  await veTruoc(); await ap();
  // Dữ liệu thật hôm nay không có tin gắn căn mang loại nhà ghi tạm: cấy một tin.
  let [gt] = await hang(`SELECT ep.offer_id FROM enrichment_proposals ep JOIN offer_unit ou USING (offer_id) WHERE ou.muc = 'can' AND ep.field = 'property_type' AND ep.status = 'applied' AND ep.ghi_tam LIMIT 1`);
  if (!gt) {
    const [u] = await hang("SELECT offer_ids[1] AS offer_id, property_type FROM unit_data_level() ORDER BY unit_key LIMIT 1");
    if (!u) throw new KhongKetLuan("bản chép không có căn nào trong thang");
    await c.query(`INSERT INTO ghi_tam_lo (ma, field, nguon_luot, doc_lap, ghi_boi, nac, han_do_bu) VALUES ('do5:property_type', 'property_type', 'do5', true, 'do5', 1, current_date + 14)`);
    await c.query(`INSERT INTO enrichment_proposals (run_id, offer_id, field, value, value_key, source, route, status, lo_id, ghi_tam)
      VALUES ('do5', $1, 'property_type', $2, $2, 'e1_rule', 'corroborated', 'applied', 'do5:property_type', true)
      ON CONFLICT (offer_id, field, value_key, source) DO UPDATE SET status = 'applied', lo_id = 'do5:property_type', ghi_tam = true`, [u.offer_id, u.property_type]);
    gt = u; console.log("cấy một tin gắn căn có loại nhà ghi tạm");
  }
  const r = await soMotDonVi(c);
  can(!r.vang.length && !r.lap.length && !r.thua.length, `mỗi tin đúng một đơn vị: ${r.tin} tin, vắng ${r.vang.length}, lặp ${r.lap.length}, thừa ${r.thua.length}`);
  const [t] = await hang("SELECT unit FROM data_level_units() WHERE unit_key = 'tin:' || $1", [gt.offer_id]);
  can(t?.unit === "tin_le", "tin gắn căn có loại nhà ghi tạm là đơn vị tin");
  await napPhiaTinTuHoi(c);
  const x = await soMotDonVi(c);
  can(x.vang.includes(gt.offer_id), `chiều đỏ: tin biến mất: ${x.vang.join(", ") || "không tin nào"}`);
}

const bangChup = () => hang("SELECT market_id, property_type, unit, data_level, n, scale FROM data_level_snapshot WHERE snap_date = current_date");
async function khop() {
  await veTruoc();
  await ghiAnhChup(c);
  const truoc = (await bangChup()).filter((r) => r.unit === "can");
  can(truoc.length === 0, `trước khi áp: ${truoc.length} dòng căn trong ảnh chụp`);
  await ap();
  await ghiAnhChup(c);
  const anh = {};
  for (const r of (await bangChup()).filter((x) => x.unit === "can")) { const k = `${r.data_level} ${r.property_type}`; anh[k] = (anh[k] ?? 0) + r.n; }
  const rieng = await demRieng(c);
  console.log(`bản chép tới ${await ngayChep()}\n  ảnh chụp:   ${JSON.stringify(Object.fromEntries(Object.entries(anh).sort()))}\n  đếm riêng:  ${JSON.stringify(theoBac(rieng))}`);
  if (!rieng.size) throw new KhongKetLuan("phép đếm riêng ra 0 căn");
  const so = (m) => { const a = JSON.stringify(Object.fromEntries(Object.entries(anh).sort())), b = JSON.stringify(theoBac(m)); return a === b; };
  can(so(rieng), `số căn theo bậc và loại nhà khớp (${rieng.size} căn)`);
  const ham = await demHam(c), lech = lechCan(ham, rieng);
  can(!lech.length, `từng căn khớp${lech.length ? `: ${lech.slice(0, 5).join(" | ")}` : ""}`);
  const [bo] = rieng.keys(); rieng.delete(bo);
  const l = lechCan(ham, rieng);
  can(!so(rieng) && l.length === 1 && l[0].includes(bo), `chiều đỏ: ${l[0] ?? "không lệch"}`);
}

async function ngayAp() {
  const N = "2099-01-05", N1 = "2099-01-06";   // ngày của DO1 là tham số; ảnh chụp luôn là ngày hôm nay nên đọc ra trước khi chụp lại
  await veTruoc();
  // Bản chép có dòng DO1 tới hôm qua; đo một lượt để bảng trạng thái khớp dữ liệu hiện tại, rồi ngày N mới so.
  await doHangNgay(c, { ngay: N, write: true, log: () => {} });
  await ghiAnhChup(c);
  const anhN = await bangChup();
  await thu(async () => {   // mốc so: ngày kế khi KHÔNG áp
    await doHangNgay(c, { ngay: N1, write: true, log: () => {} });
    const [k] = await hang("SELECT count(*)::int AS n FROM data_level_change WHERE snap_date = $1", [N1]);
    console.log(`không áp: ngày kế ${k.n} dòng chuyển bậc`);
  });
  const nghiKhongAp = oBacGiam(anhN, anhN).nghi.length;
  await ap();
  await doHangNgay(c, { ngay: N1, write: true, log: () => {} });
  await ghiAnhChup(c);
  const anhN1 = await bangChup();
  const [d] = await hang("SELECT count(*)::int AS can, coalesce(sum(cardinality(offer_ids)), 0)::int AS tin FROM unit_data_level()");
  if (!d.can) throw new KhongKetLuan("0 căn sau khi áp");
  const dong = async () => hang("SELECT unit, huong, array_to_string(ly_do, ',') AS ly_do, count(*)::int AS n FROM data_level_change WHERE snap_date = $1 GROUP BY 1, 2, 3 ORDER BY 1, 2, 3", [N1]);
  const a = await dong();
  console.log(`ngày áp: ${JSON.stringify(a)}`);
  can(JSON.stringify(a) === JSON.stringify([{ unit: "can", huong: "moi", ly_do: "gan-can", n: d.can }, { unit: "tin_le", huong: "mat", ly_do: "gan-can", n: d.tin }]),
    `đúng ${d.tin} tin rời và ${d.can} căn mới, cùng lý do gan-can`);
  const nghi = oBacGiam(anhN, anhN1).nghi.length;
  can(nghi === nghiKhongAp, `ô nghi tụt: ${nghi}, khi không áp ${nghiKhongAp}`);
  await doHangNgay(c, { ngay: N1, write: true, log: () => {} });
  can(JSON.stringify(await dong()) === JSON.stringify(a), "chạy lại lượt đêm: 0 dòng thêm");
  // Câu đếm ô lẫn lấy nguyên từ hồ sơ áp, chỉ thay ngày: hôm nay không ô nào; cấy 25 tin tụt vào ô đông tin gắn căn nhất thì nó gọi đúng ô.
  const ap0 = readFileSync(new URL("../ap.md", import.meta.url), "utf8").match(/^-- ô vừa gắn căn vừa tụt bậc\n([\s\S]*?)^SQL$/m)?.[1];
  const cauLan = ap0?.replace("(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date", "$1::date");
  if (!cauLan || cauLan === ap0) throw new KhongKetLuan("không đọc được câu đếm ô lẫn trong ap.md");
  can((await hang(cauLan, [N1])).length === 0, "câu đếm ô vừa gắn căn vừa tụt: không ô nào khi chỉ có việc nối");
  await thu(async () => {
    const [g] = await hang(`SELECT d.market_id, s.property_type, count(*)::int AS n FROM data_level_change d JOIN sale_offer_records s ON d.unit_key = 'tin:' || s.offer_id
      WHERE d.snap_date = $1 AND d.huong = 'mat' GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 1`, [N1]);
    await c.query(`INSERT INTO data_level_change (snap_date, unit_key, unit, source, from_level, to_level, huong, ly_do, market_id)
      SELECT $1, u.unit_key, 'tin_le', u.source, 'B2', 'B1', 'tut', '{thu}', u.market_id FROM data_level_unit u JOIN sale_offer_records s ON u.unit_key = 'tin:' || s.offer_id
      WHERE u.unit = 'tin_le' AND u.data_level = 'B2' AND u.market_id IS NOT DISTINCT FROM $2 AND s.property_type = $3 ORDER BY u.unit_key LIMIT 25`, [N1, g.market_id, g.property_type]);
    const r = await hang(cauLan, [N1]);
    can(r.length === 1 && r[0].market_id === g.market_id && r[0].property_type === g.property_type && r[0].tin_gan_can === g.n && r[0].tin_tut === 25, `chiều đỏ: cấy 25 tin tụt → ${JSON.stringify(r)}`);
  });
  // Chiều đỏ: hạ 3% tin của ô đông nhất từ B2 xuống B1.
  const o = anhN1.filter((r) => r.unit === "tin_le" && r.data_level === "B2").sort((x, y) => y.n - x.n)[0];
  const k = Math.ceil(o.n * 0.03), cung = (r, b) => r.market_id === o.market_id && r.property_type === o.property_type && r.unit === o.unit && r.data_level === b;
  const ha = anhN1.map((r) => (cung(r, "B2") ? { ...r, n: r.n - k } : cung(r, "B1") ? { ...r, n: r.n + k } : r));
  if (!ha.some((r) => cung(r, "B1"))) ha.push({ ...o, data_level: "B1", n: k });
  // So ảnh N+1 đã hạ với chính ảnh N+1, để chỉ còn một thay đổi là 3% bị hạ.
  const ten = `${o.market_id}|${o.property_type}|tin_le|≥B2`, xau = oBacGiam(anhN1, ha).nghi.map((x) => x.o);
  can(xau.includes(ten) && oBacGiam(anhN1, anhN1).nghi.length === 0, `chiều đỏ: hạ ${k} tin → nghi tụt ${xau.join(", ") || "không ô nào"}`);
  // So thẳng với ảnh N thì ô có tin vừa gắn căn đi vào mục «rời ô» của báo cáo, không vào «nghi tụt»: bậc dưới tăng ít hơn bậc trên giảm.
  const ngay = oBacGiam(anhN, ha), muc = ["nghi", "roi"].filter((m) => ngay[m].some((x) => x.o === ten));
  can(muc.length === 1, `ngày áp, ô ấy vẫn được báo cáo gọi tên, ở mục ${muc.map((m) => (m === "nghi" ? "nghi tụt" : "rời ô")).join(", ") || "nào cũng không"}`);
}

async function nhanh() {
  await veTruoc();
  await c.query("ANALYZE");
  await c.query("SET LOCAL statement_timeout = '30s'");
  const than194 = sql194(), kq = { cu: [], moi: [] };
  const gio = async () => { const p = (await hang("EXPLAIN (ANALYZE, TIMING OFF, BUFFERS OFF, FORMAT JSON) SELECT * FROM data_level_units()"))[0]["QUERY PLAN"][0]; return { ms: Math.round(p["Execution Time"] + p["Planning Time"]), dong: p.Plan["Actual Rows"] }; };
  const quaTai = () => { const t = loadavg()[0]; if (t > 9) throw new KhongKetLuan(`tải máy ${t.toFixed(1)} quá 9`); return t; };
  const lan = (() => { try { return Number(execFileSync("sh", ["-c", "pgrep -f '[d]b/db-thu.sh' | wc -l"], { encoding: "utf8" })); } catch { return "không đọc được"; } })();
  const dong = {};
  for (let v = 0; v <= 5; v++) {
    const chu = [];
    for (const ten of v % 2 ? ["cu", "moi"] : ["moi", "cu"]) {
      await thu(async () => { if (ten === "moi") await c.query(than194); const r = await gio(); dong[ten] = r.dong; if (v) kq[ten].push(r.ms); chu.push(`${ten} ${r.ms}`); });
    }
    console.log(`  vòng ${v}${v ? "" : " (làm nóng, không tính)"}: ${chu.join(" · ")} ms · tải ${quaTai().toFixed(1)}`);
  }
  const s = Object.fromEntries(Object.entries(kq).map(([t, a]) => { const x = [...a].sort((m, n) => m - n); return [t, { nhanh: x[0], giua: x[2], cham: x[4] }]; }));
  for (const t of ["cu", "moi"]) console.log(`${t === "cu" ? "bản đang chạy" : "bản mới"}: nhanh nhất ${s[t].nhanh} · trung vị ${s[t].giua} · chậm nhất ${s[t].cham} ms · ${dong[t]} đơn vị`);
  console.log(`tiến trình db-thu trên máy: ${lan}`);
  can(s.moi.giua - s.cu.giua <= 2000, `trung vị chậm thêm ${s.moi.giua - s.cu.giua} ms, trần 2000`);
  can(s.moi.cham <= 10000, `lần chậm nhất ${s.moi.cham} ms, trần 10000`);
  // Chiều đỏ: hỏi view theo từng tin.
  await c.query(than194);
  const [, d] = await than();
  const tu = "WHERE tc.offer_id = o.offer_id)";
  if (d.split(tu).length !== 2) throw new KhongKetLuan("không cấy được bản thử hỏi từng tin");
  await c.query(d.replace("SELECT 1 FROM trong_can tc WHERE tc.offer_id = o.offer_id", "SELECT 1 FROM units un WHERE un.unit_key = (SELECT ou.unit_key FROM offer_unit ou WHERE ou.offer_id = o.offer_id AND ou.muc = 'can')"));
  await c.query("SET LOCAL statement_timeout = '10s'");
  const cat = await thu(async () => { try { await gio(); return false; } catch (e) { if (e.code !== "57014") throw e; return true; } });
  can(cat, cat ? "chiều đỏ: bản hỏi từng tin bị cắt ở 10 giây" : "thước không phân biệt: bản hỏi từng tin xong trong 10 giây");
}

async function vongDoi() {
  await veTruoc();
  const goc = await than();
  await ap();
  const moi = await than(), n = await soDau();
  can(moi[0].includes("129 (NB10 AC-8)"), "điều kiện ghi tạm của 129 còn nguyên");
  const gia = "\n                  AND (coalesce(gi.n, 0) >= 2 OR (SELECT count(*) FROM du x WHERE x.uk = g.uk) >= 2)";
  can(goc[0].includes(gia) && moi[0].includes(gia), "điều kiện hai mốc giá còn nguyên");
  await ap();
  can(JSON.stringify(await than()) === JSON.stringify(moi) && (await soDau()) === n, "áp lần hai: định nghĩa không đổi, không thêm dòng ngày nối");
  await veTruoc();
  can(JSON.stringify(await than()) === JSON.stringify(goc), "lùi: hai định nghĩa bằng từng chữ trước khi áp");
  for (const [ten, sua, mau] of [["vắng", (d) => d.replace("offer_unit_key(o.offer_id) AND", "offer_unit_key(o.offer_id)  AND"), /^194: đoạn 1 .* 0 lần/],
    ["hai lần", (d) => d.replace("FROM unit_data_level() u", "FROM unit_data_level() u WHERE u.unit_key IN (SELECT u.unit_key FROM unit_data_level() u)"), /^194: đoạn 3 .* 2 lần/]]) {
    await thu(async () => {
      await c.query(sua(ten === "vắng" ? goc[0] : goc[1]));
      const t = JSON.stringify(await than());
      const e = await thu(async () => { try { await c.query(sql194()); } catch (x) { return x.message; } return "không lỗi"; });
      can(mau.test(e) && JSON.stringify(await than()) === t, `đoạn ${ten}: dừng, không đổi gì (${e})`);
    });
  }
  await thu(async () => {   // chiều đỏ: chép thân 087
    await c.query(readFileSync(new URL("../../../db/migrations/087_thang_bac_moi.sql", import.meta.url), "utf8"));
    can(!(await than())[0].includes("129 (NB10 AC-8)"), "chiều đỏ: chép thân 087 → mất điều kiện ghi tạm của 129");
  });
  const [tu, toi] = khoang();
  const doi = git("diff", "--name-only", tu, ...(toi ? [toi] : []), "--", "db/migrations").trim().split("\n").filter(Boolean).sort();
  can(JSON.stringify(doi) === JSON.stringify(["db/migrations/194_noi_can_vao_thang_bac.sql", "db/migrations/lui/lui-194.sql"]), `tệp đổi dưới db/migrations so ${tu.slice(0, 9)}: ${doi.join(", ")}`);
}

const PHAN = { "mot-don-vi": motDonVi, khop, "ngay-ap": ngayAp, nhanh, "vong-doi": vongDoi };
const phan = process.argv[2];
if (!PHAN[phan]) { console.log(`that.mjs: phần lạ: ${phan}`); process.exit(2); }
await phepDo(phan, async (d) => { ({ c, hang, can } = d); await c.query("BEGIN"); await PHAN[phan](); });
