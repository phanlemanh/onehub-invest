---
schema_version: 1
feature: "Thước của GT5 gom tin hai tầng chạy lại được trọn trên mã hiện tại, để GT5 có thể bật"
slug: sua-thuoc-gt5-gom-tin
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: draft
design_doc: docs/superpowers/specs/2026-12-24-sua-thuoc-gt5-gom-tin-design.md
lo_trinh_ma: HT89
approved_by:
approved_at:
---

# Acceptance Contract: sua-thuoc-gt5-gom-tin

## Context

GT5 gom tin hai tầng đã ký ngày 19/12 và đang tắt. Buổi áp GT17 bật đổi giá cùng căn cần bật GT5 trước, và hồ sơ áp GT17 đòi thước của GT5 chạy trọn và
xanh thì mới bật. Từ PR 842 (GT6) thước ấy không chạy hết: bước cấy lỗi thứ hai của `cong-tac.sh` đòi nguyên văn một dòng `import` mà GT6 đã thêm tên vào.
`duong-noi.sh` và `thuoc.sh` gọi `cong-tac.sh` nên dừng theo. Lỗi ở thước, không ở mã gom tin.

Đây là sửa phép đo của hồ sơ Mạnh đã ký, nên cần lời duyệt của Mạnh và không đi cửa veto.

Source input: lời giao HT89 của giám sát đợt `msd-nam-vong`, 24/12; `_acceptance/bat-doi-gia-cung-can/ho-so-ap.md` trên nhánh GT17.

## Criteria

- AC-1: Given mã GT5 đã ký, mã main hiện tại và mã nhánh GT17, When cấy hai lỗi thử của `cong-tac.sh`, Then cả hai cấy được ở cả ba bản mã dù dòng `import`
  đổi; trên mã đã ký, bản làm hỏng giống hệt bản mà thước cũ tạo ra; lỗi thử thứ nhất chỉ chạm công tắc của GT5; và Given chỗ neo mất hay khớp hai chỗ, Then lệnh
  thoát 2, nêu tên chỗ neo, không ghi tệp.
- AC-2: Given bản chép DB máy thu và mã main, When chạy trọn sáu thước của GT5 (`cong-tac`, `ham-gom`, `phan-khu`, `duong-noi`, `thuoc`, `dang-bai`) và thước chạy thử
  (`chay-thu`), Then cả bảy in «XANH» hay «đạt» và thoát 0, trong đó `cong-tac` báo cả hai lỗi thử bị bắt kèm `offer_id`.
- AC-3: Given toàn bộ thay đổi của hàng, When so với main, Then chỉ có ba tệp thước của GT5 đổi; mã sản phẩm, hợp đồng, tiêu chí, ngưỡng và báo cáo đã ký của GT5
  không đổi dòng nào.

## Coverage

- Bản mã × lỗi thử: đã ký, main, nhánh GT17 × A, B (AC-1). Trên DB chỉ đo mã main (AC-2).
- Dòng `import`: trước GT6 · thêm tên · tách hai dòng (AC-1, ca `gt5-cay-dot-bien.test.mjs`).
- Chỗ neo: khớp một · mất · khớp hai (AC-1).
- Thước của GT5: đủ bảy lệnh của E1 tới E10. Bốn bộ test chung của kho (E11a tới E11d) chạy ở lượt chấm như mọi hàng.

## Out of scope

- Thước GT9 `luat-7.mjs`: tách thành HT92.
- Sửa mã gom tin, bật công tắc GT5 hay GT6, ghi DB máy thu.
- Chạy thước GT5 trên DB với mã nhánh GT17: dãy U1 chạy lại khi nhánh lấy HT89 về. Hàng này chỉ chứng bước cấy chạy được trên mã ấy.
- Ghim lại hồ sơ GT5: lưới trước gộp không đòi, và hàng này không sửa báo cáo đã ký.

## Notes

- **Vì sao kết luận cũ của GT5 còn đứng:** lúc ký, thước cũ chạy trên mã trước GT6, cả hai lỗi thử cấy được và bị bắt. Trên đúng mã ấy, bước cấy mới tạo ra cùng
  bản làm hỏng (AC-1). Hàng này không đổi tiêu chí hay ngưỡng nào.
- **Giới hạn, đường chuẩn nay là chính nó:** `cong-tac.sh` lấy mã ở `origin/main` làm đường chuẩn. Lúc ký, đó là mã chưa có GT5; nay main đã có GT5, nên phép so «công tắc tắt
  giống đường chuẩn» trên main là so một bản mã với chính nó. Trên main chỉ còn hai lỗi thử canh phần này. Không ghim đường chuẩn về mã trước GT5, vì mọi thay đổi gộp
  sau đó cũng sẽ hiện thành lệch.
- Từ GT6, lỗi thử thứ nhất của thước cũ sửa cả công tắc đổi giá. Thước mới chỉ sửa công tắc GT5.
- Thước nào đỏ vì dữ liệu hay mã mới, không vì chỗ neo, thì dừng và báo giám sát; không chỉnh ngưỡng hay số đã ký cho khớp.
- Không ghi DB máy thu, không chạm cloud, không migration. Gộp là xong, không có bước áp.
