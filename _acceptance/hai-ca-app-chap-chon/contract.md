---
schema_version: 1
feature: "Hai ca test app TA-AC-3 và DO3-AC-7 thôi đỏ ngẫu nhiên, mà vẫn đỏ khi điều chúng canh hỏng thật"
slug: hai-ca-app-chap-chon
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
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

- Known limits — chọn ở Cổng Bằng chứng 2026-12-24:
  - Ngoài-1: lượt kiểm bị ngắt giữa chừng có thể để sót một tệp tạm trong `app/tests`, dễ bị đưa nhầm vào lần lưu mã sau.
  - Ngoài-3: về sau ai nới sàn 1.000 tệp của ca TA-AC-3 ở chỗ dùng chung thì phép đối chiếu thân ca vẫn báo đạt.
  - Ngoài-4: phép đối chiếu thân ca chỉ so khối ca và hai dòng ghim tay, không soát hết mọi chỗ có thể bị nới.
  - Ngoài-5: cùng điểm với Ngoài-1, ghi ở lượt chấm 1.
  - Ngoài-7: chạy lại phép soát phạm vi sau khi đã gộp có thể báo lỗi oan hoặc bỏ sót một thay đổi vào sản phẩm.
  - Ngoài-8: cùng điểm với Ngoài-4, ghi ở lượt chấm 1.
- **Mạnh ký ở Cổng Bằng chứng ngày 24/12.** Phạm vi đi theo làn cửa veto mở của kit, giám sát đợt đồng ý 24/12. Lượt chấm 2 đạt, nhưng cửa máy thông của kit
  báo còn cần người vì báo cáo có một câu ở mục «Ngoài hợp đồng»; giám sát phán đưa Mạnh ký, giữ nguyên báo cáo. Tái hiện: `loi-kit-muc-ngoai-hop-dong.md`.
- **Lượt chấm 1 bị trả lại vì một ca của bộ thu S06, ngoài hàng này** (`pipeline/scripts/thu-duoi-moc-symlink.test.mjs`): sáu phép đo của hàng đều đạt.
  Lượt 2 ca ấy xanh khi chưa ai sửa. HT91 đã sửa ca ấy và vào main sáng 24/12 (PR 861); lượt 2 chạy trước khi nhánh lấy bản sửa ấy về.
- Không bắt được lần đỏ TA-AC-3 ngoài tự nhiên trên macOS; AC-1 đo bằng cảnh dựng tất định. Thông điệp đỏ nay in mã thoát của tiến trình con,
  để lần sau phân biệt được «đọc sớm» với «con bị giết».
- Lần đỏ DO3-AC-7 ngày 24/12 không tìm được nhật ký; chỉ biết giờ đỏ. Nguyên nhân ở đây dựa trên nhật ký đêm 07/12 và mã nguồn.
- Không ghi DB máy thu, không chạm cloud, không migration. Gộp là xong, không có bước áp.
- Kết quả `pre-merge-check.sh . --base origin/main` lúc chốt phạm vi: không vi phạm nào ở ba
  hồ sơ cũ; một vi phạm ở chính hồ sơ này vì còn `status: draft`, hết khi vòng chuyển `implemented`.
- Ngoài-1 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Nếu một lượt kiểm bị ngắt giữa chừng, có thể còn sót một tệp tạm trong thư mục mã của ứng dụng, và người làm có thể vô tình đưa nó vào lần lưu thay đổi kế tiếp. Người dùng sản phẩm không thấy gì khác. — `_acceptance/hai-ca-app-chap-chon/rang/nua-dem.mjs`
- Ngoài-3 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Về sau nếu ai đó nới lỏng ca kiểm này, phép đối chiếu vẫn có thể báo đạt và không ai được cảnh báo. Hiện tại ca kiểm chưa bị nới. — `_acceptance/hai-ca-app-chap-chon/rang/than-ca.mjs`
- Ngoài-4 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Phép đối chiếu hứa rằng các ca kiểm đã ký không bị nới, nhưng chỉ soát một phần; về sau một số chỗ có thể bị nới mà không bị phát hiện. Lần thay đổi này chưa nới chỗ nào. — `_acceptance/hai-ca-app-chap-chon/rang/than-ca.mjs`
- Ngoài-5 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Nếu lượt kiểm bị ngắt giữa chừng, một tệp kiểm tạm có thể sót lại và bị đưa nhầm vào lần lưu mã sau. Người dùng sản phẩm không thấy gì. — `_acceptance/hai-ca-app-chap-chon/rang/nua-dem.mjs`
- Ngoài-7 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Sau khi vòng này đã gộp, nếu chạy kiểm lại thì phép soát phạm vi có thể báo lỗi oan hoặc bỏ sót một thay đổi vào sản phẩm. Lượt kiểm trước khi gộp không bị ảnh hưởng. — `_acceptance/hai-ca-app-chap-chon/rang/pham-vi.sh`
- Ngoài-8 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Phép kiểm hứa rằng các ca đã ký không bị nới, nhưng nếu ai đó nới một phần điều kiện nằm ngoài chỗ được so thì nó vẫn báo đạt. Hiện tại chưa phần nào bị đổi. — `_acceptance/hai-ca-app-chap-chon/rang/than-ca.mjs`
