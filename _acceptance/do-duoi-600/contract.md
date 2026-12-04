---
schema_version: 1
feature: Bước 600 của cloud-sync ghi ba phần thời gian và chụp DB khi chạy quá 120 giây, để tìm gốc đuôi dài
slug: do-duoi-600
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: implemented
design_doc: docs/superpowers/specs/2026-12-05-do-duoi-600-design.md
veto_state: mo
veto_opened_at: 2026-12-04T19:58:13Z
approved_by:
approved_at:
---

# Acceptance Contract: do-duoi-600

## Context

Điều tra 05/12 (`docs/research/dieu-tra-duoi-dai-600-0512.md`, PR #682) tìm được 9/676 lượt `refresh-data-flow` chạy
326–699 s, trong khi trung vị là 32 s. Gốc chưa chứng được, vì bước chỉ ghi một con số tổng. Giám sát cắt hàng này (T2 nền,
chỉ đo) để có số trước khi chọn hàng sửa. Ranh giới: `pipeline/refresh-data-flow.mjs`, `pipeline/lib/nhanh-bai-s03.mjs`,
`pipeline/scripts/do-duoi-600*.test.mjs`, `_acceptance/do-duoi-600/**`. Thân `chayLamTuoi` không đổi vì PR #661 (CG11) đang
sửa nó; PR này gộp sau #661.

## Criteria

### AC-1 — Mỗi lượt in đúng một dòng ba phần thời gian
Given DB thử (cụm dùng một lần dựng từ migration, `db-thu.sh --chay-trong`),
When chạy `node pipeline/refresh-data-flow.mjs pipeline/sql/600_data_flow.sql`,
Then stdout có đúng một dòng khớp `^DO 600 nhanh_bai \d+(\.\d+)? than_sql \d+(\.\d+)? con_lai \d+(\.\d+)? tong \d+(\.\d+)? mau \d+ mau_khoa \d+ chup [01]$`;
ba phần không âm; `con_lai` là phần dư (`tong − nhanh_bai − than_sql`), nên phép cộng chỉ là kiểm khuôn, không là bằng chứng
tách đúng; `tong` cách số giây của dòng «xong trong» không quá 0,5 s; `than_sql` lớn hơn 0 và là lời gọi có văn bản dài nhất,
và trên cây đã gộp main có #661, đúng một lời gọi dài trên 2.000 ký tự và nó chứa trọn thân `600_data_flow.sql` (dấu nhận rút từ
chính tệp: câu khoá `s03-moc-ngay` và câu cuối). Cấy trễ 2 s vào `napNhanhBai` (biến thử `DO_600_TRE_NAP_MS`) thì `nhanh_bai` tăng
≥ 1,9 s (trễ 2 s trừ dao động giữa hai lượt), `than_sql` và `con_lai` lệch ≤ 0,5 s. Dòng `DO 600 nhanh_bai …` là dòng CUỐI tiến trình in (cả stdout lẫn stderr): mọi dòng
`DO 600 CHUP`, `DO 600 loi-do` và thông điệp lỗi SQL in trước nó.

### AC-2 — Không đổi kết quả hay thứ tự bước
Given client thật trên DB thử, bọc bởi một bộ ghi lại mọi lời gọi `query`,
When chạy `chayLamTuoi` qua bộ bọc đo và không qua bộ bọc,
Then hai dãy lời gọi giống hệt nhau (văn bản, tham số, thứ tự), và giá trị trả về giống hệt; trên DB thử, `facts` của
`data_flow_snapshot` sau lượt có đo bằng sau lượt không đo (bỏ `computed_at`).

### AC-3 — Lỗi đo không làm đỏ bước
Given kết nối phụ không nối được (chuỗi nối của bộ đo trỏ cổng chết) hoặc câu lấy mẫu ném lỗi,
When chạy bước trên DB thử,
Then mã thoát là 0, dòng «xong trong» vẫn in, có đúng một dòng `DO 600 loi-do …`; và khi thân SQL lỗi thật thì mã thoát vẫn
là 1 như trước, dòng `DO 600` vẫn in. Kết nối phụ bị cắt giữa lượt (`pg_terminate_backend`) cũng chỉ ra một dòng `loi-do`,
mã thoát 0.

### AC-4 — Lượt quá ngưỡng chụp được người đang giữ khoá
Given một phiên khác giữ `pg_advisory_xact_lock(hashtext('s03-moc-ngay'))` trên DB thử trong 8 s — hai biến thể: phiên ấy ở
`active` và ở `idle in transaction` — ngưỡng `DO_600_NGUONG_GIAY=3`
và nhịp lấy mẫu rút ngắn cho test,
When chạy bước,
Then dòng `DO 600` có `chup 1` và `mau_khoa` ≥ 1; có ít nhất một dòng `DO 600 CHUP` mang pid của phiên giữ khoá; số dòng CHUP
≤ 30; dòng CHUP in nguyên 80 ký tự đầu văn bản câu (hằng chữ trong câu hiện nguyên); tham số bind không có trong
`pg_stat_activity` nên không bao giờ hiện.

### AC-5 — Lượt dưới ngưỡng không chụp, không treo
Given không ai giữ khoá và ngưỡng mặc định 120 s,
When chạy bước trên DB thử,
Then `chup 0`, không có dòng `DO 600 CHUP`, tiến trình thoát trong ≤ 2 s sau dòng «xong trong», và sau khi thoát không còn
phiên nào của bộ đo trong `pg_stat_activity`.

### AC-6 — Đo rẻ
Given DB thử,
When chạy bước 3 lần có đo và 3 lần không đo (biến `DO_600_TAT=1` chỉ dùng cho phép so này),
Then trung vị `tong` có đo không quá trung vị không đo + max(1 s, 5 %).

### AC-7 — Sổ trên máy thu đọc được bằng grep
Given log `cloud-sync.log` mẫu chép từ đầu ra thật của AC-1 (`chup 0`) và AC-4 (`chup 1`, có dòng CHUP), mỗi lượt nối dòng
`JOB STEP` do `job_step_ghi` thật sinh,
When chạy đúng hai lệnh trong khối `bash` của `## Đường đo`,
Then mỗi dòng `DO 600` ghép đúng với dòng `JOB STEP … refresh-data-flow` ngay sau nó và in được bảng `giây bước · nhanh_bai ·
than_sql · con_lai · mau_khoa`.

## Coverage

Trục (thước CE: bảng phủ ca trong design doc, đếm từ `cloud-sync.log` máy thu 17/11–04/12):

- Độ dài lượt: ≤ 60 s · 60–120 s · > 120 s. [AC-1, AC-5, AC-4]
- Đường kết thúc của bước: xanh · SQL lỗi · bộ đo lỗi. [AC-1, AC-3]
- Nguồn chậm: phần Node · thân SQL · chờ khoá · phần còn lại. [AC-1, AC-4]
- Tác động lên dữ liệu và thứ tự: kết quả trả về · dãy lời gọi · `data_flow_snapshot`. [AC-2]
- Tài nguyên: thời gian thêm · kết nối phụ còn treo. [AC-5, AC-6]
- Người đọc số: `grep` trên log máy thu. [AC-7]

Core → AC-1…AC-7. Later: hàng B, hàng C, bật `log_lock_waits`. Never: đổi mã thoát hay thứ tự bước của cloud-sync.

## Đường đo

Số đo của hàng (giám sát đặt): sau khi gộp và checkout chính kéo main, `cloud-sync.log` có ≥ 1 dòng `DO 600` của một lượt thật.
Lệnh kiểm (chỉ đọc, trên máy thu; dòng 1 đếm lượt có đo, ≥ 1 là đạt; dòng 2 in bảng giây bước · nhanh_bai · than_sql ·
con_lai · mau_khoa; E7 chạy đúng khối này với `LOG` trỏ log mẫu):

```bash
grep -A1 '^DO 600 nhanh_bai' "${LOG:-$HOME/dev/onehub-invest/pipeline/logs/cloud-sync.log}" | grep -c 'JOB STEP \[cloud-sync\] bước refresh-data-flow'
grep -A1 '^DO 600 nhanh_bai' "${LOG:-$HOME/dev/onehub-invest/pipeline/logs/cloud-sync.log}" | awk '/^DO 600 nhanh_bai/{d=$4" "$6" "$8" "$14;next} /bước refresh-data-flow/&&d!=""{print $9, d; d=""}'
```
 Đo 3–5 ngày rồi giám sát chọn hàng B hoặc C.

## Out of scope

- Hàng B (xếp nhánh bài S03 trong SQL hoặc tính dần) và hàng C (giảm tải lượt chấm trên Mac mini).
- Bật `log_lock_waits` hay đổi cấu hình DB máy thu.
- Sửa `scripts/job-step.sh`, `scripts/cloud-sync.sh` hay thân `chayLamTuoi`.
- Lệnh tổng hợp nhiều ngày thành bảng (grep đủ cho 3–5 ngày).

## Notes

- PR gộp sau PR #661 (CG11), lấy main bằng merge rồi mới chấm.
- E-mã chạm DB chạy dưới `db/db-thu.sh` (DB thử), không chạm `oneinvest`.
