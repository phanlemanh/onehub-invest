# Hồ sơ áp: nối căn vào thang bậc (DO5)

Chỉ máy thu (`oneinvest`, container `one-invest-db`). **Không câu nào chạm cloud.** Migration 194 thay thân hai hàm đọc `unit_data_level()` và `data_level_units()`, thêm một
dòng `ops_audit`, đổi chú thích của `offer_unit_key(text)`. Không đổi bảng, cột hay dòng dữ liệu nào khác.

Thứ tự: gộp PR, kéo `main` về checkout chính, rồi áp dưới khoá `s4` ngắn. Giữa lúc kéo mã và lúc áp, báo cáo ngày vẫn chạy và ghi «chưa nối».

Đặt sẵn, dùng cho mọi lệnh dưới:

```bash
Q=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -v ON_ERROR_STOP=1)
```

## 1. Sao lưu trước

```bash
mkdir -p ~/onehub-backups/db && T=~/onehub-backups/db/truoc-do5-$(date -u +%Y%m%dT%H%M%SZ).sql && "${Q[@]}" -At -c "SELECT pg_get_functiondef(f::regprocedure) || ';' FROM unnest(ARRAY['unit_data_level()', 'data_level_units()']) f" -c "SELECT '-- chú thích offer_unit_key: ' || coalesce(obj_description('offer_unit_key(text)'::regprocedure, 'pg_proc'), '(không có)')" > "$T" && grep -c 'offer_unit_key(o.offer_id)' "$T" && grep -c '129 (NB10 AC-8)' "$T"
```

Hai số in ra phải là 2 và 1: mỗi hàm một lời gọi cũ, và điều kiện của 129 còn trong thân. Khác thì dừng, báo giám sát.

## 2. Số chạy thử

CHUA_DO

## 3. Lệnh áp

```bash
cd ~/dev/onehub-invest && git log -1 --format='%H %s' && test -f db/migrations/194_noi_can_vao_thang_bac.sql && "${Q[@]}" -1 -c "SET LOCAL lock_timeout = '5s'" -f - < db/migrations/194_noi_can_vao_thang_bac.sql
```

Một giao dịch. Thân đang chạy khác bản đã thử thì lệnh dừng với câu bắt đầu bằng «194:» và không đổi gì; khi ấy báo giám sát, không sửa tay.

## 4. Kiểm ngay sau khi áp

```bash
cd ~/dev/onehub-invest && node _acceptance/noi-can-vao-thang-bac/rang/kiem-sau.mjs; echo "mã $?"
```

Lệnh chỉ đọc. Nó in số căn của hàm bậc cạnh số của phép đếm riêng, đọc ở cùng một thời điểm. Thoát 0 là khớp từng căn. Thoát 1 thì nêu căn lệch: lùi theo mục 5 và báo giám
sát. Thoát 2 là chưa đo được: chạy lại một lần, vẫn 2 thì báo giám sát.

Số đúng là số hai bên in ra lúc áp. Nó sẽ khác số chạy thử ở mục 2 vì tin mới vào mỗi ngày.

Sau lượt đồng bộ kế (khoảng 20 phút), đọc dòng chuyển bậc của ngày áp:

```bash
"${Q[@]}" -c "SELECT unit, huong, array_to_string(ly_do, ',') AS ly_do, count(*) FROM data_level_change WHERE snap_date = (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND 'gan-can' = ANY (ly_do) GROUP BY 1, 2, 3"
```

Phải có một dòng căn mới và một dòng tin rời, số gần với mục 2. Sáng hôm sau đọc báo cáo ngày: dòng «Đơn vị ở B3 trở lên» bằng số căn, và có câu ngày nối. Hàng DO5 chỉ xong
khi báo cáo ấy in số khớp phép đếm riêng chạy cùng lúc.

## 5. Cách lùi

```bash
cd ~/dev/onehub-invest && "${Q[@]}" -f - < db/migrations/lui/lui-194.sql
```

Tệp có sẵn một giao dịch và `lock_timeout` 5 giây. Xong thì chạy lại câu của mục 1 và so với tệp sao lưu: phải giống nhau từng chữ. Báo cáo ngày ghi lại «chưa nối». Dòng
`ops_audit` của lần áp ở lại làm dấu vết. Lượt đồng bộ kế đưa các tin ấy trở lại là tin; dòng chuyển bậc của ngày lùi ghi chiều ngược lại.
