// dem-ban-chep.mjs — HT95: đếm chữ mang tên nguồn trên BẢN CHÉP DB máy thu ở M5 (`oneinvest_may_thu`). Chỉ đọc, chỉ in số đếm;
// không in chữ khớp, tên nhóm hay mã nguồn. Từ chối chạy ở máy không khai vai máy phát triển, nên không chạm :5433 của máy thu.
//   node _acceptance/che-ten-nguon-trong-chu-bai/probes/dem-ban-chep.mjs
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findSourceNames } from "../../../pipeline/lib/mask-source-names.mjs";
import { entriesFromRows } from "../../../pipeline/lib/source-name-entries.mjs";

const DB = "oneinvest_may_thu";
let vai = null;
try { vai = /^(?:export\s+)?VAI=["']?([a-z-]+)/m.exec(fs.readFileSync(path.join(os.homedir(), ".config/onehub/hai-may.env"), "utf8"))?.[1] ?? null; } catch { /* không có tệp vai */ }
if (vai !== "may-phat-trien") { console.error("dừng: phép đếm này chỉ chạy trên M5"); process.exit(3); }
// Nạp sau rào máy: tệp này kéo theo thư viện nối DB.
const { oTrung, oTrungTho, tokenTho } = await import("../../../scripts/do-ten-nguon-cloud.mjs");

function hoi(sql) {
  const r = spawnSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", "-e", "PGOPTIONS=-c default_transaction_read_only=on -c statement_timeout=300000",
    "one-invest-db", "psql", "-U", "oneinvest", "-h", "localhost", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", DB],
  { input: sql, maxBuffer: 2 ** 31 - 1 });
  if (r.status !== 0) { console.error(`câu đọc hỏng, mã ${r.status}`); process.exit(4); }
  // Tách theo dòng trên Buffer: cả bảng bài có thể dài hơn một chuỗi JavaScript.
  const out = [];
  for (let a = 0, b; a < r.stdout.length; a = b + 1) {
    b = r.stdout.indexOf(10, a);
    if (b < 0) b = r.stdout.length;
    if (b > a) out.push(JSON.parse(r.stdout.toString("utf8", a, b)));
  }
  return out;
}

const so = hoi("SELECT json_build_object('code', code, 'real_name', real_name, 'ids', coalesce(source_ids, '{}'), 'match_whole', match_whole) FROM source_registry");
const ten = entriesFromRows(so);
if (!ten.length) { console.error("sổ tên nguồn rỗng, không đo được"); process.exit(2); }
const tho = tokenTho(ten);
/** In: số giá trị có chữ · số giá trị trúng bộ che · số giá trị trúng phép đếm thô độc lập. */
function dem(nhan, ds) {
  const co = ds.filter((v) => v != null && v !== "");
  console.log(`${nhan}: ${co.length} giá trị · bộ che trúng ${co.filter((v) => oTrung(v, ten)).length} · đếm thô ${co.filter((v) => oTrungTho(v, tho)).length}`);
}

// --oan: trong các giá trị trúng, chỗ khớp nào khó là tên nguồn. Vẫn chỉ in số đếm.
if (process.argv.includes("--oan")) {
  const chuSo = (c) => c !== undefined && /[\p{L}\p{N}]/u.test(c);
  const xet = (nhan, ds) => {
    const d = { giaTri: 0, chiKhopOan: 0, trongLink: 0, giuaTu: 0, toanSo: 0, tronTu: 0, chiTuNgan: 0 };
    for (const t of ds) {
      const h = findSourceNames(t, ten);
      if (!h.length) continue;
      d.giaTri++;
      const loai = h.map(({ start, end }) => {
        const tu = /\S*$/.exec(t.slice(0, start))[0] + /^\S*/.exec(t.slice(start))[0];
        if (!/\p{L}/u.test(t.slice(start, end))) return "toanSo";
        if (/https?:|www\.|\.(com|vn|net)\b/i.test(tu)) return "trongLink";
        return chuSo(t[start - 1]) || chuSo(t[end]) ? "giuaTu" : "tronTu";
      });
      for (const l of new Set(loai)) d[l]++;
      if (h.every(({ start, end }) => end - start <= 4)) d.chiTuNgan++;
      if (loai.every((l) => l === "toanSo" || l === "giuaTu")) d.chiKhopOan++;
    }
    console.log(`${nhan}: trúng ${d.giaTri} · trong link ${d.trongLink} · đứng riêng một từ ${d.tronTu} · nằm giữa từ dài hơn ${d.giuaTu} · chỗ khớp không có chữ cái ${d.toanSo} · chỉ gồm hai loại sau ${d.chiKhopOan} · chỉ khớp ở từ dài tới 4 ký tự ${d.chiTuNgan}`);
  };
  xet("bài S03", hoi("SELECT to_json(text) FROM stg_zalo_posts WHERE text IS NOT NULL"));
  xet("bài trong các lát gắn nhãn", hoi("SELECT to_json(p.text) FROM eval_label_items i JOIN LATERAL (SELECT text FROM stg_zalo_posts WHERE post_id = i.ref_id ORDER BY captured_at DESC LIMIT 1) p ON true WHERE p.text IS NOT NULL"));
  xet("ô số nhà", hoi("SELECT to_json(street_number::text) FROM sale_offers WHERE nullif(btrim(street_number::text), '') IS NOT NULL"));
  // Ô số nhà: chỗ khớp là một mẩu của số nhà, hay là tên nguồn thật.
  const dong = hoi(`SELECT json_build_object('s', source, 'v', street_number::text, 'k', EXISTS (SELECT 1 FROM source_registry r WHERE r.code = o.source))
    FROM sale_offers o WHERE nullif(btrim(street_number::text), '') IS NOT NULL`).filter((d) => oTrung(d.v, ten));
  const khop = dong.flatMap((d) => findSourceNames(d.v, ten).map((h) => ({ d, chu: d.v.slice(h.start, h.end) })));
  const n = (f) => khop.filter(f).length;
  console.log(`ô số nhà, chỗ khớp: ${khop.length} · ${new Set(dong.map((d) => d.v)).size} giá trị khác nhau · ${new Set(khop.map((k) => k.chu.toLowerCase())).size} chữ khớp khác nhau · chữ khớp dài tới 4 ký tự ${n((k) => k.chu.length <= 4)} · có chữ số trong chữ khớp ${n((k) => /\d/.test(k.chu))} · ô chỉ gồm đúng chữ khớp ${n((k) => k.d.v.trim() === k.chu)} · ô có chữ số ${n((k) => /\d/.test(k.d.v))} · ô dài tới 12 ký tự ${n((k) => k.d.v.length <= 12)}`);
  process.exit(0);
}

console.log(`bản chép tới ${hoi("SELECT to_json(max(captured_at)::text) FROM stg_zalo_posts")[0]}; sổ tên ${ten.length} mục`);
const bai = hoi("SELECT to_json(text) FROM stg_zalo_posts WHERE text IS NOT NULL");
dem("bài S03", bai);
console.log(`bài có tên nằm vắt qua ký tự 600: ${bai.filter((t) => { const n = [...t].slice(0, 600).join("").length; return t.length > n && findSourceNames(t, ten).some((h) => h.start < n && h.end > n); }).length}`);
dem("tên nhóm S03 trong gói gửi cloud (phần đọc từ DB)", hoi("SELECT to_json(group_name) FROM stg_zalo_posts WHERE group_name IS NOT NULL GROUP BY group_name"));
dem("tên nhóm ở bảng Theo nhóm thu", hoi("SELECT to_json(g ->> 'group') FROM data_flow_snapshot, jsonb_array_elements(facts -> 'groups') g GROUP BY g ->> 'group'"));
for (const [n, c] of [["toà", "block_raw"], ["tầng", "floor_raw"], ["căn", "unit_number"], ["số nhà", "street_number"], ["đường", "street_raw"], ["khu vực", "district_raw"]])
  dem(`ô ${n} của tin rao`, hoi(`SELECT to_json(${c}::text) FROM sale_offers WHERE nullif(btrim(${c}::text), '') IS NOT NULL`));
dem("bài trong các lát gắn nhãn", hoi("SELECT to_json(p.text) FROM eval_label_items i JOIN LATERAL (SELECT text FROM stg_zalo_posts WHERE post_id = i.ref_id ORDER BY captured_at DESC LIMIT 1) p ON true WHERE p.text IS NOT NULL"));
dem("ô nháp máy đang hiện", hoi("SELECT i.draft FROM eval_label_items i WHERE i.draft IS NOT NULL").flatMap((d) => Object.values(d?.cach_doc?.[d?.hien]?.o ?? {})));
dem("nhãn đã lưu", hoi("SELECT to_json(value::text) FROM eval_labels WHERE value IS NOT NULL"));
dem("thẻ nhóm", hoi("SELECT to_json(note) FROM collection_units WHERE source_code = 'S03' AND note IS NOT NULL"));
