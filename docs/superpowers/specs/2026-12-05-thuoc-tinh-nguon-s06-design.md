# TS1 — nội thất, pháp lý, hướng, tầng của tin S06 từ trường nguồn (thuoc-tinh-nguon-s06)

**Hàng:** TS1 · **Mốc:** Căn giá tốt theo vị trí và thông số trên Invest — 13/12/2026.
**Cổng Đáng:** Mạnh «Làm TS1», 05/12 10:57:46Z. Hỏi-1 đã trả lời theo khuyến nghị: làm cả TS1. Cổng Phạm vi 05/12 (Mạnh): Hỏi-1 theo khuyến nghị (ban công), Hỏi-2 «có, áp sau khi gộp theo tờ áp», Hỏi-3 «giữ năm mã», Hỏi-4 `documents_available`.
**Số đếm:** `_acceptance/thuoc-tinh-nguon-s06/bang-phu-ca.md`. Đếm chỉ đọc trên DB máy thu, 05/12 khoảng 11:00Z.

## Vấn đề

- Có 96.219 tin S06 hiện được. Trong bản thô, 44.509 tin có khoá nội thất, 37.905 có pháp lý, 12.177 có hướng cửa, 3.713 có tầng.
- Chưa trường nào đi qua bước transform. `floor_raw` của S06 bằng 0, và Trang tin không hiện cả bốn trường.

## Phát hiện từ bảng phủ ca, quyết định thiết kế

1. **Bản thô mang hai thứ: mã số và chữ nguồn hiện cho tin.**
   - Mã số nằm ở `payload.<khoá>`. Chữ nguồn nằm ở `payload.feature_params.compare.items[]` hoặc `payload.params[]`, mỗi phần tử có `id`, `label`, `value`.
   - Mã đổi nghĩa ở hai trường:
     - pháp lý: mã 4–6 của căn hộ khác hẳn mã 4–6 của nhà, đất;
     - nội thất: mã 3 là «Hoàn thiện cơ bản» ở tin bán nhưng «Nhà trống» ở tin thuê.
   - Chữ nguồn có ở 100% tin có hướng cửa và nội thất, và ở 37.900/37.905 tin có pháp lý.
   - → **Đọc chữ nguồn của chính tin, không dựng bảng mã.** Chữ không nhận ra thì không phát biểu, và được đếm.
2. **Hướng căn hộ lấy hướng ban công (luật GN1, `pipeline/mappings.yaml` mục `direction_faces`).** Cùng lệ với S16:
   `balcony_direction` dùng cho toà cao tầng, `direction` cho nhà thấp tầng.
   - Mã ban công không có chữ nguồn ở bất kỳ tin nào, nên phải giải bằng bảng mã 1–8 của hướng cửa.
   - Căn cứ cho bảng mã: 59% tin có cả hai mã mang cặp đối hướng, trong khi ngẫu nhiên chỉ khoảng 12,5%.
   - Căn hộ chỉ có hướng cửa (142 tin) thì không phát biểu.
3. **Tầng:** đọc `floornumber`, nhận số nguyên 1–100. Số 0 và số trên 100 là rác (28 và 16 tin).
   - Trần 100 lấy theo `TRAN.tang` sẵn có của `docDacTrungS06`.
   - Trigger 095 nhận 1–999, nên trần 100 chặt hơn trigger.
4. **Giá trị:**
   - `direction_faces`: tám mã `east`…`southwest`. Trục local GN1 đã có, trigger 113/131 nhận trên `Property`.
   - Nội thất (**Hỏi-3**, sổ d-…-9, Mạnh «giữ năm mã»): trường `furnished`, giữ năm mã local, hiện nguyên văn chữ nguồn. «Hoàn thiện cơ bản», «Bàn giao thô» nói
     mức hoàn thiện, còn DD `Furnished` nói đồ nội thất. Gộp vào ba mã DD thì «Bàn giao thô» và «Nhà trống» hiện cùng một chữ.
     Ghi alias `Furnished` và bảng ánh xạ sang `Furnished` trong `mappings.yaml` cho việc lọc sau.
   - Pháp lý (**Hỏi-4**, sổ d-…-10, thay d-…-5, Mạnh chọn `documents_available`): chín mã giữ đúng chín chữ nguồn, không gộp. Tên DD `documents_available`
     (`DocumentsAvailable`) mang chín mã local, theo RESO-first; lối khác là trường local mới đủ sáu điều kiện ADR-0011. Tên cột đi vào DDL
     cloud nên chọn ở cổng.
     - Giữ chín chữ vì «Đã có sổ» của nhà và «Sổ hồng riêng» của căn hộ là hai cách nguồn hỏi khác nhau. Gộp lại là một quyết định
       nghĩa, không phải việc của hàng.
   - Bảng «Giá trị viết trước» trong `contract.md` là nguồn duy nhất của chữ nguồn → mã → chữ hiện; test đọc bảng ấy.
5. **Đường đi trong máy thu** theo mẫu `floor_raw` (095) và `block_raw`:
   - `docDacTrungS06` trả thêm phát biểu;
   - `transform-chotot.mjs` ghi `field_assertions` (resource `Property`, `fact`, `source_field`, `replaceOwn`);
   - migration mới:
     - thêm trường nội thất và trường pháp lý (tên theo Hỏi-3, Hỏi-4) vào CHECK và trigger miền giá trị;
     - thêm ba cột (hướng, nội thất, pháp lý) vào `sale_offer_records`;
     - vá `resolve_offer_fields` theo khuôn vá của 095;
     - dựng lại view `sale_offers` với ba cột ở cuối.
   - `floor_raw` đã có cột, chỉ cần phát biểu.
   - **Số migration:** xin ở sổ số migration của giám sát (156–158 đang có nhánh giữ).
   - **Áp lên máy thu:** số chạy thử đo trên bản chép DB máy thu ở M5 (đã áp migration, chạy lại transform S06). Tờ áp
     `_acceptance/thuoc-tinh-nguon-s06/ap-may-thu/` đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Áp thật
     sau khi PR gộp, từ main; áp xong báo số thật cạnh số chạy thử.
6. **Trang tin** (`offerFacts` trong `app/src/components/listing/offer-body.tsx`): thêm ba dòng «Hướng», «Nội thất», «Pháp lý».
   - Cả bốn dòng mang hậu tố nhãn nguồn «· theo tin đăng», cùng lệ `OFFER_BLOCK_LABEL` (`CONTEXT.md` «Toà · theo tin đăng»).
   - Thêm ba thuật ngữ vào `CONTEXT.md` cùng commit.
   - Trường thiếu thì bỏ dòng, như luật sẵn có của `offerFacts`.
   - `offers-public.ts` đọc ba cột mới ở câu chi tiết, cạnh `o.floor_raw`.
7. **Cloud:**
   - thêm ba cột vào `CLOUD_ALLOW.sale_offers` (`pipeline/sync-cloud.mjs:107-115`);
   - viết tệp DDL cloud (thêm cột) kèm tờ áp, như VT1;
   - **Hỏi-2 có lời** (Mạnh 05/12 «có, áp sau khi gộp theo tờ áp»): áp sau khi PR gộp, từ main, đúng tờ áp; vòng này không chạy lệnh cloud nào. Màn Invest thật chỉ đổi sau khi cloud
     có cột.

## Phạm vi

Trong:
- bốn trường trên tin S06;
- migration máy thu;
- transform;
- view;
- Trang tin;
- `CLOUD_ALLOW` và tệp DDL cloud (áp theo Hỏi-2).

Ngoài:
- S03 (hàng SV2);
- bộ lọc Ops (CG12, dựng trên TS1);
- data-api;
- hướng ban công thành trường riêng;
- kiểu căn, tình trạng bàn giao;
- thẻ tin (`offer-card.tsx`): danh sách giữ gọn, chỉ Trang tin hiện.

## Đường đo (ngưỡng ở ô cơ hội)

- Số tin S06 hiện được có từng trường, đếm trên cột chuẩn `sale_offers` sau lượt chạy thật trên máy thu.
- Kỳ vọng theo bảng phủ ca, trừ phần trôi của tập hiện được:
  - tầng ≈ 3.669;
  - hướng ≈ 12.797 (9.785 cửa + 3.012 ban công căn hộ);
  - nội thất ≈ 44.509;
  - pháp lý ≈ 37.900.
- Lệnh đo: một probe chỉ đọc trong hồ sơ. Probe đếm cột chuẩn và đếm độc lập trên bản thô cùng ảnh chụp, rồi so hai số.
- Trên cloud chỉ đo sau Hỏi-2.

## Rủi ro

- **Bảng mã ban công là suy luận thống kê, không phải chữ nguồn.**
  - Nếu sai, 3.012 căn hộ mang hướng sai.
  - Giảm rủi ro: phát biểu mang `rule_id = payload.balconydirection` để rút lại được bằng một lệnh. Nhãn trên Trang tin vẫn là «theo tin đăng».
- **Nguồn đổi chữ** (đã thấy mã 3 nội thất đổi theo bán/thuê).
  - Chữ lạ không phát biểu.
  - Probe đếm số chữ lạ: khác 0 thì cảnh báo, không chặn.
- **Hàng chung tệp:**
  - HT10 và GC3 cùng sửa `sync-cloud.mjs`; GC3 sửa cả `offer-body.tsx`.
  - PL38 sửa `transform-chotot.mjs`.
  - TS1 lấy main khi giám sát gọi, sau khi các hàng ấy gộp.
- **Chạy suite có DB máy thu:** bước đường nền và mọi ca chạm :5433 chạy trên M5 hoặc dưới khoá s4, không chạy trên Mac mini khi không giữ khoá.
