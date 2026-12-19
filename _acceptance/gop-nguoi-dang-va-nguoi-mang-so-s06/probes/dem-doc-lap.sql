-- dem-doc-lap.sql — NG0 (AC-7, AC-8): phép đếm ĐỘC LẬP, viết riêng, không gọi mã của pipeline/lib (định nghĩa: design doc mục
-- «Đo S1»). Chỉ đọc; một câu, chạy được bằng psql (PGOPTIONS default_transaction_read_only=on) và bằng pg trong test/probe.
-- Ra các dòng (chi_so, nguon, so):
--   moi_gioi_mang_sdt   người cuối (status <> merged) có ≥ 5 vai sống và mang bí danh sdt sống — của chính mình hoặc của một người
--                       mà chuỗi merged_into dẫn về mình; theo nguồn của người cuối.
--   nguoi_0_tin         người cuối không có vai sống nào; theo nguồn.
--   cap_mot_mot_du      S06: cặp (số, tài khoản) một–một trên tin SỐNG có số mang dấu s06-so-tren-tin — số có đúng một tài khoản,
--                       tài khoản có đúng một số — mà người theo số và người theo tài khoản (nếu đã có) đều active, khác nhau, và
--                       người tài khoản chưa mang (qua chuỗi gộp) số nào khác. Đếm theo tin, nên không đổi qua một lượt dựng.
--   cap_moi_gioi_du     S06: trong cap_mot_mot_du, tài khoản có ≥ 5 chủ thể tin (mọi bản ghi S06, kể cả tin nghỉ — mỗi chủ thể một
--                       vai người đăng của tài khoản).
--   cap_so_dung_chung   S06: cặp (số, tài khoản) trên tin sống mà số có ≥ 2 tài khoản; so_dung_chung: số số như vậy.
--   gop_so_dung_chung   S06: người theo số của số dùng chung đang merged (phải 0).
WITH RECURSIVE
cuoi(k, goc) AS (
  SELECT party_key, party_key FROM parties WHERE status <> 'merged'
  UNION ALL
  SELECT p.party_key, cuoi.goc FROM parties p JOIN cuoi ON p.merged_into = cuoi.k WHERE p.status = 'merged'
),
vai AS (SELECT party_key, count(*) AS n FROM party_roles WHERE retracted_at IS NULL GROUP BY party_key),
nguoi_cuoi AS (
  SELECT p.party_key, p.source, coalesce(v.n, 0) AS n_vai FROM parties p LEFT JOIN vai v ON v.party_key = p.party_key
   WHERE p.status <> 'merged'
),
mang_sdt AS (
  SELECT DISTINCT cuoi.goc FROM cuoi JOIN registry_aliases a ON a.object_key = cuoi.k AND a.kind = 'sdt' AND a.retired_at IS NULL
),
tin6 AS (
  SELECT DISTINCT substring(o.seller_ref FROM '^ct:([0-9]+)$') AS tk, btrim(o.seller_phone) AS so
    FROM sale_offer_records o
   WHERE o.source = 'S06' AND o.retired_at IS NULL AND o.originating_system_key IS NOT NULL
     AND o.seller_ref ~ '^ct:[0-9]+$'
     AND o.field_provenance->'seller_phone'->>'rule_id' = 's06-so-tren-tin'
     AND nullif(btrim(o.seller_phone), '') IS NOT NULL
),
so_tk AS (SELECT so, count(*) AS n_tk, min(tk) AS tk FROM tin6 GROUP BY so),
tk_so AS (SELECT tk, count(*) AS n_so FROM tin6 GROUP BY tk),
cap AS (SELECT s.so, s.tk FROM so_tk s JOIN tk_so t ON t.tk = s.tk WHERE s.n_tk = 1 AND t.n_so = 1),
du AS (
  SELECT c.so, c.tk FROM cap c
    LEFT JOIN registry_aliases bs ON bs.source = 'S06' AND bs.kind = 'sdt' AND bs.value = c.so AND bs.retired_at IS NULL
    LEFT JOIN parties ns ON ns.party_key = bs.object_key
    LEFT JOIN registry_aliases bt ON bt.source = 'S06' AND bt.kind = 'tai_khoan_nguon' AND bt.value = c.tk AND bt.retired_at IS NULL
    LEFT JOIN parties nt ON nt.party_key = bt.object_key
   WHERE coalesce(ns.status, 'active') = 'active' AND coalesce(nt.status, 'active') = 'active'
     AND (bs.object_key IS NULL OR bt.object_key IS NULL OR bs.object_key <> bt.object_key)
     AND NOT EXISTS (SELECT 1 FROM cuoi x JOIN registry_aliases a ON a.object_key = x.k AND a.kind = 'sdt' AND a.retired_at IS NULL
                      WHERE x.goc = bt.object_key AND a.value <> c.so)
),
chu_the_tk AS (
  SELECT substring(seller_ref FROM '^ct:([0-9]+)$') AS tk, count(DISTINCT originating_system_key) AS n
    FROM sale_offer_records
   WHERE source = 'S06' AND originating_system_key IS NOT NULL AND seller_ref ~ '^ct:[0-9]+$'
   GROUP BY 1
),
dung_chung AS (SELECT t.so, t.tk FROM tin6 t JOIN so_tk s ON s.so = t.so WHERE s.n_tk >= 2),
nguon(s) AS (VALUES ('S03'), ('S05'), ('S06'))
SELECT 'moi_gioi_mang_sdt' AS chi_so, nguon.s AS nguon,
       (SELECT count(*) FROM nguoi_cuoi n JOIN mang_sdt m ON m.goc = n.party_key WHERE n.source = nguon.s AND n.n_vai >= 5)::int AS so
  FROM nguon
UNION ALL
SELECT 'nguoi_0_tin', nguon.s, (SELECT count(*) FROM nguoi_cuoi n WHERE n.source = nguon.s AND n.n_vai = 0)::int FROM nguon
UNION ALL
SELECT 'cap_mot_mot_du', 'S06', (SELECT count(*) FROM du)::int
UNION ALL
SELECT 'cap_moi_gioi_du', 'S06', (SELECT count(*) FROM du JOIN chu_the_tk c ON c.tk = du.tk WHERE c.n >= 5)::int
UNION ALL
SELECT 'cap_so_dung_chung', 'S06', (SELECT count(*) FROM dung_chung)::int
UNION ALL
SELECT 'so_dung_chung', 'S06', (SELECT count(DISTINCT so) FROM dung_chung)::int
UNION ALL
SELECT 'gop_so_dung_chung', 'S06',
       (SELECT count(DISTINCT p.party_key) FROM dung_chung d
          JOIN registry_aliases a ON a.source = 'S06' AND a.kind = 'sdt' AND a.value = d.so AND a.retired_at IS NULL
          JOIN parties p ON p.party_key = a.object_key AND p.status = 'merged')::int;
