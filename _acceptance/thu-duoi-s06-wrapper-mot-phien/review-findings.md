# Review findings: thu-duoi-s06-wrapper-mot-phien (round 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Cách lùi của hồ sơ áp nạp bù chỉ trả lại stg_chotot_ads và airbnb_snapshots, bỏ sót tầng canonical mà lượt ngày kế tiếp sẽ ghi**
  Người dùng thấy gì: Nếu phải lùi việc nạp bù sau khi lượt chạy ngày kế tiếp đã đi qua, các tin vừa nạp bù có thể đã sang kho tin chính và việc lùi sẽ không trả hết về như cũ. Chỉ lùi sạch được nếu làm trước lượt ngày kế tiếp.
  Căn cứ: Ảnh hưởng chỉ khi phải lùi và lùi muộn, dữ liệu không mất mà chỉ còn dư vài tin bù, và ghi một dòng giới hạn thời gian vào hồ sơ là rẻ.
  file: `_acceptance/thu-duoi-s06-wrapper-mot-phien/ap-nap-bu.md`
  severity: medium
  Đề xuất: known-limits

- **Lệnh kiểm sau ghim mẫu T16 trong khi phạm vi áp không ghim**
  Người dùng thấy gì: Khi kiểm sau lúc áp nạp bù, số đếm có thể thấp hơn số thật vì bỏ sót các bản thu ghi sau 17 giờ UTC. Người kiểm có thể thấy lệch giả và dừng lại không cần thiết.
  Căn cứ: Hậu quả nhẹ: chỉ làm số kiểm lệch và gây báo động giả, không mất hay làm hỏng dữ liệu, và người vận hành đối chiếu lại được.
  file: `_acceptance/thu-duoi-s06-wrapper-mot-phien/ap-nap-bu.md`
  severity: medium
  Đề xuất: known-limits

- **Bước chép dòng stg (điều kiện để lùi được) nằm ở mục Cách lùi, không có trong luồng Lệnh áp**
  Người dùng thấy gì: Nếu người chạy làm đúng theo thứ tự các mục mà bỏ bước chép bản dự phòng ở mục lùi, thì khi lùi sẽ mất các dòng dữ liệu cũ một cách im lặng và không khôi phục được.
  Căn cứ: Có thể mất dữ liệu cũ khi lùi nếu bỏ bước, nhưng chỉ khi người chạy làm sai thứ tự và có sao lưu dump riêng; sửa bằng một dòng nhắc trong hồ sơ là rẻ.
  file: `_acceptance/thu-duoi-s06-wrapper-mot-phien/ap-nap-bu.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (và 1): lời hứa «lỗi tra sổ và lỗi nạp đều dừng vòng» chỉ được đo bằng cách đếm chuỗi trong văn bản hồ sơ**
  Người dùng thấy gì: Phép kiểm hồ sơ nạp bù chỉ xác nhận trong văn bản có đủ các câu chặn lỗi, chưa chứng minh vòng nạp thật dừng khi gặp lỗi. Một lỗi viết sai chỗ có thể lọt qua phép kiểm.
  Căn cứ: Rủi ro thấp vì hồ sơ này chạy một lần, có người đọc và ký trước khi áp, còn hành vi dừng khi lỗi của bộ chạy chính đã được đo riêng.
  file: `_acceptance/thu-duoi-s06-wrapper-mot-phien/probes/ap.mjs`
  severity: medium
  Đề xuất: known-limits

- **Lệnh áp nạp bù coi lỗi import và lỗi tra sổ nạp là 'bỏ qua (đã có trong sổ nạp)' (r1 · tệp đã đổi)**
  Người dùng thấy gì: Khi áp nạp bù các snapshot đã thu, nếu một lần nạp bị lỗi thì màn hình vẫn in là 'đã có trong sổ nạp', nên người áp có thể tưởng đã xong trong khi dữ liệu chưa vào.
  Căn cứ: Lỗi bị che nhưng người áp vẫn đối chiếu được bằng lệnh kiểm sau, không mất dữ liệu và chạy lại được; sửa rẻ nhưng chỉ ảnh hưởng một lượt áp.
  file: `_acceptance/thu-duoi-s06-wrapper-mot-phien/ap-nap-bu.md`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): «khoá chỉ ở gốc tạm» không bao giờ đỏ được (r1 · tệp đã đổi)**
  Người dùng thấy gì: Một phép kiểm về chỗ đặt khoá của lượt thu không thể báo đỏ, nên nếu khoá bị ghi nhầm chỗ thì bộ kiểm vẫn xanh.
  Căn cứ: Chỉ làm yếu bằng chứng kiểm thử chứ không làm hỏng chức năng cho người dùng; tự phát hiện được qua các phép đo khác và sửa sau không đắt.
  file: `pipeline/scripts/thu-duoi-nhuong-luot.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): bộ thu stub trong ca e2e ZC27 tự đọc đối số theo kiểu của nó (r1)**
  Người dùng thấy gì: Nếu bộ thu thật đổi cách hiểu cờ chạy một phiên, phép kiểm toàn vòng vẫn xanh nhưng lượt thu thật có thể lại chạy quá lâu.
  Căn cứ: Rủi ro chỉ xuất hiện khi ai đó đổi bộ thu, và lỗi sẽ lộ ngay qua báo đỏ lượt treo; chấp nhận được tới khi có việc đổi bộ thu.
  file: `pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): E1b soát hợp đồng cờ bằng regex trên mã nguồn, không chạy bộ đọc đối số (r1)**
  Người dùng thấy gì: Phép kiểm xác nhận bộ thu hiểu đúng cờ chạy một phiên chỉ so chữ trong mã, nên có thể báo đỏ oan khi viết lại mã hoặc xanh nhầm khi mã đổi hành vi.
  Căn cứ: Không ảnh hưởng người dùng trực tiếp, chỉ làm bằng chứng kém chắc; hiện hai cờ vẫn đúng và có thể nâng cấp phép đo sau.
  file: `_acceptance/thu-duoi-s06-wrapper-mot-phien/probes/hop-dong-co.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
