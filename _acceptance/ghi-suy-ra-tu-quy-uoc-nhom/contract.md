---
schema_version: 1
feature: Tin S03 căn hộ của nhóm có quy ước toà đã bật (GCQ1) nhận toà từ bí danh quy ước thành phát biểu suy ra kèm thẻ, phiên bản, băm; chữ bài thắng; tắt hay đổi phiên bản thì phát biểu rút; dự án, phân khu đã do thẻ địa chỉ (TG2) ghi
slug: ghi-suy-ra-tu-quy-uoc-nhom
owner: phanlemanh@gmail.com
risk_tier: T3      # chạm db/migrations (t3_paths); lộ trình ghi T3
surfaces: [db, pipeline]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-02
design_doc: _acceptance/ghi-suy-ra-tu-quy-uoc-nhom/design.md
---

# Acceptance Contract: ghi-suy-ra-tu-quy-uoc-nhom

## Context

Hàng GCQ2 (`docs/plan/lo-trinh.json`), mốc MS3, vai nền. Đứng trên GCQ1 (bảng quy ước có phiên bản, `apQuyUoc`, trạng thái bật
theo nhóm × trường — chưa có mã, chờ PL18) và DA2 (trường `project_node_id`, `subzone_node_id` trên tin, đã ký). Dự án, phân khu
từ nhóm đã có ở TG2 `dong-dau-dia-chi-luc-nap` (design §1), nên vòng này chỉ ghi toà. Con số trên màn: tin S03 căn hộ gắn mức toà
(`offer_building.muc = 'toa'`) trên DB máy thu, 3.648 ngày 02/12. Bảng phủ ca: design §2.

Từ ngữ: **quy ước bật** = phiên bản mới nhất của quy ước nhóm có trường toà ở trạng thái `dat` (GCQ1); **phát biểu quy ước** =
dòng `field_assertions` field `universal_property_id`, rule `quy-uoc-nhom-toa`, chưa rút; **phát biểu ghép toà** = dòng chưa rút
của bốn rule `ghep-toa-*` (PL20).

## Criteria

- AC-1: Given ma trận bài viết trước cho hàm thuần `toaTuQuyUoc(bai, quyUoc, trangThai, danhBa)`, mỗi ô một bài:
  - trường toà `dat`, bí danh khớp một toà active, bài không có phát biểu ghép toà → ghi UPI toà ấy;
  - bài có phát biểu ghép toà (cùng toà hay khác toà) → không ghi, lý do `chu-bai-thang`;
  - bài chỉ mức vùng, toà quy ước nằm trong vùng → ghi; toà ngoài vùng → không ghi, lý do `trai-vung`;
  - trạng thái `chua_do` · `duoi_nguong` · `thieu_mau` → không ghi, lý do `tat-quy-uoc`;
  - bí danh khớp hai toà → `mo-ho`; không khớp → `khong-khop`; bài khớp ngoại lệ → `ngoai-le`;
  - toà đích `buildings.status` khác `active` → `toa-nghi`; toà đích ngoài các dự án của thẻ → `ngoai-du-an`;
  - (theo Hỏi-2, lối khuyến nghị) trường `dat` nhưng tỉ lệ điểm `n_dung / n_doi` < 0,95 → `duoi-95`,
  When gọi `toaTuQuyUoc`,
  Then mỗi ô một assert về quyết định và lý do (số assert = số ô). Bốn đột biến đỏ, thông điệp nêu tên ô: bỏ kiểm phát biểu ghép
  toà; bỏ kiểm trạng thái `dat`; bỏ kiểm toà trong vùng; bỏ kiểm toà thuộc dự án của thẻ.
- AC-2: Given DB của riêng lượt áp chuỗi migration của nhánh, một quy ước hai nhóm (A toà `dat`, B toà `duoi_nguong`) nạp và đo
  bằng chính lệnh nạp và lệnh đo của GCQ1 (không cấy tay bảng quy ước), và tin của cả hai nhóm,
  When chạy bước ghi toà quy ước hai lần,
  Then lần một mỗi tin hợp lệ của A có đúng một phát biểu quy ước, `evidence_tier = inferred`, `method_version =
  quy-uoc-nhom-toa@1`, `evidence` có `the`, `version`, `content_hash`, `viet` khớp quy ước; tin của B 0 phát biểu; lần hai 0 dòng
  mới, 0 dòng rút. `evidence`, stdout, stderr không chứa chuỗi khoá nhóm, tên nhóm của fixture.
- AC-3: Given trạng thái sau AC-2,
  When (a) trường toà của A về `duoi_nguong`; (b) bật lại; (c) nạp phiên bản 2 của A (mọi trường `chua_do`) rồi đo đạt;
  (d) thẻ địa chỉ của A bị bác (`status = 'bac'`) hay nghỉ (`retired_at`),
  Then (a) mọi phát biểu quy ước của A rút, lý do `tat-quy-uoc`, các phát biểu khác của tin không đổi; (b) tập (tin, UPI) bằng
  lần một; (c) sau khi nạp v2 trước khi đo: 0 phát biểu quy ước sống của A, phát biểu v1 rút lý do `doi-phien-ban`; sau khi đo:
  phát biểu mang `version = 2`; (d) mọi phát biểu quy ước của A rút, lý do `tat-quy-uoc`. Đột biến «không rút khi tắt» đỏ với thông điệp ghim «tắt quy ước mà phát biểu còn sống».
- AC-4: Sẽ KHÔNG đổi tin của nhóm chưa bật. Given DB của riêng lượt với nhóm C có quy ước `chua_do` và nhóm D không có quy ước,
  When chạy bước ghi,
  Then băm các dòng `field_assertions` có `subject_key` thuộc tin của C, D trước bằng sau; số dòng `offer_project` và
  `offer_building` của tin C, D trước bằng sau.
- AC-5: Given tin X có phát biểu quy ước toà T1, rồi lượt sau ghép toà PL20 ghi cho X phát biểu ghép toà T2,
  When chạy bước ghi,
  Then phát biểu quy ước của X rút, lý do `chu-bai-thang`; `offer_building` của X ra toà T2, `status = 'gan'`. Và: Given tin Y có
  cả phát biểu ghép toà T2 lẫn một phát biểu quy ước T1 sống (cấy tay, giả lập lượt hỏng), When đọc `offer_building`, Then Y ra
  T2, không `xung_dot` — view xếp ghép toà trên quy ước. Đột biến bỏ rào trong view → Y ra `xung_dot`, ca đỏ với thông điệp ghim
  «quy ước đè chữ bài».
- AC-6: Given tin Z chỉ có phát biểu quy ước T1 (không ghép toà),
  When đọc `offer_building`,
  Then Z ra `status = 'gan'`, `muc = 'toa'`, `upi = T1`; tin có phát biểu quy ước trỏ toà đã nghỉ không ra `toa`. Migration chạy
  lại an toàn; DB chưa áp migration này thì view cũ không đọc rule quy ước (Z không gắn).
- AC-7: Given `transform-zalo.mjs` chạy hết một lượt trên DB của riêng lượt,
  When (a) DB thiếu bảng quy ước GCQ1; (b) DB thiếu migration vòng này; (c) bước ghi ném lỗi giả lập,
  Then (a) và (b) in đúng một dòng «bỏ qua» có lý do, thoát 0, 0 phát biểu quy ước; (c) in một dòng `JOB WARN [quy-uoc-nhom-toa]`,
  các bước trước vẫn COMMIT, lượt thoát 0. Bước chạy sau `buocGhepToa` (thứ tự kiểm bằng dò lời gọi trong lượt).
- AC-8: Given diff của nhánh so với `origin/main`,
  When chạy `pipeline/scripts/toa-quy-uoc-ranh-gioi.mjs`,
  Then đỏ khi diff thêm câu ghi (INSERT, UPDATE, DELETE) nhắm `sale_offer_records`, `group_address_cards`, bảng quy ước GCQ1,
  `eval_labels`; khi `sync-cloud.mjs` hay danh sách bảng lên cloud đổi; khi tệp kho của vòng chứa tên nguồn thật; khi bước ghi
  dùng field khác `universal_property_id`. Mỗi luật một bản phá trong cây tạm phải đỏ đúng tên luật.
- AC-9: Given bản chép DB máy thu (DB thử `oneinvest_<…>` trên M5) với quy ước GCQ1 đã nạp và đo,
  When chạy `bash pipeline/scripts/toa-quy-uoc-db.sh do` (áp migration, chạy bước ghi hai lần, rồi tắt mọi quy ước và chạy lại),
  Then in: số tin S03 căn hộ `muc = 'toa'` trước, sau lần một, sau lần hai (bằng lần một), sau khi tắt (bằng trước); số nhóm có
  toà `dat` kèm n và tỉ lệ điểm của từng nhóm; số tin quy ước đè ghép toà = 0 (đếm độc lập bằng SQL riêng của thước); băm phát biểu của tin nhóm chưa bật trước
  bằng sau. Có ít nhất một nhóm toà `dat` thì số tin `muc = 'toa'` sau lần một phải lớn hơn trước, không thì đỏ với thông điệp ghim
  «bật mà không tin nào lên toà»; 0 nhóm `dat` thì thước thoát khác 0 với thông điệp ghim «0 nhóm bật toà — con số trên màn
  không đổi» (hàng trên đường găng chưa xong). In thêm số tin của nhóm chưa bật toà đang có dự án từ rule `dia-chi-the-nhom`
  (thông tin cho Hỏi-3, không chặn).

## Coverage

Quét bằng morphological-scan (preset entity-feature + test-matrix), số đếm DB máy thu 02/12 (design §2):

| Trục | Giá trị | AC |
|---|---|---|
| Trạng thái trường toà | dat · dat dưới 95% điểm · duoi_nguong · thieu_mau · chua_do · phiên bản mới · thẻ bác/nghỉ | AC-1, AC-3 |
| Chữ bài | có ghép toà · chỉ vùng · không gì · ghép toà đến muộn | AC-1, AC-5 |
| Bí danh | khớp một · khớp hai · không khớp · ngoại lệ | AC-1 |
| Toà đích | active · nghỉ · ngoài vùng · ngoài dự án của thẻ | AC-1, AC-6 |
| Vòng đời | ghi · chạy lại · tắt · bật lại · đổi phiên bản | AC-2, AC-3 |
| Nhóm không đổi | chưa bật · không quy ước | AC-4 |
| View | chỉ quy ước · quy ước + ghép toà · chưa áp migration | AC-5, AC-6 |
| Lượt đêm | thiếu bảng GCQ1 · thiếu migration · lỗi bước | AC-7 |
| Ranh giới | cột chuẩn · cloud · tầng A · field | AC-2, AC-8 |
| Dữ liệu thật | trước · sau · chạy lại · tắt | AC-9 |
| Ô bỏ | dự án, phân khu (TG2 đã ghi); giá (không trục phát biểu); tầng (không đo được); tin không thẻ (277, không quy ước) | Out of scope |

## Đường đo

Ô cơ hội đề xuất ngưỡng = điều kiện xong của hàng. Thước:
- «bật khi đạt ≥ 95%» → trạng thái `dat` của GCQ1 cộng tỉ lệ điểm ≥ 0,95 (Hỏi-2, lối khuyến nghị), AC-1, AC-3, AC-9.
- «0 ô quy ước đè chữ bài» → AC-5, AC-9 (đếm độc lập).
- «tắt thì rút hết, chạy lại y nguyên» → AC-3, AC-9.
- «nhóm chưa bật không đổi một dòng» → AC-4, AC-9.
- «không tính bậc B2 từ quy ước cho nhóm chưa bật» → chỉ phủ phần toà của vòng này: AC-4 (`offer_project` không đổi). Dự án từ
  thẻ địa chỉ (TG2) đi theo thẻ đã duyệt, không theo ngưỡng quy ước — Hỏi-3; AC-9 in số tin chịu ảnh hưởng.
- Con số trên màn (tin S03 toà, 3.648 ngày 02/12) → AC-9, có điều kiện đạt.

## Out of scope

- Dự án, phân khu từ nhóm — đã có ở TG2 (`dia-chi-the-nhom`); vòng này không đổi nó.
- Giá số trơn theo quy ước — cần trục phát biểu giá (RESO ListPrice) và đổi transform; hàng riêng.
- Che tầng theo quy ước — chưa đo được (GCQ1 §2), thêm khi có nhãn tầng.
- Màn xem quy ước, nhãn «suy ra từ quy ước nhóm» trên Ops/Invest.
- Áp migration và chạy bước trên DB máy thu — sau khi gộp, theo lời áp ở Cổng Bằng chứng.

## Notes

- Hỏi-2 (ngưỡng) và Hỏi-3 (dự án từ thẻ ngoài ngưỡng) chốt ở Cổng Phạm vi.
- Mã chờ GCQ1 gộp (GS gỡ phụ thuộc PL18 cho GCQ1 ngày 02/12; GCQ1 đang viết mã). Số migration giám sát cấp ở S3.
- Known limits — GS phán 04/12, ghi khi vào lượt chấm:
  - Bằng chứng GCQ1 (pin 73d87fdf5) hoá cũ trên cây GCQ2 vì 9 tệp của GCQ2 (kê ở sổ d-20261203T232248Z-20). GCQ1 đã ký nên điều này
    không chặn; phần hành vi GCQ1 mà GCQ2 đổi do GCQ2 tự kiểm. CI của PR này không báo, vì PR không đổi tệp hồ sơ GCQ1.
  - Trên cây GCQ2 ở 2052ded56, hai luật git của gcq1_ranh đỏ: ghi_bang_cam = 4, tep_cam = 1 (transform-zalo.mjs). Đó là phần của GCQ2.
    Chỉ hai luật ấy được chạy; luật tên nguồn và --doi-chung chưa chạy.
  - Nhánh tách từ main sau GCQ2 sẽ cho hai luật ấy bằng 0: suy từ mã, chưa chạy. Số 0 không chứng gì về mã GCQ2; GCQ2 đo bằng gcq2_ranh.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-04:
  - Ngoài-1: bản cập nhật DB mang số 155 trong khi số 159 đã có, nên nó áp vào máy thu sau một bản có số lớn hơn; hai bản không đụng nhau.
  - Ngoài-2: chú thích trong bản cập nhật 155 nói toà suy ra không lên cloud, nhưng thực tế toà ấy lên ở lượt đồng bộ kế tiếp.
  - Ngoài-4: khi tin bị gỡ toà vì toà nghỉ hay mơ hồ, nhật ký có thể ghi nhầm lý do là «quy ước bị tắt»; toà hiện cho tin vẫn đúng.
  - Ngoài-5: bài kiểm «phát hiện bản nháp» dùng tệp mẫu viết tay, chưa chứng được với công cụ dựng nháp thật.
  - Ngoài-6: bài kiểm «toà nghỉ thì tin không có toà» thiếu phép thử ngược, nên có thể xanh dù tin chưa từng được gắn toà.
