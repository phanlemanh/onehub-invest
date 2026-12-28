---
schema_version: 1
feature: Bộ thu số S06 dừng sớm và dừng chắc khi gặp captcha, và chỉ chạy được qua script có trần
slug: s06-dung-som
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-03T10:20:57Z
approved_by:
approved_at:
---

# Acceptance Contract: s06-dung-som

## Context

Lượt thu số S06 11:30 ngày 03/12 gặp 3 captcha trong 27 tin; mã trên main chỉ dừng sau 5 lỗi chặn liền nhau nên LL phải dừng tay.
LL giao zt (claudedp-0312-19). Vòng 1 hạ ngưỡng nhưng cờ dừng bị luồng kia xoá (LL bắt); vòng 2 làm cờ một chiều; vòng 3 trả dòng
bị dời về chỗ cũ. Nhánh `zcode/zt-s06-wrapper` @ e471e2809. Mạnh đã chốt 03/12: trình cft, tin trong 4 ngày, trần 460.

Source input: GIAO claudedp-0312-19, hai lần MỞ LẠI, phán của GS 03/12.

## Criteria

- AC-1: Given ngưỡng lỗi chặn liên tiếp, When đặt S06_NGUONG_CAPTCHA, Then mặc định 2, chỉ nhận 1 hoặc 2, giá trị khác thì lượt không
  chạy.
- AC-2: Given hai luồng và một luồng đang dở một tin, When luồng kia đạt ngưỡng hoặc gặp 403/429, Then không luồng nào mở thêm tin mới,
  tin có số về sau không gỡ được cờ dừng, lượt thoát 2.
- AC-3: Given lượt không bị chặn, When hết hàng hay hết cửa sổ, Then mở đủ mọi tin kể cả tin cuối, thoát 0.
- AC-4: Given gọi thẳng bộ thu với số phút > 0 mà không qua script, When chạy, Then thoát 1 trước khi nối DB hay mở trình duyệt.
- AC-5: Given script `scripts/thu-so-s06-run.sh`, When chạy, Then trần tin 1–460 và ngưỡng 1–2 (ngoài khoảng thoát 64); sai trình, sai số
  ngày hay tệp địa chỉ không đạt thì thoát 1 và không gọi bộ thu; dấu dừng ngày luôn thắng tham số; bộ thu thoát 2, 130, 143 hay
  báo đạt ngưỡng, hoặc script nhận INT/TERM thì ghi dấu dừng ngày; không chạy chồng.
- AC-6: Given phần nhánh thêm so với `origin/main` (dòng thêm, tên tệp, lời commit), When chạy lưới soát tên nguồn, Then 0 trúng.

## Coverage

- Bỏ coverage-scan: việc hẹp; trục rủi ro liệt kê thẳng — ngưỡng (AC-1), hai luồng (AC-2), hồi quy lượt sạch (AC-3), đường vòng (AC-4),
  script (AC-5), tầng A (AC-6).

## Out of scope

- Thay script đang cài, nạp lại lịch, lượt thử 25 tin: việc triển khai riêng sau khi gộp; lịch 460 chỉ bật khi GS gật sau lượt 100 sạch.
- Tìm nguyên nhân captcha ngày 03/12.

## Notes

- Known limits:
  - Ngoài-1: mọi test dùng trang giả và bộ thu giả; chưa chạy với Chrome for Testing hay nguồn thật.
  - Ngoài-2: luồng đang dở một tin khi cờ bật vẫn làm nốt tin ấy, nên sau captcha đạt ngưỡng có thể có thêm tối đa một tin đang dở.
  - Ngoài-3: lỗi trang và timeout tính chung với captcha, nên mạng chậm cũng có thể dừng lượt và ghi dấu dừng ngày.
  - Ngoài-4: `pipeline/thu-so-s06.mjs` đã trúng lưới ngay trên main (nợ cũ); AC-6 chỉ soát phần nhánh thêm.
  - Ngoài-5: captcha xen kẽ với tin lành không bao giờ đủ «liên tiếp» ở ngưỡng 2; ngưỡng 1 thì dừng ngay.
  - Ngoài-6: kill -9 script rồi lượt sau có thể chạy chồng; TERM đến trước khi gắn bẫy thì không có dấu dừng; hai lượt cùng gỡ khoá
    sót có thể cùng vào; lượt qua nửa đêm ghi dấu cho ngày bắt đầu.
  - Ngoài-7: script chờ bộ thu tới 75 giây, dài hơn hạn mặc định 20 giây của launchd khi gỡ job: plist phải đặt ExitTimeOut lớn hơn
    75 trước khi nạp.
  - Ngoài-8: một luồng ghi hỏng thì tin đang dở của luồng kia có thể bị tính là lỗi trang và ghi dấu dừng ngày nhầm (sai về phía an toàn).
  - Ngoài-9: tín hiệu tới sau khi vòng lặp xong thì bộ thu thoát 0; script vẫn ghi dấu vì tự nhớ tín hiệu.
  - Ngoài-10: tin đang dở kéo quá 25 giây khi dừng có thể sót một lô chưa nạp; số còn trong state và snapshot, bù bằng bu-seller-v5.
  - Ngoài-11: nhận tín hiệu lúc khởi động vẫn có thể mở trình duyệt rồi tắt, không mở tin nào.
  - Ngoài-12: không ghi được dấu thì script thoát 5, che mã gốc của bộ thu; lý do còn trong nhật ký.
- HT99 (hồ sơ `chin-phep-do-cu-do-san`, Mạnh duyệt 28/12, `d-20261228T121914Z-10`) sửa E6 (AC-6); lời tiêu chí và chữ ký giữ nguyên: soát phần hàng này thêm ở commit gộp `be9fc94cd` thay vì phần nhánh
  đang đứng thêm so với main. Phép xác nhận lại phạm vi lúc hàng này gộp, không canh hàng về sau; danh sách tên nguồn vẫn là bản mới nhất, và danh sách rỗng thì phép đỏ.
