# Review findings: thuoc-van-hanh-nguon-kho (round 5)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **card.html (thẻ ký Cổng Bằng chứng) chưa sinh lại sau khi card-plain.json đổi: vẫn nói lần thu 0 dòng không báo đỏ và thiếu mục «MẠNH CẦN THẤY»**
  Người dùng thấy gì: Thẻ người ký mở ra đọc còn nói lần thu 0 dòng không báo đỏ, trong khi hệ thống đã báo đỏ. Người ký có thể quyết định dựa trên thông tin cũ.
  Căn cứ: Không làm sai dữ liệu hay màn vận hành, nhưng người ký đọc nhầm; sinh lại thẻ rất rẻ nên nên làm trước khi trình ký.
  file: `_acceptance/thuoc-van-hanh-nguon-kho/card.html`
  severity: medium
  Đề xuất: known-limits

- **nguon-kho.test.tsx COMMIT nguồn giả vào public.source_registry của DB dùng chung cả bộ app và không dọn trong after()**
  Người dùng thấy gì: Bộ kiểm thử để lại vài nguồn giả trong DB thử, có thể làm một số bài kiểm thử khác của Ops lúc xanh lúc đỏ. Người dùng thật không bị ảnh hưởng.
  Căn cứ: Chỉ ảnh hưởng DB thử, không chạm dữ liệu thật; lỗi chập chờn tự lộ ra và sửa sau không đắt.
  file: `app/tests/nguon-kho.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Chú thích của DQ_SHARED_TABLE_FILTER_SQL liệt kê các kiểm bị loại nhưng thiếu kho-luot-thu vừa thêm**
  Người dùng thấy gì: Người đọc mã không biết vì sao kiểm lần thu kho vắng ở bảng chất lượng chung. Người dùng cuối không thấy gì khác.
  Căn cứ: Chỉ thiếu một dòng chú thích, không ảnh hưởng dữ liệu hay màn hình.
  file: `app/src/lib/dq-checks.ts`
  severity: low
  Đề xuất: wont-fix

- **Cảnh báo co-rut so hai lần thu khác loại (ghi vào các bảng nạp khác nhau) như cùng một kho: đỏ oan, hoặc che co rút thật ở S09 và S16**
  Người dùng thấy gì: Thẻ nguồn kho S09 và S16 có thể báo đỏ «co rút» dù không bảng nào mất dòng, hoặc bỏ sót co rút thật. Người vận hành có thể đuổi theo báo động oan hay tin nhầm là ổn.
  Căn cứ: Không mất dữ liệu nhưng làm giảm độ tin của thước đo ở hai nguồn chính; người vận hành tự kiểm lại được, sửa đúng cần một việc riêng.
  file: `pipeline/lib/nguon-kho.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 2 (fixture dựng theo khuôn bên đọc): đối chứng «lần thu 0 dòng» của E12 cấy snapshot với source = source_ids[0], báo 4/4 nguồn bật co-rut dù S09, S16 thật không nhận ra được**
  Người dùng thấy gì: Phép thử trên bản chép dữ liệu thật báo cảnh báo lần thu 0 dòng bật ở cả bốn nguồn, nhưng với S09 và S16 thật có thể không bật. Kết quả nghiệm thu tỏ ra chắc hơn thực tế.
  Căn cứ: Chỉ làm bằng chứng nghiệm thu lạc quan, không sai dữ liệu người dùng; ghi lại là đủ.
  file: `_acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (so tập mã nguồn thay vì quan hệ với tập bảng): vế bang-thieu của E12 không so tên bảng thiếu**
  Người dùng thấy gì: Phép thử không kiểm thẻ có nêu đúng tên bảng thiếu hay không. Hiện không nguồn nào thiếu bảng nên chưa gây hại.
  Căn cứ: Hiện chưa có nguồn thiếu bảng nên không ảnh hưởng ai; chỉ là chỗ đo còn mỏng.
  file: `_acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chữ trong mã nguồn thay vì đầu ra): ca «Q1 không đếm kho-luot-thu» grep bao-cao-ngay.mjs, không đo so.Q1 của gom()**
  Người dùng thấy gì: Kiểm thử đảm bảo báo cáo ngày không đếm kiểm nguồn kho vào số đỏ chỉ đọc chữ trong mã, nên sau này có thể lệch mà không bị bắt.
  Căn cứ: Hiện hành vi đúng; nguy cơ chỉ ở lần sửa sau, và lỗi hiện ra khi đọc báo cáo.
  file: `scripts/bao-cao-ngay.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, danh sách thiếu phần tử): ca «mọi đột biến khác của thước không lọt vào job thật» bỏ sót dem-bo-bang và bo-lan-rong**
  Người dùng thấy gì: Hai kiểu lỗi cố ý của bộ đo chưa được kiểm trong ca này. Người dùng không thấy ảnh hưởng.
  Căn cứ: Chỉ là độ phủ của kiểm thử nội bộ, không ảnh hưởng dữ liệu hay màn hình.
  file: `pipeline/scripts/nguon-kho.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 5 (tuyên mà không có ca): AC-2 không đo «luc null» của snapshot thiếu airbnb_snapshots, dù tên ca và E2 đều tuyên**
  Người dùng thấy gì: Lần thu thiếu giờ ghi chưa được kiểm đúng như tên ca tuyên, nên thứ tự có thể sai ở ca hiếm mà không bị bắt.
  Căn cứ: Ca hiếm, không mất dữ liệu; chỉ thiếu một phép đo.
  file: `pipeline/tests/nguon-kho.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chữ trong mã nguồn thay vì đầu ra): ca «địa chỉ DB … cả khi có biến lẫn khi vắng» chỉ so hai chuỗi regex rút từ tệp nguồn cho nhánh vắng biến**
  Người dùng thấy gì: Khi thiếu cấu hình địa chỉ DB, việc hai bước dùng cùng địa chỉ mặc định chỉ được kiểm bằng so chữ. Người dùng không thấy ảnh hưởng.
  Căn cứ: Bộ test luôn chạy có biến cấu hình, còn vận hành thật đặt sẵn biến; rủi ro rất nhỏ.
  file: `pipeline/scripts/nguon-kho.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Thẻ Cổng Bằng chứng nói ngược mã hiện tại và thiếu mục người ký phải thấy (r5 · tệp đã đổi)**
  Người dùng thấy gì: Thẻ đưa cho người ký còn nói một điểm hở đã được sửa, và không nhắc hai giới hạn đang có. Người ký có thể quyết định dựa trên mô tả sai về sản phẩm.
  Căn cứ: Không làm mất hay lộ dữ liệu của người dùng; chỉ làm người ký đọc thông tin lỗi thời, và chữ trên thẻ sửa lại rẻ trước khi ký.
  file: `_acceptance/thuoc-van-hanh-nguon-kho/card-plain.json`
  severity: medium
  Đề xuất: known-limits

- **Đổi cách đếm Q1 của báo cáo ngày mà không tiêu chí hay eval nào của hồ sơ phủ (r5 · tệp đã đổi)**
  Người dùng thấy gì: Báo cáo ngày đã thôi đếm nguồn kho đỏ vào chỉ số kiểm dữ liệu đỏ, nhưng không có phép chấm nào của hồ sơ này kiểm việc đó. Sau này sửa nhầm thì số trên báo cáo có thể lệch mà không ai hay.
  Căn cứ: Số trên báo cáo ngày chỉ là chỉ số tham khảo, không mất dữ liệu; nhưng nếu không có phép chấm thì lỗi về sau khó bị phát hiện, nên cần một hàng riêng.
  file: `scripts/lib/bao-cao-ngay.mjs`
  severity: medium
  Đề xuất: new-contract

- **Câu mở đầu thẻ ký (card-plain.json) vẫn nói lần thu nạp 0 dòng không báo đỏ, trái với mã đã sửa, và thiếu mục Q1 mà sổ đòi phải lên thẻ (r5 · tệp đã đổi)**
  Người dùng thấy gì: Câu mở đầu thẻ ký vẫn nói lần thu 0 dòng không báo đỏ trong khi sản phẩm đã báo đỏ. Thẻ cũng không nói hai nguồn vẫn không nhận ra lần thu rỗng.
  Căn cứ: Chỉ làm người ký hiểu sai, không ảnh hưởng dữ liệu; sửa chữ trên thẻ rẻ và làm được trước khi ký.
  file: `_acceptance/thuoc-van-hanh-nguon-kho/card-plain.json`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture dựng theo khuôn bên đọc): đối chứng «lần thu 0 dòng» của E12 cấy snapshot với source = source_ids[0], nên báo 4/4 nguồn bật co-rut dù S09, S16 thật không nhận ra được (r5 · tệp đã đổi)**
  Người dùng thấy gì: Bản đo nói cả bốn nguồn kho đều báo đỏ khi một lần thu nạp 0 dòng, nhưng với hai nguồn thật thì cảnh báo này sẽ không bật. Người vận hành có thể tin là đã được cảnh báo trong khi thật ra không.
  Căn cứ: Hai nguồn này vẫn có cảnh báo khác khi bảng nạp trống hoàn toàn, nên không mất dữ liệu; cần ghi rõ giới hạn để không ai tin nhầm, sửa triệt để thì dành cho một việc riêng.
  file: `_acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chữ trong mã nguồn thay vì đầu ra): ca «Q1 không đếm kho-luot-thu» grep bao-cao-ngay.mjs, không đo `so.Q1` của gom() (r5 · tệp đã đổi)**
  Người dùng thấy gì: Phép kiểm việc báo cáo ngày không đếm nguồn kho đỏ chỉ đọc chữ trong mã chứ không đo số báo cáo thật. Sửa sai cách đếm có thể vẫn qua phép kiểm.
  Căn cứ: Chỉ ảnh hưởng một con số tham khảo trên báo cáo ngày, không mất dữ liệu; có thể ghi lại và làm chặt khi chỉnh báo cáo ngày.
  file: `scripts/bao-cao-ngay.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, danh sách thiếu phần tử): ca «mọi đột biến khác không lọt vào job thật» bỏ sót `dem-bo-bang` và `bo-lan-rong` (r5 · tệp đã đổi)**
  Người dùng thấy gì: Phép kiểm chặn các công tắc thử nghiệm lọt vào lượt chạy thật còn thiếu hai công tắc. Nếu một công tắc bị bật nhầm ở lượt thật, bước đo có thể đếm thiếu hoặc tắt cảnh báo mà không bị phát hiện.
  Căn cứ: Cần bật nhầm biến môi trường thử nghiệm mới xảy ra và dữ liệu không mất; thêm hai phần tử vào danh sách thì rẻ nhưng nguy cơ thấp nên có thể chấp nhận.
  file: `pipeline/scripts/nguon-kho.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Khối «Nguồn kho» vẫn hiện «Đạt» xanh khi chính số đo đã cũ: `stale` lấy theo tuổi bản tin ops_heartbeat, không theo `doLuc` (trái ADR-0014) (r4)**
  Người dùng thấy gì: Nếu bước đo nguồn kho hỏng nhiều ngày mà công việc vẫn chạy xanh, trang Thu thập vẫn hiện thẻ «Đạt» xanh của những ngày trước; người xem chỉ thấy dòng giờ đo nhỏ để nhận ra.
  Căn cứ: Số cũ vẫn hiện kèm giờ đo nên không mất dữ liệu, và độ tươi nguồn đã có màn khác theo dõi; sửa sau không đắt.
  file: `app/src/components/ops/collections/collections-view.tsx`
  severity: medium
  Đề xuất: known-limits

- **Dòng `kho-luot-thu` status=fail tự lọt vào chỉ số Q1 «Dòng kiểm DQ đỏ (26 giờ)» (đích 0) của báo cáo ngày (r4 · tệp đã đổi)**
  Người dùng thấy gì: Báo cáo ngày sẽ đếm thêm cảnh báo kho co rút vào chỉ số kiểm dữ liệu đỏ, nên chỉ số này khó về 0 dù không có lỗi chất lượng mới.
  Căn cứ: Chỉ làm con số báo cáo nhiễu và sinh thêm việc cho điều phối, không mất hay lộ dữ liệu; có thể chỉnh sau bằng một thay đổi nhỏ.
  file: `scripts/bao-cao-ngay.mjs`
  severity: low
  Đề xuất: known-limits

- **Dòng `kho-luot-thu` fail lọt vào chỉ số Q1 «Dòng kiểm DQ đỏ (26 giờ)» của báo cáo ngày, S10 đỏ lặp lại mỗi ngày (r4 · tệp đã đổi)**
  Người dùng thấy gì: Mỗi ngày báo cáo sẽ lại tính nguồn kho đang co rút là một dòng kiểm đỏ, làm điều phối nhận việc lặp dù không có sự cố mới.
  Căn cứ: Gây nhiễu báo cáo chứ không ảnh hưởng người dùng cuối hay dữ liệu; chỉnh sau rẻ.
  file: `scripts/bao-cao-ngay.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (đối chứng không ghim thông điệp, không đi qua đường đo thật): đối chứng của pham-vi.sh chỉ thử regex trên danh sách gõ tay (r4)**
  Người dùng thấy gì: Phép kiểm xác nhận không ai sửa đường đồng bộ lên cloud có thể báo sạch sai khi nhánh đã trùng nhánh gốc; người dùng không thấy ảnh hưởng trực tiếp.
  Căn cứ: Chỉ là chốt an toàn của quy trình, không đụng dữ liệu người dùng; sai sót sẽ lộ ở bước xem diff khi gộp.
  file: `_acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên mà không có ca): E2 không đo «luc null» và «vẫn xếp theo chuỗi» của snapshot thiếu airbnb_snapshots (r4 · tệp đã đổi)**
  Người dùng thấy gì: Ca lần thu thiếu giờ chưa được kiểm chặt, nên nếu sai thì thẻ có thể hiện giờ thu trống hoặc xếp lần thu lệch mà không ai biết sớm.
  Căn cứ: Tình huống hiếm, chỉ ảnh hưởng nhãn giờ trên thẻ, không mất dữ liệu và dễ vá sau.
  file: `pipeline/tests/nguon-kho.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (so tập mã nguồn thay vì tập bảng): vế bang-thieu của E12 không so tên bảng thiếu (r4 · tệp đã đổi)**
  Người dùng thấy gì: Nếu thẻ nêu thiếu hoặc sai tên bảng nhưng đúng nguồn, người vận hành có thể nhận lý do chưa đủ chính xác.
  Căn cứ: Nguồn đỏ vẫn được nhận ra đúng nên người vận hành vẫn biết cần xử lý; chỉ lệch chi tiết lý do, tự kiểm tra lại được.
  file: `_acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/10 lỗi rơi vào file không bộ đo nào phủ (_acceptance/thuoc-van-hanh-nguon-kho/card.html, app/src/lib/dq-checks.ts, scripts/bao-cao-ngay.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
