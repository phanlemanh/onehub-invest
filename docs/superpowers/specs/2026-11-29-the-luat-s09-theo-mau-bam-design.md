# DA66 — Thẻ luật S09 chỉ phủ đúng tập cặp mang băm đã duyệt (`the-luat-s09-theo-mau-bam`)

Gốc: Ngoài-4 của DA42 (`_acceptance/nap-s09-toa-tang-vao-danh-ba/review-findings.md`, sổ `d-20261126T235942Z-35`, Mạnh «mở hợp
đồng mới»). GS giao 29/11, cấp mã DA66.

## 1. Lỗ

`pipeline/lib/s09-dung.mjs` hỏi «có dòng `project_link_rules` S09 nào chưa đảo không» (`luatDuyet: luatId != null`). Có một dòng thì
`phanLopDuAn` (`pipeline/lib/s09-danh-ba-can.mjs`) nối MỌI dự án S09 có tên trùng đúng một nút, kể cả dự án xuất hiện sau ngày duyệt và
cặp (dự án → nút) chưa từng nằm trên thẻ Mạnh xem. Bảng luật đã có cột `mau_bam`, nhưng bộ đọc S09 bỏ qua cột ấy. ROADMAP §3 mục 44
Hỏi-1 đòi nút «qua **thẻ luật theo nguồn** (Mạnh xem mẫu)»: mẫu Mạnh xem là tập cặp có băm, nên luật chỉ được phủ đúng tập đó.

Tiền lệ trong kho: `pipeline/phan-khu-s16.mjs` tra luật theo `mau_bam = $3`; `pipeline/noi-du-an-s08-luat.mjs` áp bằng
`--ap --bam <hex> --nguoi`, băm lệch thì không ghi gì.

## 2. Hiện trạng trên DB máy thu (29/11 04:5xZ, chỉ đọc)

| Ô | Số | Ai đọc phía sau |
|---|---|---|
| Luật `project_link_rules` nguồn S09 | 0 (các nguồn khác: S03 1, S06 1, S08 1, S16 2) | bộ dựng S09 (`luatDuyet`) |
| Thẻ luật `s09-luat-du-an:*` pending | 2: `ee3f5ac8…` 13 cặp (27/11 15:50Z) · `69a65efb…` 14 cặp (27/11 23:04Z); 13 cặp chung, 1 cặp chỉ có ở thẻ sau | `/ops/review` (người); hiện không có đường nào biến thẻ duyệt thành dòng luật S09 |
| Dự án S09 `chua_noi · cho-the-luat` | 14, cả 14 nằm trong thẻ `69a65efb…`, 14 nút đích khác nhau (6 `xac_minh` · 7 S06 `mot_loi_khai` · 1 S08 `mot_loi_khai`) | ô «nối nút · còn thẻ · ngoài danh mục» của `/ops/registry` (DA56), bước toà của `s09-dung.mjs` |
| Dự án S09 `noi` | 172 (170 `ung-vien`, 2 `noi-tay`), 0 `the-luat` | danh bạ, bước toà |
| Dự án S09 `chua_noi · cho-the-cap` | 35 (36 thẻ cặp pending) | ngoài phạm vi, vì DA66 chỉ chạm đường thẻ luật |

Lỗ đang tiềm ẩn: chưa có luật S09 nên chưa nối nhầm. Lỗ nổ ở lần đầu một luật S09 được ghi (Mạnh duyệt thẻ 13 hay 14) rồi một lượt
nạp S09 sau (v15, v16, thu toàn bộ) mang dự án mới trùng tên. Thẻ thứ hai ra đời đúng vì một dự án mới như thế (13 → 14).

## 3. Thiết kế

1. **Luật phủ tập cặp theo băm.** Bộ dựng đọc mọi luật S09 chưa đảo cùng `mau_bam`; tập cặp phủ = hợp các `evidence.cap` của thẻ
   `s09-luat-du-an:*` có `evidence.mau_bam` bằng `mau_bam` của một luật. `phanLopDuAn` nhận `capDuyet: Set<"du_an_id>node_id">` thay
   cho `luatDuyet: boolean`: cặp trong tập → `noi`, căn cứ `the-luat`, `rule_id` của luật phủ cặp; cặp ngoài tập → `chua_noi ·
   cho-the-luat`. Nút đổi (dự án đã duyệt nhưng tên nay trùng nút khác) là cặp khác → không phủ.
2. **Thẻ phần thêm.** Thẻ luật mới chỉ gồm cặp trùng-tên-một-nút CHƯA được luật nào phủ; băm trên đúng tập ấy (khuôn băm giữ nguyên:
   `du_an_id>node_id` sắp xếp, nối `\n`, sha256). Không cặp nào ngoài tập → không thẻ. Chạy lại không sinh thẻ thứ hai (khoá `item_id`).
3. **Lệnh áp riêng** `pipeline/noi-du-an-s09-luat.mjs` theo khuôn S08: `--the` (chỉ đọc, dòng cuối `băm: <hex>`), `--ap --bam <hex>
   --nguoi <tên>` (một giao dịch: `LOCK project_link_rules`, dựng lại thẻ, băm lệch → ném `bam-lech`, 0 ghi; khớp → một dòng luật
   `source S09 · can_cu S09-the-luat-du-an · mau_bam · so_ma`, dòng `project_links` của từng cặp thành `noi` mang `rule_id`, thẻ
   review chuyển `approved` ghi người), `--dao <rule_id> --nguoi` (luật đảo; dòng nối do luật ấy về `chua_noi · dao-luat`, giữ nút).
   Áp lần hai cùng băm → `khongDoi`.
4. **Thẻ cũ lỗi thời** (Hỏi-2, nháp theo khuyến nghị): khi bộ dựng ghi thẻ luật mới, thẻ luật S09 `pending` khác băm chuyển
   `deferred`, `decision_note` trỏ thẻ mới; thẻ `approved`/`rejected` không đụng. Lệnh `--ap` chỉ nhận băm của thẻ đang hiện.
5. **Không đổi:** khuôn bảng (không migration — `project_link_rules.mau_bam` đã có từ 100), đường thẻ từng cặp, đường nút ứng viên,
   nối tay, bước toà. App `/ops/review` không thêm nút áp thẻ luật S09 ở hàng này.

## 4. Áp lên DB máy thu

Mã gộp không ghi gì lên DB máy thu: bộ dựng chạy tay. Áp thẻ hiện tại (`--ap --bam`) là lời riêng của Mạnh kèm băm, đi sau DA66 và
cùng hồ sơ nạp hai bản S09 v15 (hồ sơ riêng). Hồ sơ áp đủ năm thứ viết ở Cổng Bằng chứng.

## 5. Rủi ro

- Thẻ cặp `cap` trong `evidence` là nguồn tập phủ: thẻ bị sửa tay thì tập đổi. Bộ dựng kiểm `sha256(cap) = evidence.mau_bam =
  rule.mau_bam`; lệch → luật ấy không phủ cặp nào, in cảnh báo.
- Dự án S09 đổi `du_an_id` giữa hai bản thu: cặp mới, ra thẻ phần thêm (an toàn, tốn một lượt duyệt).

## Đặc tả UX

Không chạm UI (bỏ, sổ `descope`).
