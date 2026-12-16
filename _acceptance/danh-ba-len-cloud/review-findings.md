# Review findings: danh-ba-len-cloud (round 3)

## Trong hợp đồng

- **Bước soát bản chiếu của sync không bắt mã dự án/phân khu dạng trần mà view 174 vừa thêm**
  AC: AC-2
  file: `pipeline/sync-cloud.mjs:428`
  severity: low
  source: conventions
  detail: Migration 174 xác định mã nguồn của nút dự án và phân khu là phần sau tiền tố `du_an/` (chuỗi khách gõ), và băm đúng dạng trần đó để data-api chặn. Nhưng soatBanChieu chỉ so các cột chữ tự do (registry_buildings.building_name, registry_building_names.name, registry_units.floor) với `upper(btrim(value))` nguyên văn của registry_aliases, tức vẫn còn tiền tố `DU_AN/...`. Vì vậy một tên toà trùng mã dự án dạng trần sẽ lọt soát và lên cloud. Lượt sửa vòng 1 (28744c8f3) mở rộng định nghĩa mã ở phía API mà không mở rộng bước chặn ở phía sync, nên hai bên lệch nhau so với AC-8 «cột chữ tự do trùng một mã nguồn sống đã chuẩn hoá». Hướng sửa: thêm vào tập `m` dạng `regexp_replace(btrim(value), '^du_an/', '', 'i')` của nút project/subzone, cùng luật loại số trần 1–4 chữ số như data-api.
  rationale: AC-2 đòi lượt dừng khi một mã nguồn sống nằm trong cột chữ tự do như building_name; mã dự án dạng trần là mã nguồn sống mà bước soát bỏ lọt.

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca 'chi-muc' EXPLAIN câu tự viết, không phải câu SQL thật của route**
  AC: AC-4
  file: `pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs:113`
  severity: medium
  source: measurement
  detail: E5 hứa «mỗi câu route chạy EXPLAIN trên bảng chiếu có Index Scan», nhưng object `cau` (dòng 113-122) là tám câu SELECT một bảng, một điều kiện bằng, viết tay sao cho khớp đúng chỉ mục của DDL. Câu thật của route khác hẳn. laMaNguon (properties.ts:106-108) dùng `(code_hmac = ANY($1) AND object_key NOT LIKE 'node:%') OR (code_hmac = ANY($2) AND object_key LIKE 'node:%')`. toaCuaDuAn (properties.ts:247-249) nối JOIN asset_nodes và lọc `n.id = $1 OR (n.node_type='subzone' AND n.parent_id=$1)`, chứ không phải `region_node_id = ANY('{1,2}')`. /lookup (properties.ts:311-314) nối registry_units với registry_code_hashes. Câu không lấy từ route, lại chạy với `enable_seqscan = off` trên bảng rỗng (dòng 112), nên gần như chắc chắn ra Index Scan. Kết quả xanh không nói gì về kế hoạch truy vấn của các câu route thật trên cloud.
  rationale: AC-4 đòi có chỉ mục cho mọi câu route dùng, mà ca kiểm chỉ chạy các câu tự viết nên không chứng minh được điều đó.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Trên DB máy thu, /v1/properties lại đọc view offer_building mỗi lần gọi, trái luật data-api/CLAUDE.md**
  Người dùng thấy gì: Khi chạy trên máy thu (dev, đo thử, test), mỗi lần tra một toà sẽ chậm hơn, khoảng nửa giây. Trên cloud thì không ảnh hưởng đối tác.
  Căn cứ: Chỉ làm chậm các lần chạy nội bộ trên máy thu, không mất hay lộ dữ liệu, và đối tác trên cloud không gặp.
  file: `data-api/src/routes/properties.ts`
  severity: medium
  Đề xuất: known-limits

- **Sandbox docker-compose and .env.example say any non-empty DANH_BA_HMAC_KEY works, but lookup then silently finds nothing; the default leaves both directory routes at 503**
  Người dùng thấy gì: Người thử bản mẫu công khai làm theo hướng dẫn có thể thấy tra căn luôn trả rỗng, hoặc danh bạ báo không khả dụng, mà không có lời giải thích.
  Căn cứ: Chỉ gây bối rối cho người dùng thử bản mẫu, không ảnh hưởng dữ liệu thật và tự khắc phục được khi đặt đúng khoá theo README.
  file: `data-api/docker-compose.yml`
  severity: low
  Đề xuất: known-limits

- **E11 route comparison swallows git fetch failure; once this PR is merged the 'old route' baseline is the new route and the check passes without testing anything**
  Người dùng thấy gì: Sau khi gộp, chạy lại phép so sánh route cũ và mới sẽ luôn xanh dù không kiểm được gì, nên không dùng làm bằng chứng mới.
  Căn cứ: Không ảnh hưởng người dùng cuối; chỉ cần ghi chú để không dùng lại lệnh này làm bằng chứng sau gộp.
  file: `pipeline/scripts/danh-ba-cloud-db.sh`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
