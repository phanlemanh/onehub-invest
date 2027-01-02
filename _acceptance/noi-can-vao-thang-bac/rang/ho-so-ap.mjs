#!/usr/bin/env node
// ho-so-ap.mjs — DO5 E9: ap.md đủ năm mục, lệnh trỏ tệp có thật; lệnh kiểm sau đúng và có chiều đỏ. Ghi thật lên DB của riêng lượt.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { sql194, sqlLui } from "../../../pipeline/tests/noi-can-fixture.mjs";
import { GOC, KhongKetLuan, phepDo, tepTai } from "./chung.mjs";

const AP = "_acceptance/noi-can-vao-thang-bac/ap.md";
const MUC = { "sao lưu trước": /^## \d+\. Sao lưu trước$/m, "số chạy thử": /^## \d+\. Số chạy thử$/m, "lệnh áp": /^## \d+\. Lệnh áp$/m, "kiểm sau khi áp": /^## \d+\. Kiểm ngay sau khi áp$/m, "cách lùi": /^## \d+\. Cách lùi$/m };
const thieuMuc = (s) => Object.entries(MUC).filter(([, r]) => !r.test(s)).map(([t]) => t);
const phan = (s, ten) => { const m = s.match(MUC[ten]); const d = s.slice(m.index + m[0].length); const k = d.search(/^## /m); return k < 0 ? d : d.slice(0, k); };
const kiemSau = () => { const r = spawnSync(process.execPath, [join(GOC, "_acceptance/noi-can-vao-thang-bac/rang/kiem-sau.mjs")], { encoding: "utf8", env: process.env }); return { ma: r.status, ra: r.stdout.trim() }; };
const soCan = (ra) => ra.match(/hàm bậc (\d+) căn .*đếm riêng (\d+) căn/)?.slice(1).map(Number) ?? [];

await phepDo("ho-so-ap", async ({ c, can, hang }) => {
  const s = tepTai(null, AP), thieu = thieuMuc(s);
  if (!can(!thieu.length, `ap.md đủ năm mục${thieu.length ? `, thiếu: ${thieu.join(", ")}` : ""}`)) return;
  can(/```bash[\s\S]*pg_get_functiondef[\s\S]*```/.test(phan(s, "sao lưu trước")), "mục sao lưu chụp định nghĩa hai hàm");
  can(/\d{1,2}:\d{2}.*\d{1,2}\/\d{1,2}(\/\d{4})?|\d{1,2}\/\d{1,2}(\/\d{4})?.*\d{1,2}:\d{2}/.test(phan(s, "số chạy thử")), "số chạy thử có ngày giờ");
  for (const [ten, tep] of [["lệnh áp", "db/migrations/194_noi_can_vao_thang_bac.sql"], ["kiểm sau khi áp", "_acceptance/noi-can-vao-thang-bac/rang/kiem-sau.mjs"], ["cách lùi", "db/migrations/lui/lui-194.sql"]]) {
    can(phan(s, ten).includes(tep), `mục «${ten}» gọi ${tep}`);
  }
  const tep = [...new Set([...s.matchAll(/(?:db|_acceptance|pipeline|scripts)\/[\w./-]+\.(?:sql|mjs|sh|md)/g)].map((m) => m[0]))], vang = tep.filter((t) => !existsSync(join(GOC, t)));
  can(tep.length > 0 && !vang.length, `${tep.length} tệp nêu trong ap.md đều có${vang.length ? `, vắng: ${vang.join(", ")}` : ""}`);
  const boSl = thieuMuc(s.replace(MUC["sao lưu trước"], ""));
  can(boSl.length === 1 && boSl[0] === "sao lưu trước", `chiều đỏ: bỏ mục sao lưu → thiếu: ${boSl.join(", ")}`);

  await c.query(sqlLui());
  let k = kiemSau();
  can(k.ma === 1 && k.ra.includes("chưa nối"), `chiều đỏ: chưa áp → thoát ${k.ma}, «${k.ra.split("\n")[0]}»`);
  await c.query(sql194());
  k = kiemSau();
  const [a, b] = soCan(k.ra);
  can(k.ma === 0 && a === b && a > 0, `đã áp: thoát ${k.ma}, hàm ${a} căn, đếm riêng ${b} căn`);

  // Gắn thêm một tin mà không chụp lại ảnh bậc: hai số đọc cùng lúc nên vẫn khớp, và cùng tăng một.
  const [g] = await hang(`
    WITH ou AS MATERIALIZED (SELECT offer_id, stack_key FROM offer_unit WHERE muc = 'truc' AND status = 'gan'), co AS MATERIALIZED (SELECT unit_key FROM unit_data_level())
    SELECT o.offer_id, o.post_ids[1] AS bai, u.unit_key, u.stack_key, u.floor FROM ou JOIN sale_offers o USING (offer_id) JOIN units u ON u.stack_key = ou.stack_key AND u.status = 'active'
     WHERE offer_core_complete(o.kind, o.property_type, o.price_vnd, o.area_m2, o.area_id) AND u.floor IS NOT NULL AND u.unit_key NOT IN (SELECT unit_key FROM co)
       AND NOT EXISTS (SELECT 1 FROM field_assertions f, unnest(o.post_ids) p WHERE f.subject_key = 'S03:' || p AND f.field = 'universal_property_sub_id' AND f.retracted_at IS NULL AND split_part(f.value, ':', 2) <> '*')
       AND NOT EXISTS (SELECT 1 FROM enrichment_proposals e WHERE e.offer_id = o.offer_id AND e.field = 'property_type' AND e.status = 'applied' AND e.ghi_tam)
     ORDER BY 1, 3 LIMIT 1`);
  if (!g) throw new KhongKetLuan("không có tin tới trục nào để gắn thêm");
  await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
    VALUES ('Property', 'S03:' || $1, 'universal_property_sub_id', $2, 'inferred', 'e1_rule', 'do5@1', 'ghep-can-ma', jsonb_build_object('unit', $3::text), now())`, [g.bai, `${g.stack_key}:${g.floor}`, g.unit_key]);
  k = kiemSau();
  const [a2, b2] = soCan(k.ra);
  can(k.ma === 0 && a2 === a + 1 && b2 === a2, `gắn thêm một tin, ảnh bậc cũ giữ nguyên: thoát ${k.ma}, hàm ${a2}, đếm riêng ${b2}`);

  const [{ d }] = await hang("SELECT pg_get_functiondef('unit_data_level()'::regprocedure) AS d");
  const tu = "WHERE ou.muc = 'can')";
  if (d.split(tu).length !== 2) throw new KhongKetLuan("không cấy được bản bỏ sót một căn");
  await c.query(d.replace(tu, `WHERE ou.muc = 'can' AND ou.unit_key <> '${g.unit_key}')`));
  k = kiemSau();
  const [a3, b3] = soCan(k.ra);
  can(k.ma === 1 && a3 === b3 - 1 && k.ra.includes(`căn lệch ${g.unit_key}`), `chiều đỏ: hàm bỏ sót một căn → thoát ${k.ma}, hàm ${a3}, đếm riêng ${b3}, ${k.ra.match(/căn lệch \S+/)?.[0] ?? "không nêu căn"}`);
});
