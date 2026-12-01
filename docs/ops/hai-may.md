# Hai máy: chép nguyên DB máy thu sang M5

Mac mini là máy thu (giữ DB thật, bộ thu, launchd). M5 là máy mở rộng tính toán: chạy lượt chấm, đọc bản chép DB máy thu.
Quyết định và lý do: ADR-0019. Hồ sơ nghiệm thu: `_acceptance/chep-nguyen-db-sang-m5/`.

## Cấu hình riêng máy

Mỗi máy có `~/.config/onehub/hai-may.env` (KHÔNG vào kho). Kho chỉ nêu tên khoá:

| Khoá | Máy | Dùng cho |
|---|---|---|
| `VAI` | cả hai | `may-thu` trên Mac mini, `may-phat-trien` trên M5 |
| `M5_DIA_CHI`, `M5_NGUOI_DUNG` | máy thu | `<địa chỉ cầu M5>`, người dùng trên M5 |
| `CAU_GIAO_DIEN`, `CAU_MAY_NAY` | máy thu | giao diện cầu Thunderbolt, địa chỉ máy thu trên cầu |
| `KHOA_DAY` | máy thu | `<khoá đẩy>` — chỉ chạy được bước nhận trên M5 (dòng `restrict,command=`) |
| `KHOA_DUNG` | máy thu | `<khoá quản trị>` — cho lệnh kiểm và bước áp, không bao giờ cho lượt đẩy |

## Lệnh (chạy trên máy thu)

| Việc | Lệnh |
|---|---|
| Chép một lượt | `node scripts/chep-db-sang-m5.mjs` |
| Xem trạng thái bên M5 | `node scripts/chep-db-sang-m5.mjs --trang-thai` |
| Lùi về bản cũ (gọi lại là đổi về) | `node scripts/chep-db-sang-m5.mjs --lui` |
| Kiểm khoá và bước nhận | `node scripts/chep-db-sang-m5-kiem.mjs khoa` |
| Lượt thật ở đường tạm (lượt chấm, dưới khoá s4) | `CDM_DAY=<dãy> node scripts/chep-db-sang-m5-kiem.mjs that` |
| Soát tài liệu và giá trị riêng máy | `node scripts/chep-db-sang-m5-kiem.mjs tai-lieu` |
| Cài bước nhận (bước áp, sau chữ ký) | `node scripts/chep-db-sang-m5-kiem.mjs cai` |
| Lùi bước nhận về bản đã sao lưu | `node scripts/chep-db-sang-m5-kiem.mjs lui-nhan` |

Mã thoát của lệnh đẩy: 0 xanh · 1 đỏ (đích bên M5 giữ nguyên) · 2 cấu hình sai · 3 cầu không thông.

## Một lượt chép

1. Kiểm cấu hình, rồi kiểm địa chỉ M5 nằm trên giao diện cầu (sai thì dừng «cầu Thunderbolt», không gửi qua mạng khác).
2. Dump DB máy thu từ một ảnh chụp vào `state/chep-db-sang-m5/<mã lượt>/` (`oneinvest.dump`, `ke.json`); máy thu chỉ đọc.
   Dump bỏ `pg_cron` và schema `cron`.
3. Ghim sha256 ngay trước khi gửi; tệp đổi một byte thì dừng.
4. Gửi tar của hai tệp qua khoá đẩy, lệnh con `nhan <sha256>`.
5. Trên M5, bước nhận nạp vào `oneinvest_may_thu_moi`, `ANALYZE`, đếm, ghi giờ chép, đổi tên thành `oneinvest_may_thu` (bản
   trước thành `oneinvest_may_thu_cu`, bản cũ hơn bị xoá). Thư mục đến: `~/.local/share/onehub/den/nhan-<lượt>/`.
6. Thư mục tạm hai đầu bị xoá dù xanh hay đỏ; sổ lượt ở `state/chep-db-sang-m5/so.jsonl`.

Bước nhận không bao giờ chạm DB `oneinvest` của M5. Có phiên đang nối vào `oneinvest_may_thu` thì lượt đỏ ở chặng đổi tên,
đích giữ nguyên: đợi phiên xong rồi chạy lại.

## Đọc tuổi bản chép trên M5

```sql
select shobj_description(oid, 'pg_database') from pg_database where datname = 'oneinvest_may_thu';
-- {"chep_luc":"<ISO>","sha256":"<64 hex>","nguon":"oneinvest"}
```

## Số đo

Số đo của lượt thật — giây chặng dump, giây gửi và nạp, phiên chờ khoá trong chặng dump: bảng «Số đo» của ADR-0019.
