# Review findings — soat-dong-bo-cloud-xanh-lai (vòng 3)

## Trong hợp đồng

- **Hình dạng 4 (âm tính, đối chứng dương không phủ kiểu ghi cần bắt): phép «không ghi DB dùng chung» của E6 mù với bảng tạo rồi xoá, đúng kiểu ghi của so-nhom.itest.mjs** — `_acceptance/soat-dong-bo-cloud-xanh-lai/probes/khong-ghi-nguon.sh:19` · medium · AC: AC-6
  dem() ở dòng 19 cộng n_tup_ins + n_tup_upd + n_tup_del từ pg_stat_user_tables. View này chỉ có bảng đang tồn tại, nên bảng bị DROP thì số ghi của nó biến mất khỏi tổng.  Lệnh được đo là so-nhom.itest.mjs. Nó ghi vào lược đồ riêng sn_<pid>_<ca>: dungKhuonTruoc tạo lược đồ, bonNhomSau047 chèn dòng vào source_groups của lược đồ ấy. Trong after(), xoaLuocDo (vong-doi-fixture.mjs dòng 63–65) chạy DROP SCHEMA … CASCADE. Nếu test rơi về DB dùng chung (chính tình huống phép đo này phải bắt, xem chú thích dòng 4–5), toàn bộ số ghi ấy mất trước lần đếm sau. Tổng trước bằng tổng sau và probe in «PASS không ghi».  Đối chứng ở dòng 32–34 không lộ lỗ này: nó tạo bảng, đếm, chèn, đếm lại, rồi mới DROP. Nó chỉ chứng rằng ghi vào bảng còn sống thì đếm được. Đối chứng cần tạo lược đồ, chèn, DROP rồi mới đếm; hoặc dùng bộ đếm mức DB (pg_stat_database.tup_inserted/updated/deleted).

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E2 không khai pipeline/sync-cloud.mjs ở paths, dù phép đo chạy chính đường đẩy ấy; ba phép cùng họ đều khai**
  Người dùng thấy gì: Khi đường đẩy dữ liệu lên cloud thay đổi, kết quả kiểm cũ của một phép đo vẫn được coi là còn giá trị, nên người duyệt có thể tin vào bằng chứng chưa chạy lại.
  Căn cứ: Không mất hay lộ dữ liệu trực tiếp, ba phép đo cùng nhóm vẫn được báo cũ đúng lúc, và bổ sung sau này rẻ.
  file: `_acceptance/soat-dong-bo-cloud-xanh-lai/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): AC-2 hứa «mười một ca kia vẫn dựng và đo được», chiều đỏ --rang dung chỉ chạy một ca là stage**
  Người dùng thấy gì: Lời hứa rằng các phép kiểm còn lại vẫn chạy được khi cơ sở dữ liệu có thêm đối tượng mới chỉ được thử trên một phép kiểm đơn giản nhất. Nếu lời hứa sai, người vận hành chỉ biết khi nhiều phép kiểm cùng đỏ sau một thay đổi.
  Căn cứ: Hỏng thì lộ ra bằng kết quả đỏ chứ không im lặng cho qua, không đụng dữ liệu người dùng, và mở rộng phép thử sau này được.
  file: `pipeline/scripts/check-cloud-sync-gop.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert «có mặt» trong khi lời hứa là QUAN HỆ): số phép ghim chỉ được kiểm > 0, không so với bằng chứng của hồ sơ đã ký**
  Người dùng thấy gì: Nếu sau này ai đó hạ số phép kiểm tối thiểu của một ca, không có gì báo đỏ, nên một ca mất phần lớn phép kiểm vẫn hiện là đạt.
  Căn cứ: Số hiện tại chưa bị hạ theo như finding nêu, việc hạ phải qua một thay đổi có người xem, và thêm phép so sau này không tốn nhiều.
  file: `pipeline/scripts/check-cloud-sync-gop.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (lời hứa là con số, không có phép so): E6 «14 ca, 0 bỏ qua», E7 «17 ca, 0 bỏ qua», E5 «0 ca bỏ qua», E8 «dưới 60 giây» đều chạy node --test trần**
  Người dùng thấy gì: Một phép kiểm có thể vẫn báo đạt dù có ca bị bỏ qua, bị xoá hoặc chạy quá thời gian đã hứa, nên người duyệt không thấy các con số đó được xác nhận.
  Căn cứ: Không ảnh hưởng dữ liệu người dùng, lệnh gộp đã bắt được một phần ca bị bỏ qua, và siết các con số này sau được.
  file: `_acceptance/soat-dong-bo-cloud-xanh-lai/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture VIẾT TAY đúng khuôn bên đọc): bộ đọc TAP của lệnh gộp chỉ được thử bằng chuỗi TAP tự gõ**
  Người dùng thấy gì: Nếu công cụ chạy kiểm đổi cách ghi kết quả sau một lần nâng phiên bản, lệnh gộp có thể tính một ca bị bỏ qua là đạt mà phép thử của nó không phát hiện.
  Căn cứ: Chỉ xảy ra khi đổi phiên bản công cụ, không đụng dữ liệu người dùng, và bổ sung phép thử bằng đầu ra thật khá rẻ.
  file: `pipeline/scripts/check-cloud-sync-gop.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/6 lỗi rơi vào file không bộ đo nào phủ (_acceptance/soat-dong-bo-cloud-xanh-lai/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.

