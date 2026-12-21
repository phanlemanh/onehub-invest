# Review findings: do-mot-can-nha (round 2)

## Trong hợp đồng

- **Ô GT4 của «Gộp nhầm» luôn trống trong chạy đêm: DO2 tra dòng gt4-gom-mu theo tuần này, còn GT4 chỉ ghi tuần vừa xong** — `pipeline/do-mot-can-nha.mjs:334` · medium · AC: AC-5
  tachGop đọc `gt4-gom-mu` với `detail.tuan = tuanIso(ngay)`, tức tuần chứa ngày đo. Bộ ghi GT4 (agent/src/enrich/gom-mu-s03/luot.ts:25) mặc định `tuan = tuanTruoc(bayGio)`, tuần ISO vừa xong (agent/scripts/gom-mu-s03.ts:3 cũng ghi vậy). Trong tuần W chỉ có dòng tới W-1, nên lượt đêm của ngày D thuộc W không tìm thấy dòng. Kết quả: `gt4 = null`, `ly_do_gt4 = 'chua-co-dong-gt4'`, màn luôn hiện «GT4 chưa có» dù thước GT4 đã chạy; phần chép số GT4 của AC-5 không có tác dụng. Test không bắt được vì do-mot-can-nha.test.mjs:296 chèn tay một dòng GT4 của tuần này, thứ bộ ghi thật không sinh theo mặc định. Hướng sửa: đọc dòng GT4 mới nhất có tuần <= tuần này (hoặc tuần trước) và ghi kèm tuần của nó.
- **Ô «chưa soát» của Tách nhầm và Gộp nhầm thiếu đường tới /ops/review** — `app/src/components/ops/quality/mot-can-nha-bang.tsx:55` · medium · AC: AC-8
  AC-8 đòi ô «chưa soát» kèm đường tới `/ops/labels?lat=do2-tin-can` hay `/ops/review`. Chỉ ba hàng gắn đúng đặt `soat: true`, và OTiLe chỉ biết một đích là HREF_SOAT. Hàng `tach` và `gop` không có liên kết nào (thấy ở evidence/E11-step1.png), dù tỉ lệ của chúng chỉ có số khi người duyệt thẻ `gom:do2-…` ở /ops/review. Đây cũng là trạng thái trống không có hành động, trái luật ReUI 5. Test DO2-AC-8 chỉ kiểm liên kết ở hàng `gan-can` nên vẫn xanh.
- **Độ trễ ngừng rao đo theo retired_at nên bỏ sót tin bị luật V6 ghi ngừng rao, kể cả khi luat_v6 = 'co'** — `pipeline/do-mot-can-nha.mjs:359` · high · AC: AC-6
  treNgungRao đếm «rời chào» bằng `sale_offer_records.retired_at IS NOT NULL` và đếm «tồn đọng» trên view `sale_offers` (retired_at IS NULL), không đọc `offer_status`. Luật ngừng rao (db/migrations/085, ghi_khong_thay_lai) chỉ ghi phát biểu offer_status='withdrawn'; đầu migration ghi rõ «không nghỉ tin», nên retired_at không bao giờ được đặt.  Kịch bản hỏng: áp 085, chạy trang-thai-chao, hàng nghìn tin S03/S05/S06 chuyển withdrawn. Lúc đó `luat_v6`='co' và Alert trên màn biến mất, nhưng roi_chao.n không tăng vì các tin ấy. Chúng vẫn nằm nguyên trong ton_dong dù đã được ghi nhận ngừng rao. Màn báo luật đã chạy trong khi số không phản ánh luật.  Chiều ngược lại: câu này đếm mọi retired_at có superseded_by NULL, không lọc retired_reason. Tin nghỉ vì 'doi_khoa', hay tin S03/S05 'het_trong_luot' do transform không còn sinh ra, đều bị tính là «rời chào». Migration 059/085 chỉ coi 'het_trong_luot' của S06 là withdrawn.  Test AC-6 không bắt được: nó chỉ tạo một hàm giả `ghi_khong_thay_lai` rồi kiểm cờ, không có tin offer_status='withdrawn' nào.
- **S06: last_seen là giờ đăng tin, không phải lần thấy cuối, nên tồn đọng và độ trễ S06 sai** — `pipeline/do-mot-can-nha.mjs:363` · high · AC: AC-6
  ton_dong lấy `sale_offers.last_seen` làm «lần thấy cuối» cho cả ba nguồn. Với S06, pipeline/transform-chotot.mjs:213 ghi `seen = ad.list_time ?? ad.captured_at`, tức là giờ đăng tin. Migration 085 cũng ghi rõ: «S06: lần thấy cuối = lần quét cuối (stg_chotot_ads.captured_at; last_seen của S06 là ngày đăng tin)», và luật V6 dùng greatest(last_seen, captured_at).  Kịch bản hỏng: tin S06 đăng 30 ngày trước, vẫn thấy ở lượt quét hôm nay, bị đếm là «không thấy lại quá 21 ngày». Con số tồn đọng S06 (152.785 trong thiết kế) và p50/p90 tuổi thực chất đo tuổi tin đăng. Độ trễ rời chào S06 (`retired_at - last_seen`, dòng 359) cũng bị cộng thêm toàn bộ thời gian tin còn sống. AC-6 yêu cầu «tin sống không thấy lại quá 21 ngày».
- **Số GT4 tra theo tuần hiện tại trong khi GT4 chỉ đo tuần vừa xong, nên ô GT4 luôn rỗng** — `pipeline/do-mot-can-nha.mjs:333` · medium · AC: AC-5
  tachGop tìm dòng `gt4-gom-mu`/`gop-nham` có `detail.tuan = tuanIso(ngay)`, tức tuần đang chạy. Lượt GT4 mặc định lấy `tuan = o.tuan ?? tuanTruoc(now)` (agent/src/enrich/gom-mu-s03/luot.ts:25; thuan.ts:98 ghi «Tuần ISO vừa xong»). Vì vậy dòng của tuần W chỉ được ghi trong tuần W+1.  Kịch bản hỏng: ở mọi ngày của tuần W, dòng tuần W chưa tồn tại. `gt4` luôn là null, `ly_do_gt4`='chua-co-dong-gt4', và màn luôn hiện «GT4 chưa có», kể cả khi GT4 chạy đều mỗi tuần. Sang tuần W+1 thì DO2 đã chuyển sang hỏi tuần W+1. Phép so này không bao giờ hiện số khi chạy theo lịch.  Test AC-5 vẫn xanh vì tự chèn một dòng GT4 mang đúng tuần hiện tại, điều mà lượt GT4 mặc định không làm. Cần tra tuần trước hoặc dòng GT4 mới nhất, kèm tuần của nó.
- **Lát dự án và toà của tin rời chào luôn dồn hết vào «Chưa gắn»** — `pipeline/do-mot-can-nha.mjs:80` · medium · AC: AC-7
  viTriTin ghi là lấy vị trí «kể cả tin đã nghỉ (đọc sale_offer_records)», nhưng project_node_id, building_key và stack_key lấy qua LEFT JOIN `offer_registry_link`. View này JOIN `sale_offers` (retired_at IS NULL; migration 148), nên tin đã nghỉ không bao giờ có dòng.  Hệ quả: `roi_chao.lat.du_an` và `roi_chao.lat.toa` của mọi nguồn luôn là 100% `chua-gan`, dù tin từng gắn toà. Cột «Rời chào» ở lát Dự án và Toà trên màn vì thế sai. Thẻ soát do2-tin-can có tin đã nghỉ sau khi rút mẫu cũng rơi khỏi ô toà, dự án, trục đúng trong `do2-gan-dung`. Phép tự soát tổng ô không bắt được vì tổng vẫn khớp.  Hồ sơ đã ghi nhận mục này (decisions.jsonl d-20261221T021814Z-19, để người quyết ở Cổng Bằng chứng), nhưng mã hiện tại vẫn cho số sai.
- **Hàng «Tách nhầm» và «Gộp nhầm» chưa soát không có đường tới /ops/review như AC-8** — `app/src/components/ops/quality/mot-can-nha-bang.tsx:63` · low · AC: AC-8
  AC-8 yêu cầu ô «chưa soát» kèm đường tới `/ops/labels?lat=do2-tin-can` hay `/ops/review`. Trong hangSo, chỉ ba hàng «Gắn đúng theo mức» đặt `soat: true`. Hàng `tach` và `gop` không đặt, và OTiLe chỉ biết một đích cố định là HREF_SOAT (/ops/labels). Khi tuần chưa có thẻ cặp nào được duyệt, hai hàng này chỉ hiện Badge «chưa soát», không có liên kết để đi duyệt thẻ. Không có chuỗi `/ops/review` nào trong khối.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lát Dự án, Toà, Trục hiện khoá danh bạ thô thay cho tên**
  Người dùng thấy gì: Ở các bảng chia theo dự án, toà và trục, người vận hành thấy chuỗi mã khó đọc thay vì tên, nên khó biết toà hay dự án nào đang bị tách nhầm.
  Căn cứ: Số vẫn đúng và vẫn dùng được, chỉ khó đọc; người vận hành có thể tra tên bằng tay, và sửa sau không làm mất dữ liệu.
  file: `app/src/components/ops/quality/mot-can-nha-bang.tsx`
  severity: medium
  Đề xuất: known-limits

- **Dòng do2-* tự soát lệch (status fail, ten_soat) không hiện trên /ops/quality**
  Người dùng thấy gì: Khi phép tự soát phát hiện số bị lệch, màn Chất lượng vẫn vẽ số như bình thường, nên người xem không biết số đó sai.
  Căn cứ: Số sai trông như số đúng có thể dẫn tới quyết định sai, nhưng chỉ xảy ra khi phép soát đã bắt lệch, và dòng lệch vẫn còn trong dữ liệu để tra.
  file: `app/src/components/ops/quality/mot-can-nha-bang.tsx`
  severity: medium
  Đề xuất: new-contract

- **Màn gắn nhãn hiện mã nội bộ «Nháp máy · gan-can»**
  Người dùng thấy gì: Trên màn gắn nhãn, huy hiệu nháp hiện một mã kỹ thuật không dấu thay cho chữ tiếng Việt.
  Căn cứ: Chỉ là chữ chưa đẹp, không ảnh hưởng chức năng hay dữ liệu, và sửa sau rất rẻ.
  file: `pipeline/do-mot-can-nha.mjs`
  severity: low
  Đề xuất: known-limits

- **Chữ trên màn gọi trơn mã việc «GT4»**
  Người dùng thấy gì: Hàng Gộp nhầm hiện mã việc nội bộ thay cho tên khối quen thuộc, nên người đọc có thể không hiểu.
  Căn cứ: Chỉ ảnh hưởng cách đọc chữ, không sai số và không mất dữ liệu; đổi chữ sau rất rẻ.
  file: `app/src/components/ops/quality/mot-can-nha-bang.tsx`
  severity: low
  Đề xuất: known-limits

- **Hiện phần trăm và chênh khi mẫu dưới 5, trái mẫu IT_MAU của hai khối anh em**
  Người dùng thấy gì: Khi mẫu rất ít, màn vẫn hiện phần trăm như 100 %, dễ gây hiểu lầm so với các khối khác trên cùng trang vốn ghi «ít mẫu».
  Căn cứ: Màn có kèm số mẫu và cận tin cậy nên người đọc kỹ vẫn thấy mẫu nhỏ; không mất dữ liệu và sửa sau rẻ.
  file: `app/src/components/ops/quality/mot-can-nha-bang.tsx`
  severity: low
  Đề xuất: known-limits

- **Chú thích JSDoc của khối GT4 nằm nhầm trên MotCanNhaKhoi**
  Người dùng thấy gì: Một chú thích trong mã nằm nhầm chỗ; người dùng cuối không thấy gì.
  Căn cứ: Không tác động tới người dùng; chi phí sửa không đáng mở việc riêng.
  file: `app/src/app/ops/quality/page.tsx`
  severity: low
  Đề xuất: wont-fix

- **Dòng do2-* tự soát lệch (status = 'fail') không hiện ở đâu trên /ops/quality**
  Người dùng thấy gì: Khi phép tự soát bắt được số lệch, trang Chất lượng không báo gì, người xem vẫn tin số hiển thị.
  Căn cứ: Số sai có thể bị tin nhầm, nhưng chỉ khi xảy ra lệch, và dòng lệch vẫn lưu trong dữ liệu để tra.
  file: `app/src/components/ops/quality/mot-can-nha-bang.tsx`
  severity: medium
  Đề xuất: new-contract

- **Hình 5 (tuyên quét lớp, thiếu ma trận viết trước): DO2-AC-7 dựng ma trận từ chính đầu ra, chỉ chặn mt.length >= 10**
  Người dùng thấy gì: Bài kiểm tra của phần chia lát khá lỏng, nên có thể bỏ lọt việc mất một dòng số mà vẫn báo xanh.
  Căn cứ: Không gây lỗi trực tiếp cho người dùng, chỉ giảm độ tin của bằng chứng; có thể siết sau.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình 5 (tuyên quét lớp, ô rỗng): AC-7 kiểm lát của gộp nhầm và rời chào trên tập 0 phần tử, nên «tổng ô = tổng chung» là 0 = 0**
  Người dùng thấy gì: Phép kiểm tổng các lát cho gộp nhầm và rời chào chạy trên dữ liệu rỗng nên không chứng minh được số đúng.
  Căn cứ: Chỉ làm bằng chứng yếu, không làm sai số trên màn; bổ sung ca dữ liệu sau được.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 5 (tuyên quét lớp, chỉ có điểm-case): «đúng thứ tự md5 trong mỗi mức» chỉ kiểm mức căn**
  Người dùng thấy gì: Bài kiểm tra chỉ xác nhận thứ tự chọn mẫu cho mức căn, không cho mức trục và toà.
  Căn cứ: Sai thứ tự chỉ làm mẫu soát khác đi chứ không mất dữ liệu; bổ sung kiểm tra sau rẻ.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 3 (assert chuỗi có mặt, lời hứa là quan hệ): ô nháp trục, tầng của thẻ AC-1 chỉ khớp regex, không đối với tin của thẻ**
  Người dùng thấy gì: Bài kiểm tra ô nháp chỉ xem định dạng, không chắc nháp đúng là của tin trên thẻ.
  Căn cứ: Chưa có lỗi thật được chỉ ra; chỉ là bằng chứng lỏng, người soát vẫn thấy và sửa nháp được.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 2 (fixture viết tay đúng khuôn bên đọc): ngày D-4 «chưa soát» ở AC-10 được UPDATE tay theo điều kiện duong-do.sql đọc**
  Người dùng thấy gì: Bài kiểm tra chuỗi ngày liên tiếp dựng tay ngày «chưa soát» thay vì để hệ thống tự sinh ra.
  Căn cứ: Không gây sai cho người dùng; chỉ làm bằng chứng kém chặt, bổ sung sau được.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 1 (đo chỉ dẫn thay vì đầu ra): «--thu không ghi» và mã thoát của lệnh được chứng bằng regex trên mã nguồn main()**
  Người dùng thấy gì: Chế độ chạy thử không ghi dữ liệu chỉ được kiểm bằng cách đọc mã, chưa chạy thật.
  Căn cứ: Chưa có bằng chứng ghi nhầm; rủi ro chỉ nếu mã hỏng mà bài kiểm vẫn xanh, và bổ sung kiểm tra sau rẻ.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 1 (đo chỉ dẫn thay vì đầu ra): ca «loader ném lỗi → Alert + Thử lại» chỉ grep văn bản page.tsx và region-error.tsx**
  Người dùng thấy gì: Bài kiểm tra trạng thái lỗi của khối chỉ đọc chữ trong mã, chưa mô phỏng lỗi thật.
  Căn cứ: Không chứng minh hiển thị lỗi sai, chỉ là bằng chứng yếu; bổ sung sau được.
  file: `app/tests/mot-can-nha-quality.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình 2 (fixture viết tay đúng khuôn bên đọc): dòng do2-* của AC-8 dựng tay, khứ hồi E15 chỉ phủ ganDung.truc**
  Người dùng thấy gì: Bài kiểm tra màn dùng dữ liệu mẫu viết tay, nên nếu phía ghi đổi tên trường thì bài vẫn xanh.
  Căn cứ: Rủi ro chỉ khi hai phía lệch về sau; chưa có lỗi thật, bổ sung kiểm tra khứ hồi sau được.
  file: `app/tests/mot-can-nha-quality.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình 2 (fixture viết tay đúng khuôn bên đọc): DRAFT của AC-2 chép tay khuôn dungNhapDo2, khứ hồi E15 cũng không đọc nháp**
  Người dùng thấy gì: Bài kiểm tra ô điền sẵn dùng nháp viết tay, chưa chứng minh nháp thật do hệ thống ghi hiện đúng.
  Căn cứ: Chưa có lỗi thật; nếu lệch thì chỉ ô điền sẵn trống và người soát tự gõ được.
  file: `app/tests/mot-can-nha-quality.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình 5 + hình 4 (tuyên quét lớp, âm tính không đối chứng): AC-4 «không chạm» bỏ field_assertions, asset_nodes và không có bản phá**
  Người dùng thấy gì: Bài kiểm tra «không sửa dữ liệu tin» chỉ băm một phần các bảng đã hứa và chưa có ca thử phá.
  Căn cứ: Chưa thấy lệnh ghi nhầm; chỉ là bằng chứng chưa trọn, bổ sung kiểm tra sau được.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 4 (âm tính một mình): detail và thẻ «không chứa» tên người đăng, tên nguồn thật, labeler mà không có đối chứng dương**
  Người dùng thấy gì: Bài kiểm tra «không lộ tên người đăng, tên nguồn» thiếu ca thử phá cho ba loại thông tin này, nên chưa chắc bộ chặn bắt được.
  Căn cứ: Chưa có rò thật được chỉ ra, nhưng vì liên quan thông tin nhạy cảm nên nên bổ sung ca thử phá sớm.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 1 (đo tên hàm thay vì đầu ra): «bộ chặn là chanLo» chứng bằng chanLo.name của import trong chính test**
  Người dùng thấy gì: Một phép kiểm trong bài test luôn đúng dù hệ thống dùng bộ chặn nào; người dùng không thấy gì.
  Căn cứ: Hành vi chặn rò đã được ca khác thử qua bản phá, nên không đáng mở việc riêng.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình 4 (âm tính không đo được): E14 hứa stdout không có dãy 9 chữ số, nhưng do-that.sh che dãy số trước khi in và không soát gì**
  Người dùng thấy gì: Bước chạy thật che mọi dãy số trước khi kiểm, nên không chứng minh được lệnh không in số điện thoại.
  Căn cứ: Chưa có bằng chứng lệnh in số điện thoại; chỉ là phép kiểm vô hiệu, có thể bổ sung đếm trước khi che.
  file: `_acceptance/do-mot-can-nha/rang/do-that.sh`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
