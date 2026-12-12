# Kết quả áp — DA13 trang-du-an-invest (11/12)

Chạy theo `ap.md`, từ checkout chính ở `main` `b2da23a7f` (PR #714 gộp lúc 12:10:53Z), phiên P1. Lời riêng của Mạnh cho phần cloud:
«DA13 cloud: lời 1 cho · lời 2a cho · lời 2b cho · E15 không mở anon» (sổ quyết định `d-20261211T042639Z-32`). Giờ dưới đây là UTC.
Không bước áp nào lỗi; số dòng không lệch. Lệnh kiểm sau `do-cloud.mjs` thoát 1 lần đầu vì câu đếm của probe cũ hơn luật GC3;
sau khi sửa câu đếm theo lời Mạnh, chạy lại thoát 0 (mục cuối).

## Trình tự

| Bước | Giờ (UTC) | Kết quả |
|---|---|---|
| Xin s4 | 12:11:19 | Khoá ghi tên P1 (`chu.json` `cap_luc` 12:11:19.249; sổ sự kiện đợt ghi `cap` 12:11:23.098). Sổ sự kiện đợt ghi kit **thu hồi** khoá lúc 12:11:28.171, lý do «hồ sơ trang-du-an-invest đã gộp trên nhánh chính»; khoá cấp cho N1 lúc 12:12:44. Vậy **1a áp khi không còn giữ khoá** (15 giây sau thu hồi). Trong khoảng đó không có tiến trình sync hay transform (soát `ps`; lượt sync trước xong 12:11:20, lượt kế khởi 12:31:34); view khớp 417. |
| Kéo main | sau 12:11:28 | `git pull --ff-only origin main` → `b2da23a7f`. |
| Sao lưu máy thu | 12:11:43 | `pg_dump … -t project_public_profiles` báo «no matching tables» — view chưa có, đúng dự kiến của `ap.md`. |
| 1a. Migration 164 lên máy thu | 12:11:43 | `CREATE VIEW`, `COMMENT`. Kiểm: `relkind` = `v`, 417 dòng, 417 `project_node_id` khác nhau. |
| Chụp cloud trước áp | 12:12:05 | 54 bảng `public`, chưa có `project_public_profiles`; `sync_swap` 81 dòng quyền, 0 trên bảng mới. |
| 1b. DDL cloud | 12:12:06.050 | «đã áp». |
| 1c. GRANT `sync_swap` (ngay sau 1b) | 12:12:06.795 | «đã áp». Kiểm: `sync_swap` đúng DELETE, INSERT, SELECT (không UPDATE); 20 cột; RLS bật; anon, authenticated 0 quyền. |
| 1d. Lượt sync kế | 12:31:34 → 12:42:22 | run `20261211123134-b1f816`, 26 bảng, tổng 647,9 s, leak gate PASS; nhật ký in `project_public_profiles: 417`. |

## Số thật cạnh số chạy thử

| Ô | Chạy thử (05/12) | Máy thu sau 1a (12:11:51) | Máy thu cùng giờ sync (12:42:49) | Cloud sau sync | Lệch so chạy thử |
|---|---:|---:|---:|---:|---:|
| Dự án đạt (dòng) | 417 | 417 | 417 | 417 | 0 % |
| `project_node_id` khác nhau | 417 | 417 | — | — | 0 % |

## Lệnh kiểm sau

- `node pipeline/sync-cloud.mjs --kiem-anon` — sạch: anon, authenticated không đọc được quan hệ nào trong `public`.
- `do-cloud.mjs` (`DA13_INVEST_URL=https://onehub-invest.vercel.app`, `DA13_SO_MAY_THU=417`) — **thoát 1**:

| Dự án | Mã trang | «Tin đang rao» trên trang | Câu đếm của probe | Đếm lại có dải diện tích (GC3) |
|---|---:|---:|---:|---:|
| vinhomes-ocean-park-1 | 200 | 2.124 | 2.038 | 2.124 |
| vinhomes-grand-park | 200 | 1.274 | 1.053 | 1.274 |
| opal-skyline | 200 | 264 | 264 | 264 |

Số dòng cloud = máy thu (417 = 417); ba trang mở được không đăng nhập. Lệch nằm ở ô «Tin đang rao». GC3 gộp sau chữ ký DA13 06/12 và
nới bộ lọc công khai `VISIBLE` (`app/src/lib/offers-public.ts`): tin `area_m2 = 0` có dòng trong `offer_area_band` cũng hiện. Trên
cloud `offer_area_band` là bảng (`relkind` = `r`). Câu đếm độc lập trong `probes/do-cloud.mjs` viết trước GC3, vẫn đòi `s.area_m2 > 0`.
Đếm lại trên cloud (giao dịch READ ONLY) với vế `s.area_m2 > 0 OR EXISTS (… offer_area_band …)` ra đúng số trên trang ở cả ba dự án.
Trang đúng theo luật hiện hành; probe E18 cũ. Làn M5 (E17) không bắt được vì DB lượt trên M5 không có `offer_area_band`.

Sửa câu đếm của probe là đổi phép đo của hồ sơ đã ký, cần Mạnh duyệt (sổ `d-20261211T124636Z-36`).

### Sửa câu đếm và chạy lại (11/12, theo lời Mạnh)

Mạnh gõ ở phiên P1, nguyên văn: «Sửa câu đếm» (lối a; sổ `d-20261211T132606Z-37`). Câu đếm trong `probes/do-cloud.mjs` thay
`s.area_m2 > 0` bằng `(s.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = s.offer_id))`, viết lại từ đặc
tả GC3, không import mã app. Chạy lại lúc 13:26:18–13:26:23Z (máy thu đếm view cùng giờ: 417) — **thoát 0**:

| Dự án | Mã trang | «Tin đang rao» trên trang | Câu đếm (đã sửa) |
|---|---:|---:|---:|
| vinhomes-ocean-park-1 | 200 | 2.122 | 2.122 |
| vinhomes-grand-park | 200 | 1.273 | 1.273 |
| opal-skyline | 200 | 264 | 264 |

Dòng hồ sơ: cloud 417 = máy thu 417. Số tin nhích xuống so với lần đo 12:42Z (2.124 → 2.122, 1.274 → 1.273) ; chưa kiểm nguyên nhân
(dữ liệu cloud đổi giữa hai lần đo), nhưng trang và câu đếm cùng đổi nên phép kiểm vẫn so cùng một tập.
