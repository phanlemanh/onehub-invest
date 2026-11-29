# Bản phạm vi — nap-bu-2911

Nạp bù lộ trình 29/11: các mã giám sát đã cấp từ 24/11 tới nay (và một số mã cũ hơn đã có hàng trong bảng việc của đợt
dot0-cam-mau) mà chưa có hàng hay mục chờ điều kiện trong `docs/plan/lo-trinh.json`. Ba nguồn đối chiếu: thư mục
`_acceptance/*/` trên main, sổ trạng thái của giám sát, PR đã gộp từ #540. Câu của mã chưa có hợp đồng chép từ câu cấp mã
trong sổ. Hai mã mới HT48, HT49 do giám sát cấp 29/11. Mã đã cấp rồi bị cắt (HT18, HT25) hay đóng không làm (HT22) vào
`da_bac`, không vào bản này.

<!-- <<<PHAM-VI-MA -->
```
dot: nap-bu-2911
dang: lan-va
nguon: onehub-invest-tri-thuc:wiki/dot/nap-bu-2911.md#345efb4ae09810268a2df633421d873fed2ea589

- `CG20` — Script đo ba vai của Căn giá tốt bỏ qua dòng sổ nguồn không có tên, không gãy giữa chừng và không báo «lộ tên nguồn» giả trên mọi trang
- `CG21` — Công cụ đo ba vai của Căn giá tốt soát tên nguồn bằng bộ soát chung của hệ thống, không bằng bộ soát riêng lỏng hơn
- `DA53` — Gộp nút phân khu do luật S16 đúc vào nút sẵn có bằng bằng chứng mã căn S16, qua thẻ nối có băm của DA46, đảo được
- `DA54` — Mã tỉnh cũ của danh bạ đổi sang mã tỉnh mới theo bảng sáp nhập trước khi dựng vật thể
- `DA55` — Nối dự án S08 vào danh bạ qua một thẻ luật theo nguồn (nối nút có sẵn, đúc nút ứng viên, từ chối có lý do), đảo được, màn Ops đếm được
- `DA56` — Người vận hành thấy quỹ căn có giá của S09 trên Danh bạ Ops; quỹ căn và căn cao tầng S09 vào stg không mang tầng A
- `DA57` — Bí danh tên toà S09 nghỉ khi toà S16 cùng tên lệch số tầng, thay vì nối nhầm toà
- `DA58` — Thửa đất và căn thẩm định giá S17 vào stg máy thu theo DATA-CONTRACT, không mang tầng A
- `DA59` — Danh bạ dựng hai khu theo thứ bậc cụm toà, toà con nằm dưới cụm thay vì ngang hàng
- `DA60` — Người duyệt thấy thẻ nối dự án từng cặp trên /ops/review và nối hay bác từng cặp
- `DA61` — Đường nối dự án nguồn vào danh bạ nằm ở một bảng project_links cho mọi nguồn
- `DA62` — Dự án chưa có nút trong danh bạ thành nút ứng viên đúc từ nhiều nguồn, không đúc mỗi nguồn một nút
- `DA64` — Probe đối chiếu màn Danh bạ (/ops/registry) đếm phân khu theo cùng luật nghỉ với màn, nên xanh lại trên main và làm mốc trước/sau cho hàng sửa ô danh mục
- `DA65` — Lượt áp thẻ luật S08 sau không đúc nút thứ hai cho một nhóm đã đúc — dự án mới cùng khoá nhóm nối nút cũ, nhóm đã có hai nút đi thẻ từng cặp
- `DA66` — Thẻ luật S09 chỉ tự nối dự án khi băm mẫu của thẻ khớp, không thẻ nào còn hiệu lực bật tự nối ngoài phạm vi luật
- `DA67` — Người vận hành mở trang một dự án của Danh bạ Ops nhanh hơn (một câu S16 thay hai), có nhãn tiếng Việt, trạng thái và danh sách vừa 375 px
- `DA68` — Người vận hành mở danh sách dự án của Danh bạ dưới nửa giây nhờ số tin theo dự án tính sẵn
- `DA69` — Thuộc tính căn và giá chủ đầu tư S16 tính sẵn thay vì dựng view mỗi lượt xem
- `DA70` — Người vận hành mở trang dự án và tải căn theo từng toà, không tải trọn dự án một lần
- `DA71` — Căn thiếu tầng trong danh bạ nhận tầng từ mã căn S16 khi mã căn mang tầng
- `DA72` — Đêm giữ tươi danh bạ vật thể không gãy vì khu thiếu tỉnh (DA72, hàng sửa lỗi sau áp DA42)
- `DA73` — Ca dữ liệu thật của danh bạ vật thể xanh lại sau DA42, và ba mục ngoài hợp đồng của DA72 (DA73)
- `HT1` — Test của app ghi tệp tạm ra ngoài cây mã, không để rác trong worktree
- `HT13` — Lượt 00:00 nạp S03 có trần tổng 6 giờ và một mốc dừng sạch cho bước đọc gộp suy từ trần tổng thực, chừa chỗ cho enrich — phần A (phía trên mốc làn) của lưới chia trần
- `HT14` — App chạy trên Next.js 16.4.2, build và bộ test không đổi kết quả
- `HT15` — Thẻ Ops đếm đúng bản ghi và nguồn, không đếm đôi
- `HT16` — Sao lưu ra SSD ngoài có cảnh báo khi trễ hay hỏng và có công cụ kiểm kho
- `HT17` — Test không đọc khoá và HOME thật của máy thu
- `HT19` — data-api đóng ba đường trả dữ liệu trái luật (HT19) — deals thôi trả nội dung bài S03, coverage và listings/:id thôi đọc bảng S02
- `HT2` — Ca đối chứng ZL-AC-3 của bộ test job Zalo đúng ở mọi thế cây — main sau gộp, nhánh đổi phần nạp, nhánh đổi phần khác của tệp bọc — nên bộ scripts xanh trên main và mọi PR không còn đỏ job scripts
- `HT20` — data-api — bốn đường /v1/markets (danh sách, chi tiết, submarkets, insights) thôi đọc và thôi trả số S02; rào test đỏ khi route nào của data-api tham chiếu bảng S02
- `HT21` — Người gắn nhãn mở lát hai-khu-truc trên /ops/labels và chỉ thấy hai ô Toà, Trục, kèm nháp của trợ lý
- `HT23` — Route công khai /api/v1/markets thôi trả và thôi xếp theo số S02; bộ soát sổ bề mặt chặn route public đọc bảng S02
- `HT24` — Bộ test app chạy một lần mỗi lượt chấm, worktree chấm có node_modules và typegen sẵn
- `HT26` — Đường lên cloud che tên nguồn ở mọi cột của mọi bảng đẩy lên và soát mọi bảng trước khi gửi — một ô bẩn không còn làm đứng cloud
- `HT27` — Lượt đồng bộ cloud hỏng quá N lần mỗi giờ thì check-freshness đỏ và chủ kho được báo
- `HT28` — Test /api/v1/markets chứng khoá phụ «bằng nhau thì theo tên» bằng đối chứng chạy trên DB và soát văn bản SQL của route
- `HT29` — Bản chép DB cho máy phát triển có thêm ranh giới OSM (stg_osm_boundaries)
- `HT3` — Hai ca test app (DO3-AC-7, SD-AC-6) đúng trên dữ liệu máy — không còn đỏ vì dữ liệu thật đổi, vẫn đỏ đúng khi điều chúng canh bị phá
- `HT30` — Dòng «ca dữ liệu thật» của lượt chấm nêu cả lần đỏ mới nhất trên main khi nó mới hơn lần xanh cuối, và nói rõ khi không đọc được sổ
- `HT31` — Ca DO1-AC-9 của do-hang-ngay.test.mjs xanh lại sau khi sổ nguồn có dòng S09 (122, NK1)
- `HT32` — Bản chép nguyên DB máy thu sang M5 qua đường đẩy một chiều, M5 không giữ tầng A ngoài bản chép
- `HT33` — Suite pipeline_that chạy trên máy phát triển bỏ qua có tên, có đếm các ca chỉ máy thu chạy được; trên máy thu vẫn chạy đủ
- `HT34` — Cụm DB thử có trần theo cỡ máy, ngân sách ghim lại 80 phút, lượt chấm M5 có trần thời gian mỗi job
- `HT35` — Test tự dựng bảng rồi ghi không rơi về DB chung — rào hai tệp, thiếu URL thì bỏ qua có lời
- `HT36` — Mọi tệp test tự dựng bảng còn lại không ghi DB chung, có rào trung tâm và luật lint chặn tệp mới
- `HT37` — Suite pipeline_that chạy được trên M5 với trần thời gian riêng, không vấp trần 30 phút chung
- `HT38` — Ca NK-AC-1 so cột tầng A với lược đồ thật, không với bảng cứng trong test
- `HT39` — Cổng soát sau tráo bảng của sync-cloud thử lại có trần khi truy vấn lỗi và ghi gate_ok; swap chưa gate_ok thì lượt kế đỏ
- `HT40` — audit-all thôi soát cổng :8009 của Kev đã gỡ
- `HT41` — Bộ giải gói của kho chọn đúng bản kit đã cài, không tự chọn kit 3.1.1
- `HT42` — Mọi chuỗi kết nối giả trong kho không có phần tài khoản, theo điểm 11 của CHUNG.md
- `HT43` — Probe so bản cũ dùng mốc cố định thay merge-base động
- `HT45` — Bộ đo audit-p1-resilience chạy trên main, đo được nhánh mồ côi từ 30 phút
- `HT46` — Test thu đuôi S06 cách ly khỏi tiến trình thật của máy thu nhưng vẫn đo nhánh nhường lượt
- `HT47` — Lượt đồng bộ cloud không hỏng vì bước tráo bảng vượt trần 100 giây của cổng quản trị
- `HT48` — SLO độ tươi của S02 là 8 ngày, đêm đầu thu S02 hỏng thì có cảnh báo ngay
- `HT49` — Sổ nguồn khai nhịp thu S02 là 24 giờ thay vì 840 giờ
- `HT5` — Lượt nền KDM-AC-3 chạy với bộ phân xử resolve_offer_fields đang có trong DB — napPhatBieu áp lại phần chèn 068 và 099 sau khi nạp lại 045
- `KEV1` — Hook nhận tin S03 thôi gọi cổng chấm Kev; watchdog thôi canh :8009; gỡ plist cổng chấm khỏi kho (KEV1, phần làn thu của KV1)
- `MH1` — Chuyển mọi agent làn Claude từ Qwen trên MTPLX sang Haiku 5.5 cloud (Anthropic thẳng, lùi sang Gateway), đổi model bằng cấu hình
- `NB12` — Thẻ «Bổ sung tin» mang đối chiếu chưa xét không bị đóng cùng đợt nhóm 2 theo luật
- `NB13` — Phép đo độc lập của lượt ghi tạm kiểm theo giá trị, không theo danh sách nhãn DAU_DAP_AN_LUAT
- `NB8` — Lời gọi chấm bóng «Bổ sung tin» có trần token ra theo số ô của thẻ, lời gọi chạm trần được ghi lỗi «bi-cat» tách khỏi «json-hong», để lượt thử 30 thẻ đủ hai kết quả mà không đọc lại phần đã trả tiền
- `NB9` — Máy đóng theo luật xác định các thẻ «Bổ sung tin» mà mọi đề xuất chờ trùng giá trị tin đang có, ghi lý do từng thẻ, có chạy thử, chạy thật trong một giao dịch và lệnh lùi — tin không đổi
- `ON25` — Người vận hành thấy «Khớp toà» của S03 đọc bảng gắn toà và «Luồng 7 ngày» tách tin rao mới với tin có bài hôm đó
- `ON26` — Người vận hành thấy «Gắn căn» của S03 đọc offer_unit và số mốc Khớp trục, Gắn căn
- `ON27` — Người vận hành thấy cờ «chờ khớp» của S03 chỉ trên tin chưa khớp toà
- `PB11` — Probe E9 của PB2 so ô «bản cũ» với mốc cố định trước PB2, không với merge-base
- `PB2` — data-api theo RESO DD 2.1 (PB2) — một tài nguyên listing có kind đọc hai bảng, tên trường RESO camelCase, loại hình đúng PropertyType/PropertySubType, extension khai ở mappings.yaml, lược đồ mẫu và seed chạy trên DB rỗng
- `PB20` — /v1/listings kiểm tham số ở biên: giá trị sai trả 400 có lời, tham số rỗng không âm thầm thành 0
- `PB21` — Test soát tên nguồn của data-api lấy danh sách bảng, view mong đợi từ mốc độc lập, không từ chính schema.sql đang kiểm
- `PB22` — Trang tin rao và tin so sánh đếm «người bán nhiều tên» chỉ cho người bán của các dòng trả về thay vì gom nhóm trọn sale_offers ở mỗi lượt xem — sự cố trang tin 43 s trên bản chạy thật (PB22)
- `PB3` — data-api đóng khi thiếu khoá (PB3) — môi trường không khai rõ là dev/test mà danh sách khoá API rỗng thì từ chối mọi lời gọi dữ liệu và bản Node không khởi động
- `PB4` — Ảnh tin đi qua API từ kho riêng, không trỏ thẳng đường CDN của nguồn
- `PB5` — Lược đồ mẫu của data-api bản công khai không còn tên nguồn thật ngoài tên bảng/cột đã biết — chú thích, dữ liệu mẫu source_registry và tên tệp dưới data-api/db dùng mã S0x
- `PB6` — Khách API tra toà và căn theo mã OneHub hoặc dự án + toà + mã căn, nhận khung định danh và thuộc tính căn theo RESO DD 2.1
- `PB7` — data-api chỉ trả tin hiển thị được (PB7) — /v1/listings ở mọi nhánh, bộ lọc, căn giá tốt và chi tiết không trả tin của nguồn S02, S08; danh sách nguồn ẩn một nguồn chung với cổng Invest
- `PB8` — Lược đồ mẫu của data-api (db/schema.sql + seed.sql) đủ bảng cho tài nguyên Property (danh bạ nhà), và một probe gọi mọi đường khai trong /openapi.json trên DB mẫu để route nào trả 500 thì đỏ (PB8)
- `PB9` — Ca «PB2-AC-11 price-stats» so /v1/price-stats với route asset-stats cũ ở một commit CỐ ĐỊNH trước PB2 (75f32bd55) thay vì merge-base với origin/main, để ca không đỏ sẵn trên main sau khi PB2 đã gộp (PB9)
- `PL38` — Tin S06 đuôi tới Invest trong nhịp của lịch thu đuôi, không chờ lượt đêm
- `PL39` — Transform S06 không ghi ô chữ địa chỉ mang tên nguồn thật, nên bộ soát tầng A của sync-cloud không còn dừng cả lượt đồng bộ vì một ô
- `PL40` — Nạp lại raw S03 giữ ảnh đã tải bù, không mất ảnh của bài cũ
- `PL41` — Trần 50 của transform S06 đếm cái lượt thật sự đổi, nên giá trị mang tên nguồn còn nằm trong dữ liệu thu của các đêm trước không làm job dừng mọi đêm
- `PL42` — Bài tìm căn viết tắt («tìm 1pn…», «tìm studio…», «ac có gửi em») được luật xác định nhận là Yêu cầu, không còn thành tin rao thuê S03; dọn tin đã lọt bằng lượt transform
- `PL43` — Tin S03 bị luật bỏ oan được thu lại thành tin rao
- `PL44` — Giá thuê S03 đọc sai đơn vị bị lọc, không vào hạng giá tốt
- `PL45` — Mọi đường đọc luật S03 lấy luật mặc định qua cùng một hàm
- `PL46` — Bài bán viết chữ in đậm Unicode không bị đọc nhầm thành tin thuê
- `YC9` — Yêu cầu S03 mang phát biểu tiêu chí (loại, ngân sách, khu) theo bảng phát biểu
- `ZC14` — Bộ thu S01 không vòng mãi khi trang danh sách rỗng
- `ZC15` — Collector S03 nhận ảnh trên host R2 của người đăng và host đích chuyển hướng của CDN ảnh S03; ảnh JPEG XL được giữ nguyên byte (ZC15, phần host của ZC9)
- `ZC16` — Collector S03 tải lại ảnh bị CDN trả 400 vì đoạn /jpg/ trong đường dẫn — thử một lần URL bỏ /jpg/; khuôn meta.mediaFiles giữ nguyên (ZC16)
- `ZC17` — Đưa bộ thu đuôi S06 của làn thu vào main (chỉ mã thu và test, chưa lịch, chưa nạp)
- `ZC18` — Đưa lớp lịch thu đuôi S06 của làn thu vào main (wrapper một vòng, chọn-nạp snapshot, khuôn plist) — chưa cài lịch
- `ZC19` — Test bộ thu S08 cô lập token — không đọc tệp token thật ở HOME, xanh trên máy không có tệp, không để lại thư mục tạm (ZC19)
- `ZC20` — Tải bù ảnh S03 bài cũ sau ZC15 + ZC16 và giữ ảnh đã bù khi nạp lại raw — snapshot bù phase cuối, raw bất biến (ZC20)
- `ZC21` — Bộ thu S17 mở rộng thu thửa đất và căn thẩm định theo DATA-CONTRACT
- `ZC22` — S02 lấy token đi cửa API: đọc phiên từ profile riêng của bộ thu trên đĩa, đổi token bằng hai lời xác thực của ứng dụng, KHÔNG mở trình duyệt khi thu; bị chặn thì dừng cả lượt; lệnh login mở đúng profile cho Mạnh tự đăng nhập (ZC22)
- `ZC23` — S02 — trang kế của danh sách căn trên bản đồ gửi offset trong thân, không gắn hậu tố vào đường dẫn; vòng phân trang có trần (ZC23)
- `ZC24` — Bộ thu đuôi S06 đọc địa chỉ nguồn từ cấu hình trên máy thu, không có tên miền nguồn trong mã
- `ZC25` — Nạp lại raw S03 chịu được ngắt giữa chừng, chạy lại tiếp đúng chỗ dừng
- `ZC26` — Bản thu đuôi S06 hỏng không còn chặn hàng đợi nạp của vùng — wrapper bỏ qua có ghi dấu, không xoá, không sửa raw
- `ZC27` — Wrapper thu đuôi S06 chạy một phiên mỗi lúc, lượt sau không chồng lượt trước
```
<!-- PHAM-VI-MA>>> -->
