# HT109 thử từng cột năm bảng danh bạ: thiết kế

Bối cảnh: HT85 ký 27/12 với giới hạn Ngoài-4. Ca thử từng cột của HT85 lấy khoá bảng ở máy thu; năm bảng danh bạ ở đó là view, không có khoá, nên ca ấy bỏ qua
chúng. Năm bảng: `registry_projects`, `registry_buildings`, `offer_registry_link`, `offer_area_band`, `project_public_profiles`. Nếu một cột của chúng đổi mà lượt
tăng dần không gửi, cloud giữ giá trị cũ tới lượt chép trọn 03:00.

## Cách làm

1. **Bộ thử** `pipeline/sync-cloud-nam-bang-pg.test.mjs`: chạy lượt đồng bộ thật giữa hai DB của cụm PostGIS dùng một lần. Lược đồ phía cloud dựng từ chính các tệp
   `docs/ops/cloud-schema-catchup-*` và `cloud-grant-*`. Mỗi vòng sửa một cột ở mỗi bảng, chạy một lượt tăng dần, rồi so hai phía bằng hai phép so viết riêng.
2. **Lệnh so** `pipeline/scripts/so-nam-bang-cloud.mjs --chay`: chỉ đọc cả hai phía, dùng sổ băm để biết dòng nào chưa đổi từ lượt gần nhất, rồi so nội dung những dòng ấy.
   Dòng máy thu đã khác sổ thì hoặc đổi sau lượt, hoặc bị lượt ấy bỏ sót; một lần đo không phân biệt được. Lệnh nhớ băm của nó ngoài kho.
   Lần đo ở lượt sau, dòng nào mà cả máy thu lẫn sổ vẫn y nguyên thì lượt ở giữa đã bỏ sót nó. Chưa có lần đo ở lượt trước thì
   lệnh nói «chưa kết luận được» và không thoát 0. Chỉ in tên bảng, tên cột, số đếm.
3. **CI**: bộ thử vào `test-nua.json` và `npm test`. `pipeline/tests/cum-rieng.mjs` cho nó một DB riêng và dọn DB, role đã thêm, vì role là của cả cụm.

## Đã cân nhắc

- Mở rộng ca cũ của HT85 (lượt khô, khoá lấy ở máy thu): không được, năm bảng không có khoá ở máy thu.
- Chỉ so cloud thật sau khi bật: chỉ thấy cột nào tình cờ đổi trong ngày; cột ít đổi không bao giờ được thử.
- So thẳng cloud với máy thu lúc này: máy thu đổi suốt ngày nên lúc nào cũng thấy lệch giả.

Không sửa `pipeline/sync-cloud.mjs`, không thêm cấu trúc DB, không đổi dữ liệu.
