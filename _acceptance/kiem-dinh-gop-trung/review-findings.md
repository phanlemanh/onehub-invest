# Review findings: kiem-dinh-gop-trung (round 1)

## Trong hợp đồng

- **Lời gọi lỗi hoặc hết giờ tính 0 USD, nên trần tuần không chặn được tiền thật khi thử lại**
  file: `agent/src/enrich/gom-mu-s03/gom.ts:121` · severity: medium · AC: AC-4 · source: conventions
  Khi goiMot ném lỗi (ví dụ hết giờ 240 giây), r = null nên tien = 0 và ai_calls ghi token null. tienTuanDaChi dùng sum(token) nên cũng ra 0. Nhà cung cấp có thể vẫn tính tiền lời đã hết giờ; đường Anthropic còn tự thử lại 2 lần trong cùng một lời. Lượt hỏng quá nửa thoát 1 và chạy lại mỗi đêm, nhưng các lời đó không bị trừ vào trần. Trái AC-4(c): «tổng tiền của tuần không bao giờ vượt trần dù thử lại bao nhiêu đêm». Lời không có token nên tính bằng mức ước uocLoi. Thêm nữa, kq.length gồm cả lời 0 USD, nên mức trung bình dùng để chặn trước bị kéo thấp.

- **cheSdt che nhầm giá tiền và để lọt số điện thoại viết kiểu thường gặp**
  file: `agent/src/enrich/gom-mu-s03/thuan.ts:43` · severity: medium · AC: AC-9 · source: conventions
  Đã chạy thử hàm. Che nhầm giá: «giá 10.500.000.000» thành «giá 1[SĐT]»; «gia 4.084.500.000» thành «gia 4.[SĐT]». Để lọt số: «(097)3034567», «0973/034/567», «0973 - 034 - 567», «0973..034..567», «973034567» giữ nguyên. Giá là manh mối chính để người duyệt chọn «Cùng căn» hay «Khác căn»; số lọt thì trái AC-9. Regex không chặn khớp giữa một dãy số. Repo đã có mẫu PHONE_RE và gatSo (pipeline/transform-zalo.mjs): chặn giữa dãy bằng (?&lt;!\d)/(?!\d) và có luật giữ đuôi nhóm nghìn của giá. Code mới viết regex riêng và bỏ các rào đó.

- **Trần tiền dùng giá trong tệp cấu hình, không dùng bảng ai_model_prices như hợp đồng ghi**
  file: `agent/src/enrich/gom-mu-s03/gom.ts:69` · severity: low · AC: AC-4 · source: conventions
  AC-4 ghi token của ai_calls «nhân bảng giá ai_model_prices». tienTuanDaChi nhân tổng token của mọi lời trong tuần với giá của model ĐANG chọn trong agent/config/doc-gop-s03.json, không nhóm theo cột model. Đổi model giữa tuần (hay chạy lại bằng model khác) thì tiền cũ bị tính theo giá mới, có thể thấp hơn thật và cho vượt trần. Không có câu nào trong module đọc ai_model_prices.

- **Lời gọi lỗi hay hết giờ tính 0 USD, nên thử lại nhiều đêm có thể vượt trần tiền tuần**
  file: `agent/src/enrich/gom-mu-s03/gom.ts:133` · severity: medium · AC: AC-4 · source: bugs
  Khi goiMot ném lỗi (ví dụ hết 240 giây trong lúc model đang trả lời), r là null nên tienLoi(null, null) = 0 và ai_calls ghi token NULL. tienTuanDaChi() cộng token nên các lời này cũng bằng 0 ở đêm sau. Đường mặc định là anthropic với maxRetries: 2, nên một lời có thể gửi tới ba lần mà chỉ tính tối đa lần cuối. Nhà cung cấp có thể vẫn tính tiền lời hết giờ. Lượt thoát 1 được chạy lại mỗi đêm, nên lời hứa của AC-4 không được bảo đảm. Trần chỉ chặn được phần lời gọi có báo token. (Trùng với finding đầu tiên.)

- **So sánh chỉ xét offer_ids[0], nên hai bản chữ chung tin vẫn có thể bị tính là «luật tách»**
  file: `agent/src/enrich/gom-mu-s03/so-sanh.ts:26` · severity: medium · AC: AC-5 · source: bugs
  Bản chữ giữ danh sách offer_ids (nhiều bài cùng chữ có thể thuộc nhiều tin), và thiết kế định nghĩa «luật gộp» là chung offer_id sống. Nhưng tinCua chỉ lấy phần tử đầu. Ví dụ A thuộc [o1, o2], B thuộc [o2]: hai bản chung o2 nhưng mã so o1 với o2. Nếu model gộp A và B thì thành «model gộp, luật tách», sinh thẻ sai và cộng o1, o2 vào tử số tách nhầm. Đồng thời o2 chỉ còn một bản chữ nên rơi khỏi mẫu số gộp nhầm.

- **Che SĐT bỏ sót các cách viết thường gặp như «(+84) 912 345 678»**
  file: `agent/src/enrich/gom-mu-s03/thuan.ts:38` · severity: medium · AC: AC-9 · source: bugs
  SDT_RE chỉ cho phép tối đa một ký tự khoảng trắng, chấm hoặc gạch giữa hai chữ số. Đã chạy thử đúng biểu thức này: «(+84) 912 345 678», «+84 (0)912345678», «0912,345,678» và «0912 - 345 - 678» đều giữ nguyên. Số này vào evidence rồi hiện trên thẻ, trái AC-9. Chiều ngược lại, giá «5.000.000.000» thành «5.[SĐT]» và «30.000.000.000» thành «3[SĐT]», làm người duyệt mất giá để so.

- **Chạy --lap-tuan có thể đưa số thẻ của một tuần vượt trần 30**
  file: `agent/src/enrich/gom-mu-s03/ghi.ts:42` · severity: low · AC: AC-5 · source: bugs
  Trần 30 (TRAN_THE) chỉ áp cho danh sách cặp của lượt đang chạy. --lap-tuan xoá số cũ nhưng giữ mọi thẻ cũ và không đếm chúng. Nếu lần chạy lại model cho ra các cặp lệch khác, có thể thêm tới 30 thẻ nữa cho cùng tuần. AC-5 ghi tối đa 30 thẻ mỗi tuần. Khối Ops đếm cả thẻ của lượt cũ, trong khi so_the trong detail chỉ là số của lượt mới.

- **Hình dạng 4 (âm tính một mình): ca «mù» cấm các giá trị không có trong fixture**
  file: `agent/tests/gom-mu-s03.test.ts:255` · severity: medium · AC: AC-3 · source: measurement
  Dòng 255 assert yêu cầu không chứa NHOM_THAT, '|sender:', 'rent_lt|'. Hàm ban() (dòng 221-224) và mau() không đặt tên nhóm hay khoá luật vào đầu vào; NHOM_THAT chỉ được khai ở dòng 220 rồi dò vắng. Ba assert này luôn xanh dù yeuCauNguoi có rò hay không. Đối chứng dương (dòng 259-264) chỉ phủ OFFER. E3 lại hứa dò «giá trị thật của fixture».

- **Hình dạng 3 (không đo quan hệ): ca gộp bản chữ xanh cả khi không có bản nào**
  file: `agent/tests/gom-mu-s03.test.ts:190` · severity: medium · AC: AC-2 · source: measurement
  Dòng 190 là `if (theo.has('vua1')) assert.equal(v1.length <= 1, true)`. Nó được bỏ qua khi vua1 không trúng mẫu, và vẫn xanh khi v1.length = 0. Không assert nào kiểm bản gộp có so_lan = 2 hay đủ 2 post_ids. v1 còn lọc đúng bằng chữ đã chuẩn hoá, nên nếu layMau thôi chuẩn hoá thì bản chưa gộp bị lọc ra, v1 vẫn ≤ 1. Dòng 191 chỉ gọi chuanHoa trực tiếp, không chứng minh layMau dùng nó để gộp. Dòng 182 (`if (theo.has('nang0'))`) cũng chỉ assert có điều kiện.

- **Hình dạng 2 (không round-trip): tiền đã chi của tuần được gõ tay, bộ đọc ai_calls không được thử**
  file: `agent/tests/gom-mu-s03.test.ts:316` · severity: high · AC: AC-4 · source: measurement
  Ca (c) «thử lại sau lượt hỏng» truyền hằng daChi: 0.7 vào gomMu. Chuỗi thật là recordCall ghi ai_calls, rồi tienTuanDaChi đọc theo viec + trace (gom.ts:64). Không test nào đi qua chuỗi này với dữ liệu: ca DB (gom-mu-s03-db.itest.ts dòng 74, 88, 93, 105) thay recordCall bằng mảng hay hàm rỗng, nên ai_calls trống và tienTuanDaChi luôn ra 0. Sai trace, viec hay công thức trong tienTuanDaChi thì mọi ca vẫn xanh, trong khi E4 hứa chiều đỏ «bỏ cộng tiền đã chi → VUOT TRAN TUAN».

- **Hình dạng 4 (âm tính một mình): thẻ không còn SĐT nhưng không kiểm chữ đã che có mặt**
  file: `agent/tests/gom-mu-s03-db.itest.ts:86` · severity: medium · AC: AC-9 · source: measurement
  Assert duy nhất về nội dung thẻ là !JSON.stringify(the).includes('0912345678'). Không assert '[SĐT]', chữ «căn A1», hay a.chu khác rỗng, nên evBan ghi chuỗi rỗng hoặc evidence {} vẫn xanh. Không có đối chứng dương trong ca này. Assert cũng chỉ dò một chuỗi nguyên văn, không dùng regex SĐT; URL không có trong fixture, dù E5 hứa che cả SĐT dạng bất kỳ và URL trên thẻ. E5 ở gom-mu-s03.test.ts không dựng evidence thẻ nào (không gọi ghiTuan).

- **Hình dạng 5 (thiếu phần tử ma trận): chiều đỏ «gom trước hom-qua» được hứa nhưng không có, assert thứ tự yếu**
  file: `pipeline/scripts/doc-gop-gom-mu-tuan.test.mjs:50` · severity: low · AC: AC-7 · source: measurement
  E9 hứa hai chiều đỏ; tệp chỉ có bản chép cho mã 75 (dòng 80-89), không có bản chép đặt gom trước hom-qua. Ca thứ tự (dòng 50) chỉ kiểm dòng cuối sổ là gom: không kiểm sổ có đúng ba dòng pl34, pl34, gom hay hai ngày theo thứ tự. Gom chạy thêm một lần trước hom-qua, hoặc hom-kia bị bỏ, vẫn xanh. Cột «75» của chiều đỏ cũng dùng `[0, 75]`, không phải `[75, 0]` của ma trận chính.

- **Hình dạng 5 (thiếu phần tử): E4 hứa đếm câu INSERT = 0 khi chạm trần nhưng test không có client giả**
  file: `agent/tests/gom-mu-s03.test.ts:300` · severity: medium · AC: AC-4 · source: measurement
  E4 tuyên ca (a), (b) «không lời ghi dq hay thẻ (client giả đếm câu INSERT = 0)». Test gọi thẳng gomMu, hàm này không nhận client DB và không bao giờ ghi dq hay thẻ, nên không có assert nào về việc không ghi. Nhánh thật `if (g.ma !== 0) return` nằm ở chayTuan trong luot.ts và không có ca nào chạy chayTuan với mã 1 hay 3 (ca DB chỉ chạy lượt thành công). Bỏ nhánh đó thì test vẫn xanh. Lời hứa «3/5 lời hỏng → không ghi» của E3 (dòng 270-280) cũng thiếu đúng phép đo này.

- **Hình dạng 5 (thiếu phần tử): E10 hứa ca bộ đọc ném lỗi, không có test nào**
  file: `app/tests/gom-mu-s03-khoi.test.tsx:36` · severity: medium · AC: AC-8 · source: measurement
  E10 có ba trạng thái: có dòng, trống, và «bộ đọc ném lỗi → dòng lỗi có nút Thử lại». Tệp chỉ có ca có dòng và ca trống; không có assert cho RegionError hay «Thử lại» (nối ở app/src/app/ops/quality/page.tsx). Gỡ RegionError khỏi trang thì test vẫn xanh.

- **Hình dạng 5 (thiếu phần tử): E8 hứa ca thẻ entity_match trả 422 và route tiêm, tệp không có**
  file: `app/tests/gom-mu-s03-the.test.tsx:126` · severity: medium · AC: AC-6 · source: measurement
  E8 hứa đối chứng «thẻ entity_match vẫn đòi chạm ứng viên (422)» và «bản route tiêm INSERT silver_labels khi approved → ca đỏ». Tệp chỉ có ba ca gom (dòng 111-125) và một câu INSERT silver_labels gửi từ test (dòng 127). Phép sau chỉ chứng minh hàm băm đổi, không phải route bị bắt; không có ca entity_match nào. Các bảng rỗng ở DB trống còn làm câu UPDATE/DELETE do route gây ra không đổi băm (không dòng nào để sửa), và không bảng nào được nạp dòng trước khi băm. Ghi chú vòng này: chính câu INSERT silver_labels ở dòng 127 đang làm E8 đỏ (thiếu cột listing_intent not-null).

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ghi số tuần và thẻ không nằm trong một giao dịch: hỏng giữa chừng là mất thẻ của tuần đó**
  Người dùng thấy gì: Nếu máy hoặc kết nối đứt đúng lúc ghi kết quả tuần, tuần đó có thể thiếu một số hoặc thiếu thẻ lệch mà không ai được báo, và các đêm sau bỏ qua tuần đó.
  Căn cứ: Hiếm gặp, chỉ mất phần đo của một tuần chứ không đụng dữ liệu tin, và người vận hành chạy lại tuần bằng tay được.
  file: `agent/src/enrich/gom-mu-s03/ghi.ts`
  severity: high
  Đề xuất: known-limits

- **Chữ bài gốc vào thẻ /ops/review mà không đổi tên nguồn thật thành mã S0x**
  Người dùng thấy gì: Thẻ duyệt có thể hiện tên thật của nguồn nếu bài gốc có nhắc tới, cho người vận hành thấy thứ lẽ ra chỉ hiện bằng mã.
  Căn cứ: Chạm luật giữ kín tên nguồn nhưng chỉ hiện trong khu vận hành nội bộ và chỉ khi bài tự nhắc tên, nên cần quyết định riêng về cách che.
  file: `agent/src/enrich/gom-mu-s03/ghi.ts`
  severity: medium
  Đề xuất: new-contract

- **Bước gom không theo mốc hết giờ của job đêm**
  Người dùng thấy gì: Trong trường hợp xấu, bước gom chạy kéo dài làm các bước đêm sau bắt đầu trễ.
  Căn cứ: Chỉ xảy ra khi bước trước xong sát giờ và model chậm, hậu quả là trễ lịch đêm chứ không mất dữ liệu, và tuần sau tự hồi.
  file: `pipeline/doc-gop-hang-ngay.sh`
  severity: medium
  Đề xuất: known-limits

- **Số tuần có thể ghi sai model và đường gọi khi đã lùi sang đường khác**
  Người dùng thấy gì: Dòng số tuần có thể ghi tên model khác với model thật đã được gọi khi hệ thống lùi sang đường dự phòng.
  Căn cứ: Chỉ làm nhãn ghi chú sai lệch, không đổi số đo hay tin, và đối chiếu được qua sổ cuộc gọi.
  file: `agent/src/enrich/gom-mu-s03/luot.ts`
  severity: low
  Đề xuất: known-limits

- **Trên cloud, khối «Gom tin S03 — thước tuần» luôn hiện lỗi vì cloud không có bảng review_queue**
  Người dùng thấy gì: Khi mở trang chất lượng trên bản cloud, khối thước gom tuần luôn báo không tải được và bấm thử lại vẫn lỗi, dù số liệu đã được đồng bộ lên.
  Căn cứ: Người vận hành từ xa không xem được thước nào cả, nhưng bản trên máy thu vẫn đọc bình thường và không mất dữ liệu.
  file: `app/src/lib/ops/quality-gom-mu.ts`
  severity: high
  Đề xuất: new-contract

- **Ghi kết quả tuần không nằm trong giao dịch: hỏng giữa chừng thì tuần bị coi là đã xong và mất thẻ**
  Người dùng thấy gì: Nếu việc ghi đứt giữa chừng, tuần đó bị coi là đã xong dù thiếu số hoặc thiếu thẻ lệch, và không ai được báo.
  Căn cứ: Hiếm gặp, chỉ mất phần đo của một tuần, không đụng dữ liệu tin, chạy lại tuần bằng tay được.
  file: `agent/src/enrich/gom-mu-s03/ghi.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay): khối và thẻ app đọc dữ liệu gõ tay, không lấy từ ghiTuan**
  Người dùng thấy gì: Nếu bộ ghi đổi tên trường, giao diện có thể hỏng mà các bài kiểm vẫn xanh, người dùng chỉ thấy khi mở trang.
  Căn cứ: Rủi ro nằm ở lần sửa sau, không phải lỗi hiện tại, và phát hiện được khi mở trang thật.
  file: `app/tests/gom-mu-s03-khoi.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): ca E8 cuối grep mã nguồn tìm nhãn nút**
  Người dùng thấy gì: Một bài kiểm nút duyệt chỉ đọc chữ trong mã nên có thể vẫn xanh khi một nút bị xoá.
  Căn cứ: Bài kiểm render chính đã có, nên rủi ro nhỏ và chỉ liên quan chất lượng kiểm thử.
  file: `app/tests/gom-mu-s03-the.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (thiếu phần tử): lệnh E1b không chạy phép git grep và các chiều đỏ mà expected hứa**
  Người dùng thấy gì: Không có phép kiểm tự động nào bắt được việc chữ lý do nhãn mẫu vô tình nằm lại trong kho mã.
  Căn cứ: Hiện chưa có chữ nhãn nào lọt vào và lệnh vẫn đúng với các hàm đếm, nên chỉ là khoảng hở kiểm tra.
  file: `_acceptance/kiem-dinh-gop-trung/evals.yaml`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
