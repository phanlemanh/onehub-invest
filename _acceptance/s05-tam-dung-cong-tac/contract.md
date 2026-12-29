---
schema_version: 1
feature: Lượt lịch S05 dừng ngay sau bước thu khi nguồn S05 đang tạm dừng, thoát 0, không chờ khoá nạp chung với S03; bộ thu chỉ báo mã 42 cho lượt lịch bật S05_MA_TAM_DUNG=1
slug: s05-tam-dung-cong-tac
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-22
---

# Acceptance Contract: s05-tam-dung-cong-tac

## Context

Nguồn S05 tạm dừng từ 24/10 (hết tiền ở nhà cung cấp). Lịch đang cài trên máy thu vẫn gọi `scripts/apify-facebook-daily.sh` bốn lượt
mỗi ngày (0, 6, 12, 18 giờ). Bộ thu tự bỏ qua, nhưng script đi tiếp tới phần nạp dùng chung khoá và mốc với lượt nạp S03. Log máy thu,
mười lượt gần nhất: bảy lượt chờ khoá hết hạn rồi thoát 1, là báo hỏng oan; ba lượt lấy được khoá thì nạp hộ S03 64–98 bản rồi chạy
ba bước chế biến. Cả log có 228 lượt tạm dừng (25/10–22/12, khớp bốn lượt mỗi ngày), 85 lượt hết hạn chờ khoá, lượt đầu ngày 09/11.

Vòng này cho script biết «đang tạm dừng» bằng mã thoát 42 của bộ thu, và chỉ khi script tự bật biến `S05_MA_TAM_DUNG=1`. Mọi lời gọi
khác vẫn nhận 0, vì hồ sơ `cong-tac-that` đã ký như thế. Hàng nền: không con số nào trên màn đổi.

Source input: kênh điều phối, lời giao `claudedp-2112-15` (21/12/2026); mã do phiên ZV (làn ZCode) viết ở nhánh
`zcode/zv-s05-tam-dung-thoat-som`, LL soát rồi dựng hồ sơ; giám sát cấp mã ZC33 ngày 22/12.

## Criteria

- AC-1: Given nguồn S05 đang tạm dừng, When lượt lịch S05 chạy lúc khoá nạp chung đang do lượt khác giữ, hoặc lúc khoá trống mà có bản
  S03 chờ nạp, Then script thoát 0 ngay sau bước thu; không chạy bộ nạp hay bước chế biến nào; khoá của lượt kia và tệp mốc còn nguyên;
  log có đúng một dòng bước thu mã 0, một dòng nói S05 tạm dừng, và không có dòng `JOB FAIL`.
- AC-2: Given nguồn S05 đang mở, When lượt lịch chạy (thu xong; khoá bận; một bước chế biến hỏng), Then mã thoát, thứ tự lời gọi, tệp
  mốc, khoá, dòng `JOB STEP` và `JOB FAIL` y như bản cũ; biến `S05_MA_TAM_DUNG` chỉ tới bộ thu, không tới các bước sau.
- AC-3: Given bộ thu hỏng thật (mã khác 0 và khác 42), When lượt lịch chạy, Then không bị coi là tạm dừng: vẫn nạp bản sẵn có, chạy đủ ba
  bước, in một dòng `JOB FAIL`, rồi thoát bằng mã của bộ thu, y như bản cũ.
- AC-4: Given nguồn S05 đang tạm dừng, When gọi bộ thu có `S05_MA_TAM_DUNG=1`, Then thoát 42; When gọi không có biến, Then thoát 0 như cũ.
  Cả hai in đúng một dòng bỏ qua thu và không gọi nhà cung cấp lần nào. Hai tệp test của hồ sơ `cong-tac-that` vẫn xanh, không ca nào bị
  bỏ qua.
- AC-5: Given không đọc được trạng thái nguồn vì DB không tới, When gọi bộ thu có hay không có biến, Then thoát 1, không phải 42: đọc
  không được thì vẫn chặn và vẫn báo hỏng.
- AC-6: Given phần mã của vòng, When liệt kê tệp đổi giữa hai sha ghi trong hồ sơ, Then đúng sáu tệp: bộ thu S05, script lịch S05, hai
  tệp test của chúng, tệp test khoá nạp `scripts/s05-khoa-nap.test.mjs` và bảng chia hai nửa `pipeline/test-nua.json` (hai tệp sau thêm
  theo lời Mạnh 23/12/2026 «Cho sửa thêm»). Không đổi `scripts/lib/job-step.sh`, script nạp S03, tệp lịch nào, migration nào.

## Coverage

Hai trục: bộ thu trả gì × khoá nạp chung ra sao. Số đếm từ `pipeline/logs/apify-facebook.log` của máy thu, 22/12: dòng «bỏ qua thu» là một
lượt, dòng «bận >5′» là lượt hết hạn chờ khoá.

| Ô | Số lượt thật | Ca kiểm |
|---|---|---|
| Tạm dừng × khoá bận | 85 trên 228 (mười lượt cuối: 7) | AC-1 |
| Tạm dừng × khoá trống, có bản S03 chờ | mười lượt cuối: 3 (64, 78, 98 bản) | AC-1 |
| Mở × khoá trống | 0 từ 24/10 | AC-2 |
| Mở × khoá bận | 0 từ 24/10 | AC-2, giữ như cũ |
| Mở × bước chế biến hỏng | 0 từ 24/10 | AC-2 |
| Thu hỏng thật (mã 1, 2, 41, 137) | không đếm được từ log hiện có | AC-3 |
| DB không tới | không đếm được từ log hiện có | AC-5 |
| Gọi tay hay test khác, không có biến | mọi lời gọi ngoài lịch | AC-4 |
| Nguồn mở mà không còn nhóm nào mở | 0 (đang có 2 nhóm) | ngoài phạm vi: bộ thu vẫn thoát 0, script chạy đủ như cũ |

Ai đọc đầu ra này phía sau, khi S05 tạm dừng:

- Bản S03 mà lượt S05 vẫn nạp hộ: lượt nạp S03 tự lấy, đo ở E1 bằng script nạp S03 thật trên cùng cây. Không tin S03 nào lên muộn hơn:
  lượt S05 chỉ nạp thô, bước biến bản thô thành tin (`transform-zalo`) chỉ có ở lượt nạp S03, nên trước nay tin vẫn phải đợi lượt ấy.
- `refresh-bait-gap` và `xep-hang-gia`: lượt nạp S03 (15 phút một lần, 7–22 giờ) và `scripts/chotot-daily.sh` đều chạy hai bước này
  (`scripts/zalo-import-daily.sh:456-457`).
- `transform-fb`: chỉ lượt S05 chạy. Đầu vào là 100 bài S05 đã có, không thêm bài mới khi tạm dừng; log mười lượt cuối ra cùng 30 tin.

## Out of scope

- Mở lại nguồn S05. Trạng thái nguồn không đổi ở vòng này.
- Lượt S05 khi nguồn mở mà khoá bận: vẫn chờ tối đa 5 phút rồi thoát 1 như cũ.
- Đổi cách tính tin S05 khi nguồn tạm dừng, ví dụ sửa luật đọc rồi chạy lại 30 tin cũ: phải gọi `transform-fb` bằng tay.
- Khi nguồn S05 mở mà lịch cũ (0, 6, 12, 18 giờ) còn đó, khoá bận vẫn làm lượt S05 thoát 1 và bỏ `transform-fb`: 12 và 18 giờ trùng lượt
  nhanh S03, 0 giờ trùng lượt đêm S03. Giữ đúng AC-2; cài lại lịch 06:00 Thứ Ba, Thứ Sáu thì tránh được ba giờ ấy.
- Cài lại lịch trong mã của vòng này. Lịch đang cài trên máy thu (bốn lượt mỗi ngày, cài 21/10) khác tệp lịch trong kho (06:00 Thứ Ba,
  Thứ Sáu, đổi 25/10, chưa cài). Bước cài lại nằm ở `ap-may-thu.md` phần B, chờ lời riêng của Mạnh; chưa làm thì không mở nguồn S05.

## Notes

- Triển khai chỉ là gộp vào `main`: lịch chạy script từ checkout chính. Không khởi động lại dịch vụ, không ghi DB. Hồ sơ áp: `ap-may-thu.md`.
- Kiểm sau khi gộp, trên bốn lượt kế (một ngày): mỗi lượt có dòng `JOB STEP [apify-facebook-daily] bước apify-facebook-collector mã 0` và
  dòng «S05 tạm dừng theo vòng đời», không có «bận >5′»; bản S03 có trước 06:00 đã vào kho trước 08:00. Lùi: hoàn lại commit gộp.
- Hồ sơ đã ký liên quan: `cong-tac-that` AC-1, AC-5 (tạm dừng thoát 0, DB lỗi thoát khác 0), `khoa-nap-s05-paused` AC-6 (thu hỏng vẫn nạp),
  `job-bao-loi-that` AC-2, AC-3 (chuỗi lành và chuỗi hỏng của script này). Vòng này không đổi lời nào của chúng.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-24:
  - Ngoài-1: S05 báo «đang tạm dừng» theo một cách riêng, khác các nguồn còn lại.
  - Ngoài-2: thẻ ký từng ghi phạm vi bốn tệp thay vì sáu; chữ trên thẻ đã sửa trước khi trình ký.
  - Ngoài-3: phép kiểm phạm vi không thấy mã vào nhánh qua commit gộp; đối chiếu tay với `main` ngày 24/12 ra đúng sáu tệp.
  - Ngoài-4: cùng chỗ sai chữ với Ngoài-2 ở bản diễn giải của thẻ; đã sửa trước khi trình ký.
  - Ngoài-5: phép kiểm phạm vi so hai mốc cố định, nên mã gộp thêm sau mốc vẫn báo đúng; phải soát tay trước khi gộp.
  - Ngoài-6: bài kiểm thường ngày không báo nếu mối nối giữa lịch chạy và bộ thu bị đứt.
  - Ngoài-7: một ca kiểm nói giữ lỗi thu không bị che nhưng chỉ đọc chữ trong mã; các ca khác vẫn giữ điều này.
  - Ngoài-8: bài kiểm không báo nếu bộ thu vẫn gọi nhà cung cấp khi không đọc được trạng thái nguồn.
  - Ngoài-9: chưa thử trường hợp bước thu hỏng đúng lúc lượt khác đang nạp.
