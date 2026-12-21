# Review findings: danh-ba-nguoi-len-cloud (round 4)

## Trong hợp đồng

- **Bằng chứng của party_roles vẫn mang mã tin, mã bài đọc từ ảnh lên cloud; bộ soát trước khi gửi không thấy** — `pipeline/sync-cloud.mjs:757` · medium · AC: AC-9
  ADR-0018 mục 6 giữ tin S03 đọc từ ảnh ở máy thu. `locNguoiTinAnh` gỡ mã tin ảnh khỏi `evidence` chỉ khi `t === "party_contacts"`, `soatNguoiTinAnh` cũng chỉ soát `evidence` của bảng đó, và `maAnhTrongBangChung` (dòng 729) chỉ đọc `offer_ids`, `post_ids`, không đọc `offer_id`. Vai lại ghi bằng chứng dạng `{ offer_id, field, post_ids }` (`pipeline/lib/danh-ba-nguoi.mjs:145`), và `giaiNguoi` ưu tiên bản ghi đang sống. Vì vậy, khi một chủ thể có bản ghi chữ đã nghỉ và bản ghi ảnh đang sống (đúng cảnh thứ bảy trong ma trận NG5-AC-9), `subject_key` nằm trong `ngoaiSub` nên dòng vai được gửi, kèm mã tin ảnh và mã bài ảnh.  Đã chạy hàm thuần với dòng `party_roles` có evidence `{offer_id:"offANH", post_ids:["baiANH"]}` và subject thuộc `ngoaiSub`: `locNguoiTinAnh` trả `{}`, dòng giữ nguyên, `soatNguoiTinAnh` trả `[]`. Test không lộ vì fixture chỉ chèn vai từ bản ghi đầu tiên của chủ thể (bản chữ), và phép kiểm mã ảnh chỉ đọc `party_contacts`. Chưa đếm số dòng như vậy trên dữ liệu thật.
- **Tờ áp bước 4: lệnh chạy khô ghi «trên máy thu» bị chính lệnh từ chối** — `_acceptance/danh-ba-nguoi-len-cloud/ap.md:121` · medium · AC: AC-5
  AGENTS.md đòi hồ sơ áp có lệnh áp và số chạy thử dùng được. Bước 4 bảo «Chạy khô trước trên máy thu» bằng `node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --kho`. Không đặt `DATABASE_URL` thì lệnh dùng DB `oneinvest`, và `kiemDich` chỉ nhận `oneinvest_<...>` với `--kho`. Đã gọi `kiemDich` với DB `oneinvest`: trả «--kho chỉ chạy trên DB thử oneinvest_*, không phải «oneinvest»», tức lệnh thoát 2. Người áp theo đúng tờ này không có số chạy khô ngay trước khi bật công tắc, mà bật công tắc chính là lượt đẩy đầu lên cloud. Dạng chạy được là lệnh bọc của `ng5_kho` trong `_acceptance/config.yaml:714` (`bash db/db-thu.sh oneinvest_suite_ng5k --chay node ... --kho`), cần DB lượt chép từ DB máy thu; tờ áp không ghi điều đó ở phần lệnh.
- **AC-9: người chỉ từng có tin ảnh nhưng vai đã rút (số trên tin ảnh đổi) vẫn lên cloud kèm SĐT, bộ soát không thấy** — `pipeline/sync-cloud.mjs:712` · medium · AC: AC-9
  nguonNguoi chỉ xếp một người vào `cham` khi người ấy khớp định danh HIỆN TẠI của tin ảnh, hoặc có vai với `retracted_at IS NULL`. Khi số đọc trên một tin ảnh không người gửi đổi từ A sang B, dung-nguoi tạo người mới cho B và rút vai của người A (lý do `thay-boi-luot`, SQL.rutVai trong lib/danh-ba-nguoi.mjs). Bí danh `sdt` của A vẫn sống. Người A khi đó không thuộc `giu` lẫn `lan`, nên dòng `parties`, `party_aliases` (số A đọc từ ảnh) và hai bảng hoạt động nếu có đều đi lên cloud. Vai đã rút của A trỏ tin ảnh vẫn nằm trong DB và chứng minh nguồn duy nhất là tin ảnh; chính dòng vai đó lại bị giữ ở máy thu.  Đã chạy nguonNguoi, locNguoiTinAnh, soatNguoiTinAnh của nhánh với truy vấn giả (không DB): trước khi số đổi, người X bị giữ cả parties, alias, role (0 dòng lên). Sau khi số đổi và vai rút, parties 1 dòng và party_aliases 1 dòng lên cloud, chỉ role ở lại, bộ soát trả []. Chưa đếm trên DB máy thu có bao nhiêu người như vậy.  Bộ soát trước khi gửi dùng cùng tập `n`, còn CTE_TIN_ANH của do-danh-ba-nguoi-cloud.mjs (dòng 63) cũng lọc `r.retracted_at IS NULL`, nên E7 báo khớp. Ma trận chín cảnh của E12 không có cảnh vai đã rút. Trái AC-9 (mọi nguồn trên máy thu đều là tin ảnh thì ở lại). Hướng sửa: tính cả vai đã rút trên anhSub khi dựng `cham`, sửa CTE tương ứng, thêm cảnh vào ma trận.
- **Tờ áp bước 4: lệnh chạy khô ghi «trên máy thu» bị chính lệnh từ chối, thoát 2** — `_acceptance/danh-ba-nguoi-len-cloud/ap.md:121` · low · AC: AC-5
  Bước 4 yêu cầu chạy khô trước trên máy thu bằng `node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --kho`. Không đặt DATABASE_URL thì lệnh lấy DB mặc định `oneinvest`, còn kiemDich với `--kho` chỉ nhận tên `oneinvest_*`. Đã gọi kiemDich với đúng URL mặc định: trả «--kho chỉ chạy trên DB thử oneinvest_*, không phải «oneinvest»», main đặt exitCode 2. Bước tiền kiểm ngay trước khi bật công tắc đẩy lượt đầu lên cloud vì thế không chạy được như đã viết. Lệnh đúng là dạng của executor ng5_kho: `bash db/db-thu.sh oneinvest_suite_ng5k --chay node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --kho`.
- **Hình dạng 2 (fixture viết tay lệch bên ghi thật): cảnh «một chủ thể, bản ghi chữ đã nghỉ» của NG5-AC-9 tự dựng evidence của party_roles từ tin chữ, trong khi bộ dựng danh bạ lấy từ tin ảnh đang sống** — `pipeline/sync-cloud-danh-ba-nguoi.test.mjs:492` · medium · AC: AC-9
  phuAnh chèn thẳng party_roles với evidence { offer_id, post_ids } của bản ghi ĐẦU TIÊN mỗi chủ thể (`if (!vaiDaCo.has(sub))`, dòng 491-493). Ở cảnh n=8 (dòng 453: tin chữ đã nghỉ + tin ảnh đang sống, cùng sub s8), bản ghi đầu là tin chữ nên evidence trong fixture sạch.  Bên ghi thật làm ngược lại. `giaiNguoi` trong pipeline/lib/danh-ba-nguoi.mjs (`ghiVai`, chú thích «bằng chứng lấy từ bản ghi sống») thay evidence bằng bản ghi sống khi bản cũ đã nghỉ, tức là tin ảnh. Tôi đã chạy `giaiNguoi` thuần, không DB, trên đúng cặp tin này: vai ra evidence = {offer_id: tin ảnh, post_ids: [bài ảnh]}.  Đưa dòng ấy qua `locNguoiTinAnh` thì nó đi nguyên, và `soatNguoiTinAnh` trả []. Lý do: cả hai hàm chỉ gạt hay soát mã tin ảnh ở party_contacts, còn chủ thể này thuộc `ngoaiSub`. Vậy mã tin ảnh và mã bài ảnh có thể lên cloud qua party_roles.evidence mà ca vẫn xanh.  Các assert ở dòng 531-534 cũng chỉ nhìn evidence của party_contacts, nên không có gì lộ chỗ này. Fixture phải lấy vai từ giaiNguoi/dungNguoi (rút từ writer, đọc bằng reader).

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Tờ áp bước 1: lệnh kiểm sau so số dòng view 177 với một dòng bảng không khớp, làm theo thì luôn phải dừng**
  Người dùng thấy gì: Người áp theo tờ hướng dẫn sẽ thấy phép kiểm số dòng báo lệch và dừng lại dù dữ liệu đúng, phải tự đối chiếu lại bằng số khác.
  Căn cứ: Chỉ làm người áp dừng nhầm một bước và hỏi lại, không làm mất hay lộ dữ liệu; ghi chú sửa số trong tờ áp rẻ và làm được bất cứ lúc nào trước khi áp.
  file: `_acceptance/danh-ba-nguoi-len-cloud/ap.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): NG5-AC-11/du-vi-pham tuyên «mỗi bảng, mỗi luật cấy một dòng» nhưng bỏ sót luật, và danh sách không bị so với danh sách của mã**
  Người dùng thấy gì: Nếu sau này có người thêm một luật chặn dữ liệu cấm mà quên cấy ca thử, bài kiểm vẫn xanh nên có thể lọt một chỗ rò mà không ai biết.
  Căn cứ: Hiện chưa có dữ liệu nào lộ, chỉ là lưới an toàn mỏng hơn lời hứa; ghi rõ giới hạn rồi bổ sung ca thử sau rẻ hơn nhiều so với chặn việc đẩy lên.
  file: `pipeline/sync-cloud-danh-ba-nguoi.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): NG5-AC-10 grep lệnh bật/tắt công tắc trong ap.md, còn nhánh CLI --cong-tac-nguoi không ca nào chạy**
  Người dùng thấy gì: Lệnh bật hoặc tắt chia sẻ danh bạ lên cloud chưa được thử chạy thật; nếu bị đảo nghĩa thì người áp có thể bật khi định tắt.
  Căn cứ: Việc bật có lời riêng của người duyệt và có dòng ghi vết, nên sai sẽ bị thấy ngay và tắt lại được; thêm một ca thử rẻ và có thể làm sau.
  file: `pipeline/sync-cloud-danh-ba-nguoi.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Sáu bảng Người lên cloud mà không áp bộ lọc tin S03 đọc từ ảnh (trái ADR-0018 mục 6) (r3 · tệp đã đổi)**
  Người dùng thấy gì: Người chỉ có tin đọc từ ảnh vẫn có thể lên cloud kèm tên, SĐT và mã tin của họ, dù luật nói nhóm này ở lại máy thu. Số liệu hoạt động trên cloud cũng đếm cả các tin đó.
  Căn cứ: Đây là quyết định chính sách về dữ liệu rời máy, chưa có lời của Mạnh, nên cần một việc riêng chứ không nên sửa lẻ trong hàng này.
  file: `pipeline/sync-cloud.mjs`
  severity: medium
  Đề xuất: new-contract

- **Tờ áp ghi bước 3 và bước 4 cần lời riêng, nhưng sau bước 2 lượt cloud-sync 15 phút tự ghi (r3 · tệp đã đổi)**
  Người dùng thấy gì: Nếu áp từng bước tách rời, lượt đồng bộ tự động có thể chạy giữa chừng và làm mọi bảng cloud ngừng cập nhật cho tới khi áp đủ quyền. Dữ liệu không mất, chỉ chậm.
  Căn cứ: Hậu quả tạm thời và tự hết khi áp đủ các bước; người áp có thể tránh bằng cách áp liền hai bước.
  file: `_acceptance/danh-ba-nguoi-len-cloud/ap.md`
  severity: medium
  Đề xuất: known-limits

- **Leak gate thêm 5 tới 10 lời gọi cloud tuần tự trong khi trần 45 s giữ nguyên và lượt thật đã dùng 28–34 s (r3 · tệp đã đổi)**
  Người dùng thấy gì: Lượt đồng bộ có thể báo lỗi vì bước soát rò rỉ quá giờ dù dữ liệu đã ghi xong, và lúc đó vi phạm rò thật nếu có sẽ không được báo.
  Căn cứ: Dữ liệu vẫn ghi đúng và lượt sau chạy lại được, nhưng bước soát an toàn bị cắt nên cần đo thật sớm sau khi áp.
  file: `pipeline/sync-cloud.mjs`
  severity: medium
  Đề xuất: known-limits

- **Sáu bảng Người lên cloud không lọc người bán và vai của tin S03 đọc từ ảnh (ADR-0018 mục 6) (r3 · tệp đã đổi)**
  Người dùng thấy gì: Tên, SĐT và mã tin của người chỉ có tin đọc từ ảnh có thể lên cloud trái với luật giữ chúng ở máy thu. Bảng số liệu trên cloud cũng lệch so với danh sách tin.
  Căn cứ: Dữ liệu người bán đã rời máy thì khó rút lại, nhưng đây là quyết định chính sách cần Mạnh chốt trước khi áp lên cloud.
  file: `pipeline/sync-cloud.mjs`
  severity: medium
  Đề xuất: new-contract

- **Áp bước 2 mà chưa áp bước 3 làm hỏng mọi lượt sync; lời riêng của bước 4 không chặn được lượt đẩy đầu (r3 · tệp đã đổi)**
  Người dùng thấy gì: Áp thiếu bước hoặc sai thứ tự thì đồng bộ tự động hỏng, hoặc ghi dữ liệu Người lên cloud sớm hơn lời cho phép.
  Căn cứ: Không mất dữ liệu nhưng có thể ghi lên cloud trước khi Mạnh gật đầu; nên ghi thành lưu ý cho người áp.
  file: `_acceptance/danh-ba-nguoi-len-cloud/ap.md`
  severity: medium
  Đề xuất: known-limits

- **Lệnh --hai-phia cắt micro-giây của mốc created_at nên dung sai gồm cả lô người đã có trên cloud (r3 · tệp đã đổi)**
  Người dùng thấy gì: Lệnh so số người giữa cloud và máy thu có thể in khớp dù cloud thiếu một lô người cuối.
  Căn cứ: Chỉ làm phép kiểm sau áp lỏng hơn, người đọc số vẫn kiểm lại được và sửa sau rẻ.
  file: `pipeline/scripts/do-danh-ba-nguoi-cloud.mjs`
  severity: low
  Đề xuất: known-limits

- **Trên cloud, bí danh tên mới nhất bị che về NULL che khuất tên hợp lệ cũ hơn trong danh sách (r3)**
  Người dùng thấy gì: Một người hiếm gặp có tên mới nhất bị che sẽ hiện như không có tên trên cloud dù còn tên cũ hợp lệ.
  Căn cứ: Chỉ ảnh hưởng một dòng giá trị rất ít (1 trong hơn 119 nghìn), không mất dữ liệu và máy thu vẫn đúng.
  file: `app/src/lib/ops/people.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn, không rút từ bên đọc thật): NG5-AC-5/chi-muc EXPLAIN năm câu tự viết, câu «tìm theo tên» không phải câu mà /ops/people chạy (r3)**
  Người dùng thấy gì: Tìm người theo tên trên cloud có thể chậm khi bảng lớn mà bài thử không phát hiện.
  Căn cứ: Chỉ ảnh hưởng tốc độ, không sai dữ liệu, và đo lại sau áp rồi thêm chỉ mục sau là việc rẻ.
  file: `pipeline/tests/danh-ba-nguoi-ddl.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): offer_registry_link của khuôn cloud E6 dựng tay bốn cột và nạp bằng câu tự viết, không đi qua view 148 hay tệp DDL cloud của nó (r3)**
  Người dùng thấy gì: Lọc theo dự án trên cloud được thử trên dữ liệu đơn giản hơn dữ liệu thật, nên có thể sót ca lạ.
  Căn cứ: Không mất dữ liệu, chỉ là bài thử chưa phủ hết; lỗi nếu có sẽ hiện ở lượt đo sau áp và sửa sau không đắt.
  file: `app/tests/danh-ba-nguoi-len-cloud.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): rào «mọi CREATE TABLE trong thước E7 nằm trong lược đồ tạm» chỉ grep mã nguồn .mjs, không thấy tệp DDL mà thước thực thi (r3 · tệp đã đổi)**
  Người dùng thấy gì: Nếu dòng chọn lược đồ tạm bị sửa sai, lệnh đo có thể tạo bảng vào lược đồ thật mà bài thử vẫn xanh.
  Căn cứ: Cần một sửa đổi sai khác mới xảy ra, và lệnh đo chạy trên bản chép chứ không trên cloud thật.
  file: `pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): mẫu cột cấm MAU_COT_CAM có chín nhánh, ca E4 chỉ cấy một phần, không có ma trận nhánh × vị trí (r3 · tệp đã đổi)**
  Người dùng thấy gì: Một số kiểu tên cột cấm chưa có bài thử riêng nên nếu mẫu bị sửa hỏng, có thể không ai biết ngay.
  Căn cứ: Chỉ là độ phủ bài thử, không ảnh hưởng người dùng hôm nay và bổ sung sau rẻ.
  file: `pipeline/sync-cloud-danh-ba-nguoi.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E1 hứa băm nội dung mọi bảng có sẵn trước và sau migration, test chỉ băm bốn bảng (r3)**
  Người dùng thấy gì: Bài thử không phát hiện nếu migration lỡ sửa dữ liệu ở vài bảng danh bạ ít dùng.
  Căn cứ: Migration hiện chỉ tạo view, nên rủi ro thấp và có bước soát chữ bù.
  file: `pipeline/tests/danh-ba-nguoi-len-cloud.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên đủ lớp nhưng so với chính danh sách của mình): «SQL_DEM_THANG đủ sáu bảng Người» so với BANG chép tay cùng tệp, không so BANG_NGUOI của sync-cloud (r3 · tệp đã đổi)**
  Người dùng thấy gì: Nếu sau này thêm bảng Người vào đồng bộ, lệnh đo có thể không đo bảng mới mà vẫn báo xanh.
  Căn cứ: Chỉ xảy ra khi có thay đổi sau này, không ảnh hưởng dữ liệu hiện tại, và thêm bài so sánh sau là rẻ.
  file: `pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): bộ đếm 42P01 trên đường pool của trang chưa từng được chứng minh là đếm được, chiều đỏ chỉ thử client qc (r3)**
  Người dùng thấy gì: Một trang Người trên cloud có thể lỗi thiếu bảng mà bài thử vẫn báo không lỗi.
  Căn cứ: Lỗi nếu có sẽ hiện ngay khi mở trang sau áp và người dùng tải lại được, sửa sau không đắt.
  file: `app/tests/danh-ba-nguoi-len-cloud.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): HS-AC-7 khẳng định 0 truy vấn bằng bộ đếm không được chứng minh, và regex còn dò tên bảng cũ registry_aliases (r3)**
  Người dùng thấy gì: Bài thử có thể xanh dù trang hồ sơ vẫn truy vấn khi thiếu bảng, nên trang có thể chậm hoặc lỗi trong ca hiếm.
  Căn cứ: Chỉ là bài thử yếu, người dùng chỉ gặp khi thiếu bảng, và sửa bộ đếm sau rẻ.
  file: `app/tests/ho-so-360-nguoi.test.tsx`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
