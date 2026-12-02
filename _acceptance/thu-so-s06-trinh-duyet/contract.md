---
schema_version: 1
feature: Bộ thu số S06 chọn được trình duyệt chuyên dụng qua env và lọc hàng việc theo tuổi tin, không đặt env thì chạy đúng đường cũ
slug: thu-so-s06-trinh-duyet
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-01T20:21:58Z
approved_by:
approved_at:
---

# Acceptance Contract: thu-so-s06-trinh-duyet

## Context

LL giao zt (claudedp-0112-7, 01/12) hai việc cho bộ thu số S06 (`pipeline/thu-so-s06.mjs`, làn ZCode): (1) chọn binary trình
duyệt qua env `ONEHUB_TRINH_DUYET` (chrome | cft | beta, cùng khuôn lớp 2011-5 của mục 60 «trình duyệt chuyên dụng») để bộ thu
thôi dùng Chrome thường của Mạnh; (2) hàng việc «tin trong N ngày» qua `S06_TIN_TRONG_NGAY` để ưu tiên tài khoản có tin mới.
XONG vòng 1 của zt: nhánh `zcode/zt-s06-thu-so-0112` @ `c9927ef92`, 6/6 test. LL MỞ LẠI vì bộ thu nối cổng CDP trước nên
instance cũ mở bằng trình khác làm biến chọn trình vô tác dụng, profile dùng chung, và biến rỗng bị ném; vòng 2 @ `3f8551790`, 11/11. Lượt thu thật theo lời giao (478 tin có số)
đã chạy trên máy thu và KHÔNG thuộc PR này.

Source input: GIAO claudedp-0112-7, XONG claudedp-0112-7 của zt.

## Criteria

- AC-1: Given env `ONEHUB_TRINH_DUYET`, When bộ thu chọn binary, Then vắng hoặc `chrome` → đường Chrome cũ; `cft`/`beta` →
  đường trong `ONEHUB_BROWSER_CFT`/`ONEHUB_BROWSER_BETA`; thiếu đường hay giá trị lạ → ném rõ, không lặng lẽ về Chrome thường; biến đặt mà rỗng (hay toàn khoảng trắng) coi như vắng.
- AC-2: Given `S06_TIN_TRONG_NGAY=N`, When dựng truy vấn việc, Then N > 0 thêm `HAVING max(list_time) >= now() - ($1 * interval
  '1 day')` sau GROUP BY, trước ORDER BY, số ngày đi bằng tham số; thiếu, rỗng, âm, không phải số → 0 (không lọc).
- AC-3: Given không đặt env nào, When bộ thu chạy, Then truy vấn việc giống từng ký tự truy vấn trên `origin/main`, binary là
  hằng cũ, và `main()`/`docViec` thật sự đi qua hai hàm mới.
- AC-5: Given cổng CDP đang có tiến trình nghe, When bộ thu nối xong, Then so binary của tiến trình đó (chuẩn hoá qua realpath)
  với binary đã chọn; lệch hay không đọc được → dừng lượt, mã thoát 6, không tắt trình duyệt không phải của mình; khớp → in một
  dòng nêu trình và phiên bản.
- AC-6: Given env `S06_PROFILE_DIR`, When chọn thư mục profile, Then vắng hay rỗng → `<STATE_DIR>/chrome-profile` như cũ; có giá
  trị → dùng giá trị đó.
- AC-4: Given phần nhánh thêm so với `origin/main` (dòng thêm, tên tệp, lời commit), When chạy lưới soát tên nguồn, Then 0 trúng.

## Coverage

- Bỏ coverage-scan: việc hẹp, hai env, trục rủi ro liệt kê thẳng — chọn binary (AC-1), trình đang nghe cổng khớp trình đã chọn (AC-5), profile (AC-6), lọc tuổi (AC-2), hồi quy khi không đặt
  env (AC-3), tầng A (AC-4).

## Out of scope

- Cài plist hay đặt env `ONEHUB_TRINH_DUYET`, `S06_TIN_TRONG_NGAY` trên máy thu: checklist triển khai riêng, cần lời riêng của
  Mạnh.
- Lượt thu thật 478 tin của lời giao 0112-7 (đã chạy, ghi `stg_chotot_ads` trên máy thu).
- Đổi thứ tự hàng việc (zt mới đề xuất).

## Notes

- Known limits:
  - Ngoài-1: câu SQL có HAVING không chạy trên Postgres trong evals (không chạy test chạm DB :5433 trên Mac mini khi không giữ
    khoá); chỉ chứng chữ truy vấn và tham số. Cột `list_time` là `timestamptz` nên phép so hợp kiểu.
  - Ngoài-2: `pipeline/thu-so-s06.mjs` đã trúng lưới soát tên ngay trên `origin/main` (nợ cũ, không do nhánh); AC-4 chỉ soát
    phần nhánh thêm.
  - Ngoài-4: khối so trình ở `main()` (lsof, `ps -o comm=`) chỉ chứng bằng test tĩnh và hàm thuần `soTrinhDuyetCdp`; chưa chạy
    với Chrome for Testing thật. `ps -o comm=` trên macOS trả đường đầy đủ của tệp chạy (LL đo 02/12 trên máy thu).
  - Ngoài-3: chỉ số `con_lai` trong dòng [nấc] của log không phải số việc của hàng đã lọc ngày (zt tự khai).
