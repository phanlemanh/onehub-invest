# HT48 + HT49 — SLO độ tươi S02 tám ngày, lỡ một đêm thu là đỏ ngay

Hồ sơ `_acceptance/slo-s02-tam-ngay-canh-bao-dem-dau/` · hàng HT48 (gom HT49) · hạng T3 (chạm `db/migrations/**`).

## 1. Vì sao

Lượt thu S02 hằng đêm hỏng 30 đêm liền (29/10 → 27/11): log `pipeline/logs/airdna-daily.log` có đúng một dòng mỗi đêm trong
khoảng đó, và không ai được báo. Gốc nằm ở cách đo, không ở bộ thu:

1. **Độ tươi chỉ có một ngưỡng, và ngưỡng ấy là `cadence_hours`.** `scripts/lib/freshness.mjs` (và bản chép
   `app/src/lib/freshness.ts`) lấy `sloHours = cadence_hours`. S02 khai 840 giờ (35 ngày), nên 30 đêm hỏng vẫn «tươi».
2. **S02 đo bằng thị trường MỚI NHẤT.** Câu đo lấy `max(airdna_markets.captured_at)` theo `country_code`. Bộ thu đi vòng
   quay: mỗi đêm `pipeline/airdna-rotate.mjs` chọn 6 thị trường (`--n 6`, `--max-age-days 1`) trong 43 thị trường. Một đêm
   thu được là cả nước «tươi», dù 37 thị trường còn lại cũ cả tháng.
3. **Không lịch nào chạy `check-freshness`.** Không plist nào gọi nó. `/ops` (qua khối `freshness` của `push-ops-facts`) và
   `bao-cao-ngay` có đọc cùng hàm, nhưng không đẩy tới người. Kênh đẩy duy nhất hiện có là lớp L6 của watchdog (chỉ S03).

Hai mã GS cấp 29/11 đụng cùng một cột: HT48 «SLO S02 về 8 ngày», HT49 «`cadence_hours` S02 từ 840 về 24». Hôm nay SLO
chính là `cadence_hours`, nên làm riêng từng mã thì mã sau lật mã trước. Gom vào một hồ sơ, tách hai nghĩa thành hai cột.

## 2. Thiết kế

**Hai ngưỡng, hai câu hỏi.**

| Câu hỏi | Cột | S02 | Đo bằng | Đỏ khi |
|---|---|---|---|---|
| Đêm qua có thu không? (nhịp) | `cadence_hours` | 840 → **24** | thị trường MỚI NHẤT theo nước (như nay) | tuổi > nhịp + **12 giờ** ân hạn |
| Cả vòng quay còn tươi không? (SLO) | `slo_hours` (mới) | **192** (8 ngày) | thị trường CŨ NHẤT theo nước | tuổi > SLO |

- Vòng quay đủ 43 thị trường mất ⌈43/6⌉ = 8 đêm, nên SLO 8 ngày là ngưỡng sớm nhất không đỏ oan khi mọi đêm đều thu.
- Ân hạn 12 giờ: lượt S02 chạy khung 19–23 giờ VN. Lượt hỏng tối 29/11 thì lần đọc 07:00 VN 30/11 thấy tuổi khoảng 36 giờ.
  Ngưỡng 24 + 12 = 36 giờ đỏ đúng sáng hôm sau; ngưỡng 24 giờ trần sẽ đỏ oan mỗi chiều trước lượt tối.
- `slo_hours` NULL → SLO bằng `cadence_hours`, đúng như hôm nay. Mọi nguồn khác giữ nguyên hành vi (ca so từng hàng).
- Hàng đầu ra giữ nguyên khuôn `{code, city, last, ageHours, sloHours, status}` và tập trạng thái `fresh|stale|none|no-slo`.
  Lưới «Độ tươi theo nguồn» của `/ops` (`app/src/components/ops/overview/objectives-grid.tsx` dòng 98–99) chỉ vẽ `ageHours` và
  `sloHours`, không vẽ `reason`. Vì vậy với mã hai ngưỡng, **`ageHours`/`sloHours` mang đúng cặp đang quyết trạng thái**:
  - lỡ nhịp (mới nhất > nhịp + 12): `ageHours` = tuổi mới nhất, `sloHours` = nhịp + 12 (S02: 36);
  - không lỡ nhịp: `ageHours` = tuổi cũ nhất, `sloHours` = SLO (S02: 192) — tươi hay quá hạn theo vòng quay;
  - cả hai cùng đỏ: cặp của lỡ nhịp (bộ thu chết là tin gấp hơn), `reason` nêu cả hai, lỡ nhịp trước.
  Thêm ba khoá tuỳ chọn chỉ khi mã có hai ngưỡng: `newestAgeHours`, `oldestAgeHours`, `cadenceHours`; `reason` khi đỏ
  («lỡ nhịp: thị trường mới nhất 37 giờ (nhịp 24 + 12)», «vòng quay cũ: thị trường cũ nhất 929 giờ (SLO 192)», hay cả hai
  nối bằng «; »). Bên đọc cũ (`/ops`, `bao-cao-ngay`, `push-ops-facts`, `isBad`, `describe`) không đổi mã: lưới đọc đúng cặp số.
- Thiếu cột `slo_hours` → ném lỗi gọi tên migration 140, như lỗi 122 hiện có. Không rơi về số cũ.

**Migration 140** (`db/migrations/140_source_registry_slo_hours.sql`, số GS giữ chỗ): thêm `slo_hours integer CHECK > 0`
NULL được; đặt S02 `cadence_hours = 24`, `slo_hours = 192`; chạy lại không đổi ô nào. `source_registry` không sync lên cloud
(`pipeline/sync-cloud.mjs` dòng 23), nên không có DDL cloud. `/ops` cloud đọc khối `freshness` do máy thu đẩy.

**Số trên màn đổi** (đo 29/11 trên DB máy thu, chỉ đọc): ô S02/vn ở `check-freshness` và lưới «Độ tươi theo nguồn» của
`/ops` từ «Tuổi 17 giờ · SLO 840 giờ · tươi» sang «Tuổi ≈ 929 giờ · SLO 192 giờ · quá hạn» (`check-freshness`: «S02/vn: quá
hạn — 929 giờ (SLO 192 giờ)»). Thị trường cũ nhất thu 21/10; bộ thu chạy lại từ 27/11, nên ô còn đỏ khoảng 6 đêm nữa tới khi
vòng quay bắt kịp. Đó là số thật, không phải lỗi. Vì ô sẽ tự xanh lại, phép đo dữ liệu thật (AC-8) tính trạng thái kỳ vọng từ
hai số `max()`, `min()` đo độc lập trong cùng lệnh, không ghim «vòng quay».

**Thứ tự áp** (như 122): áp 140 lên DB máy thu TRƯỚC khi checkout chính kéo main. Mã mới ném lỗi khi thiếu cột; mã cũ chạy được
trên sổ đã áp (chỉ thêm cột, đổi hai ô của S02 — mã cũ thấy nhịp 24 làm SLO, S02 có thể đỏ «quá hạn» trong vài phút trước khi
kéo). `push-ops-facts` bọc từng khối bằng `measure()`, nên lỗi thiếu cột chỉ làm khối `freshness` mang lỗi, không làm hỏng lượt.
Năm thứ của hồ sơ áp ở `_acceptance/<slug>/ho-so-ap.md`.

**Ngoài phạm vi** (đề nghị cho LL / hàng VH1): đẩy cảnh báo tới người. HT48 làm cho phép đo đỏ đúng đêm đầu và câu chữ đúng;
việc có người được báo trong đêm đó cần một bên GỌI phép đo theo lịch rồi đẩy (VH1 `canh-bao-day-toi-nguoi`, hay một bước
cuối `scripts/airdna-daily.sh` của làn ZCode). Đây là Hỏi-1 trên thẻ.

## 3. Bảng phủ ca (DB máy thu 29/11 ~05:30Z, chỉ đọc; số trong ô đếm từ DB, không fixture viết tay)

Đọc phía sau: **CF** = `scripts/check-freshness.mjs` (CLI, `WEBHOOK_URL`) · **OPS** = `/ops`, `/ops/collections` qua
`app/src/lib/freshness.ts` và khối `freshness` của `pipeline/push-ops-facts.mjs` (lên cloud trong `ops_heartbeat`) · **BC** =
`scripts/bao-cao-ngay.mjs`.

| Mã | Trạng thái sổ | Nhịp khai (giờ) | SLO khai (giờ) | Tuổi bản thu mới nhất | Đêm lỗi gần nhất · có cảnh báo? | Ai đọc | Ô trong vòng |
|---|---|---|---|---|---|---|---|
| S01 | active | 192 | = nhịp | 0 giờ (hanoi) | — · không kênh đẩy theo tuổi | CF OPS BC | AC-4 giữ nguyên |
| **S02** | active | **840 → 24** | **= nhịp → 192** | mới nhất 17 giờ; cũ nhất ≈ 929 giờ (21/10) | 29/10–27/11, 30 đêm · **không** | CF OPS BC | AC-1, AC-2, AC-3, AC-7, AC-8 |
| S03 | active | 72 | = nhịp | 0 giờ | 13–14/11 (34 giờ) · L6 có phát hiện (thông báo trên máy + alerts log) nhưng không tới người | CF OPS BC + L6 | AC-4 giữ nguyên |
| S04 | completed | — | — | không đo | — | — | ngoài phạm vi: không đo vì đã xong |
| S05 | paused | 96 | = nhịp | không đo (paused) | — | — | ngoài phạm vi: paused không đo |
| S06 | active | 36 | = nhịp | 6 giờ (5 thành phố) | — · không kênh đẩy theo tuổi | CF OPS BC | AC-4 giữ nguyên |
| S07 | draft | — | — | không đo | — | — | ngoài phạm vi: draft |
| S08 | active | 192 | = nhịp | 5 giờ | — · không | CF OPS BC | AC-4 giữ nguyên |
| S09 | active | 192 | = nhịp | **377 giờ — đỏ hôm nay** | đang đỏ · không ai được báo | CF OPS BC | AC-4 giữ nguyên (đỏ thật, ngoài vòng) |
| S10 | active | 192 | = nhịp | **435 giờ — đỏ hôm nay** | đang đỏ · không ai được báo | CF OPS BC | AC-4 giữ nguyên (đỏ thật, ngoài vòng) |
| S11 | paused | 192 | = nhịp | không đo | — | — | ngoài phạm vi: paused |
| S12–S15, S17 | draft | — | — | không đo | — | — | ngoài phạm vi: draft |
| S16 | active | 192 | = nhịp | 118 giờ | — · không | CF OPS BC | AC-4 giữ nguyên |

Hai điều bảng cho thấy, ngoài HT48: **S09, S10 đang đỏ** 16–18 ngày mà không ai được báo (cùng gốc «không kênh đẩy theo
tuổi»), và **chỉ S03 có kênh đẩy**. Cả hai thuộc VH1, không sửa trong vòng này; ghi vào mô tả PR.

## 4. Vùng mã

Lời giao mở `scripts/check-freshness.mjs` + test, `db/migrations/` (140), `_acceptance/<slug>/**`. Thiết kế cần thêm (Hỏi
GS trước Cổng Phạm vi): `scripts/lib/freshness.mjs` (định nghĩa độ tươi CLI), `app/src/lib/freshness.ts` (bản chép của app —
ca `scripts/freshness-parity.test.mjs` bắt hai bản khớp từng hàng), `scripts/freshness-parity.test.mjs`,
`scripts/lib/so-nguon-122.mjs` (đọc số nhịp từ migration cho test — thêm đọc 140), và dòng executor của hồ sơ trong
`_acceptance/config.yaml` (chỉ thêm).

## 5. Đã cân và bỏ

- **Chỉ đổi `cadence_hours` S02 về 192** (không cột mới): đỏ khi cả nước không thu 8 ngày — vẫn im 7 đêm. Trượt «đêm đầu».
- **Chỉ đổi về 24** (HT49 một mình): đỏ đêm đầu, nhưng câu đo vẫn lấy thị trường mới nhất; vòng quay hỏng một phần (chỉ một
  thị trường thu được mỗi đêm) vẫn xanh. Trượt «SLO 8 ngày».
- **Trạng thái mới `late`**: sống, nhưng phải sửa mọi bên đọc tập trạng thái (UI Ops, API coverage, báo cáo) — ngoài vùng.
- **Dẫn SLO từ nhịp × số đêm của vòng quay** (không thêm cột): sống, nhưng số đêm (⌈43/6⌉) phải là hằng trong mã hay đọc từ
  cấu hình bộ xoay của làn ZCode; NK1 vừa gỡ hằng nhịp khỏi mã («Nhịp (SLO) đọc từ `source_registry.cadence_hours` … không
  còn hằng trong mã»). Cả hai lối vẫn cần migration (đổi `cadence_hours` S02 là đổi dữ liệu sổ), nên không lối nào hạ được
  hạng T3. Ba lối đặt thành Hỏi-3 trên thẻ, máy khuyên cột mới.
