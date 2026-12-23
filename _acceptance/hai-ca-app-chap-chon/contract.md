---
schema_version: 1
feature: "Hai ca test app TA-AC-3 và DO3-AC-7 thôi đỏ ngẫu nhiên, mà vẫn đỏ khi điều chúng canh hỏng thật"
slug: hai-ca-app-chap-chon
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: implemented
veto_state: mo
veto_opened_at: 2026-12-23T20:14:50Z
design_doc: docs/superpowers/specs/2026-12-24-hai-ca-app-chap-chon-design.md
lo_trinh_ma: HT90
approved_by:
approved_at:
---

# Acceptance Contract: hai-ca-app-chap-chon

## Context

Hai ca của bộ test app đỏ không vì mã sai. TA-AC-3 đỏ trên CI của PR 856 (23/12): ca đọc đầu ra của tiến trình con trước khi ống đầu ra
đóng, nên số đếm rỗng. DO3-AC-7 đỏ hai lần quanh 00:00 giờ Việt Nam, ngày 07/12 và 24/12: ca chốt ngày lúc bắt đầu, còn phát biểu người ghi đè mang
giờ thật vài chục giây sau. Vòng này chỉ sửa hai tệp test.

Source input: lời giao HT90 của giám sát đợt `msd-nam-vong`, 24/12.

## Criteria

- AC-1: Given đầu ra của tiến trình con tới sau khi nó đã thoát, When ca đếm số tệp đã sinh-xoá, Then bản mới đếm đủ và xanh, còn bản
  trước vòng này đọc ra rỗng và đỏ; và Given mã sản phẩm mà TA-AC-3 canh bị hỏng, When chạy TA-AC-3, Then ca vẫn đỏ, với nguyên lời và
  ngưỡng đã ký.
- AC-2: Given nửa đêm giờ Việt Nam rơi vào giữa lúc ca chốt ngày và lúc ghi phát biểu người ghi đè, When chạy DO3-AC-7 trên DB thử, Then
  bản mới dựng lại số đúng một lần rồi xanh, còn bản trước vòng này đỏ; và Given mã sản phẩm quên đếm phát biểu ấy, When chạy trọn trong
  một ngày hay vắt qua nửa đêm, Then ca vẫn đỏ.
- AC-3: Given toàn bộ thay đổi của vòng, When so với nhánh chính, Then không tệp sản phẩm nào đổi, và bộ kiểm của app xanh.

## Coverage

- TA-AC-3, trục đầu ra × bản test × mã sản phẩm: đầu ra tới muộn, bản mới và bản cũ · mã sản phẩm lành và hỏng (AC-1).
- DO3-AC-7, trục ngày × bản test × mã sản phẩm: trọn ngày, lành · trọn ngày, hỏng · vắt nửa đêm, lành, bản mới và bản cũ · vắt nửa đêm,
  hỏng (AC-2). Vắt hai lần liền nhau: ca không DB `HT90-AC-2` đòi đỏ có tên (AC-3, bộ test app).
- Vắt qua nửa đêm ngoài đoạn dựng số: phần sau chỉ đọc theo ngày D đã chốt, không so với ngày hiện tại. Vắt trong lúc dựng mà sau câu ghi đè
  thì dựng lại thừa một lần, vẫn xanh.

## Out of scope

- Ghim lại hay sửa ba hồ sơ đã ký có `paths` chạm hai tệp test này: `qv-ac-9-khong-chap-chon`, `do-lam-giau`, `hai-ca-app-dung-tren-du-lieu-may`.
  Giám sát phán bỏ ngày 24/12. Lý do: cả ba đã cũ sẵn trên main và nằm ngoài diff của PR; lưới trước gộp không đòi ghim lại.
- Ca `pipeline/scripts/do-lam-giau.test.mjs` cùng họ: lấy ngày theo giờ mở giao dịch, cũng có thể đỏ nếu nửa đêm rơi vào giữa. Chưa đỏ lần
  nào được ghi; ngoài lời giao.
- Sửa `pipeline/scripts/do3-dung-thu.mjs` hay mã đo làm giàu.

## Notes

- **Máy thông, chưa có chữ ký của Mạnh.** Hồ sơ T2 đi theo làn cửa veto mở của kit, giám sát đợt đồng ý 24/12. Mạnh kéo lại được bất cứ lúc nào.
- Không bắt được lần đỏ TA-AC-3 ngoài tự nhiên trên macOS; AC-1 đo bằng cảnh dựng tất định. Thông điệp đỏ nay in mã thoát của tiến trình con,
  để lần sau phân biệt được «đọc sớm» với «con bị giết».
- Lần đỏ DO3-AC-7 ngày 24/12 không tìm được nhật ký; chỉ biết giờ đỏ. Nguyên nhân ở đây dựa trên nhật ký đêm 07/12 và mã nguồn.
- Không ghi DB máy thu, không chạm cloud, không migration. Gộp là xong, không có bước áp.
- Kết quả `pre-merge-check.sh . --base origin/main` lúc chốt phạm vi: không vi phạm nào ở ba
  hồ sơ cũ; một vi phạm ở chính hồ sơ này vì còn `status: draft`, hết khi vòng chuyển `implemented`.
