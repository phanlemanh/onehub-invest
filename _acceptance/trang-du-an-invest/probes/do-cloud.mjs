// do-cloud.mjs — DA13 E18 (AC-12 nửa cloud). CHẠY SAU KHI PR GỘP, ÁP DDL THEO LỜI MẠNH (ap.md) VÀ TRIỂN KHAI; không chạy trong
// lượt chấm (evals.yaml: status not-run). Chỉ đọc: câu đếm qua Management API trong giao dịch READ ONLY, và trang Invest thật
// không đăng nhập. Không ghi gì lên cloud.
//   DA13_INVEST_URL=https://<miền Invest> SUPABASE_ACCESS_TOKEN=<token> DA13_SUPABASE_REF=<ref> DA13_SO_MAY_THU=<số dòng view trên
//   máy thu cùng lượt sync> node _acceptance/trang-du-an-invest/probes/do-cloud.mjs
// Thoát 0 khi: số dòng bảng cloud = số trên máy thu; ba dự án nhiều tin nhất mở được không đăng nhập và ô «Tin đang rao» bằng câu
// đếm độc lập trên cloud (bảng gắn offer_registry_link của cloud + bộ lọc công khai viết lại từ đặc tả). 1 khi lệch; 2 khi thiếu biến.
const BASE = process.env.DA13_INVEST_URL?.replace(/\/$/, "");
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
const REF = process.env.DA13_SUPABASE_REF;
const MAY_THU = process.env.DA13_SO_MAY_THU;
if (!BASE || !TOKEN || !REF || !MAY_THU) {
  console.error("thiếu DA13_INVEST_URL, SUPABASE_ACCESS_TOKEN, DA13_SUPABASE_REF hay DA13_SO_MAY_THU");
  process.exit(2);
}

async function hoi(cau) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: `BEGIN TRANSACTION READ ONLY; ${cau}`, read_only: true }),
  });
  if (!r.ok) throw new Error(`Management API ${r.status}: ${await r.text()}`);
  return r.json();
}

// Bộ lọc công khai viết lại từ đặc tả (như dem-tin-du-an.sql); đường gắn trên cloud là bảng offer_registry_link (VT1).
const TIN = `
SELECT p.slug, p.market_area_id, count(DISTINCT s.offer_id)::int AS tin
  FROM project_public_profiles p
  JOIN offer_registry_link l ON l.project_node_id = p.project_node_id
  JOIN sale_offers s ON s.offer_id = l.offer_id
  JOIN areas a ON a.id = s.area_id
 WHERE s.kind IN ('sale', 'rent_lt')
   AND s.property_type IS NOT NULL AND s.property_type <> 'unknown'
   AND s.price_vnd > 0
   -- GC3 (vào main 10/12): tin thiếu m² mà có dải diện tích cũng hiện (sửa theo lời Mạnh 11/12 «Sửa câu đếm»).
   AND (s.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = s.offer_id))
   AND (s.kind <> 'sale' OR s.price_vnd >= 500000000)
   AND (s.kind <> 'rent_lt' OR (s.price_vnd >= 500000 AND s.price_vnd < 500000000))
   AND s.source NOT IN ('S02', 'S08')
   AND s.last_seen >= now() - interval '30 days'
 GROUP BY p.slug, p.market_area_id
 ORDER BY tin DESC, p.slug
 LIMIT 3`;

const loi = [];
const [{ n }] = await hoi("SELECT count(*)::int AS n FROM project_public_profiles");
console.log(`dòng hồ sơ: cloud ${n} · máy thu ${MAY_THU}`);
if (n !== Number(MAY_THU)) loi.push(`cloud ${n} ≠ máy thu ${MAY_THU}`);

for (const d of await hoi(TIN)) {
  const url = `${BASE}/${d.market_area_id.replace("-", "/")}/projects/${d.slug}`;
  const res = await fetch(url, { headers: { "User-Agent": "da13-probe" } });
  const html = await res.text();
  // Ô số đầu trang: «Tin đang rao» rồi giá trị (Next chèn <!-- --> giữa các mẩu chữ).
  const m = html.replace(/<!-- -->/g, "").match(/Tin đang rao<\/[^>]+>\s*(?:<[^>]+>\s*)*([\d.]+)/);
  const tren = m ? Number(m[1].replace(/\./g, "")) : null;
  console.log(`${d.slug} | ${res.status} | trên trang ${tren ?? "không thấy ô"} | đếm ${d.tin}`);
  if (res.status !== 200) loi.push(`${d.slug}: mã ${res.status}`);
  else if (tren !== d.tin) loi.push(`${d.slug}: trên trang ${tren} ≠ đếm ${d.tin}`);
}

console.log(loi.length ? `LỆCH: ${loi.join(" · ")}` : "đạt: số dòng khớp, ba trang thật đúng tổng tin");
process.exit(loi.length ? 1 : 0);
