---
schema_version: 1
feature: Một vòng thu đuôi S06 chạy đúng một phiên bộ thu rồi tới bước chọn-nạp; bước thu có hạn chờ cứng, lượt cũ treo bị báo đỏ
slug: thu-duoi-s06-wrapper-mot-phien
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-29-thu-duoi-s06-wrapper-mot-phien-design.md
approved_by: Mạnh
approved_at: 2026-11-29
---

# Acceptance Contract: thu-duoi-s06-wrapper-mot-phien

## Context

Sự cố 28/11: lịch ZC18 cài 23:18 giờ VN. `scripts/thu-duoi-s06.sh` bước 6 gọi `pipeline/collect-s06-duoi.mjs` mà không kèm cờ
một phiên, nên bộ thu chạy theo mặc định 1440 phút. Wrapper đứng ở bước 6 suốt 24 giờ và không bao giờ tới bước chọn-nạp. Các
vòng launchd sau thoát 0 ở bước khoá, vì wrapper cũ còn sống. Đo chỉ-đọc trên máy thu 28/11 16:53Z: bộ thu (pid 11309) đã
chạy 29 phút, trạng thái «đang chạy», hết hạn 2026-11-29T16:23Z; gốc state có 6 snapshot đuôi, 6 phiên mỗi phiên 6–10 giây,
63 tin mới; sổ nạp và stg cho các snapshot ấy = 0 dòng. Test cũ dùng shim bộ thu thoát ngay nên không bắt được.

Hàng này sửa wrapper: gọi bộ thu đúng một phiên, có hạn chờ cứng cho bước thu, và báo đỏ khi lượt cũ còn sống quá lâu. Bộ thu
không đổi, kể cả mặc định 1440 phút mà phép đo dài ngày còn dùng. Phần nạp bù các snapshot đã thu chỉ mô tả trong hồ sơ áp,
không chạy trên máy thu trước chữ ký.

## Criteria

- AC-1: Given wrapper chạy một vòng cho một vùng, When nó gọi bộ thu, Then lời gọi kèm `--mot-lan` và `--thoi-gian 5` (bộ thu
  dừng sau đúng một phiên), và các đối số cũ (`--vung`, `--muc`, `--goc`) giữ nguyên vị trí. Hai cờ ấy có thật trong bộ đọc đối
  số của `pipeline/collect-s06-duoi.mjs`.
- AC-2: Given bộ thu treo (không bao giờ tự thoát), When quá hạn chờ (`THU_DUOI_S06_HAN_THU_GIAY`, mặc định 240 giây), Then
  wrapper dừng đúng tiến trình con của nó (không còn sống sau khi wrapper thoát), in một dòng «quá hạn chờ bộ thu vùng <vùng> sau
  <n> giây — đã dừng tiến trình <pid>», thoát 7, và không tới bước chọn-nạp — kể cả khi bộ thu lờ SIGTERM (dừng cưỡng bức sau 5 giây
  ân hạn). Wrapper nhận SIGTERM giữa bước thu (launchd dừng tác vụ) thì dừng bộ thu con trước khi thoát, không để mồ côi.
- AC-3: Given bộ thu chết giữa chừng (bị giết bằng tín hiệu) hoặc thoát khác 0, When vòng chạy, Then vòng dừng, thoát khác 0,
  có dòng log nêu vùng và mã, không nạp gì — giữ hành vi ZC18.
- AC-4: Given khoá đang giữ bởi một wrapper cũ còn sống, When pid ấy giữ khoá quá 10 phút (`THU_DUOI_S06_CU_TREO_PHUT`), Then
  wrapper mới in một dòng «lượt trước (pid <pid>) còn sống <n> phút — quá 10 phút», thoát 8, không gọi `node` lần nào. Dưới ngưỡng
  thì vẫn thoát 0 im lặng như ZC18.
- AC-5: Given bộ thu theo đúng luật vòng lặp của `collect-s06-duoi.mjs` (có `--mot-lan` thì một phiên, vắng thì chạy tới hết
  `--thoi-gian`), When một vòng chạy trên DB của riêng lượt, Then vòng tới bước chọn-nạp, nạp snapshot vừa thu và sổ nạp có nó
  — trên mã trước ZC27 vòng không tới chọn-nạp.
- AC-6: Given bản chép wrapper bị phá từng phần sửa (bỏ hai cờ một phiên · bỏ hạn chờ · bỏ báo đỏ lượt cũ), When chạy các ca
  của AC-1, AC-2, AC-4 trên bản chép, Then mỗi bản phá làm đúng ca của nó đỏ — đo trong lượt chấm. Thêm hai bản phá cho AC-2: bỏ bước dừng cưỡng bức sau ân hạn · bỏ
  dừng con trong trap TERM.
- AC-7: Given hồ sơ áp nạp bù `ap-nap-bu.md`, When đọc, Then có đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi,
  lệnh kiểm sau; lệnh chỉ nạp snapshot đuôi chưa có trong sổ nạp; không chạy trên máy thu trước chữ ký.
- AC-8: Given nhánh so với `origin/main`, When liệt tệp đổi, Then ngoài vật hồ sơ chỉ có `scripts/thu-duoi-s06.sh`,
  `scripts/thu-duoi-s06.test.mjs`, `pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs` và các tệp của HT46 (nhánh xếp chồng);
  `pipeline/collect-s06-duoi.mjs` không đổi; mặc định `thoiGianPhut = 1440` còn nguyên.
- AC-9: Given mã mới, When chạy các phép đo của ZC18, ZC26, HT46 trên wrapper, Then xanh như trước.

## Coverage

Bảng phủ ca (chiều bộ thu × trạng thái khoá):

| Bộ thu \ Khoá | không có khoá | lượt cũ sống dưới 10 phút | lượt cũ sống quá 10 phút | khoá của pid đã chết |
|---|---|---|---|---|
| thoát ngay (0) | ca ZC18 cũ (AC-9) | thoát 0 im lặng (AC-4, ca ZC18) | thoát 8 (AC-4) | nhận lại khoá (ca ZC18) |
| thoát sau một phiên | AC-1, AC-5 | như trên | như trên | như trên |
| treo | AC-2 (thoát 7) | như trên | như trên | như trên |
| chết giữa chừng / mã ≠ 0 | AC-3 | như trên | như trên | như trên |

Hàng «lượt cũ…» không phụ thuộc bộ thu: wrapper dừng ở bước khoá trước khi gọi bộ thu. Ai đọc đầu ra phía sau: người vận hành
đọc log job theo mã thoát (7, 8 mới), bước chọn-nạp đọc snapshot mà bộ thu ghi.

- Trục số vùng: mặc định một vùng (ZC18, `THU_DUOI_S06_VUNG`); trần một vòng = số vùng × (240 + 5) giây + chọn-nạp. Một vùng:
  khoảng 4 phút, dưới ngưỡng 10 phút của AC-4. Mở từ ba vùng trở lên thì phải nâng `THU_DUOI_S06_CU_TREO_PHUT` ≥ số vùng × 4 + 2,
  không thì vòng hợp lệ có thể bị báo «lượt cũ treo» — ghi vào `Notes`, ngoài phạm vi đo của hàng.
- Số đếm máy thu 28/11 16:53Z (chỉ đọc): 1 bộ thu sống 29 phút với hết hạn 24 giờ; 6 snapshot đuôi, 6 phiên 6,0–10,3 giây; 0 dòng
  sổ nạp cho chúng; 1 job launchd còn nạp.
- [GIẢ ĐỊNH] Hạn chờ 240 giây đủ cho một phiên: phiên thật dài nhất đo được 10,3 giây với 3 lời gọi; trần bộ thu 3 trang/phiên.
- Ngoài phạm vi, vì: cài lại plist (lời giao triển khai riêng cho ZV, cần lời Mạnh); đổi bộ thu ngoài tham số.

## Đường đo

Miễn số trên màn ở hàng sửa; con số của sự cố là «số snapshot đuôi đã thu mà chưa nạp» = 6 lúc 16:53Z, đổi về 0 chỉ khi áp hồ
sơ nạp bù sau chữ ký (`ap-nap-bu.md`, lệnh kiểm sau). Lịch thu đuôi cài lại thì mỗi vòng tới chọn-nạp — đo bằng sổ nạp có
snapshot mới trong 10 phút sau vòng.

## Out of scope

- Cài lại plist, launchd: lời giao triển khai riêng cho ZV, GS hỏi lại Mạnh.
- Sửa `pipeline/collect-s06-duoi.mjs`, kể cả mặc định 1440 phút.
- Chạy nạp bù trên máy thu trước chữ ký.
- Dừng bộ thu đang treo trên máy thu hôm nay: ZV đang lùi lịch.

## Notes

- Hàng do U2 viết (GS giao 28/11 16:55Z, lỗi tích hợp wrapper ↔ bộ thu, làn Claude). Nhánh xếp chồng trên HT46.
- Mở thêm vùng (`THU_DUOI_S06_VUNG` nhiều vùng): nâng `THU_DUOI_S06_CU_TREO_PHUT` theo trục số vùng ở mục Coverage.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-29:
  - Ngoài-1: Lùi nạp bù sau khi lượt ngày kế đã chạy không trả hết tầng canonical; chỉ lùi sạch được trước lượt ngày kế.
  - Ngoài-2: Lệnh kiểm sau áp ghim mẫu T16 nên có thể đếm thiếu bản thu ghi sau 17 giờ UTC, gây lệch giả.
  - Ngoài-3: Bước chép dòng stg (điều kiện để lùi) nằm ở mục Cách lùi, không nằm trong luồng Lệnh áp; người áp phải chạy nó trước.
  - Ngoài-4: Phép kiểm hồ sơ áp chỉ đếm câu chặn lỗi trong văn bản, chưa chạy vòng nạp thật để chứng nó dừng khi lỗi.
  - Ngoài-5: Vòng 1 hồ sơ áp nuốt lỗi nạp thành «đã có trong sổ nạp»; đã sửa ở vòng 2, ghi để đóng mục.
  - Ngoài-6: Assert «khoá chỉ ở gốc tạm» của vòng 1 không đỏ được; HT46 đã thay bằng assert đọc gốc cây thật.
  - Ngoài-7: Bộ thu giả của ca e2e tự đọc đối số theo kiểu của nó; bộ thu thật đổi cách hiểu cờ một phiên thì e2e vẫn xanh.
  - Ngoài-8: E1b soát cờ một phiên bằng regex trên mã nguồn, không chạy bộ đọc đối số thật.
