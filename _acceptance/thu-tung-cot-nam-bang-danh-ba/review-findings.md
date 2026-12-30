# Review findings: thu-tung-cot-nam-bang-danh-ba (round 1)

## Trong hợp đồng

- **Bảng không so được ở lần đo trước vẫn bị coi là đã có mốc, nên lần đo sau thoát 0 dù có dòng bị bỏ sót** — `pipeline/scripts/so-nam-bang-cloud.mjs:93` · medium · AC: AC-4
  `soi = !!nho && nho.luot !== luot` là một cờ chung cho cả năm bảng. Khi một bảng rơi vào nhánh `boQua` (dòng 97-107: lượt khô bỏ qua registry_projects, hay hai phía không cùng cột), vòng lặp `continue` và `doi[b]` giữ mảng rỗng từ dòng 92. Dòng 151 vẫn trả `nho` chứa mảng rỗng ấy, và main() ghi đè tệp nhớ ở dòng 222. Mốc cũ của bảng mất, và «chưa đo được» bị ghi thành «đã đo, 0 dòng khác sổ».  Lần đo ở lượt sau có `soi = true`, `cu` rỗng nên `sot = 0`. Lệnh in «khớp ... không dòng nào bị bỏ sót từ lần đo trước» và thoát 0, trong khi bảng đó chưa từng có mốc. AC-4 đòi thoát 4 khi chưa có lần đo ở lượt trước.  Đã tái hiện bằng sc/local/exec giả, không DB: lần 1 registry_projects bị bỏ qua (thoát 1); lượt L2 bỏ sót dòng `a`; lần 2 in «đổi sau lượt 1», «khớp ...», thoát 0. Nhánh bỏ qua registry_projects có thật trong sync-cloud (`boSoDuAn`). Không ca nào của bộ thử đi qua nhánh `boQua`.  Hướng sửa: không ghi khoá của bảng `boQua` vào `nho.doi` (hoặc giữ mốc cũ của nó), và tính `soi` theo từng bảng.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đầu tệp lệnh so nói chỉ có MỘT ca báo oan «bỏ sót», nhưng đường đẩy riêng PL22 đã có trong cây tạo ra ca thứ hai**
    Người dùng thấy gì: Khi đường đẩy riêng tin S03 được bật, người trực có thể thấy lời báo «bỏ sót» dù không có gì bị sót. Ghi chú họ đọc khi vận hành chỉ nói tới một ca báo oan khác nên dễ tin báo động giả.
    Căn cứ: Hôm nay chưa xảy ra vì công tắc chưa bật, không mất hay lộ dữ liệu, và đã có hàng việc riêng phải xong trước khi bật.
    file: `pipeline/scripts/so-nam-bang-cloud.mjs`
    severity: medium
    Đề xuất: known-limits

- **`paths` của E1-E5, E8, E9 thiếu thư viện mà lệnh so và đồng bộ dùng trực tiếp, nên bằng chứng không bị đánh dấu cũ khi chúng đổi**
    Người dùng thấy gì: Sau này nếu một phần dùng chung của việc so và đồng bộ bị sửa, hồ sơ này vẫn được coi là còn mới, nên người duyệt có thể không biết cần thử lại năm bảng danh bạ.
    Căn cứ: Không lộ hay mất dữ liệu và người dùng chưa gặp gì ngay, rủi ro chỉ xuất hiện khi có thay đổi sau này, và bổ sung danh sách theo dõi thì rẻ.
    file: `_acceptance/thu-tung-cot-nam-bang-danh-ba/evals.yaml`
    severity: medium
    Đề xuất: known-limits

- **Dòng bị lượt bỏ sót mà đổi thêm lần nữa trước lần đo sau thì không bị báo; lệnh thoát 0 và nói «không dòng nào bị bỏ sót»**
    Người dùng thấy gì: Một dòng đã bị đồng bộ bỏ sót mà sau đó lại đổi tiếp trên máy thu thì phép so vẫn báo không sót gì. Số liệu hay đổi như giá hoặc số căn còn lại có thể cũ trên trang mà người trực không được báo.
    Căn cứ: Hậu quả đáng kể vì người trực nhận lời trấn an sai, nhưng không lộ hay mất dữ liệu và lượt chép trọn hằng đêm đưa số về đúng, nên người ký cân nhắc giữa ghi giới hạn và mở việc sửa.
    file: `pipeline/scripts/so-nam-bang-cloud.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 4 - Assertion âm-tính-một-mình: ca «tin cha đổi» của them-xoa không chứng tin cha đã được gửi lại**
    Người dùng thấy gì: Bài thử cho tình huống tin gốc đổi chưa chứng minh tin ấy thật sự được gửi lại, nên nếu sau này nơi gắn bị mất trong tình huống đó thì có thể không được phát hiện.
    Căn cứ: Chưa thấy lỗi nào trên dữ liệu, chỉ là bài thử yếu ở một tình huống, và bổ sung kiểm chứng sau này rẻ.
    file: `pipeline/sync-cloud-nam-bang-pg.test.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 5 - Tuyên quét LỚP nhưng thiếu số đếm toàn phần: chiều «giá trị khác» của tung-cot được bỏ qua im lặng, không assert số phần tử**
    Người dùng thấy gì: Nếu sau này danh sách giá trị dùng để thử bị thu hẹp, bài thử có thể bỏ qua một kiểu thay đổi của một cột mà vẫn báo đạt.
    Căn cứ: Đây là rủi ro của bài thử trong tương lai, không ảnh hưởng dữ liệu hiện tại và không lộ gì, thêm phép đếm sau này rẻ.
    file: `pipeline/sync-cloud-nam-bang-pg.test.mjs`
    severity: low
    Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
