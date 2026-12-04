# DA59 — Danh bạ hai khu theo thứ bậc cụm toà (thiết kế)

Hàng: DA59 (`docs/plan/lo-trinh.json`, đợt nạp bù 29/11, dãy P2). Luật nền: `docs/architecture/mo-hinh-danh-ba-du-an.md` §3.2
(L1–L12, Mạnh chốt 02/12). Lời người đã có: sổ `ghep-tin-vao-truc-can` d-20261124T141438Z-14 — «Thứ bậc chung hai khu: Dự án →
Phân khu → Cụm → Toà → Trục → Căn; cụm = phần trước dấu chấm của tên toà … toà S1.xx, S6–S10.xx vào cụm … là hàng danh bạ riêng».

## 1. Vấn đề, đo trên DB máy thu (04/12, chỉ đọc)

Hai khu là hai phân khu của Vinhomes Grand Park (nút 16): **The Rainbow** (nút 48, cụm S1, S2, S3, S5 = nút 49, 51, 52, 53) và
**The Origami** (nút 44, cụm S6–S10 = nút 54, 55, 56, 57, 50). Chín nút cụm đã có từ bộ dựng S09 (`pipeline/lib/s09-dung.mjs`,
`meta.s09_cum`), nhưng không toà nào nằm dưới chúng:

| Đo | Số |
|---|---|
| Toà active của hai phân khu (view `v_toa_nut_vung`) | 38 (Origami 21, Rainbow 17) |
| …trong đó tên/mã S09 có tiền tố cụm (`S1.01`, `S10.07`…) | 38 |
| …có đúng một nút cụm con của chính phân khu khớp tiền tố | 38 |
| …đang nằm dưới cụm | **0** (cả 38 treo thẳng dưới phân khu) |
| Căn active của 38 toà | 21.462 |
| Tin gắn vào 38 toà (`offer_building`) | 815 |
| Toàn danh bạ: toà có cụm con khớp tiền tố mà chưa vào cụm | 38 — chỉ hai phân khu này |

Gốc lỗi: view `v_toa_nut_vung` (097 → 111 → 114) chọn nút hiệu lực bằng `COALESCE(pk16.id, cum.id, pk.id, b.region_node_id)`.
Từ 111, phân khu S16 đứng trước cụm, nên toà có khu S16 không bao giờ xuống cụm. Ý ban đầu của 097 là cụm trước (chú thích ở
`app/src/lib/ops/registry/du-an.ts:15`: «cụm S09, rồi phân khu S09, rồi cột gốc»). Ocean Park 1 không dính lỗi vì ba cụm R1, S1, S2
của nó (nút 40–42) tự mang `s16_khu_ids`, nên đường S16 rơi thẳng vào cụm (30 toà).

## 2. Thiết kế

Một migration mới (số do LL cấp ở đầu S3; số 132 của hàng đã có chủ) thay `v_toa_nut_vung`, **cùng cột, cùng thứ tự**:

- Thêm một lựa chọn đứng TRƯỚC `pk16`: nút cụm `c` thoả cả ba điều kiện:
  1. `c.parent_id` = nút phân khu S16 đã chọn (`pk16.id`);
  2. `c.meta->>'s09_cum'` = tiền tố toà từ mã S09 (CTE `chon.tien_to` có sẵn);
  3. `c` không nghỉ (`meta.nghi` khác true).
  Có đúng một nút thoả thì chọn nút đó. Không có, hoặc từ hai nút trở lên, thì giữ `pk16` như cũ.
- `nguon` của ca mới là `s09_cum`, giá trị sẵn có: nút cụm định danh bằng mã S09. Không thêm giá trị mới, nên không bên đọc nào phải đổi.
- `region_node_id_goc` giữ nguyên. Không ghi dòng nào, không đúc nút, không nới rào chỉ-thêm của 082 (`buildings.region_node_id`
  giữ nguyên, §1.3a).
- Lùi: áp lại thân view của 114 (tệp lùi kèm migration).

Không làm (một lối ra sống, ghi sổ S1): đổi `buildings.region_node_id` sang cụm. Lối này chết vì rào 082 chỉ cho đổi `status`,
`merged_into`; nới rào là sửa luật an toàn của danh bạ, cần lời riêng của Mạnh (§1.3a đã cân nhắc và loại).

## 3. Ai đọc đầu ra này phía sau

| Bên đọc | Đọc gì | Hệ quả khi 38 toà xuống cụm |
|---|---|---|
| `/ops/registry` (`app/src/lib/ops/registry/du-an.ts`, `doc.ts`) | nút hiệu lực của toà | cây hiện S1…S10 dưới Rainbow/Origami, có toà bên trong; đây là đích |
| `offer_building` (155) → `offer_registry_link` (148, đi cloud) → Invest `offers-public.ts:409` | `subzone_node_id` của tin | 815 tin trỏ cụm thay vì phân khu. Invest hiện tên nút: «S1» thay cho «The Rainbow» → **Hỏi-1** |
| `registry_buildings` (148, đi cloud) | nút vùng của toà | 38 dòng đổi nút ở lượt sync kế |
| Luật L6, L7 (§3.2; kho chưa có bộ kiểm máy) | toà treo dưới dự án; tin trỏ đúng loại | không đổi số: cụm là `subzone`, nằm dưới phân khu; E6 đếm bằng truy vấn viết theo lời luật |
| Invest `offers-public.ts` và data-api `properties.ts` | Invest chỉ nối tên nút qua `asset_nodes`; data-api đọc cột gốc `buildings.region_node_id` | không lọc tin theo phân khu; cột gốc không đổi; AC-9 đo tên khác rỗng trên đường cloud |
| 22 tệp mã đọc view hay `offer_building` (lệnh dò, `_acceptance/<slug>/ben-doc.txt`), gồm `pipeline/lib/ghep-tin-*`, `toa-quy-uoc-nhom.mjs`, `s09-dung.mjs`, `than-600.mjs`, `phan-khu-s16.mjs`, `sync-cloud.mjs`, `600_data_flow.sql` | nút vùng để dò toà, hay tin theo toà | mỗi tệp một assert ở AC-8; ca nào lọc `= phân khu` phải trèo cha |

## 4. Ngoài phạm vi (đếm được, có hàng khác)

- 16 toà Vinhomes Smart City có tiền tố cụm nhưng chưa có nút cụm. Đúc nút là ghi dữ liệu, đi bộ dựng S09 hay thẻ luật, nên để hàng riêng.
- Ba nút loại `building` ở Grand Park (Lumiere Boulevard, Lumiere Riverside, The Beverly; 17 toà) thuộc L1 và L4, không thuộc DA59.
- Phân khu trùng «Rainbow» (389, S16) với «The Rainbow» (48, S09) thuộc L5, đi thẻ từng cặp.
- 8 toà Grand Park và 7 toà Ocean Park 1 treo thẳng dưới dự án thuộc L6.
- Tên cụm trên Invest («The Rainbow · S1» thay vì «S1») là việc giao diện riêng, nếu Hỏi-1 chọn hiện cụm.

## 5. Đo

- Đích: «Mọi toà con của khu thử nằm dưới đúng một cụm toà» → lệnh đo `pipeline/scripts/danh-ba-cum-toa-that.mjs`: 38/38 toà
  của nút 44, 48 có nút hiệu lực là cụm con khớp tiền tố; 0 toà có tiền tố treo dưới phân khu. Mốc 04/12: 0/38.
- Không lan: vân tay `(building_key, region_node_id, nguon)` của mọi toà khác bằng bản chụp trước áp.
- Hiệu năng: đếm `offer_building` mốc 04/12 là 0,67 s; trần sau áp ≤ 1,0 s.

## Đặc tả UX

Bỏ: hàng không đổi màn nào. Trang `/ops/registry` tự hiện cụm vì đọc view (xem §3). Sổ ghi descope «bỏ đặc-tả-UX».
