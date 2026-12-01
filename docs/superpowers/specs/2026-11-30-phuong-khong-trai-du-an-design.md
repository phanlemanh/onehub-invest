# DV5 — phường không trái dự án (phuong-khong-trai-du-an)

Hàng DV5 của `docs/plan/lo-trinh.json`, mốc MS1. Cổng Đáng: Mạnh «Build cả bốn» 10/11 (ô `_acceptance/phuong-khong-trai-du-an/opportunity.md`).
Hạng T2. Dãy N1, đợt dot0-cam-mau.

## 1. Vấn đề, đo hôm nay

Tin S03 có dự án mà cột khu vực (`sale_offer_records.area_id`) nằm ở tỉnh khác tỉnh của dự án: **28 tin** (đo 29/11 22:4xZ, DB máy
thu, bảng `bang-phu-ca.md`):

- 20 tin: phường đọc từ chữ bài thuộc tỉnh khác (Vinhomes Smart City ↔ Hóc Môn, Hải Vân, Cần Giờ; Ocean Park 1 ↔ Gia Lộc, Bình Dương;
  The Global City ↔ Hai Bà Trưng, Đông Anh). Cả 20 tin đều có đúng một phường kế thừa từ dự án (DA9) — luật 102 bỏ qua vì «G là
  phường thì giữ, không bao giờ đổi phường nguồn».
- 8 tin: tỉnh gán theo nhóm (`collection_units.market_codes` = Hà Nội) trên Vinhomes Ocean Park 3 (Hưng Yên); dự án nhiều phường nên
  không có phường kế thừa.

Đây là dữ liệu sai đang hiện trên /ops và đi lên cloud: tin hiện ở phường, tỉnh mà căn không nằm ở đó, và kéo sai giá theo phường
(300/400).

## 2. Chỗ sửa: bộ phân xử phường kế thừa

Phường của tin S03 vào cột qua hai bước: `transform-zalo` ghi G (phường chữ bài, hay tỉnh của nhóm), rồi `resolve_offer_fields` gọi
`resolve_offer_area_du_an` (099, vá 102) để thay cột tỉnh/trống bằng phường kế thừa. Mọi lượt phân xử sau (transform, `phuong-tu-du-an
--ghi`, lượt lẻ) đều đi qua hàm này, nên sửa ở hàm thì luật đứng vững; chặn ở transform thì lượt phân xử kế ghi đè lại và không có chỗ
giữ lý do (lối này bị loại).

Migration **143** (`db/migrations/143_phuong_khong_trai_du_an.sql`, GS cấp số 29/11) **thêm hàm** `resolve_offer_area_trai_tinh(text[])`
và chèn lời gọi vào `resolve_offer_fields` ngay TRƯỚC lời gọi 099/102 theo khuôn 099 (thấy lời gọi thì bỏ qua, áp lại được); bước
dựng `field_provenance` giữ khoá `area_id` cả khi `nguon` là `du-an-trai-tinh`. Hàm `resolve_offer_area_du_an` của 102 giữ nguyên.
(Thẻ sửa 1, GS phán lối B, Mạnh đồng ý 30/11: định nghĩa lại hàm 102 làm vỡ bộ test DA9 đã ký; nhãn `nguon` riêng để 102 không
coi là của nó và trả cột về G mỗi lượt.)
Migration **145** (`db/migrations/145_giu_nhan_trai_tinh.sql`, GS phán 30/11 sau soát M5) vá phần chèn của 143: trả đoạn chữ 099 chèn
vào về nguyên văn (bộ test 068 bóc phần chèn của 099 theo đúng chữ ấy) và giữ nhãn `du-an-trai-tinh` bằng cột `fp_area_tt` cùng một
vế đặt ngay sau phần gốc `coalesce(…pv.field_provenance…)`. Luôn áp đôi 143 → 145; lùi ngược 145 → 143.

Luật cho mỗi tin trong phạm vi (thêm vào luật 102, phần còn lại giữ nguyên):

1. G như 099/102 (`goc` của nhãn khi cột đang bằng `v` của nhãn, ngược lại G = cột).
2. Tin **S03**, có đúng một dự án gốc (cùng định nghĩa view `offer_project` 105: các bài của tin có phát biểu `project_node_id` sống,
   quy về nút `project` gốc; một gốc = một dự án), dự án khai ít nhất một mã vùng, và tỉnh của G **không** thuộc tập tỉnh của dự án →
   «trái tỉnh»:
   - có đúng một phường kế thừa (luật 102) → cột = phường ấy (Hỏi-1);
   - không có phường kế thừa (hay có hai), dự án nằm trọn một tỉnh → cột = tỉnh ấy (Hỏi-2);
   - còn lại → cột trống.
   Nhãn `field_provenance->'area_id'` = `{method: registry_inherit, tier: inferred, nguon: du-an-trai-tinh, goc: G, v: <cột mới>, ly_do:
   'trai-tinh-du-an'}` (`v` NULL khi cột trống).
3. Tỉnh của G cùng tỉnh dự án → luật 102 không đổi (G là phường thì giữ, kể cả khác phường kế thừa — Hỏi-3).
4. Tin không có dự án, tin xung đột, dự án không khai vùng, nguồn khác S03 → luật 102 không đổi.
5. Gỡ dự án hay dự án đổi tỉnh khớp G → lượt phân xử kế trả cột về G, gỡ nhãn (hàm mới đọc `goc` của nhãn riêng của nó).

Hiệu năng: tập dự án gốc tính trong hàm chỉ cho các tin trong phạm vi (đi `parent_id` trên đúng các nút được trỏ tới), không gọi view
`offer_project` từng tin (105 ghi lời gọi từng tin chạy quá 130 giây). Chạy thử đo thời gian lời gọi toàn S03 trước và sau.


Sơ đồ luật (Hỏi-1, Hỏi-2, Hỏi-3 gắn ở nhánh tương ứng):

```mermaid
flowchart TD
  A[Tin S03, khu vực G trên cột] --> B{Tin có đúng một dự án<br/>và dự án khai vùng?}
  B -- không --> K[Giữ G — luật 102]
  B -- có --> C{G trống?}
  C -- có --> K
  C -- không --> D{Tỉnh của G thuộc tỉnh dự án?}
  D -- có --> K2[Giữ G — kể cả khác phường dự án · Hỏi-3]
  D -- không: trái tỉnh --> E{Đúng một phường kế thừa?}
  E -- có --> F[Cột = phường kế thừa · Hỏi-1 · 20 tin]
  E -- không --> G2{Dự án trọn một tỉnh?}
  G2 -- có --> H[Cột = tỉnh dự án · Hỏi-2 · 8 tin]
  G2 -- không --> I[Cột trống, nhãn giữ G]
```

## 3. Lý do đếm được trên Ops

Kiểm mới `s03-phuong-trai-du-an` trong `pipeline/sql/450_dq_checks.sql` (khuôn `s03-floor-fill`: xoá dòng cũ cùng tên, ghi một dòng
mỗi lượt), entity `S03`:

- `detail` = `{"con_trai_tinh": n, "da_xu": {"doi_phuong": a, "ve_tinh": b, "de_trong": c}}` — `con_trai_tinh` đếm độc lập (tin S03
  đang rao có một dự án mà tỉnh của cột ngoài tập tỉnh dự án); `da_xu` đếm nhãn `ly_do = trai-tinh-du-an` theo dạng cột mới;
- `status` = `pass` khi `con_trai_tinh` = 0, `fail` khi lớn hơn.

Bảng «Kiểm chất lượng» của /ops/quality đọc `dq_check_results` sẵn (`app/src/lib/dq-checks.ts`), nên chỉ thêm nhãn tiếng Việt ở
`app/src/lib/dq-labels.ts` («Phường S03 trái tỉnh dự án»). Không đổi giao diện.

## 4. Áp lên DB máy thu

Hồ sơ `ap-may-thu/` đủ năm thứ (lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau). Chạy thử trong giao dịch ROLLBACK
trên DB máy thu: số trái tỉnh trước (28) và sau (0), số tin có khu vực trước/sau, ô Định vị không đổi. Áp sau khi PR gộp, từ `main`.
Lùi: tệp lùi trả cột tin mang nhãn `du-an-trai-tinh` về `goc`, gỡ lời gọi khỏi `resolve_offer_fields`, bỏ hàm mới, rồi phân xử lại các tin ấy.

Cloud: chỉ cột `area_id` của 28 tin đổi theo đường sync thường; không DDL cloud, hàm chỉ ở máy thu.

## 5. Câu chỉ người có (Hỏi trên thẻ Cổng Phạm vi)

- **Hỏi-1** — 20 tin phường chữ bài trái tỉnh, có đúng một phường kế thừa: khuyên cột = phường kế thừa, nhãn «suy ra từ dự án» (cùng
  luật Q9 đã dùng cho tin chỉ tới tỉnh). Lối khác: để trống — 20 tin mất phường.
- **Hỏi-2** — tin trái tỉnh không có đúng một phường kế thừa (8 tin Ocean Park 3): khuyên cột = tỉnh của dự án khi dự án nằm trọn một
  tỉnh, nhãn «suy ra từ dự án»; dự án nhiều tỉnh thì trống. Lối khác: luôn để trống — 8 tin mất khu vực, rơi khỏi đếm «có phường/tỉnh»
  và giá theo tỉnh.
- **Hỏi-3** — 43 tin có phường chữ bài khác phường của dự án nhưng cùng tỉnh: khuyên ngoài phạm vi (giữ như hôm nay), đo và xét ở hàng
  riêng — ranh phường của dự án sau sáp nhập 2025 chưa đủ tin cậy để đè phường chữ bài. Lối khác: gộp vào, đổi sang phường kế thừa —
  43 tin đổi phường dựa vào ranh phường của danh bạ.

G trống không bao giờ là «trái tỉnh» (tỉnh của G không xác định): luật 102 giữ nguyên cho mọi tin G trống. So nhãn dùng
`IS NOT DISTINCT FROM` (khuôn 099) để tin đã để trống (v rỗng) vẫn đọc được giá trị gốc ở lượt sau. Ngưỡng hiệu năng: phân xử toàn
S03 sau không quá trước cộng 25%.

## 6. Ngoài phạm vi

- Nguồn khác S03 (S05, S06).
- Khác phường cùng tỉnh (Hỏi-3).
- Sửa bộ đọc phường của `transform-zalo` hay `market_codes` của nhóm: luật đứng ở bộ phân xử, nguồn ghi giữ nguyên (cột `phuong_raw`,
  G trong nhãn).
- Giao diện mới cho lý do: bảng kiểm sẵn có của /ops/quality.

## Đặc tả UX

Bỏ — hàng không đổi giao diện (chỉ một nhãn chữ trong bảng kiểm sẵn có); xem sổ quyết định.
