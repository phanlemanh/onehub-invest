## Trong hợp đồng

- **Đầu dò E4 của HT46 (ht46_pham_vi) đỏ trên nhánh ZC27 xếp chồng: luật phạm vi của hai hồ sơ mâu thuẫn nhau**
  file: `_acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/pham-vi.mjs:44`
  severity: medium
  AC: AC-9
  source: conventions
  detail: Đầu dò E4 của HT46 bắt buộc scripts/thu-duoi-s06.sh phải giống hệt origin/main, và nó chỉ cho phép các tệp của slug HT46. Nhánh ZC27 đã merge HT46 vào (1a2392d8b, 57fee76a4) và sửa đúng wrapper đó. HT46 chưa vào origin/main (origin/main đang ở d982fd923). Kết quả là chạy `node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/pham-vi.mjs` ở HEAD in ra `SUA WRAPPER: scripts/thu-duoi-s06.sh khác origin/main` cùng `NGOAI PHAM VI scripts/thu-duoi-s06.test.mjs` và nhiều tệp ZC27 khác, rồi kết thúc `PHAM-VI DO (17)`. Dù HT46 có gộp trước, E4 vẫn đỏ mãi sau khi ZC27 vào: hợp đồng HT46 «wrapper không đổi» bị ZC27 vô hiệu, mà không hồ sơ nào ghi lại việc này. Đầu dò ZC27 (thu-duoi-s06-wrapper-mot-phien/probes/pham-vi.mjs) đã nới danh sách để nhận tệp HT46, nhưng đầu dò HT46 không nới theo chiều ngược lại. Vì vậy executor ht46_pham_vi trong _acceptance/config.yaml không còn tái lập được trên nhánh sẽ gộp. Cần ghi rõ thứ tự gộp và giới hạn hiệu lực của E4 HT46 (ví dụ chỉ đúng tại sha của HT46), hoặc cho E4 HT46 so với merge-base của chính nhánh HT46.

- **Probe E1 của HT46 đòi đúng 2 ca pass, nhưng ZC27 thêm ca thứ 3 vào cùng tệp e2e nên ht46_e2e đỏ trên nhánh này**
  file: `_acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs:32`
  severity: high
  AC: AC-9
  source: bugs
  detail: Probe chỉ in 'ban cay: 2 pass' khi `cay.status === 0 && p === 2 && f === 0 && s === 0`. Commit ZC27 thêm ca `test("ZC27 một vòng thật sự tới bước chọn-nạp…")` vào pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs. Tệp này giờ có 3 lời gọi `test(` nên p = 3, và nhánh else in 'BAN CAY DO', thoát 1. HT46 chưa có trên origin/main, nhánh này xếp chồng cả hai hàng. evals.yaml của HT46 khai paths gồm chính tệp e2e và scripts/thu-duoi-s06.sh, nên eval E1 (ht46_e2e) bị kích lại và đỏ dù mã không hỏng. Cách sửa: đổi điều kiện thành `p >= 2`, hoặc đếm theo tên ca.

- **Probe phạm vi của HT46 đòi wrapper bằng origin/main và không cho tệp ZC27, nên ht46_pham_vi đỏ chắc chắn trên nhánh xếp chồng**
  file: `_acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/pham-vi.mjs:40`
  severity: high
  AC: AC-9
  source: bugs
  detail: pham-vi.mjs của HT46 báo 'SUA WRAPPER' khi scripts/thu-duoi-s06.sh khác origin/main. Danh sách CHO_PHEP của nó không có scripts/thu-duoi-s06.sh, scripts/thu-duoi-s06.test.mjs, _acceptance/thu-duoi-s06-wrapper-mot-phien/** hay docs/superpowers/*thu-duoi-s06-wrapper-mot-phien*. Trên nhánh này (HT46 chưa vào main, ZC27 sửa wrapper và test) probe in nhiều dòng 'NGOAI PHAM VI' cộng 'SUA WRAPPER', thoát 1. paths của eval E4 trong evals.yaml HT46 có scripts/thu-duoi-s06.sh nên eval bị kích lại. Bằng chứng HT46 sẽ đỏ, hoặc phải bỏ qua bằng tay. Probe pham-vi của ZC27 đã nới để gồm tệp HT46, nhưng chiều ngược lại chưa được sửa.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lệnh áp nạp bù coi lỗi import và lỗi tra sổ nạp là 'bỏ qua (đã có trong sổ nạp)'**
  Người dùng thấy gì: Khi áp nạp bù các snapshot đã thu, nếu một lần nạp bị lỗi thì màn hình vẫn in là 'đã có trong sổ nạp', nên người áp có thể tưởng đã xong trong khi dữ liệu chưa vào.
  Căn cứ: Lỗi bị che nhưng người áp vẫn đối chiếu được bằng lệnh kiểm sau, không mất dữ liệu và chạy lại được; sửa rẻ nhưng chỉ ảnh hưởng một lượt áp.
  file: `_acceptance/thu-duoi-s06-wrapper-mot-phien/ap-nap-bu.md`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): «khoá chỉ ở gốc tạm» không bao giờ đỏ được**
  Người dùng thấy gì: Một phép kiểm về chỗ đặt khoá của lượt thu không thể báo đỏ, nên nếu khoá bị ghi nhầm chỗ thì bộ kiểm vẫn xanh.
  Căn cứ: Chỉ làm yếu bằng chứng kiểm thử chứ không làm hỏng chức năng cho người dùng; tự phát hiện được qua các phép đo khác và sửa sau không đắt.
  file: `pipeline/scripts/thu-duoi-nhuong-luot.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): bộ thu stub trong ca e2e ZC27 tự đọc đối số theo kiểu của nó**
  Người dùng thấy gì: Nếu bộ thu thật đổi cách hiểu cờ chạy một phiên, phép kiểm toàn vòng vẫn xanh nhưng lượt thu thật có thể lại chạy quá lâu.
  Căn cứ: Rủi ro chỉ xuất hiện khi ai đó đổi bộ thu, và lỗi sẽ lộ ngay qua báo đỏ lượt treo; chấp nhận được tới khi có việc đổi bộ thu.
  file: `pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): E1b soát hợp đồng cờ bằng regex trên mã nguồn, không chạy bộ đọc đối số**
  Người dùng thấy gì: Phép kiểm xác nhận bộ thu hiểu đúng cờ chạy một phiên chỉ so chữ trong mã, nên có thể báo đỏ oan khi viết lại mã hoặc xanh nhầm khi mã đổi hành vi.
  Căn cứ: Không ảnh hưởng người dùng trực tiếp, chỉ làm bằng chứng kém chắc; hiện hai cờ vẫn đúng và có thể nâng cấp phép đo sau.
  file: `_acceptance/thu-duoi-s06-wrapper-mot-phien/probes/hop-dong-co.mjs`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/7 lỗi rơi vào file không bộ đo nào phủ (_acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/pham-vi.mjs, _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
