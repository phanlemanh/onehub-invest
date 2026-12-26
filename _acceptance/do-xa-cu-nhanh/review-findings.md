# Review findings: do-xa-cu-nhanh (round 2)

## Trong hợp đồng

- **Lệnh kiểm sau gộp không soi bài mới của tin đổi khu vực, nên lỗi của hàm mới bị xếp thành «do việc khác» và thoát 0** — `_acceptance/do-xa-cu-nhanh/probes/sau-gop.mjs:32` · medium · AC: AC-7
  Dòng 32 dựng `doi` chỉ từ `dong`, tức các bài có trong ảnh chụp. Dòng 33-35 chỉ lấy chữ của các bài ấy để chạy hai hàm. Bài mới vào tin sau lúc chụp (nằm trong `nay`, không có trong `dong`) không bao giờ được soi. AC-7 và ap.md hứa chạy cả hai hàm trên chữ «các bài của nó» với mọi tin đổi.  Kịch bản hỏng (đọc từ mã, chưa chạy lại): - Hàng này gộp sau buổi áp GT17, tức sau khi bật gom hai tầng. Khoá gom hai tầng không chứa phường (lib/gom-tin-hai-tang.mjs). - Tin T đang có bài A, khu vực trống. - Lượt nạp đầu thêm bài B vào T, hàm mới trả sai xã cho B. - `gopKhuVuc` (transform-zalo.mjs:897) gán xã sai ấy cho cả T. - Lệnh `so` thấy bài A đổi khu vực nhưng chỉ chạy hai hàm trên chữ của A. Hai hàm bằng nhau nên lệnh in «do hàm mới khác hàm cũ: 0 tin · do việc khác: 1 tin» rồi thoát 0. - ap.md ghi «Thoát 0 thì đạt», nên mức dừng không kêu.  Bài mới tự thành tin riêng cũng không được soi và không in số đếm nào báo điều đó. E11 không bắt được, vì ca cấy lỗi chỉ dùng bài đã có trong ảnh chụp. Cách sửa: với mỗi tin đổi, soi mọi bài hiện có của tin trong `nay`, và soi thêm các bài không có trong ảnh chụp.
- **Lượt dựng tin bằng mã cũ, bắt đầu giữa lúc chụp và lúc kéo main, vẫn được tính là lượt bằng mã mới** — `_acceptance/do-xa-cu-nhanh/probes/sau-gop.mjs:25` · medium · AC: AC-7
  Bộ lọc `luot` chỉ đòi lượt transform-zalo mã 0 bắt đầu sau `luc` của ảnh chụp. Nó không có mốc nào về lúc kéo main. Theo ap.md, thứ tự là chụp (mục 3), rồi gộp PR, rồi `git pull`. Lượt nạp chạy mỗi 15 phút và bước dựng tin mất khoảng 6 phút (nhật ký máy thu ngày 26/12: 362-385 giây).  Nếu một lượt khởi động sau lúc chụp nhưng trước khi kéo main, tiến trình node ấy đã nạp dvhc.mjs cũ. Khi nó xong, nhật ký có một dòng mã 0 hợp lệ. Lệnh `so` khi đó in «lượt dựng tin mã 0 bắt đầu sau lúc chụp: 1», thấy 0 tin đổi do hàm và thoát 0, dù chưa lượt nào chạy hàm mới. ap.md bảo thoát 0 là đạt, nên người áp kết luận xong khi chưa kiểm gì.  Đây là phần còn lại của lỗi mà vòng 1 đã nêu và decisions.jsonl mục 9 ghi là đã vá; bản vá chỉ loại các lượt bắt đầu trước lúc chụp. Lời dặn «chụp lúc không có lượt nạp nào đang chạy» không chặn được lượt khởi động ngay sau đó. Cách sửa: nhận mốc giờ kéo main (đối số riêng, hoặc giờ checkout chính nhận commit) và chỉ tính lượt bắt đầu sau mốc ấy.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **card.html không được dựng lại sau khi đổi lời tiêu chí 6, nên thẻ mâu thuẫn với card-plain.json và contract.md**
  Người dùng thấy gì: Người mở thẻ cũ đọc thấy lời hứa tám phép kiểm đều chạy đạt, trong khi tiêu chí đã đổi và có hai phép vốn đang đỏ. Người ký có thể hiểu sai mình đang duyệt gì.
  Căn cứ: Không ảnh hưởng người dùng sản phẩm và không lộ dữ liệu, chỉ cần lưu ý đọc theo lời tiêu chí mới, và dựng lại thẻ sau này rất rẻ.
  file: `_acceptance/do-xa-cu-nhanh/card.html`
  severity: low
  Đề xuất: known-limits

- **Chữ trên thẻ cho Mạnh và tờ áp gọi trơn mã GT17, PL22, trái luật «Gọi tên việc»**
  Người dùng thấy gì: Người đọc thẻ và tờ áp gặp mã việc không kèm tên, phải tự tra mới biết đang chờ việc nào trước khi được gộp.
  Căn cứ: Chỉ là chữ khó đọc hơn, không mất hay lộ dữ liệu, người đọc tra được trong lộ trình và sửa sau rẻ.
  file: `_acceptance/do-xa-cu-nhanh/card-plain.json`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): vế «phát biểu trường khác 0» của E4 không có chiều đỏ**
  Người dùng thấy gì: Kết luận rằng các phát biểu trường không đổi chưa được chứng là phép so đủ nhạy để thấy khác biệt nếu có. Người đọc nên coi vế này yếu hơn vế so bảng tin.
  Căn cứ: Việc giữ nguyên kết quả đã được chứng bằng so hàm cũ với hàm mới và so bảng tin, nên rủi ro cho người dùng thấp và bổ sung sau rẻ.
  file: `_acceptance/do-xa-cu-nhanh/probes/may-thu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (chiều đỏ không ghim thông điệp): tai-lieu.mjs chỉ đếm số lỗi tăng, không kiểm phép đo gọi đúng tên chỗ bị bỏ**
  Người dùng thấy gì: Nếu sau này ai làm yếu phép kiểm tờ áp, việc tự thử vẫn có thể báo đạt, nên một mục bị thiếu có nguy cơ không được nhận ra đúng chỗ.
  Căn cứ: Đây là độ chặt của công cụ kiểm tài liệu, không chạm dữ liệu hay người dùng, và tờ áp vẫn đọc lại được bằng mắt.
  file: `_acceptance/do-xa-cu-nhanh/probes/tai-lieu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (không ghim thông điệp): ca «lượt dựng tin sau lúc chụp bị lỗi» của E11 chỉ assert thoát 2**
  Người dùng thấy gì: Phép thử cho trường hợp lượt dựng tin bị lỗi có thể đạt dù lệnh kiểm hỏng vì lý do khác.
  Căn cứ: Khi hỏng, lệnh kiểm vẫn không báo đạt cho người áp, nên hậu quả nhẹ và siết lại sau rất rẻ.
  file: `_acceptance/do-xa-cu-nhanh/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): dòng nhật ký JOB STEP của E11 gõ tay, không sinh từ job_step_ghi**
  Người dùng thấy gì: Nếu cách ghi nhật ký của lượt nạp đổi về sau, phép thử vẫn xanh trong khi lệnh kiểm sau gộp không còn nhận ra lượt nạp nào.
  Căn cứ: Hôm nay khuôn khớp nhật ký thật, và nếu lệch thì lệnh kiểm báo không đạt chứ không báo đạt nhầm, nên người áp nhận ra được.
  file: `_acceptance/do-xa-cu-nhanh/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/8 lỗi rơi vào file không bộ đo nào phủ (_acceptance/do-xa-cu-nhanh/card.html, _acceptance/do-xa-cu-nhanh/card-plain.json) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
