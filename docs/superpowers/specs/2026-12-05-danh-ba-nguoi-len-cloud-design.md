# NG5 — Danh bạ Người lên cloud (danh-ba-nguoi-len-cloud)

Ngày 05/12/2026. Hạng T3 (`pipeline/sync-cloud.mjs` thuộc `t3_paths`). Mốc: 15/12, «Đội mở /ops/people, lọc môi giới theo khu và
dự án, xem hồ sơ 360 và bắt đầu đợt mời». Cổng Đáng: Mạnh «build» 05/12.

## Vì sao

`/ops/people` và hồ sơ một người hôm nay chỉ chạy ở máy thu: trên cloud (`VERCEL=1`) trang trả «Chỉ ở máy thu» vì bốn bảng danh bạ
Người không có trên Supabase (Hỏi-3 của DB2b, `ho-nguoi-theo-nguon` sổ d-20261030T045814Z-8). Đội vận hành vào từ xa qua cloud
(ROADMAP mục 66 câu 3), nên mốc 15/12 cần danh bạ Người trên cloud, chỉ ở `/ops`.

## Bối cảnh đếm (DB máy thu, 05/12, chỉ đọc — `discovery/BANG-PHU-CA.md`)

| Bảng | Số dòng | Ghi chú |
|---|---|---|
| `parties` | 55.605 (S03 1.853, S05 37, S06 53.709; merged 6) | sau NG0 có thêm khoảng 13,7 nghìn dòng `merged` |
| `registry_aliases` của Người (`pty_…`) | 97.580 | `ten` 41.765 (1 giá trị chứa tên nguồn thật), `tai_khoan_nguon` 41.106, `sdt` 14.497, `sdt_bam` 212 (đã nghỉ hết) |
| `registry_aliases` của vật khác | 119.450 | danh bạ dự án, ngoài phạm vi |
| `party_roles` | 181.072 | `evidence.post_ids` ở 12.360 dòng S03 |
| `party_contacts` | 757 (731 sống), toàn `sdt` | `chat_profile` 0 dòng hôm nay |
| `party_activity_stats`, `party_activity_weeks` (NG1) | chưa có | lên sau NG1 |

Ngày sinh, giới tính, mã Zalo: 0 cột ở `public` hôm nay.

## Thiết kế

### 1. Bí danh Người lên dưới một tên riêng: `party_aliases`

`leakGate` hôm nay đòi `registry_aliases` trên cloud có 0 dòng (VT1 AC-6), vì bảng ấy chứa cả bí danh danh bạ dự án. Nới luật đó là
nới leak gate tay, trái AGENTS.md luật 6 («Leak gate chỉ đổi cùng hàng TV9/TV13, không nới tay»). Vì vậy:

- Migration mới ở máy thu tạo **view** `party_aliases`: dòng `registry_aliases` có `object_key LIKE 'pty\_%'` và `kind IN ('ten',
  'tai_khoan_nguon', 'sdt')`. `tai_khoan_nguon` của S03 nằm trong view nhưng bước sync giữ nó ở máy thu (Hỏi-6, Hỏi-8 lối c — Mạnh chọn 19/12 ở Cổng 1.5). Cột: `id`, `object_key`, `kind`, `value`, `source`, `first_seen`,
  `retired_at`. `sdt_bam` ở lại (Hỏi-1).
- Đếm 05/12 (chỉ đọc): `tai_khoan_nguon` của S03 có 1.119 dòng, cả 1.119 là dãy số 16–19 chữ số, tức mã tài khoản Zalo của người
  đăng; S06 40.190 dòng số 2–8 chữ số; S05 16 dòng.
- Lối này đi vòng qua kiểm 0 dòng của `registry_aliases`, nên nó là câu hỏi cho người (Hỏi-5), không phải máy quyết. Câu ghi trong
  `leakGate` về VT1 AC-6 là «dữ kiện trường, bí danh danh bạ và ba view gắn thô chỉ ở máy thu»; nó không tách bí danh Người khỏi bí
  danh dự án, và hàng `ho-nguoi-theo-nguon` giữ bốn bảng Người ở máy thu «ở hàng này».
- Trên cloud `party_aliases` là **bảng** (cùng lệ VT1: máy thu là view, cloud là bảng).
- `registry_aliases` vẫn trong danh sách kiểm 0 dòng của `leakGate`. Không dòng nào của leak gate bị nới.
- `app/src/lib/ops/people.ts` đọc `party_aliases` thay `registry_aliases`, ở cả máy thu lẫn cloud: một câu đọc cho hai nơi.

### 2. Bảng lên cloud

Thêm vào `FILL` của `pipeline/sync-cloud.mjs`: `parties`, `party_aliases`, `party_roles`, `party_contacts`. Sau NG1 thêm
`party_activity_stats`, `party_activity_weeks`. Cả sáu có mục `CLOUD_ALLOW` (cột mới của bảng Người mặc định ở lại máy):

| Bảng | Cột lên | Cột ở lại | Dòng ở lại |
|---|---|---|---|
| `parties` | `party_key`, `status`, `merged_into`, `source`, `created_at` | — | — |
| `party_aliases` | `id`, `object_key`, `kind`, `value`, `source`, `first_seen`, `retired_at` | — | `tai_khoan_nguon` của S03 (`LOCAL_ONLY_ROWS`, Hỏi-8) |
| `party_roles` | `id`, `party_key`, `role`, `subject_key`, `evidence_tier`, `method`, `evidence`, `observed_at`, `retracted_at`, `retract_reason` | `run_id` | — |
| `party_contacts` | `id`, `party_key`, `kind`, `value`, `evidence_tier`, `method`, `rule_id`, `evidence`, `observed_at`, `created_at`, `retracted_at`, `retract_reason` | `run_id` | `kind <> 'sdt'` (`LOCAL_ONLY_ROWS`) |
| hai bảng NG1 | theo hợp đồng NG1, khai ở S2 sau khi NG1 vào main | — | — |

- `run_id` là mã lượt nội bộ của máy thu, không màn nào đọc.
- `party_contacts` kind `chat_profile` (hồ sơ chat, sau này là hồ sơ Zalo của NG4) ở lại máy thu: AGENTS.md luật 6 cấm mã tài khoản
  Zalo ra API, và chưa có lời nào cho nó lên cloud. Đóng chặt: lời mới thì hàng NG4 mở.
- Giá trị bí danh `ten` (tên người bán) chứa tên nguồn thật thành `NULL` ngay trong câu đọc, cùng luật tên người bán của
  `sale_offers` (AGENTS.md luật 6, lời 02/11: «giá trị chứa tên nguồn thật về `NULL` trước khi rời máy»; `maskedSourceExpr`). Hôm nay
  có 1 giá trị như vậy.
- Mọi ô chữ, json, mảng khác đi qua bộ che tên nguồn HT26 có sẵn (`che-ten-nguon-gia-tri.mjs`) rồi bộ soát fail-closed. Tắt bước che
  thì lượt dừng ở pha soát.
- Đường lượt: HT10 có sẵn. Lượt đầu chép trọn. Các lượt sau tăng dần theo khoá chính: băm từng dòng, gửi dòng đổi (gồm `status`,
  `merged_into`, `retired_at`, `retracted_at`), xoá khoá vắng. Không đường gửi riêng cho bảng Người. E7 đo cả ba loại đổi.
- Máy thu chưa áp migration view (khoảng giữa lúc gộp main và lúc áp): lượt sync bỏ qua `party_aliases` với một dòng, chép mọi bảng
  khác; `people.ts` coi thiếu view như thiếu bảng và hiện «Chỉ ở máy thu». Hồ sơ áp máy thu có đủ năm thứ, áp ngay sau gộp, trước
  lượt sync kế.

### 3. Bộ soát đường cloud siết thêm (Hỏi-5)

Trong `piiColumnLeaks` (chạy ở pha gate trước khi gửi và trong `leakGate` sau lượt):

1. Cột cloud của sáu bảng Người phải ⊆ `CLOUD_ALLOW` (vế có sẵn, nay phủ thêm sáu bảng).
2. Cột cloud của bất kỳ bảng nào trong `public` có tên khớp mẫu cấm → vi phạm có tên bảng và cột. Mẫu cấm theo đúng chữ luật 6:
   ngày sinh, giới tính (lời 18/11: không lên cloud) và mã tài khoản Zalo (lời 28/11: không bao giờ ra API) —
   `birth|dob|gender|ngay_sinh|gioi_tinh|zalo_(uid|id|user_id|account)`. Hồ sơ Zalo (có Zalo, tên hiển thị, ảnh đại diện) không vào mẫu:
   lời 28/11 cho lớp L3 nhận nó, nên `has_zalo` hay `zalo_display_name` không đỏ.
3. Khoá json cùng mẫu trong cột `evidence` của `party_roles`, `party_contacts` → vi phạm nêu bảng, cột, khoá. Luật 6 ghi «bộ soát đường
   cloud đỏ khi cấy một dòng», nên soát cả dòng, không chỉ tên cột. Đếm 05/12: 0 dòng có khoá ấy.
4. `party_contacts` trên cloud có dòng `kind <> 'sdt'` → vi phạm.

`registry_aliases`, `field_assertions`, ba view gắn: giữ nguyên kiểm 0 dòng. AGENTS.md luật 6 ghi «Leak gate chỉ đổi cùng hàng
TV9/TV13, không nới tay»; các vế trên chỉ thêm chỗ chặn, nhưng vẫn là đổi leak gate ngoài TV9/TV13, nên đi cùng Hỏi-5.

### 4. DDL cloud (chờ lời riêng của Mạnh)

`docs/ops/cloud-schema-catchup-2026-12-<ngày>-danh-ba-nguoi.sql`:

- Bốn bảng (sáu sau NG1) đúng cột `CLOUD_ALLOW`, `IF NOT EXISTS`, khoá chính như máy thu, không khoá ngoại (cùng lý do VT1: sync chép
  trọn hay theo khoá, thứ tự cha con không bảo đảm).
- Chỉ mục cho câu đọc của `/ops/people`: `party_aliases (object_key)`, `party_aliases (kind, value)`, `party_roles (party_key)`,
  `party_contacts (party_key)`.
- `REVOKE ALL … FROM anon, authenticated` (bộ `anonReadable` đỏ nếu thiếu).
- Nhãn `ref_lookup` cho `registry_status`, `alias_kind`, `assertion_method`, `evidence_tier` mà `people.ts` đọc: `INSERT … ON CONFLICT DO
  NOTHING`. S2 đọc catalog cloud (chỉ đọc) xem nhãn nào đã có.
- Dòng lùi ở đầu tệp: `DROP TABLE IF EXISTS …` rồi bỏ tên khỏi `FILL`.
- Trước khi áp, sáu bảng nằm trong `BANG_TUY_CHON`: lượt sync bỏ qua đúng chúng với một dòng nêu tệp DDL, chép mọi bảng khác như cũ.
- `ap.md` có đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Thêm hai số: cỡ các bảng Người kể cả chỉ
  mục (`pg_total_relation_size` trên DB thử sau DDL và lượt đầu, E7) và chỗ trống của gói Supabase (S2 đọc, chỉ đọc); cỡ vượt nửa chỗ
  trống thì dừng và hỏi Mạnh trước khi áp (đổi gói là tiền).
- Đăng nhập trên cloud để kiểm sau áp: người thật của đội (Mạnh hoặc vai ops đã có), ghi tên người quan sát. Không tạo tài khoản thử
  trên Supabase.

### 5. Trang trên cloud

`people-content.tsx`, `person-content.tsx` hôm nay trả «Chỉ ở máy thu» khi `VERCEL=1`. Sau hàng này: bỏ vế `VERCEL === "1"`, giữ vế
`localOnlyTable("parties")` (cloud chưa áp DDL thì vẫn hiện «Chỉ ở máy thu»). Luật vai giữ như máy thu: vai `ops` trở lên thấy giá trị
bí danh, vai Người xem thấy số đếm và mã, không thấy giá trị (luật của `danh-ba-nguoi-tren-ops` và NG2, NG3). Câu giao nói «chỉ ở /ops
cho vai ops trở lên»: Hỏi-2 hỏi vai Người xem trên cloud có vào trang được không.

Hai tệp này đang được NG2 (hồ sơ 360) và NG3 (danh sách lọc) viết lại. NG5 sửa chúng sau khi NG2, NG3 vào main, nên S3 của NG5 đứng
sau NG0, NG1, NG2, NG3.

## Vùng

Vùng của hàng chỉ có `pipeline/sync-cloud.mjs`. Thiết kế chạm thêm, khai ở Cổng Phạm vi bằng `hang vung`:

- `db/migrations` (view `party_aliases`; số hỏi LL ở S2, đúng lúc viết tệp);
- `docs/ops` (tệp DDL cloud);
- `app/src/lib/ops/people*.ts` (đọc `party_aliases`; bản cloud đọc bảng thay thế theo Hỏi-7, cờ «Chỉ ở máy thu» theo vùng đi trong dữ liệu trả về);
- `app/src/components/ops/people` là vùng NG7 (GS phán 19/12): vế `VERCEL` ở `people-content.tsx`, `person-content.tsx` và nhãn theo vùng cần sửa tệp
  component — ghi đích danh từng tệp và nhắn GS trước S3 để chia theo tệp với NG7.

## An toàn tầng A

| Thứ | Lên cloud? | Cách giữ |
|---|---|---|
| Tên, SĐT, ID tài khoản người bán S05, S06 | có (tầng C, lời 23/10, 02/11) | tên chứa tên nguồn thật thành `NULL` |
| Mã tài khoản S03 (mã tài khoản Zalo, 1.119) | không (Hỏi-6) | `LOCAL_ONLY_ROWS` + leak gate (Hỏi-8 lối c) |
| Tên nguồn thật | không | bộ che HT26 + soát fail-closed |
| Ngày sinh, giới tính | không | vế 2 (cột), vế 3 (khoá json), đỏ khi cấy |
| Mã tài khoản Zalo | không | `chat_profile` ở lại máy; vế 2, vế 3, vế 4 |
| Hồ sơ Zalo (có Zalo, tên hiển thị, ảnh) | không ở vòng này (NG4) | không vào mẫu cấm: lời 28/11 cho L3 nhận |
| `users`, `user_profile`, `user_events` | không | không vào `FILL`; `TIER_A_TABLES` có sẵn |
| Mã bài gốc (`post_ids`) | Hỏi-3 | — |

## Hỏi (chỉ người có — trình ở Cổng Phạm vi)

- **Hỏi-1. `sdt_bam`.** **Khuyên: không lên.** 212 dòng, đã nghỉ hết, không màn nào đọc. Lối khác: lên cho đủ lịch sử; view thêm một kind.
- **Hỏi-2. Vai Người xem trên cloud.** **Khuyên: cùng luật máy thu** (vào được, thấy số đếm và mã, không thấy tên, SĐT, tài khoản). Căn
  cứ: một câu đọc cho hai nơi; luật vai đã ký ở `danh-ba-nguoi-tren-ops`. Lối khác: chặn hẳn vai Người xem trên cloud (theo chữ câu giao
  «vai ops trở lên»); thêm một nhánh theo nơi chạy và một ca E6.
- **Hỏi-3. `post_ids` trong `evidence` của `party_roles`, `party_contacts`.** **Khuyên: lên nguyên.** Nội dung bài gốc đã lên cloud cho vai
  ops (lời 26/10, ADR-0015), nên mã bài không phải tầng A; NG2 dùng nó để mở bài gốc từ hồ sơ. Lối khác: thay bằng số đếm (`n_bai`); hồ sơ
  trên cloud không mở được bài.
- **Hỏi-4 (Mạnh, khó đảo). Cho áp DDL các bảng Người lên Supabase và cho lượt sync ghi chúng lên cloud.** **Khuyên: cho, áp theo
  `ap.md` sau khi PR gộp và Cổng Bằng chứng ký.**
  - Căn cứ: mục 66 câu 3 («DDL cloud và lượt đẩy đầu cần lời riêng của Mạnh khi tới bước»); AGENTS «Vẫn cần lời riêng của Mạnh»:
    DDL hay ghi dữ liệu trên cloud.
  - Hệ quả của lối khác (hoãn áp): mã gộp được, sync bỏ qua bảng Người với một dòng, `/ops/people` trên cloud vẫn «Chỉ ở máy thu»;
    mốc 15/12 không đạt cho đội vào từ xa.
  - S1 không soạn lệnh áp cloud. `ap.md` (lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau) viết ở S3, sau Cổng Phạm vi.
- **Hỏi-5 (Mạnh, luật an toàn). Bí danh Người lên cloud dưới bảng riêng `party_aliases`, và bộ soát siết thêm bốn vế trong hàng này.**
  **Khuyên: cho.**
  - Căn cứ: `leakGate` giữ `registry_aliases` 0 dòng trên cloud (VT1 AC-6: «bí danh danh bạ … chỉ ở máy thu»); hàng
    `ho-nguoi-theo-nguon` giữ bảng Người ở máy thu «ở hàng này». Cả hai không tách bí danh Người khỏi bí danh dự án, nên đưa bí danh
    Người lên là đổi ranh giới đã ký, cần lời người. Bốn vế mới chỉ thêm chỗ chặn, nhưng là đổi leak gate ngoài hàng TV9/TV13.
  - Leak gate KHÔNG nới: `registry_aliases` vẫn bị kiểm 0 dòng trên cloud. `party_aliases` là bảng riêng, chỉ gồm bí danh Người
    (`pty_…`, ba loại), và đi cùng bộ soát của nó (mục 3: cột ngoài `CLOUD_ALLOW`, cột và khoá json theo mẫu cấm, `chat_profile`).
  - Lối khác 1: không đưa bí danh lên; hồ sơ trên cloud chỉ có mã, nguồn, số tin, không tên, SĐT, tài khoản. Mốc «mở hồ sơ, bắt đầu
    đợt mời» khó đạt.
  - Lối khác 2: đưa bí danh qua hàng TV9/TV13 thay vì NG5.
- **Hỏi-6 (Mạnh, luật an toàn). Mã tài khoản S03 (1.119 dòng, toàn dãy số 16–19 chữ số, tức mã tài khoản Zalo) có lên cloud không.**
  **Khuyên: không, view lọc ra.**
  - Căn cứ, theo luật 6 của `AGENTS.md`: «Định danh người bán trên tin rao (tên, SĐT, ID tài khoản) là tầng C» (lời 23/10), nhưng
    «Không bao giờ ra API: ngày sinh, giới tính, mã tài khoản Zalo» (lời 28/11), và ngày sinh, giới tính từ tra hồ sơ «KHÔNG lên
    cloud — cùng chế độ đường đi với tầng A» (lời 18/11). Cloud là nguồn mà NG6 đọc để trao API, nên mã tài khoản S03, vốn là mã
    Zalo, đứng đúng chỗ hai lời vênh nhau ở 1.119 dòng này. Không lên thì hồ sơ người S03 trên cloud vẫn có tên và SĐT.
  - Lối khác: lên như ID người bán tầng C; NG6 phải tự lọc khi trao API.

- **Hỏi-7 (Mạnh, phạm vi; thêm 19/12). Câu đọc NG2, NG3 chạm dữ liệu chỉ ở máy thu.** Trên main 19/12 hồ sơ 360 và danh sách môi giới
  đọc `sale_offer_records`, `offer_project`, `registry_events`, cloud không có (`offer_project` còn bị leak gate giữ 0 dòng). **Khuyên:**
  bản cloud đọc `sale_offers` (bảng cloud) cho tin và `offer_registry_link.project_node_id` cho dự án; vùng lịch sử gộp ghi «Chỉ ở máy
  thu»; không đưa ba quan hệ ấy lên. Lối khác: (b) đưa `offer_project` lên — phải sửa leak gate VT1, ngoài hàng này; (c) bản cloud chỉ
  hiện danh sách và thẻ đầu, ẩn các vùng tin, dự án — nhanh hơn nhưng hồ sơ 360 trên cloud thiếu. Giới hạn: `sale_offers` cloud bỏ tin
  đọc từ ảnh, nên số tin trên cloud có thể ít hơn hàng số NG1. Chi tiết: bảng phủ ca mục «Đếm lại 19/12».

## Máy đã quyết (sổ)

- Đường lượt: HT10 có sẵn (thay Hỏi-3 cũ của bảng phủ ca: «trọn mỗi đêm hay phần đổi»).
- Thứ tự (GS phán 05/12, lối a): S3 của NG5 sau khi NG0, NG1, NG2, NG3 đã vào main; đẩy cloud một lần, một lời DDL. Trước mốc dưới
  đây không viết mã NG5. Hết ngày 09/12 mà NG0–NG3 chưa đủ trong main thì báo GS; GS chuyển lối b (phần pipeline trước, phần trang
  chờ, chấp nhận hai lời DDL). Cổng Phạm vi trình sau khi NG0 vào main, cùng lượt NG2, NG3, NG7.
- `chat_profile` ở lại máy thu.
- Tên người bán chứa tên nguồn thật thành `NULL` (theo chữ luật 6, lời 02/11), không thành `S0x`.
- Mẫu cột cấm theo chữ luật 6: ngày sinh, giới tính, mã tài khoản Zalo; không gồm hồ sơ Zalo.

## Ngoài phạm vi

- Hồ sơ Zalo, ảnh đại diện (NG4), ngày sinh, giới tính (luật 6).
- Bảng tiếp cận của NG7 (Hỏi-1 của NG7: máy thu trong vòng ấy).
- Trao danh sách qua API (NG6), API nội bộ (NG8).
- Danh bạ vật thể (`bld_`, `stk_`, `unt_`) lên cloud.
- `registry_events` (nhật ký gộp, tách): không màn cloud nào đọc ở vòng này.
