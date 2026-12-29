---
schema_version: 1
feature: Chín phép đo đã ký đang đỏ sẵn ở main chạy lại được và vẫn bắt đúng lỗi mà chúng canh
slug: chin-phep-do-cu-do-san
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-28
design_doc: docs/superpowers/specs/2026-12-28-chin-phep-do-cu-do-san-design.md
---

# Acceptance Contract: chin-phep-do-cu-do-san

## Context

Chín phép đo của sáu hồ sơ đã ký đang đỏ khi chạy trên `main`. Đọc mã từng phép: bảy phép lạc hậu (điều kiện chúng so đã đổi sau khi ký), hai phép vừa lạc hậu vừa mất dữ liệu mẫu, **không phép nào đỏ vì
sản phẩm sai**. Chừng nào chúng còn đỏ, sáu hồ sơ ấy không ghim lại được, và một lỗi thật về sau sẽ lẫn vào chỗ đỏ sẵn.

Hàng nền: miễn con số trên màn. Hàng này chỉ sửa phép đo và ghi chú của sáu hồ sơ, không sửa mã sản phẩm. Mỗi phép được sửa có tên và lý do ở bảng dưới; duyệt phạm vi là duyệt sửa đúng chín phép ấy và hai phép kèm (dòng 10, 11) mà danh sách ngày 24/12 chưa ghi. Không sửa hai phép này thì chấm lại hồ sơ của chúng vẫn đỏ. Dòng 12 thêm ngày 29/12 theo lời Mạnh (`d-20261229T072953Z-15`): phép ấy chỉ chạy được trên Mac mini nên tới lúc chạy thử mới lộ.

Sáu phép phạm vi (1, 2, 3, 5, 7, 10) sau khi sửa **xác nhận lại phạm vi lúc hàng ấy gộp, không canh hàng về sau**. Đó đúng là lời đã ký («nhánh so với main»). Phần còn đọc mã hôm nay: phép 1 soát script tuần, phép 3 cài thử lịch và chạy test cách ly, phép 2 và 7 soát lại theo danh sách tên nguồn mới nhất; phép 5 và 10 thì không còn phần nào.

| # | Hồ sơ · phép đo | Vì sao đỏ | Sửa gì | Vẫn đỏ khi |
|---|---|---|---|---|
| 1 | `s01-luat-tuan-ghim-danh-sach` · E11 | So nhánh với main; gộp rồi thì không còn gì để so | So đúng khoảng commit của hàng lúc gộp (`ef37bcc6a`) | Khoảng ấy có tệp ngoài ranh giới, hay script tuần đổi số đợt, giờ ngủ |
| 2 | `s06-dung-som` · E6 | Như trên: 0 tệp để soát nên tự báo hỏng | Khoảng `be9fc94cd` | Phần thêm có tên nguồn thật |
| 3 | `s06-thu-duoi-lich-va-chon-snapshot` · E9 | Đòi máy thu chưa cài lịch thu đuôi, mà lịch đã cài ngày 29/11 theo lời anh ở chính hồ sơ ấy | Khoảng `c644f2a50`; câu «chưa cài lịch» đổi thành «bước cài thử của phép này không chạm lịch thật» | Bước cài thử hay test cách ly làm lịch thật đổi, plist còn chỗ trống, test gọi mạng |
| 4 | `s06-thu-duoi-lich-va-chon-snapshot` · chọn-nạp (E5, E1c, E3c, E4c, E6c, E11, E12 chung một lệnh) | Thư mục dữ liệu mẫu đã bị dọn; và script thu nay gọi thêm bước chuyển đổi, bước này dừng trên DB trống | Tự dựng dữ liệu mẫu bằng chính hàm ghi của bộ thu; bước chuyển đổi thay bằng bản giả có đếm lời gọi | Bản thu đã nạp bị nạp lại, bản mới không được nạp, hay bỏ lời gọi bước chuyển đổi |
| 5 | `s06-thu-duoi-snapshot-hong-khong-chan` · E8 | Như phép 3 | Khoảng `aaab1819e`; bỏ câu về lịch, vì phép này không có bước nào chạm lịch | Khoảng ấy có tệp ngoài ranh giới, hay có bộ nạp |
| 6 | `s06-thu-duoi-snapshot-hong-khong-chan` · bỏ-qua-hỏng (E1–E7 chung một lệnh) | Như phép 4 | Như phép 4 | Trả script thu về bản trước ZC26 |
| 7 | `sao-luu-ma-hoa-b2` · E11 | Đo nhánh đang đứng chứ không đo hàng sao lưu: nhánh nào chạm `collector/` hay plist cũng làm nó đỏ | Chạy công cụ của đúng commit gộp trên khoảng `8b4405212` | Khoảng ấy có tệp cấm, hay tên nguồn thật |
| 8 | `thu-duoi-nhuong-luot-khong-dung-may-that` · E6 | Bảng soát thiếu 14 tệp vào kho sau khi ký | Thêm 14 dòng, mỗi dòng một kết luận đọc từ mã | Bảng thiếu một dòng, hay kho có tệp mới gọi `pgrep` |
| 9 | `thu-duoi-nhuong-luot-khong-dung-may-that` · E1 | Đối chứng chạy bản test cũ với script thu của hôm nay | Đối chứng dùng test cũ và script cũ của cùng một commit | Test hôm nay đọc tiến trình thật của máy |
| 10 (kèm) | `thu-duoi-nhuong-luot-khong-dung-may-that` · E4 | Xanh trên main vì không có gì để so; đỏ ở mọi nhánh khác | Khoảng `6da78b9f6` | Khoảng ấy có tệp ngoài ranh giới, hay script thu bị đổi |
| 11 (kèm) | `s01-luat-tuan-ghim-danh-sach` · E10 | Lấy «mã cũ» ở main, mà main nay đã là mã mới, nên không còn ca nào đỏ | Phần mã cũ đứng ở đúng commit gộp `ef37bcc6a`; phần mã mới vẫn chạy trên cây hôm nay | Bộ test không phân biệt được mã cũ với mã mới, hay mã hôm nay làm hỏng một trong 14 ca |
| 12 (thêm 29/12) | `s01-luat-tuan-ghim-danh-sach` · E3 | Vế «không ghim» lấy bản danh sách mới nhất của thư mục thật; sau 20/12 đã có chín bản mới hơn | Bộ thu chỉ thấy các bản có tới lúc ấy, qua một thư mục liên kết tạm; số mong đợi giữ nguyên | Bộ thu bỏ qua bản được ghim, hay không lấy bản mới nhất khi không ghim |

## Criteria

- AC-1: Given main đã có hàng này, When chạy lại sáu phép phạm vi (phép 1, 2, 3, 5, 7, 10), Then cả sáu thoát 0 và mỗi phép in danh sách tệp nó đã soát; chạy từ một nhánh khác có chạm `collector/` hay plist thì kết quả không đổi.
- AC-2: Given bản chép tạm của kho với một commit gài lỗi trong khoảng được so, When chạy từng phép trong sáu phép ấy, Then phép đỏ và gọi đúng tên tệp hay lỗi đã gài; khoảng rỗng thì đỏ, không xanh.
- AC-3: Given máy đang có lịch thu đuôi hay chưa có, When chạy phép 3 và phép 5, Then kết quả như nhau ở cả hai máy; When bước cài thử của phép 3 chạm vào lịch thật (cài, gỡ hay sửa), Then phép 3 đỏ; không đọc được danh sách lịch thì đỏ, không coi là chưa cài.
- AC-4: Given máy không có thư mục dữ liệu mẫu cũ và không đặt biến nào, When chạy phép 4 và phép 6 trên DB dùng một lần, Then cả hai thoát 0, giữ đủ mọi dòng kiểm đã ký, và bước chuyển đổi được gọi đúng một lần sau bước nạp ở mỗi vòng có nạp.
- AC-5: Given phép 4 và phép 6 đã sửa, When cho script thu chọn bản theo bảng tin thay vì sổ nạp, trả nó về bản trước ZC26, hay bỏ lời gọi bước chuyển đổi, Then phép đỏ ở đúng dòng kiểm canh lỗi ấy.
- AC-6: Given bảng soát tiến trình của phép 8, When lập lại danh sách tệp từ mã, Then mỗi tệp có đúng một dòng kèm kết luận, phép thoát 0; bớt một dòng hay thêm một tệp gọi `pgrep` thì đỏ và nêu tên tệp.
- AC-7: Given một lượt nạp ngày giả đang chạy trên máy, When chạy phép 9 trên DB dùng một lần, Then bản test hôm nay xanh, bản test cũ đỏ ở câu «snapshot C mới thật phải được nạp», và bản cũ với `pgrep` giả thì xanh; bỏ phần cách ly khỏi bản test hôm nay thì phép đỏ. When chạy phép 11, Then mã cũ đỏ đúng 10 ca và xanh đúng 4 ca, mã hôm nay xanh 14/14; đưa mã mới vào chỗ mã cũ thì phép đỏ.
- AC-8: Given thay đổi của hàng này, When liệt tệp đổi, Then chỉ có phép đo, `evals.yaml`, bảng soát và mục Notes của sáu hồ sơ, vật của hồ sơ này, tài liệu và tệp máy sinh; lời tiêu chí và chữ ký của sáu hồ sơ không đổi; mục Notes ghi rõ tiêu chí nào nay đo theo nghĩa mới, kèm mã quyết định.
- AC-9: Given các phép đã sửa, When chấm lại cả sáu hồ sơ ở đầu nhánh, Then mọi phép đo máy của sáu hồ sơ xanh và lưới trước khi gộp không báo bằng chứng cũ ở hồ sơ nào.
- AC-10: Given thư mục bản thu có thêm bản danh sách ghi sau ngày 20/12, When chạy phép 12, Then kết quả y như lúc chưa có bản ấy và bốn dòng kiểm đều đạt, còn bản phép trước khi sửa thì đỏ ở vế «không ghim»; When bộ thu bỏ qua bản được ghim, hay lấy bản cũ nhất khi không ghim, Then phép 12 đỏ ở đúng dòng canh lỗi ấy.

## Coverage

- Trục phép đo: chín phép của hàng HT99 và hai phép kèm → AC-1 (1, 2, 3, 5, 7, 10), AC-4 (4, 6), AC-6 (8), AC-7 (9, 11), AC-10 (12) [thước CE: danh sách ở `vi_sao` của HT99 trong `docs/plan/lo-trinh.json`]
- Trục nguyên nhân: phép lạc hậu | dữ liệu mẫu cũ | sản phẩm sai thật (0 phép, theo đọc mã) [thước CE: bảng từng phép ở thiết kế §2]
- Trục chiều đo: xanh trên main | đỏ khi gài lại lỗi → AC-2, AC-3, AC-5, AC-6, AC-7
- Trục nơi chạy: main | nhánh của hàng khác | máy có lịch | máy không có lịch → AC-1, AC-3
- Trục phần còn lại của sáu hồ sơ: các phép không sửa vẫn xanh → AC-9

## Out of scope

- Sửa mã sản phẩm. Nếu lượt chạy thật cho thấy phép nào đỏ vì sản phẩm sai thì tách thành hàng riêng và báo, không sửa phép đo cho xanh.
- Nhóm thước chưa biết nhóm căn (GT19): hàng riêng.
- `s06-thu-duoi-do` E6, E9 cũng đọc thư mục dữ liệu mẫu đã mất: thuộc hồ sơ thứ bảy; để hàng sau.
- Các hồ sơ khác cũng so nhánh với main theo cùng kiểu: không quét ở đây.

## Notes

- Đính chính 28/12: hồ sơ ghi thư mục 231 bản thu thật «đã bị dọn». Đo trên M5: thư mục còn đủ 231 bản ở đó, chỉ Mac mini không còn. Bản gốc của phép 4 và 6 chạy
  trên M5 với bản thu thật vẫn đỏ, vì bước chuyển đổi dừng khi DB chưa cắt chuyển. Bản sửa xanh cả với dữ liệu tự dựng lẫn với 231 bản thu thật (đặt `S06_DUOI_DO`).
- Với dữ liệu tự dựng, bước chuyển đổi thật chọn 0 tin nên không dừng; bản giả cần cho lúc chạy trên bản thu thật và để đếm lời gọi.
- Ba tiêu chí đã ký giữ nguyên lời nhưng nay đo theo nghĩa mới: AC-9 của `s06-thu-duoi-lich-va-chon-snapshot` và AC-8 của `s06-thu-duoi-snapshot-hong-khong-chan` (vế «không có lịch» thôi đo, vì lịch đã cài theo lời anh); AC-5 của `s06-thu-duoi-lich-va-chon-snapshot` (vế «bản thật do bộ thu ghi»: tệp do hàm thật ghi, chữ trong tin là giả).
- Phép 8 lập danh sách từ mã của ngày chạy, nên hàng sau thêm tệp gọi `pgrep` mà quên thêm dòng thì phép lại đỏ. Đó là việc của nó; không có gì tự nhắc người thêm dòng.
- Ba phép 4, 6, 9 cần DB dùng một lần nên nguyên nhân mới kết luận từ đọc mã, chưa chạy lại. Lượt chạy đầu sau khi duyệt sẽ xác nhận trước khi sửa.
- Phép 7: lần đỏ ngày 24/12 không có bản ghi đầu ra. Thử trên bản chép tạm với DB giả: main sạch thì xanh, nhánh có chạm `collector/` và plist thì đỏ.
- Ngoài-1 (máy định tuyến 2026-12-29, đề xuất S4 known-limits): Sau này nếu ai đổi phần ghi bản thu, hai hồ sơ đã ký không tự được đánh dấu cần chấm lại. Phép đo của chúng có thể hỏng mà không ai biết cho tới lần chạy tay. — `_acceptance/s06-thu-duoi-lich-va-chon-snapshot/evals.yaml`
- Ngoài-2 (máy định tuyến 2026-12-29, đề xuất S4 known-limits): Đổi cách cài lịch hay script chạy tuần về sau có thể làm phép đo hỏng trong khi hồ sơ vẫn được coi là còn mới. — `_acceptance/chin-phep-do-cu-do-san/evals.yaml`
- Ngoài-3 (máy định tuyến 2026-12-29, đề xuất S4 known-limits): Nếu về sau bộ thu lỡ ghi thêm dữ liệu lúc chỉ được đọc, phép đo vẫn báo đạt và không ai được cảnh báo. — `_acceptance/s01-luat-tuan-ghim-danh-sach/probes/do-lai-2012.mjs`
- Ngoài-5 (máy định tuyến 2026-12-29, đề xuất S4 known-limits): Trường hợp danh sách tên nguồn thật bị rỗng chưa từng được thử đúng như khi chạy thật, nên có thể không được cảnh báo. — `_acceptance/chin-phep-do-cu-do-san/probes/lib/kho-tam.mjs`
- Ngoài-6 (máy định tuyến 2026-12-29, đề xuất S4 known-limits): Lời mô tả bằng chứng nói đã thử nhiều hơn thực tế: một số loại tệp cấm chưa từng được gài thử để xem phép đo có báo không. — `_acceptance/chin-phep-do-cu-do-san/probes/gai-loi-pham-vi.mjs`
- Ngoài-7 (máy định tuyến 2026-12-29, đề xuất S4 known-limits): Nếu về sau bước chuyển đổi bị dời lên chạy trước khi nạp xong, phép đo vẫn báo đạt và tin mới có thể chậm xuất hiện một lượt. — `_acceptance/chin-phep-do-cu-do-san/probes/lib/transform-gia.mjs`
- Ngoài-8 (máy định tuyến 2026-12-29, đề xuất S4 known-limits): Dòng xác nhận bộ thu không ghi gì thêm nay luôn báo đạt, kể cả khi bộ thu có ghi. — `_acceptance/s01-luat-tuan-ghim-danh-sach/probes/do-lai-2012.mjs`
- Ngoài-9 (máy định tuyến 2026-12-29, đề xuất S4 known-limits): Chưa có bằng chứng là phép đo sẽ báo khi bước cài thử bật hay tắt lịch thật mà không sửa tệp lịch. — `_acceptance/chin-phep-do-cu-do-san/probes/lich-khong-doi.mjs`
- Ngoài-10 (máy định tuyến 2026-12-29, đề xuất S4 known-limits): Một dòng trong bảng soát bỏ trống phần kết luận vẫn được tính là đã soát. — `_acceptance/chin-phep-do-cu-do-san/evals.yaml`
- Ngoài-12 (máy định tuyến 2026-12-29, đề xuất S4 known-limits): Chưa có bằng chứng là phép đo sẽ báo khi ai đó bỏ bớt một mục kiểm đã ký. — `_acceptance/chin-phep-do-cu-do-san/probes/lib/dong-kiem.mjs`
