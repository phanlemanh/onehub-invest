---
schema_version: 1
feature: "Một lệnh nói từng nguồn đang thu có đạt bốn chuẩn đầu ra không: đúng khuôn, tươi, đủ, trong nhịp và trần"
slug: chuan-dau-ra-cua-nguon
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, config]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-24-chuan-dau-ra-cua-nguon-design.md
lo_trinh_ma: BT21
approved_by: Mạnh
approved_at: 2026-12-24
---

# Acceptance Contract: chuan-dau-ra-cua-nguon

## Context

Hôm nay chỉ chuẩn «tươi» có lệnh kiểm đọc ngưỡng từ sổ nguồn. «Đúng khuôn» có bộ kiểm từng bản thu (BT3) nhưng chưa ai gọi theo nguồn.
«Đủ» và «nhịp, trần» chưa có mức nào được ghi ở đâu. Vòng này thêm một tệp mức chuẩn trong kho, điền bảng Mạnh duyệt ở Cổng Phạm vi
(design §3.3), và dựng một lệnh in bốn ô cho từng nguồn đang thu.

Source input: hàng BT21 của lộ trình (đợt `nen-ba-tang-1512`, mốc MSD1); lời giao của giám sát đợt `msd-nam-vong`, 24/12.

## Criteria

- AC-1: Given DB máy thu và kho bản thu thật, When chạy lệnh, Then mỗi nguồn mà sổ ghi đang thu có đúng một dòng với đủ bốn ô, mỗi ô mang
  một trong bốn kết luận: đạt, lệch, chưa khai chuẩn, không đo được; và ô nào không đạt thì có lý do kèm số đo và ngưỡng.
- AC-2: Given kho bản thu, When xét ô «đúng khuôn» của một nguồn, Then lệnh kiểm bản mới nhất của từng loại bản thu mà nguồn còn dùng cùng
  mọi bản trong 24 giờ, ở cả ba kho của S06; một bản hỏng là ô lệch, nêu tên trường và số bản; không kiểm được bản nào thì ô là «không đo được».
- AC-3: Given cùng DB và cùng giờ, When so ô «tươi» với `check-freshness`, Then hai bên kết luận như nhau ở mọi nguồn đang thu.
- AC-4: Given ngưỡng «đủ» trong tệp mức chuẩn thuộc một trong ba loại (so với tổng nguồn công bố, so với lượt cao nhất trong bốn lượt trước, số tối thiểu), When số đo của
  nguồn thấp hơn ngưỡng, Then ô «đủ» lệch và nêu số đo, ngưỡng, tên thước; bằng ngưỡng thì đạt.
- AC-5: Given nhịp và trần trong tệp mức chuẩn, When bản thu trên đĩa cho thấy nguồn thu nhiều ngày hơn, nhiều lượt hơn, nhiều bản hơn hay nhiều mục hơn mức đã
  duyệt trong bảy ngày, xét riêng từng kho, Then ô «nhịp và trần» lệch, nêu ngày và số; và Given S03, When bộ canh ghi số lần dừng khẩn trong bảy ngày quá mức đã duyệt hay
  bộ canh không còn chạy, Then ô ấy không đạt.
- AC-6: Given một nguồn đang thu chưa có ngưỡng, hoặc ngưỡng chưa ghi ai duyệt, When chạy lệnh, Then ô ghi «chưa khai chuẩn», không bao giờ
  «đạt»; lệnh thoát 1 khi có ô không đạt, thoát 0 khi mọi ô đạt, thoát 2 khi không đọc được sổ nguồn, tệp mức chuẩn hay kho bản thu;
  dòng cuối in riêng số nguồn được phán đủ bốn ô và số nguồn đạt cả bốn.
- AC-7: Given nguồn mà sổ ghi tạm dừng, nháp, đã xong hay ngừng hẳn, When chạy lệnh, Then nguồn hiện đúng trạng thái ấy, không ô nào bị
  phán và không làm lệnh đỏ; nếu nó vẫn có bản thu mới trong bảy ngày thì dòng ấy nói ra.
- AC-8: Given tên nguồn thật nằm trong tên thư mục, trong lỗi đọc tệp và trong ghi chú của sổ, When chạy lệnh ở cả hai dạng chữ và JSON,
  Then đầu ra chỉ mang mã S0x, không có tên thật nào.
- AC-9: Given tệp mức chuẩn của kho, When đổi một mức, Then kết luận của lệnh đổi theo mà không sửa mã; When một khối sai khuôn, hay tệp nêu một
  mã không có trong sổ nguồn, Then lệnh nêu đúng mã và tên trường, thoát 1; và mỗi mức trong tệp bằng đúng bảng Mạnh duyệt ở Cổng Phạm vi.
- AC-10: Given DB máy thu thật, When chạy lệnh, Then lệnh không ghi gì vào DB hay kho bản thu, không mở kết nối nào ra ngoài máy, và xong
  dưới 120 giây.

## Coverage

- Trục, đếm từ sổ nguồn và kho bản thu ngày 24/12 (design §3):
  - Trạng thái nguồn: đang thu (AC-1), tạm dừng, nháp, đã xong, ngừng hẳn (AC-7). Thước đủ: năm giá trị của ràng buộc trong migration 047.
  - Ô: đúng khuôn (AC-2), tươi (AC-3), đủ (AC-4), nhịp và trần (AC-5). Thước đủ: định nghĩa chuẩn đầu ra ở `docs/plan/muc-tieu-tu-dong-hoa-1512.md`.
  - Kết luận của ô: đạt, lệch, chưa khai chuẩn, không đo được (AC-1, AC-6).
- Tích 17 nguồn × 4 ô ở design §3; ô bỏ ghi «ngoài phạm vi, vì».

## Đường đo

- Số đổi: số nguồn đang thu có đủ bốn ô được phán theo chuẩn đã duyệt, từ 0 lên mọi nguồn đang thu. Lệnh:
  `node scripts/chuan-dau-ra/chuan-dau-ra.mjs`, dòng cuối. AC-1 và AC-6 bảo đảm.
- Nền 24/12: 0. Sau khi gộp: 7 trên 7, hoặc 7 trên 8 khi sổ còn ghi S16 đang thu.
- Số «đạt cả bốn chuẩn» in cạnh, dự kiến 6 vì S09 lệch khuôn. Thước mốc MSD1 đọc số này, không đọc số được phán.
- «Đủ bốn ô» là có số và có chuẩn, không phải bốn ô đều đạt: nguồn lệch thật thì lệnh phải đỏ.

## Out of scope

- Gắn lệnh vào lượt thu, lượt nạp hay một lịch chạy; ghi lịch sử từng ngày. Thước «7 ngày liền» của mốc MSD1 cần việc này.
- Sửa bảng khuôn của BT3 ở chỗ đang báo hỏng oan (hôm nay chỉ còn S09 quỹ căn): thuộc BT4.
- Đếm số lời gọi thật tới nguồn: bản thu không ghi số này; lệnh đo bằng số ngày, số lượt và số mục.
- Hiện bốn ô trên Ops, báo đẩy khi lệch.
- Chỉ số ảnh và tỉ lệ trường theo nguồn (mục chờ C2b), và độ trễ «đăng tới hiện» (đã có thước riêng).
- Thu lại nguồn đang tạm dừng, đổi lịch hay đổi nhịp thật của bộ thu.
- Đổi trạng thái S16 trong sổ: đi bằng nút «Tạm dừng» ở `/ops/collections`.

## Notes

- Vòng không có migration và không áp gì lên DB. Câu giao ghi «ngưỡng đọc từ sổ nguồn»; vòng đặt mức «đủ» và «nhịp, trần» ở tệp của kho, lý do ở
  design §5, Mạnh xác nhận ở Hỏi-2. Hạn tươi vẫn đọc từ sổ nguồn.
- Cột «vũ trụ» của sổ giữ trống, theo ROADMAP §3 mục 58: chỉ nhận số nguồn tự công bố.
- S09 sẽ hiện lệch khuôn cho tới khi BT4 sửa bảng khuôn. Lệnh đỏ ở đây là đúng thiết kế, không phải lỗi của vòng.
- Số trong bảng phủ đếm chỉ đọc lúc 03:02 ngày 24/12; không số nào mang tên nguồn, mã tin hay chữ bài.
- Ghi thêm lúc làm (sau Cổng Phạm vi, không đổi tiêu chí hay mức):
  - Hai số trong thẻ Cổng Phạm vi đã sửa ở design §3.1: S03 có 344,9 tin mới mỗi ngày là mọi tin (riêng tin bán 151,4), mức 200 giữ nguyên và đo mọi
    tin; S01 có 1.003 căn đếm từ bảng đã nạp (không phải 1.104 trên đĩa), hơn mức 1.000 đúng ba căn nên ô này có thể lệch trong vài ngày.
  - Lượt thu mới nhất bị đứt giữa chừng (tệp mô tả ghi lỗi) thì ô «đúng khuôn» lệch, dù bản ấy đúng khuôn.
  - Lượt thu mới nhất hỏng trọn, không ra mục nào, cũng lệch. Bộ thu giữ thư mục tạm cho lượt ấy nên bản đầu của lệnh bỏ qua nó và vẫn báo đạt; bước
    soát của lượt chấm đầu bắt được. Kho thật ngày 24/12 có 10 thư mục như vậy, không cái nào là lượt mới nhất nên kết luận hôm nay không đổi.
  - Hai phiên đọc trước vòng chấm cuối bắt thêm năm lối «đạt» sai cùng họ, đã sửa thành một luật: «lượt mới nhất» xét riêng từng thành phố và từng lịch thu
    (S09: quỹ căn, danh bạ; S01: lượt tuần, lượt thử một trang); lượt ra 0 mục mà có lỗi hay không thấy gì ở nguồn là lượt hỏng dù tệp mô tả không ghi lỗi; lượt quá 12 giờ chưa đóng gói
    là lượt bị ngắt; dấu lỗi sống bằng hạn tươi cộng một ngày. Trên kho thật ngày 24/12 luật này chỉ đổi một ô: «đúng khuôn» của S16 từ đạt sang lệch
    (lượt 22/12 ra 0 mục, bốn lần lỗi). S16 vốn đã không đạt vì quá hạn tươi.
  - Từ 15:06 ngày 24/12 sổ nguồn ở máy thu ghi S16 tạm dừng, nên lệnh in «tạm dừng» và không phán ô nào của S16; dòng cuối dự kiến là 7 trên 7 được phán,
    6 trên 7 đạt cả bốn chuẩn. Câu «hoặc 7 trên 8» ở Đường đo và câu «đi bằng nút Tạm dừng» ở Out of scope viết trước lúc ấy. Các câu về S16 ở mục này
    chỉ còn áp dụng nếu S16 được mở lại.
  - Phép đo đọc trạng thái nguồn ở đâu: E1–E9 dùng sổ giả của riêng ca, dựng từ migration; E10 đọc sổ thật ở máy thu ngay lúc chạy. Không phép nào đọc bản chép
    DB máy thu trên M5. Bản chép ấy dựng từ 23/12 13:59, còn ghi S16 đang thu; chỉ các bộ suite chung dùng nó, và không ca nào của BT21 nằm trong đó.
  - Giới hạn còn lại của ô «đúng khuôn»:
    - Bộ thu ghi mỗi lô một bản: một lô lỗi mà lô kế trong cùng lượt lại tốt thì lệnh không báo. 30 ngày qua có 7 bản lỗi, không bản nào rơi vào ca ấy.
      Lô cuối ra 0 mục mà lỗi không nhiều hơn lô ngay trước thì coi là chỉ còn mục lỗi dai, lượt vẫn lành; lỗi nhiều hơn thì coi là nguồn chặn. 90 ngày
      kho thật không có bản nào rơi vào luật này.
    - S01 và S09 có hai lịch thu chung một tên. Lượt hỏng không để lại gì được tính là lượt tuần khi lượt tuần lành gần nhất đã hơn 6,5 ngày,
      hoặc khi rơi đúng 7 ngày (xê dịch 12 giờ) sau một lượt tuần khác mà nửa tuần trước đó chưa có lượt tuần lành; chỉ lượt tuần lành mới xoá dấu. Lượt danh
      bạ S09 hỏng giữa tuần thì lượt quỹ căn tốt kế tiếp xoá dấu, và ô «đủ» chỉ đo quỹ căn. Lượt tuần của S01 không chạy, hay chỉ ra một trang có mục mà
      không ghi lỗi, thì ô khuôn không thấy; ô «đủ» bắt thay. Thử bỏ lần lượt
      bốn lượt tuần gần nhất trên dữ liệu thật: ô «đủ» lệch sau 158, 139, 1 và 0 giờ.
    - Bộ quét S06 bị chặn giữa chừng ghi phần đã có như bản lành, không ghi lỗi: chỉ ô «đủ» thấy, và chậm khoảng nửa ngày. Sửa gốc là việc của làn thu.
    - Bốn chỗ đỏ thừa: lượt lỗi chạy chồng lên một lượt đủ (S10 ngày 14/12) thì đỏ tới lượt sau; loại bản thu đã bỏ mà lượt cuối là lỗi thì đỏ tới khi
      khai «không thu» trong bảng khuôn; S16 chạy khi hàng đợi đã rỗng thì ghi thấy 0, lỗi 0, giống hệt trang nguồn trống; và một lượt thử S01 hỏng có thể bị
      nhận nhầm là lượt tuần sau nhiều lượt hỏng nối nhau (mô phỏng: 1 trên 2.903 lần xem).
  - S09 so trong tập dự án của lượt mới nhất: dự án vắng hẳn khỏi lượt ấy không vào mẫu số. Lượt bị chặn thì có ghi lỗi nên ô khuôn bắt; lượt thiếu dự án
    mà không ghi lỗi thì lệnh chưa thấy.
- Số đo thật ở vòng chấm 3 (20:56 ngày 24/12, máy thu): được phán 7 trên 7, đạt cả bốn chuẩn **5 trên 7**, không phải 6 như dự kiến ở trên. S09 lệch khuôn
  như đã biết; S02 lệch thêm vì lượt thu 19:05 cùng ngày hỏng ở bước đăng nhập, không ra mục nào, và dữ liệu đã 195 giờ trên hạn 192. Chạy lại lúc 22:43 ra cùng
  kết quả. Đây là lệnh báo đúng một sự cố thu, không phải lỗi của vòng. S01 có 1.002 căn trên mức 1.000.
- Ngoài-1 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Cùng một nguồn có thể được gọi là «Chưa thu» trên trang quản lý nguồn nhưng là «nháp» trong kết quả của lệnh kiểm. Người đọc hai nơi có thể tưởng đó là hai trạng thái khác nhau. — `scripts/chuan-dau-ra/xet.mjs`
- Ngoài-2 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Nếu sau này bộ thu S01 đổi cách ghi số trang, phép kiểm không báo, và lệnh có thể báo «đạt» cho S01 dù lượt thu tuần đã hỏng. — `scripts/chuan-dau-ra.test.mjs`
- Known limits — chọn ở Cổng Bằng chứng 2026-12-25:
  - Ngoài-1: Cùng một trạng thái nguồn, trang quản lý nguồn ghi «Chưa thu» còn lệnh kiểm ghi «nháp».
  - Ngoài-2: Bộ thu S01 đổi cách ghi số trang thì phép kiểm không báo, và lệnh có thể báo «đạt» cho S01 dù lượt thu tuần đã hỏng.
