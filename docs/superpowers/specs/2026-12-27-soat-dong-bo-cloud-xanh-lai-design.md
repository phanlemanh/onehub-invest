# HT107 bộ soát đồng bộ cloud xanh lại — thiết kế

Ngày 27/12. Đầu vào: ghi chú số đo của HT85 (27/12), bản chạy thử trên M5 ở main 56a1c7958.

## 1. Vì sao đỏ mà không ai thấy

Không ca nào trong 23 ca nằm trong `npm test` hay `feature_loop.suite_keys`. Chúng chỉ chạy khi hồ sơ của chúng được chấm hay ghim lại. Từ đầu tháng 12, các hàng khác đổi lược đồ (bảng thành view, trigger
mới), đổi câu tráo, thêm bảng gửi cloud; thước không ai chạy nên lệch dần.

## 2. Kết luận từng ca

Luật: kết luận chỉ từ lần chạy, không từ đọc mã. «Thước cũ» khi bản sửa thước chạy xanh trên mã không đổi VÀ ca gốc đỏ trên cùng commit; «lỗi thật» khi thước chạy tới phép đo mà phép đo không đạt.

| Nhóm | Gốc của cái đỏ | Đã chạy | Kết luận |
|---|---|---|---|
| 12 ca bộ soát đồng bộ | trigger chưa khai · sáu bảng thành view · khoá ngoại ra ngoài · bốn quan hệ đọc thêm · sáu bảng Người mặc định tắt · đối chứng tráo mất răng | dừng ở bước dựng | CHỜ ĐO |
| SG-AC-6 | gọi ca so-ghep của bộ trên | — | CHỜ ĐO |
| soát ảnh riêng tư | thiếu một tệp nạp mới | xanh 27/12 10:10 | thước cũ |
| DA13-E14 | phép rút danh sách không hiểu phần trải mảng | hai ca thuần xanh | CHỜ ĐO phần DB |
| ht47 E12 | catalog ghim 22 bảng, nay 38 | soát tĩnh: 16 bảng thêm sau đều có khai | CHỜ ĐO |
| SN-AC-1, 2, 10 | câu SQL của bộ thu đổi · 20 tệp mới nhắc bảng · soát tên bỏ qua cờ khớp nguyên cụm | xanh 14/14 27/12 10:10 | thước cũ; SN-AC-2 chạy lại với phép «đúng bằng» |
| bốn ca che tên | DB lượt nay đã áp 112 · thư mục nhà giả làm mất cấu hình docker | 16/17 | CHỜ ĐO, còn một ca đỏ |

## 3. Bảng «trước và sau» của phép đo đã ký (phạm vi Hỏi-1)

| Hồ sơ · ca | Trước | Sau | Có nới không |
|---|---|---|---|
| check-cloud-sync-sellers-view AC-1 | đòi đúng tập ba trigger 059 bị bỏ | đòi đúng tập trigger của DB nguồn bị bỏ, trong đó đủ ba trigger 059 | không; tập đối chiếu lấy từ catalog |
| cloud-sync-atomic AC-1 (và các hồ sơ mượn ca) | đối chứng tách câu tráo theo dấu chấm phẩy | mở khối tráo ra từng câu; không mở được thì dừng | siết |
| cloud-sync-atomic AC-1 tới 7, 11; leak-gate-kiem-anon; soat-tang-a; so-ghep-s06 | DB mô phỏng chép bảng, dừng khi gặp trigger lạ | view thành bảng, thêm bốn quan hệ sync có đọc, bật sáu bảng Người | không; phủ thêm sáu bảng |
| cloud-sync-atomic AC-8, stg-zalo-media-files AC-3 | danh sách ba tệp viết tay | tự lần theo lệnh nạp | không |
| trang-du-an-invest AC-10 | nhánh chỉ được thêm đúng một bảng | bảng thêm phải khai tệp lệnh tạo bảng; phép rút mù thì đỏ | đổi: ca cũ là luật của một PR đã gộp |
| sync-cloud-swap-vuot-tran AC-11 | so 22 bảng với catalog ghim | 22 bảng ấy so như cũ; bảng thêm sau phải có lệnh tạo và lệnh thu quyền đọc công khai | không nới 22 bảng; 16 bảng thêm sau so bằng tệp lệnh, không bằng catalog cloud |
| so-nhom-mot-noi AC-1 | rút câu đọc theo chữ cũ | rút theo câu bộ thu đang dùng | không |
| so-nhom-mot-noi AC-2 | đúng bằng 18 tệp | đúng bằng 38 tệp; 20 tệp mới đã soát, không tệp sản xuất nào ghi vào bảng | không |
| so-nhom-mot-noi AC-10 | mọi từ của tên nguồn đều cấm | theo cờ khớp nguyên cụm, như đường đẩy cloud | theo luật che-ten-nguon đã ký sau nó |
| so-nhom-mot-noi, mọi ca | chạy thẳng DB dùng chung | lệnh của hàng này chạy trên DB của riêng lượt; khoá chung đổi ở đợt nâng kit | siết |
| che-ten-nguon AC-1, 3 | giả định DB ở trước 112 | tự bỏ cột rồi đo | không |
| che-ten-nguon AC-7 | thư mục nhà giả | thư mục nhà giả, giữ cấu hình docker thật | không |

## 4. Hai hướng, và vì sao chọn vá

- **Vá bộ soát hiện có (chọn).** Rút trigger, view, khoá ngoại từ catalog nên lần đổi lược đồ sau không làm nó gãy. Giữ nguyên tên ca và phép đo đã ký.
- **Chuyển sang bộ dựng DB của HT85.** Ít mã chung hơn về sau, nhưng phải viết lại thước của năm hồ sơ đã ký và chờ HT85 vào main.

## 5. Chặn lệch lần sau

Test nhanh `pipeline/scripts/check-cloud-sync-khop.test.mjs` nằm trong `npm test`, chạy trên cụm dùng một lần dựng từ migration, không cần dữ liệu. Bốn phép, mỗi phép một bản phá: cây tệp nạp · khối tráo mở được ·
mọi quan hệ sync đọc đều nằm ở danh sách dựng hay danh sách «vắng có chủ ý» (quan hệ mà mã đã tự kiểm trước khi đọc: `ops_audit`, `v_toa_l4`, view và sổ tin đọc từ ảnh, bảng stg S16) · bảng gửi cloud có khai lệnh tạo.

SN-AC-2 không vào test nhanh: 20 tệp mới trong hai tháng, mỗi PR sẽ phải sửa một danh sách chung. Nó đỏ ở lệnh gộp, giá là danh sách lại lệch dần.

## 6. Thứ tự

Viết mã sau khi HT85 vào main. Trước khi viết: chạy lại bảng §2 trên main mới, vì HT85 đổi đường đẩy.

## 7. Vùng bộ soát này không phủ

DB mô phỏng không có view tin đọc từ ảnh, nên 12 ca không đi qua phép giữ tin ảnh ở lại máy thu, kể cả với sáu bảng Người. Phần ấy có test riêng ở hồ sơ chan-tin-anh-len-cloud và danh-ba-nguoi-len-cloud.

## 8. Lệnh

Không thêm khoá vào `_acceptance/config.yaml` (giám sát phán 27/12: tệp ấy đổi thì mọi PR gộp sau phải ghim lại). Mọi lệnh viết thẳng ở `cmd` của evals.yaml.
