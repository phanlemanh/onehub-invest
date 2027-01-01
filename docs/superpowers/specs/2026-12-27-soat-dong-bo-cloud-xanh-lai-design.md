# HT107 bộ soát đồng bộ cloud xanh lại — thiết kế

Ngày 27/12. Đầu vào: ghi chú số đo của HT85 (27/12), bản chạy thử trên M5 ở main 56a1c7958.

## 1. Vì sao đỏ mà không ai thấy

Không ca nào trong 23 ca nằm trong `npm test` hay `feature_loop.suite_keys`. Chúng chỉ chạy khi hồ sơ của chúng được chấm hay ghim lại. Từ đầu tháng 12, các hàng khác đổi lược đồ (bảng thành view, trigger
mới), đổi câu tráo, thêm bảng gửi cloud; thước không ai chạy nên lệch dần.

## 2. Kết luận từng ca

Luật: kết luận chỉ từ lần chạy, không từ đọc mã. «Thước cũ» khi bản sửa thước chạy xanh trên mã không đổi VÀ ca gốc đỏ trên cùng commit; «lỗi thật» khi thước chạy tới phép đo mà phép đo không đạt.

Đo 27/12 trên M5, commit 423e15d11, bản chép DB máy thu; mỗi ca chạy bản gốc và bản sửa thử trên cùng cây.

| Nhóm | Gốc của cái đỏ | Bản gốc | Bản sửa thử | Kết luận |
|---|---|---|---|---|
| stage, pii-cot, keep, pii, sellers-view, so-ghep | trigger chưa khai · sáu bảng thành view · khoá ngoại ra ngoài · bốn quan hệ đọc thêm · sáu bảng Người mặc định tắt · bản chép vượt trần chuỗi | đỏ ở bước dựng | xanh, 11 · 8 · 4 · 8 · 10 · 5 phép | thước cũ (6 ca) |
| SG-AC-6 | gọi ca so-ghep | đỏ | xanh qua so-ghep | thước cũ |
| allow | bảng toà dựng từ view thiếu khoá chính, trong khi tệp lệnh cloud có khai | đỏ ở bước dựng | xanh, 21 phép | thước cũ |
| fidelity | hai luật ký sau ca này: che tên nguồn, và giữ một số dòng ở lại máy thu. Chia lý do 38/38 bảng, 0 chỗ không rõ: 1.448 dòng bí danh S03 và 39 dòng số đo ở lại máy thu; mọi ô lệch là ô che tên | đỏ ở bước dựng | xanh, 5 phép | thước cũ |
| atomic | lần đọc cuối bắt đầu trước lúc tráo xong mà ca chỉ chờ 0,3 giây | đỏ ở bước dựng | xanh, 7 phép | thước cũ |
| fail | tiến trình bị ngắt trước khi gửi dòng nào vì lượt nay đọc lâu hơn | đỏ ở bước dựng | xanh, 5 phép | thước cũ |
| overlap | hai lượt đẩy trong một tiến trình vượt trần bộ nhớ 4 GB của Node (sập ở 4.092 MB); cần 8,2 GB | đỏ ở bước dựng | xanh, 5 phép, 741 giây | thước cũ |
| anon | cùng gốc với nhóm stage; bản sửa chạy dài hơn trần 45 phút đặt lúc đầu | đỏ ở bước dựng | xanh, 28 phép, 3.846 giây | thước cũ |
| soát ảnh riêng tư | cây chép thiếu một tệp nạp mới | đỏ, lỗi thiếu mô-đun | xanh | thước cũ |
| DA13-E14 | phép rút danh sách không hiểu phần trải mảng | 4/5 | 5/5 | thước cũ |
| ht47 E12 | catalog ghim 22 bảng, nay nhiều hơn; cloud thử còn mang 9 trigger chỉ có ở máy thu | đỏ | xanh | thước cũ |
| SN-AC-1, 2, 10 | câu SQL của bộ thu đổi · 21 tệp mới nhắc bảng · soát tên bỏ qua cờ khớp nguyên cụm | 11/14 | 14/14, phép «đúng bằng» 39 tệp (tệp thứ 39 từ BT11, thêm 29/12) | thước cũ |
| bốn ca che tên | DB lượt nay đã áp 112 · cờ thật của sổ nguồn mất khi bỏ cột · ca khôi phục giả định cờ S16 tắt · thư mục nhà giả làm mất cấu hình docker | 13/17 | 17/17 | thước cũ |

Tổng: 23 trên 23 ca là thước cũ, đo xong 18:23 ngày 27/12 trên main trước HT85, bằng DB thử; không ca nào lộ lỗi thật ở đường đẩy. Sau khi lấy main có HT85 phải đo lại; ca nào là lỗi thật thì dừng, báo giám sát và hỏi lại.

Ba gốc chỉ lộ khi chạy, đọc mã không thấy: bản chép dữ liệu đi qua một chuỗi nên vượt trần 512 MB của Node; ca so-ghep giữ mọi gói gửi trong bộ nhớ nên hết 4 GB; ca bị ngắt cứng để lại container tạm.

## 3. Bảng «trước và sau» của phép đo đã ký (phạm vi Hỏi-1)

Năm dòng có nới: phép so từng bảng của fidelity, danh sách trigger được bỏ, danh sách bảng so main, catalog đường tráo, tên nguồn của sổ nhóm. Các dòng khác không nới. Bản máy đọc của bảng này là `probes/bang-truoc-sau.json`, mỗi dòng gồm tệp, tên ca, khẳng định trước, khẳng định sau, có nới hay không; phép phạm vi đếm chỗ đổi trong diff và so với nó.

| Hồ sơ · ca | Trước | Sau | Có nới không |
|---|---|---|---|
| check-cloud-sync-sellers-view, đối chứng trigger | nạp cả danh sách bảng, chờ gãy ở trigger lịch sử | nạp riêng bảng tin, chờ gãy đúng câu cũ | không; cùng câu lỗi |
| check-cloud-sync-sellers-view AC-1 | đòi đúng tập ba trigger 059 bị bỏ | đòi đúng một danh sách trigger viết trước, trong đó đủ ba trigger 059, khớp tập trigger của DB nguồn | CÓ NỚI: danh sách từ 3 lên 18; tiêu chí đã ký viết «chỉ trigger lịch sử 059». 15 tên thêm là rào của máy thu (chỉ thêm dòng, kiểm gộp, cấp lớp), không tệp lệnh cloud nào tạo chúng. Trigger ngoài danh sách thì ca này đỏ và gọi tên |
| cloud-sync-atomic AC-1 (và các hồ sơ mượn ca) | đối chứng tách câu tráo theo dấu chấm phẩy | mở khối tráo ra từng câu; không mở được thì dừng | siết |
| cloud-sync-atomic AC-1 tới 7, 11; leak-gate-kiem-anon; soat-tang-a; so-ghep-s06 | DB mô phỏng chép bảng, dừng khi gặp trigger lạ | view thành bảng, thêm bốn quan hệ sync có đọc, bật sáu bảng Người, in số dòng đã đẩy của sáu bảng | không; phủ thêm sáu bảng, bảng 0 dòng là đỏ. Trigger lạ trước đây làm mọi ca dừng, nay chỉ ca sellers-view đỏ và gọi tên |
| cùng các hồ sơ trên | khoá ngoại trỏ ra bảng không dựng làm bước dựng gãy | bỏ khoá ấy, in tên; hai khoá đã biết viết trước, khoá ngoài danh sách thì sellers-view đỏ | không; cloud cũng không có bảng đích |
| cloud-sync-atomic AC-3 (fidelity), và AC-7 (overlap) dùng cùng phép so | mọi bảng cùng số dòng và cùng băm với máy thu | số dòng chênh đúng bằng số dòng luật đã ký giữ lại, đếm bằng câu riêng; ô khác nhau phải là ô mang tên nguồn ở máy thu và không còn ở cloud; mọi ô khác giống hệt | CÓ NỚI: tiêu chí đã ký viết «cùng số dòng và cùng md5»; hai luật che và giữ lại đều ký sau nó |
| cloud-sync-atomic AC-3, đối chứng số bị cắt | bảng khác băm là đủ đỏ | ô bị cắt số phải được gọi tên | siết: bảng ấy đang khác băm sẵn nên đối chứng cũ không chứng được gì |
| cloud-sync-atomic AC-1, luồng đọc | chờ 0,3 giây sau lượt đẩy | chờ tới khi có một lần đọc bắt đầu sau lượt đẩy, có trần | không |
| cloud-sync-atomic AC-1, luồng đọc và hai bản cấy | câu đếm của luồng đọc không có hạn; hai bản cấy (bộ nạp kiểu cũ, tráo từng câu) để thống kê tuỳ lúc tiến trình dọn bảng tự động chạy | câu đếm quá 300 giây thì ca đỏ, gọi tên lý do; hai bản cấy cập nhật thống kê ba bảng trong cùng lời gọi với câu chèn | siết ở hạn 300 giây; bản cấy vẫn phải bị bắt vì để lộ bảng rỗng hay lẫn cũ mới, điều kiện đỏ giữ nguyên. Thêm sau Cổng Phạm vi, 28/12 |
| cloud-sync-atomic AC-7 (overlap), hoàn cảnh hai lượt | hai lượt chồng nhau cùng đọc một DB máy thu; lượt đọc sớm chỉ bị làm chậm 150 ms mỗi mẻ | lượt đọc sớm chạy từ bản sao của DB máy thu (máy thứ hai), lượt đọc muộn chạy từ DB máy thu; lượt đọc sớm đợi ngay trước câu tráo tới khi lượt kia xong. Năm khẳng định và điều kiện của đối chứng đỏ giữ nguyên | không; từ PL22 hai lượt trên cùng một máy thu xếp hàng bằng khoá nên không còn chồng nhau; PL22-AC-6 đo lượt thường gặp lượt đẩy riêng và chờ quá hạn, chưa ca nào đo hai lượt thường xếp hàng. Thêm sau Cổng Phạm vi, 29/12 |
| cloud-sync-atomic AC-2, vế ngắt cứng | chờ một khoảng cố định rồi ngắt | chờ tới khi thấy dòng đã gửi rồi mới ngắt; không thấy thì ca đỏ | không |
| cloud-sync-atomic AC-11, soat-tang-a (allow) | bảng dựng từ view không có khoá chính | khoá chính lấy theo tệp lệnh cloud đã khai | không |
| các hồ sơ dùng 12 ca | dữ liệu chép qua một chuỗi trong bộ nhớ | dữ liệu chảy thẳng từ DB nguồn sang DB thử; lược đồ vẫn qua bộ lọc | không; cùng dữ liệu, cùng thứ tự |
| so-ghep-s06-nhan-danh-ba AC-6 | giữ mọi gói gửi rồi tìm chữ | tìm chữ trên từng gói lúc gửi, giữ hai cờ | không; vẫn soát đủ mọi gói |
| cloud-sync-atomic AC-8, stg-zalo-media-files AC-3 | danh sách ba tệp viết tay | tự lần theo lệnh nạp | không |
| trang-du-an-invest AC-10 | nhánh chỉ được thêm đúng một bảng | bảng thêm phải khai tệp lệnh tạo bảng; phép rút mù thì đỏ | CÓ NỚI: số bảng thêm không còn giới hạn ở một; ca cũ là luật của một PR đã gộp |
| sync-cloud-swap-vuot-tran AC-11 | so mọi bảng với catalog ghim | 24 bảng trong catalog so như cũ; bảng thêm sau: chạy tệp lệnh đã khai trên cụm dùng một lần rồi hỏi quyền đọc của vai công khai trên từng bảng; DB cloud thử bỏ trigger mà catalog cloud không có, và in danh sách | CÓ NỚI cho 16 bảng thêm sau: chứng tệp lệnh, không chứng cloud thật đã chạy tệp ấy; 24 bảng cũ không nới |
| so-nhom-mot-noi AC-1 | rút câu đọc theo chữ cũ | rút theo câu bộ thu đang dùng | không |
| so-nhom-mot-noi AC-2 | đúng bằng 18 tệp | đúng bằng 39 tệp; 21 tệp mới đã soát, không tệp sản xuất nào ghi vào bảng | không |
| so-nhom-mot-noi AC-10 | mọi từ của tên nguồn đều cấm | theo cờ khớp nguyên cụm, như đường đẩy cloud | CÓ NỚI: một từ lẻ của tên có cờ không còn bị cấm; theo luật che-ten-nguon đã ký sau nó |
| so-nhom-mot-noi, mọi ca | chạy thẳng DB dùng chung | lệnh của hàng này chạy trên DB của riêng lượt; khoá chung đổi ở đợt nâng kit | siết |
| che-ten-nguon AC-1, 3, 4 | giả định DB ở trước 112 | tự bỏ cột rồi đo, xong trả lại cờ thật | không |
| che-ten-nguon AC-7 | giả định cờ S16 đang tắt; thư mục nhà giả | tự tắt cờ S16 rồi mới sao lưu; giữ cấu hình docker thật | không |

## 4. Hai hướng, và vì sao chọn vá

- **Vá bộ soát hiện có (chọn).** Rút trigger, view, khoá ngoại từ catalog nên lần đổi lược đồ sau không làm nó gãy. Giữ nguyên tên ca và phép đo đã ký.
- **Chuyển sang bộ dựng DB của HT85.** Ít mã chung hơn về sau, nhưng phải viết lại thước của năm hồ sơ đã ký và chờ HT85 vào main.

Cả hai hướng đều chờ HT85 vào main; cái loại hướng hai là khối lượng viết lại, không phải thời gian chờ.

## 5. Chặn lệch lần sau

Test nhanh `pipeline/scripts/check-cloud-sync-khop.test.mjs` nằm trong `npm test`, chạy trên cụm dùng một lần dựng từ migration, không cần dữ liệu. Năm phép, mỗi phép một bản phá: cây tệp nạp · khối tráo mở được ·
mọi quan hệ sync đọc đều nằm ở danh sách dựng hay danh sách «vắng có chủ ý» (quan hệ mà mã đã tự kiểm trước khi đọc: `ops_audit`, `v_toa_l4`, view và sổ tin đọc từ ảnh, bảng stg S16) · bảng gửi cloud có khai lệnh tạo · trigger trên bảng dựng có trong danh sách viết trước.

SN-AC-2 không vào test nhanh: 20 tệp mới trong hai tháng, mỗi PR sẽ phải sửa một danh sách chung. Nó đỏ ở lệnh gộp, giá là danh sách lại lệch dần.

## 5b. Mỗi ca bắt lỗi bằng gì

| Ca | Đối chứng đỏ |
|---|---|
| stage | có sẵn: bỏ lệnh thu quyền thì vai công khai đọc được |
| atomic | có sẵn: bộ nạp kiểu cũ, và tráo từng câu rời |
| fail | THÊM: bản sao tráo từng câu rời bị gãy giữa chừng thì dữ liệu cloud đổi, ca đỏ |
| fidelity | có sẵn: ngày lùi một ngày, số bị cắt |
| keep | có sẵn: xoá lan kiểu cũ |
| pii | có sẵn: ba cột bỏ khỏi danh sách loại |
| overlap | THÊM: bản sao bỏ phép từ chối lượt cũ hơn thì dữ liệu cũ đè dữ liệu mới, ca đỏ |
| allow | có sẵn: tắt che, sổ nguồn rỗng, mã người bán thô |
| anon | có sẵn: năm loại quan hệ mở, chốt trước khi gửi bị bỏ, cấp quyền giữa lượt |
| pii-cot | có sẵn: cột ngoài danh sách, bên ghi, bảng tầng A có dòng |
| sellers-view | có sẵn: đảo hai cột ngày, bản dump cũ; THÊM: trigger ngoài danh sách |
| so-ghep, SG-AC-6 | có sẵn: bỏ cột khỏi danh sách cho phép; THÊM: cấy chữ cấm ở gói đầu, giữa, cuối |
| soát ảnh riêng tư | có sẵn: M1, M2; THÊM: bỏ một tệp khỏi cây chép |
| DA13-E14 | THÊM: bảng không khai lệnh, danh sách rút thiếu |
| ht47 E12 | có sẵn: vai có quyền vượt; THÊM: thu quyền nhầm bảng, cấp lại sau khi thu, tệp không tạo bảng |
| SN-AC-1, 2, 10 | THÊM: câu đọc cũ, tệp giả nhắc bảng, cụm tên giả và một từ lẻ |
| bốn ca che tên | có sẵn trong AC-1, AC-3; THÊM: lược đồ còn cột, dòng khôi phục lệch |

Một gói gửi là một câu chèn trọn vẹn nhiều dòng, một dòng không bao giờ nằm vắt qua hai gói, nên tìm chữ theo từng gói không sót.

## 6. Thứ tự

Viết mã sau khi HT85 vào main. Trước khi viết: chạy lại bảng §2 trên main mới, vì HT85 đổi đường đẩy. Số nào lệch bảng §3 (38 tệp, 16 bảng, danh sách trigger) thì ghi một dòng sổ và nêu ở thẻ Cổng Bằng chứng; lệch về cách đo thì hỏi lại trước khi viết.

## 7. Vùng bộ soát này không phủ

DB mô phỏng không có view tin đọc từ ảnh, nên 12 ca không đi qua phép giữ tin ảnh ở lại máy thu, kể cả với sáu bảng Người. Phần ấy có test riêng ở hồ sơ chan-tin-anh-len-cloud và danh-ba-nguoi-len-cloud.

## 8. Lệnh

Không thêm khoá vào `_acceptance/config.yaml` (giám sát phán 27/12: tệp ấy đổi thì mọi PR gộp sau phải ghim lại). Mọi lệnh viết thẳng ở `cmd` của evals.yaml.

Mười hai ca chạy lần lượt mất trên hai giờ (đo 27/12: ca ngắn nhất 15 giây, ca dài nhất hơn 19 phút, hai ca chưa chạy hết). Lệnh gộp vì vậy chạy ba ca một lúc, mỗi ca một container riêng, chỉ khi RAM trống đủ; dự tính dưới một giờ, chưa đo. Giám sát cho chạy tối đa ba ca một khe (27/12) với bốn điều kiện: mỗi ca có container, DB và thư mục tạm riêng; tải một phút của M5 dưới 9 lúc mở mỗi ca, quá thì chờ; một ca đỏ không làm mất kết quả ca khác; chạy đối chiếu một lần với lượt tuần tự và ra cùng kết quả từng phép. E1 và E9 dùng chung một lệnh nên chỉ chạy một lần mỗi lượt chấm.
