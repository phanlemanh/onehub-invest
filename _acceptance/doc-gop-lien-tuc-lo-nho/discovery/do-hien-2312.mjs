// TT2 — nhãn đọc gộp có làm tin S03 HIỆN sớm hơn không, và trễ thật tới lúc hiện. CHỈ ĐỌC, in số đếm.
//   bash db/db-thu.sh oneinvest_suite_tt2h --chay node _acceptance/doc-gop-lien-tuc-lo-nho/discovery/do-hien-2312.mjs
// luot-sync-2312.txt: giờ bắt đầu và giờ xong từng lượt đồng bộ cloud, rút từ nhật ký máy thu.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const ra = [], in1 = (...a) => { ra.push(a.join(" ")); console.log(...a); };
const P = 60e3, VN = 7 * 3600e3, TU = "2026-12-16T00:00:00+07:00", DEN = "2026-12-23T00:00:00+07:00";
const ngay = (t) => new Date(+t + VN).toISOString().slice(0, 10), gio = (t) => new Date(+t + VN).getUTCHours();
const q = (a, p) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.ceil(s.length * p) - 1)].toFixed(0) : "-"; };
const pp = (a) => `p50 ${q(a, .5)} · p90 ${q(a, .9)}`;
const sync = readFileSync(new URL("./luot-sync-2312.txt", import.meta.url), "utf8").trim().split("\n").map((l) => l.split(" ").map((x) => Date.parse(x))).sort((a, b) => a[0] - b[0]);
const len = (t) => sync.find((s) => s[0] >= t)?.[1] ?? null;
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
await c.query("BEGIN READ ONLY"); await c.query("SET LOCAL statement_timeout = '280s'");
const { rows: tin } = await c.query(`
  WITH o AS MATERIALIZED (SELECT o.*, coalesce(kind IN ('sale','rent_lt') AND property_type IS NOT NULL AND property_type <> 'unknown' AND price_vnd > 0 AND (area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id))
      AND area_id IS NOT NULL AND (kind <> 'sale' OR price_vnd >= 500000000) AND (kind <> 'rent_lt' OR (price_vnd >= 500000 AND price_vnd < 500000000)), false) AS hien_duoc
    FROM sale_offers o WHERE source = 'S03' AND first_seen >= $1::timestamptz - interval '1 day')
  SELECT o.offer_id, o.post_ids, o.hien_duoc, o.kind, coalesce(o.area_m2, 0) <= 0 AS thieu_m2, (o.offer_id IN (SELECT offer_id FROM s03_image_offer_ids)) AS chi_anh, p.m0, p.m1
    FROM o CROSS JOIN LATERAL (SELECT min(z.posted_at) m0, (array_agg(z.captured_at ORDER BY z.posted_at NULLS LAST, z.captured_at))[1] m1 FROM stg_zalo_posts z WHERE z.post_id = ANY(o.post_ids)) p
   WHERE p.m0 >= $1 AND p.m0 < $2`, [TU, DEN]);
const bai = [...new Set(tin.flatMap((t) => t.post_ids))];
const { rows: pb } = await c.query(`SELECT substr(subject_key, 5) AS post, field, coalesce(rule_id, method) AS luat, evidence->>'nguon_o' AS nguon_o, min(created_at) AS luc, bool_or(retracted_at IS NULL) AS song
   FROM field_assertions WHERE subject_key = ANY($1) GROUP BY 1, 2, 3, 4`, [bai.map((x) => "S03:" + x)]);
const { rows: nh } = await c.query(`SELECT post_id, min(labeled_at) luc FROM silver_labels WHERE source_code = 'S03' AND prompt_version = 'dg3-s03-v3' AND json_ok AND post_id = ANY($1) GROUP BY 1`, [bai]);
await c.query("ROLLBACK"); await c.end();
const pbCua = Map.groupBy(pb, (r) => r.post), nhCua = new Map(nh.map((r) => [r.post_id, +r.luc]));
const TU_NHAN = (r) => ["du-an-ten-bai", "ghep-toa-chu-model", "ghep-toa-model"].includes(r.luat) || r.nguon_o === "chu_bai";
const som = (ds) => (ds.length ? Math.min(...ds.map((r) => +r.luc)) : null);
for (const t of tin) {
  const ds = t.post_ids.flatMap((x) => pbCua.get(x) ?? []); t.ds = ds; t.m0 = +t.m0; t.m1 = +t.m1; t.ngay = ngay(t.m0);
  t.nhan = Math.min(...t.post_ids.map((x) => nhCua.get(x) ?? Infinity)); if (t.nhan === Infinity) t.nhan = null;
  t.tao = som(ds); const pt = som(ds.filter((r) => r.field === "property_type")), kv = som(ds.filter((r) => r.field === "area_id"));
  // trường có trên tin mà không có phát biểu (đọc thẳng từ chữ) thì có từ lúc tin thành
  t.dai = t.thieu_m2 ? som(ds.filter((r) => r.field === "living_area" && /^dtsr-/.test(r.luat ?? ""))) : 0;
  t.du = t.tao == null || t.dai == null ? null : Math.max(t.tao, pt ?? 0, kv ?? 0, t.dai); t.thieuPt = pt == null; t.thieuKv = kv == null; t.hien = t.du == null ? null : len(t.du);
}
in1(`tin S03 đang sống, vào máy 16–22/12: ${tin.length} · chỉ có ảnh ${tin.filter((t) => t.chi_anh).length} · đủ điều kiện hiện ${tin.filter((t) => t.hien_duoc).length} (có m² ${tin.filter((t) => t.hien_duoc && !t.thieu_m2).length}, chỉ có dải ${tin.filter((t) => t.hien_duoc && t.thieu_m2).length})`);
const chu = tin.filter((t) => !t.chi_anh), nhinThay = chu.filter((t) => t.hien_duoc && t.du != null);
in1("\n[1a] TIN CHỮ đủ điều kiện hiện: giờ đủ điều kiện so với giờ có nhãn");
const coNhan = nhinThay.filter((t) => t.nhan != null), truoc = coNhan.filter((t) => t.du < t.nhan), sau = coNhan.filter((t) => t.du >= t.nhan);
in1(`tổng ${nhinThay.length} · chưa có nhãn ${nhinThay.length - coNhan.length} · đủ điều kiện TRƯỚC nhãn ${truoc.length} · sau nhãn ${sau.length}`);
in1(`trước nhãn bao lâu (phút): ${pp(truoc.map((t) => (t.nhan - t.du) / P))}`);
in1(`đã LÊN CLOUD trước khi có nhãn: ${coNhan.filter((t) => t.hien != null && t.hien < t.nhan).length}`);
const luatKv = (t) => t.ds.filter((r) => r.field === "area_id").sort((a, b) => a.luc - b.luc)[0]?.luat ?? "(đọc từ chữ)";
const daCo = (t) => { const duAn = t.ds.filter((r) => r.field === "project_node_id").sort((a, b) => a.luc - b.luc)[0]; return luatKv(t) === "phuong-tu-du-an" && duAn && TU_NHAN(duAn); };
in1(`trong ${sau.length} tin sau nhãn, phường đến từ dự án mà dự án đến từ nhãn: ${sau.filter(daCo).length} · thành tin sau nhãn: ${sau.filter((t) => t.tao >= t.nhan).length}`);
in1(`luật đưa phường của các tin sau nhãn: ${JSON.stringify(Object.fromEntries([...Map.groupBy(sau, luatKv)].map(([k, v]) => [k, v.length])))}`);
in1(`trễ thêm vì chờ nhãn ở ${sau.filter(daCo).length} tin ấy (thành tin → đủ điều kiện, phút): ${pp(sau.filter(daCo).map((t) => (t.du - t.tao) / P))}`);

in1("\n[1a'] TÁCH tin có m² và tin CHỈ CÓ DẢI diện tích");
const GAN = ["universal_property_id", "subzone_node_id", "stack_id"];
for (const [ten, ds] of [["có m²", nhinThay.filter((t) => !t.thieu_m2)], ["chỉ có dải", nhinThay.filter((t) => t.thieu_m2)]]) {
  const co = ds.filter((t) => t.nhan != null), tr = co.filter((t) => t.du < t.nhan), s2 = co.filter((t) => t.du >= t.nhan);
  in1(`${ten}: ${ds.length} · chưa có nhãn ${ds.length - co.length} · đủ điều kiện trước nhãn ${tr.length} · sau nhãn ${s2.length} (sau nhãn bao lâu, phút: ${pp(s2.map((t) => (t.du - t.nhan) / P))})`);
}
const chiDai = nhinThay.filter((t) => t.thieu_m2);
in1(`chỉ có dải · thành tin → có dải (phút): ${pp(chiDai.map((t) => (t.dai - t.tao) / P))}`);
in1(`chỉ có dải · giờ VN có dải: ${JSON.stringify(Object.fromEntries([...Map.groupBy(chiDai, (t) => gio(t.dai))].map(([k, v]) => [k + "h", v.length]).sort((a, b) => parseInt(a[0]) - parseInt(b[0]))))}`);
// phát biểu toà, phân khu CÓ TRƯỚC lúc có dải: đến từ nhãn hay từ luật khác
const nguonGan = chiDai.map((t) => { const g = t.ds.filter((r) => GAN.includes(r.field) && +r.luc <= t.dai + P); const m = g.filter(TU_NHAN), k = g.filter((r) => !TU_NHAN(r)); return { t, loai: !g.length ? "không thấy phát biểu" : !k.length ? "chỉ từ nhãn" : !m.length ? "chỉ từ luật khác" : "cả hai", k: som(k) }; });
in1(`chỉ có dải · toà hay phân khu đến từ: ${JSON.stringify(Object.fromEntries([...Map.groupBy(nguonGan, (x) => x.loai)].map(([k, v]) => [k, v.length])))}`);
in1(`luật của các phát biểu ấy (đếm tin): ${JSON.stringify(Object.fromEntries([...Map.groupBy(chiDai.flatMap((t) => [...new Set(t.ds.filter((r) => GAN.includes(r.field) && +r.luc <= t.dai + P).map((r) => r.field + ":" + r.luat))]), (x) => x)].map(([k, v]) => [k, v.length]).sort((a, b) => b[1] - a[1])))}`);
for (const [l, ds] of Map.groupBy(nguonGan, (x) => x.loai)) in1(`  ${l}: thành tin → có dải ${pp(ds.map((x) => (x.t.dai - x.t.tao) / P))} · nhãn → có dải ${pp(ds.map((x) => x.t.nhan && (x.t.dai - x.t.nhan) / P))}`);
in1("\n[1b] TIN CHỈ CÓ ẢNH");
const anh = tin.filter((t) => t.chi_anh);
in1(`tổng ${anh.length} · mỗi ngày ${(anh.length / 7).toFixed(0)} · đủ trường để hiện ${anh.filter((t) => t.hien_duoc).length} · lên cloud, cổng, API: 0 (luật giữ ở máy thu)`);
in1(`vào máy → thành tin ở máy thu (phút): ${pp(anh.map((t) => t.tao && (t.tao - t.m0) / P))} · nhãn → thành tin: ${pp(anh.map((t) => t.tao && t.nhan && (t.tao - t.nhan) / P))}`);

in1("\n[1c] DỰ ÁN, TOÀ, PHÂN KHU trên tin chữ: lần đầu có là nhờ nhãn hay nhờ luật khác");
for (const [ten, tap] of [["tin chữ", chu], ["tin chữ đủ điều kiện hiện", nhinThay]]) for (const f of ["project_node_id", "universal_property_id", "subzone_node_id"]) {
  const co = tap.map((t) => { const ds = t.ds.filter((r) => r.field === f && r.song); return ds.length ? { t, m: som(ds.filter(TU_NHAN)), k: som(ds.filter((r) => !TU_NHAN(r))) } : null; }).filter(Boolean);
  const chiNhan = co.filter((x) => x.m != null && x.k == null);
  in1(`${ten} · ${f}: có ${co.length}/${tap.length} · chỉ nhờ nhãn ${chiNhan.length} · các tin ấy hiện rồi mới có ô này sau (phút): ${pp(chiNhan.map((x) => x.t.du && (x.m - x.t.du) / P))}`);
}

in1("\n[2] TRỄ THẬT vào máy → hiện được trên cổng và API, tin chữ đủ điều kiện (phút)");
const xong = nhinThay.filter((t) => t.hien != null);
const dong = (ten, ds) => in1(`${ten} n ${ds.length} | đầu cuối ${pp(ds.map((t) => (t.hien - t.m0) / P))} | gom, đóng gói ${pp(ds.map((t) => (t.m1 - t.m0) / P))} | nạp + dựng tin ${pp(ds.map((t) => (t.tao - Math.max(t.m0, t.m1)) / P))} | bổ sung trường ${pp(ds.map((t) => (t.du - t.tao) / P))} | lên cloud ${pp(ds.map((t) => (t.hien - t.du) / P))}`);
for (const [d, ds] of [...Map.groupBy(xong, (t) => t.ngay)].sort()) dong(d, ds);
dong("7 ngày", xong); dong("  có m²", xong.filter((t) => !t.thieu_m2)); dong("  chỉ có dải", xong.filter((t) => t.thieu_m2)); dong("vào 07–22h", xong.filter((t) => gio(t.m0) >= 7 && gio(t.m0) < 22)); dong("vào 22–07h", xong.filter((t) => gio(t.m0) >= 22 || gio(t.m0) < 7));
const tb = (f) => xong.reduce((s, t) => s + f(t), 0) / xong.length / P;
in1(`trung bình cộng được: gom ${tb((t) => t.m1 - t.m0).toFixed(1)} + nạp, dựng tin ${tb((t) => t.tao - t.m1).toFixed(1)} + bổ sung trường ${tb((t) => t.du - t.tao).toFixed(1)} + lên cloud ${tb((t) => t.hien - t.du).toFixed(1)} = ${tb((t) => t.hien - t.m0).toFixed(1)}`);
const bn = xong.filter((t) => gio(t.m0) >= 7 && gio(t.m0) < 22 && t.du - t.tao < P);
dong("07–22h, đủ trường ngay khi thành tin", bn);
const ch = sync.map((s) => (s[1] - s[0]) / P), cach = sync.slice(1).map((s, i) => (s[0] - sync[i][0]) / P);
in1(`lượt đồng bộ cloud: dài ${pp(ch)} · cách nhau ${pp(cach)}`);
in1(`tin thiếu phát biểu: loại hình ${nhinThay.filter((t) => t.thieuPt).length}, phường ${nhinThay.filter((t) => t.thieuKv).length} trên ${nhinThay.length}`);
in1("\n[3] MÔ PHỎNG đổi chặng lên cloud trên cùng các tin (giờ đủ điều kiện giữ nguyên số thật)");
// giả định 130 s một lượt: lượt tăng dần chậm nhất từng đo là 126,6 s (05/12, HT10), sổ dòng nay lớn hơn; lượt hẹn trúng lúc lượt trước chưa xong thì bỏ, như launchd
for (const [ten, nhip, dai] of [["tăng dần, hẹn 15′, 130 s", 15, 130], ["tăng dần, hẹn 15′, 260 s", 15, 260], ["tăng dần, hẹn 2′, 130 s", 2, 130]]) {
  const buoc = Math.ceil(dai * 1000 / (nhip * P)) * nhip * P;
  const len2 = (t) => Math.ceil(t / buoc) * buoc + dai * 1000;
  in1(`${ten}: lên cloud ${pp(xong.map((t) => (len2(t.du) - t.du) / P))} · đầu cuối ${pp(xong.map((t) => (len2(t.du) - t.m0) / P))} · riêng tin có m² ${pp(xong.filter((t) => !t.thieu_m2).map((t) => (len2(t.du) - t.m0) / P))} · riêng 07–22h ${pp(xong.filter((t) => gio(t.m0) >= 7 && gio(t.m0) < 22).map((t) => (len2(t.du) - t.m0) / P))}`);
}
in1(`TT2 đọc trước khi dựng tin (+92 s mọi tin, nhịp cloud như nay): đầu cuối ${pp(xong.map((t) => ((len(t.du + 92e3) ?? NaN) - t.m0) / P).filter((x) => !Number.isNaN(x)))}`);
in1("\n[4] ĐỐI CHIẾU với thước vòng phút BT22 (461) trên CÙNG tuần: mốc cuối là lúc tin đã làm giàu, không phải lúc tin hiện");
{
  // câu SQL đọc thẳng từ 461; vị từ sync thay bằng «không phải tin chỉ có ảnh» (không nạp sync-cloud), nên mẫu gần đúng
  const cau = Object.fromEntries(readFileSync(new URL("../../../pipeline/sql/461_thuoc-vong-phut.sql", import.meta.url), "utf8").split(/^-- @cau /m).slice(1).map((k) => { const ten = /^[a-z-]+/.exec(k)[0]; return [ten, k.slice(k.indexOf("\n") + 1)]; }));
  const c2 = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c2.connect();
  await c2.query("BEGIN READ ONLY"); await c2.query("SET LOCAL statement_timeout = '280s'");
  const { rows: m } = await c2.query(cau["moc-tin"].replace("/*LOC_SYNC*/", "o.offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids)"), ["2026-12-16", "2026-12-22", "sale", "rent_lt", "dg3-s03-v3", "e2_llm", ["du-an-ten-bai", "ghep-toa-chu-model", "ghep-toa-model"]]);
  const gt = (await c2.query(cau["moc-transform"], ["2026-12-16"])).rows[0].gio;
  await c2.query("ROLLBACK"); await c2.end();
  const hienCua = new Map(nhinThay.map((t) => [t.offer_id, t]));
  const ds = m.filter((r) => r.len_api).map((r) => {
    const m0 = +r.m0, m2 = Math.max(m0, +(r.m1 ?? r.m0), r.m2 ? +r.m2 : Infinity), m3 = r.m3l == null ? null : r.m3a != null ? +r.m3a : gt.find((x) => x >= +r.m3l) ?? null;
    const giau = m3 == null || m2 === Infinity ? null : Math.max(m2, m3), xg = giau == null ? null : len(giau), xh = m2 === Infinity ? null : len(m2);
    return { ngay: r.ngay, id: r.offer_id, giau: xg == null ? Infinity : (xg - m0) / P, coTrenApi: xh == null ? Infinity : (xh - m0) / P, model: giau == null ? Infinity : (giau - m2) / P };
  });
  const in4 = (ten, d) => in1(ten + " n " + d.length + " | định nghĩa BT22, tới lúc đã làm giàu: " + pp(d.map((x) => x.giau)) + " | trong đó chờ model: " + pp(d.map((x) => x.model)) + " | tới lúc dòng tin có trên cloud: " + pp(d.map((x) => x.coTrenApi)));
  for (const [d, g] of [...Map.groupBy(ds, (x) => x.ngay)].sort()) in4(d, g);
  in4("7 ngày, mẫu BT22 (mọi tin chữ)", ds);
  const chung = ds.filter((x) => hienCua.has(x.id)); in4("7 ngày, chỉ tin đủ điều kiện hiện", chung);
  in1("cùng các tin ấy, tới lúc HIỆN được trên cổng: " + pp(chung.map((x) => { const t = hienCua.get(x.id); return t.hien == null ? Infinity : (t.hien - t.m0) / P; })));
}
writeFileSync(new URL("./do-hien-2312.txt", import.meta.url), ra.join("\n") + "\n");
