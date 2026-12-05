---
schema_version: 1
feature: "Lượt cloud-sync chỉ chép dòng đã đổi kể từ lượt trước, có trần thời gian, đủ nhanh để chạy mỗi 2′; mỗi ngày một lượt chép trọn đối soát"
slug: cloud-sync-tang-dan-va-tran
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, db, pipeline]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-01T17:27:30Z
design_doc: docs/superpowers/specs/2026-12-01-cloud-sync-tang-dan-va-tran-design.md
---

# Acceptance Contract: cloud-sync-tang-dan-va-tran

## Context

Hàng HT10, đợt `tin-tuc-thoi-2411`, mốc MSV2 (ROADMAP §3 mục 69 câu 4). Hôm nay mỗi lượt sync chép lại ~1,15 triệu dòng của 22 bảng,
mất 1.069–1.694 s, lượt kế bắt đầu sau ~37–40′, không có trần. Đo S1: 761 s trong pha đọc là câu che hai cột người bán của
`sale_offers` (401 s) và câu đếm lại số ô bị che chỉ để in cảnh báo (360 s); 21 bảng còn lại đọc trong ~5 s. Hạng T3 vì chạm
`pipeline/sync-cloud.mjs`, `scripts/cloud-sync.sh` và `db/migrations/**`. Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given DB của lượt đóng vai máy thu và một DB «cloud» nắn theo catalog cloud (bộ đồ thử HT47), cloud đã khớp
  máy thu sau một lượt trọn, When đổi đúng N dòng ở máy thu (thêm, sửa, cho tin nghỉ) rồi chạy một lượt tăng dần, Then staging nhận
  đúng N dòng đổi và đúng số khoá xoá; tính lại trọn `offer_price_rank` với số liệu không đổi (chỉ đổi
  `computed_at`, `run_id`) sinh 0 dòng staging; đổi từ điển nguồn làm sổ hỏng và lượt kế là lượt trọn; sau tráo mọi bảng FILL trên «cloud» bằng máy thu từng dòng (so băm theo khoá), và một lượt
  tăng dần ngay sau đó trên dữ liệu không đổi nạp 0 dòng.
- AC-2 (cross-layer): Given tin nghỉ có dòng con ở `property_offers`, `offer_price_rank` và một bảng giữ-chỗ bị bảng ngoài FILL tham
  chiếu, When lượt tăng dần chạy, Then dòng con của tin nghỉ rời «cloud» trước cha, bảng giữ-chỗ đi `ON CONFLICT … DO UPDATE` không
  xoá dòng đang được tham chiếu, và không vi phạm khoá ngoại nào.
- AC-3 (cross-layer): Given 168.590 tin trên DB máy thu (chỉ đọc) và bộ ca biên viết tay (biến thể ≥ 4 ký tự giữa chữ, biến thể
  ngắn đứng riêng và dính chữ, cụm nhiều từ có dấu nối, gạch dưới, khoảng trắng đôi, chữ có dấu tiếng Việt), When che hai cột
  `seller_name`, `seller_phone` bằng hàm JS mới, Then tập giá trị bị đưa về NULL trùng đúng tập của `maskedSourceExpr` hiện có (0
  dòng lệch hai phía trên toàn DB và trên bộ ca biên), và số ô bị che in ra lấy từ chính bước che (không chạy lại câu đếm).
- AC-4 (cross-layer): Given lượt tăng dần, When tráo COMMIT thành công thì sổ băm `cloud_sync_ledger` ghi băm mới; khi tráo lỗi
  hay lùi thì sổ không đổi một dòng; khi đứt sau lúc gửi câu tráo mà không biết đã COMMIT chưa thì sổ bị đánh dấu hỏng, Then lượt
  kế là lượt trọn và dựng lại sổ; sổ rỗng cũng cho lượt trọn.
- AC-5 (cross-layer): Given sổ còn tốt, When tới giờ đối soát (mặc định 03:00 giờ VN, mỗi ngày một lần) hay chạy với cờ `--tron`,
  Then lượt chạy đường tráo trọn (xoá rồi chép lại như hiện nay), «cloud» bằng máy thu, sổ được dựng lại; dòng «cloud» bị sửa tay
  giữa hai lượt mà lượt tăng dần không thấy được thì lượt trọn kéo về đúng.
- AC-6 (cross-layer): Given trần thời gian tính tới COMMIT (lượt tăng dần mặc định 100 s, lượt trọn 1.500 s, đổi bằng biến môi
  trường) và trần riêng 45 s của leak gate sau COMMIT, When lượt vượt trần trước bước tráo, Then lượt dừng, staging của lượt bị dọn, in `SYNC FAIL [tran]` kèm pha đang chạy, thoát 1, ghi
  `cloud-sync-swap.json` kết cục `qua-tran`; When vượt trần trong bước tráo — kể cả khi thân tráo gồm nhiều câu, mỗi câu ngắn hơn
  phần trần còn lại mà tổng vượt — Then giao dịch tráo lùi trọn (cloud giữ bản trước), sổ không đổi; cùng thân với tổng dưới trần
  thì COMMIT.
- AC-7 (cross-layer): Given lượt tăng dần, When dòng sắp gửi chứa tên nguồn thật, mã S16, cột ngoài `CLOUD_ALLOW`, hay cloud có
  quyền đọc anon, hay số khoá xoá vượt 50 % số dòng sổ của một bảng, Then lượt dừng trước khi gửi như đường trọn hiện nay; leak gate
  sau tráo chạy ở mọi lượt; `kiemBangDay` vẫn chặn bảng cấm trong FILL.
- AC-8: Given lượt tăng dần hay trọn xong, When đọc nhật ký, Then dòng `sync xong <ISO> (run <YYYYMMDDHHMMSS>-<hex>)…`
  giữ nguyên phần đầu (thêm `kieu tang-dan|tron` ở cuối) và `node scripts/thuoc-dang-den-invest.mjs` đọc được mọi lượt mới như đọc
  lượt cũ (test của TT1 xanh trên đoạn log có cả hai kiểu).
- AC-9: Given `scripts/cloud-sync.sh` được gọi mỗi 2′, When chạy, Then `sync-cloud` chạy mỗi lần; `ha-bung-het-han`,
  `refresh-data-flow`, `push-ops-facts` và khối bước đo chỉ chạy khi dấu thời gian riêng của chúng cũ hơn 15′ (biến môi trường đổi
  được), dấu vắng hay hỏng thì chạy; mã thoát là mã hỏng đầu tiên như nay.
- AC-10 (cross-layer): Given DB máy thu thật (chỉ đọc), When chạy lượt khô trọn rồi lượt khô tăng dần (`node pipeline/sync-cloud.mjs --kho
  --do-toc`, sổ tạm trong thư mục tạm, không ghi bảng sổ thật, không lời gọi cloud nào), Then pha đọc + che + so băm xong trong ≤ 60 s và in số dòng đổi theo bảng; lượt khô trọn (đọc + che + soát
  toàn bộ) xong trong ≤ 120 s (hôm nay ~820 s cho cùng phần việc); in thời lượng từng pha.
- AC-11: Given nhật ký `cloud-sync.log`, When chạy `node scripts/do-nhip-cloud-sync.mjs --gio 24`, Then lệnh in theo
  kiểu lượt (tăng dần, trọn): số lượt, p50/p90 thời lượng, p50/p90 khoảng cách hai lượt xong liên tiếp, số `SYNC FAIL` theo pha;
  thoát 1 khi p50 khoảng cách lượt tăng dần > 2′ hay p90 thời lượng tới COMMIT > trần. Đây là lệnh kiểm sau của hồ sơ áp: ngưỡng
  2′ chỉ đạt khi có lời Hỏi-2; không có lời ấy thì ngưỡng của ô cơ hội đổi thành ≤ 15′ (sửa ô, ghi sổ), không tính hàng xong ở 2′.

## Coverage

Bảng phủ ca đếm trên DB máy thu 01/12, chỉ đọc (luật phủ ca mục 50):

| Chiều | Giá trị | Số | Ai đọc phía sau | AC |
|---|---|---|---|---|
| Bảng FILL theo cỡ | lớn (≥ 100 nghìn dòng) · vừa · nhỏ | 6 · 2 · 14 bảng | cloud, Invest | AC-1, AC-10 |
| Kiểu nguồn local | view · bảng | 3 · 19 | sync | AC-1 |
| Bảng có cột giờ đổi dòng | có · không | 3 · 19 | — | lý do chọn băm (thiết kế §Bảng) |
| Dòng đổi một nhịp 15′ (băm hai lần) | sale_offers · sellers · dq_check_results · 6 bảng lớn khác | 12 · 2 · 2 · 0 | cloud | AC-1, AC-10 |
| Bảng tính lại trọn, cột giờ chung | offer_price_rank · listing_stats · market_asset_stats | 1 giá trị mỗi bảng (168.590 · 920 · 372 dòng) | cloud | AC-1 |
| Bảng con theo cha sống | nights, listing_stats, property_offers, offer_price_rank | 4 bảng | cloud | AC-2 |
| Bảng giữ-chỗ (bị bảng ngoài FILL tham chiếu) | theo catalog cloud | đọc từ catalog ghim của HT47 | Invest (saved_markets) | AC-2 |
| Che người bán | tên bị che · số bị che | 3 · 0 trên 168.590 tin | Invest «Xem số» | AC-3 |
| Che mọi ô (HT26) | ô che mỗi lượt | 3.858 ô ở 8 bảng.cột | cloud | AC-7 |
| Trạng thái sổ | rỗng · tốt · hỏng | 3 ca | lượt kế | AC-4, AC-5 |
| Kết cục tráo | xong · lỗi · đứt không rõ | 34 · 0 · 0 lượt hôm qua (4 lượt hỏng ở pha stage) | sổ | AC-4 |
| Thời gian | dưới trần · quá trần trước tráo · quá trần trong tráo | 3 ca | `/ops` | AC-6 |
| Lượt hỏng mgmt | 500 · 401 | 3 · 1 trong 38 lượt | lượt kế | AC-4 (sổ không đổi) |
| Bộ chặn | tên nguồn · S16 · cột PII · anon · chặn tụt · leak gate | 6 | cloud | AC-7 |
| Nhật ký | lượt tăng dần · lượt trọn · SYNC FAIL | 3 kiểu dòng | TT1, `/ops` | AC-8 |
| Bước phụ cloud-sync.sh | 4 bước + khối đo | 5 | `/ops`, dataFlow | AC-9 |
| Nhịp launchd | 900 s hôm nay → 120 s | — | tin lên Invest | ngoài phạm vi mã: cần lời riêng của Mạnh (Hỏi-2) |
| Chặng trước cloud (thu, đọc gộp) | — | p50 S06 ~490′, S03 ~640′ | TT1 | ngoài phạm vi (TT2, TT3, TT5) |

## Ngân sách thời gian lượt tăng dần

| Pha | Ngân sách (s) | Căn cứ |
|---|---:|---|
| catalog + gate-pre | 17 | đo S1 11–17 |
| đọc thô + băm + so sổ | 25 | đọc thô 5–12 (đo S1) |
| che + soát dòng gửi | 3 | vài chục dòng |
| stage | 10 | vài trăm KB |
| tráo (pooler) | 20 | vài chục dòng |
| tới COMMIT | 75 ≤ trần 100 | AC-6 |
| leak gate | 30 (trần 45) | đo S1 24–29 |
| cả lượt | 105 ≤ nhịp 120 | AC-11 đo sau áp |

## Đường đo

- «Lượt cloud-sync chỉ chép dòng đổi kể từ lần trước»: AC-1 (bộ đồ thử), AC-10 (số dòng đổi theo bảng trên DB thật).
- «Nhịp thật ≤ 2′ cho tin mới»: AC-11 (`do-nhip-cloud-sync.mjs`, lệnh kiểm sau của hồ sơ áp, buộc vào Hỏi-2); AC-10 đo phần máy
  thu trước áp; TT1 in chặng cloud.
- «Lượt quá trần thì dừng và báo»: AC-6.
- «Bộ soát đường cloud vẫn xanh»: AC-7.

## Out of scope

- OOS-1: Chặng trước cloud — thu, đọc gộp, transform (TT2, TT3, TT5, TT6).
- OOS-2: Đổi nhịp launchd và nạp lại plist: việc vận hành theo lời riêng của Mạnh (Hỏi-2), làm sau khi PR gộp.
- OOS-3: Nạp staging qua pooler thay mgmt; DDL cloud mới (không cần).
- OOS-4: Nhãn nhịp «mỗi 15 phút» trên `/ops` (`push-ops-facts.mjs`) — đổi cùng lượt nạp plist.

## Câu hỏi ở Cổng Phạm vi

- Hỏi-1 — Cổng Đáng: làm HT10 (build) không? Mục 69 câu 4 xếp HT10 vào MSV2 (hạn 06/12), nhưng câu 6 không ký Cổng Đáng cho HT10.
  Khuyến nghị: build.
- Hỏi-2 — LỜI RIÊNG (dịch vụ nền): sau khi PR gộp, cho đổi `StartInterval` của `com.oneinvest.cloud-sync` từ 900 xuống 120 và nạp
  lại plist không? Cách lùi: đặt lại 900, nạp lại plist. Khuyến nghị: có. Không cho thì mã vẫn gộp; lượt 15′ chỉ còn ~1′ thay ~19′ và chặng cloud ~15′ thay ~37′.
- Hỏi-4 — mức lệch cloud chấp nhận được: mọi bảng đi tăng dần cộng một lượt trọn đối soát mỗi ngày lúc 03:00 VN (cloud có thể
  lệch tối đa 24 giờ ở dòng lượt tăng dần không thấy, như sửa tay trên cloud), hay theo nguyên văn trang đợt: chỉ nhóm tin đi tăng
  dần, bảng lớn còn lại giữ lượt trọn nhịp ~15′? Khuyến nghị: mọi bảng tăng dần + đối soát mỗi ngày (mỗi lượt ≤ 2′, không hai đường
  chạy song song). Chọn lối kia thì AC-5 đổi giờ đối soát thành nhịp 15′ cho bảng lớn, AC-10 đo hai đường.
- Hỏi-3 — LỜI RIÊNG (ghi dữ liệu cloud): cho lượt sync tăng dần (xoá và chèn theo khoá thay vì xoá rồi chép lại trọn) chạy trên
  cloud thật sau khi PR gộp không? Cùng bảng, cùng cột, cùng bộ che và bộ soát; không DDL cloud. Cách lùi: `CLOUD_SYNC_KIEU=tron` (mọi lượt chép trọn như hôm
  nay) hoặc revert PR. Khuyến nghị: có.

## Known limits

- Bốn cột giờ chung (`offer_price_rank.computed_at`, `.run_id`, `listing_stats.computed_at`, `market_asset_stats.updated_at`) trên
  cloud mang giá trị lần dòng được gửi gần nhất, làm mới trọn ở lượt đối soát; không bên đọc nào trên cloud đọc chúng (tra 01/12).
- G1 (soát mã vòng 5, đọc mã, chưa đo): khi nhịp launchd còn 15′, bước phụ giãn thành khoảng 30′; hết khi đổi nhịp 2′.
- G2 (soát mã vòng 5, đọc mã, chưa thử): tiến trình bị giết giữa COMMIT và ghi sổ thì sổ không có cờ hỏng; dòng vừa lên cloud rồi nghỉ
  ở máy thu có thể nằm lại tới lượt trọn 03:00, trong mức lệch 24 giờ đã chọn (Hỏi-4).
- Ca E6 của HT47 (đã ký) đòi `[swap]` khi hết hạn tráo riêng; mã HT10 tới vòng 5 báo `[tran]`, đã sửa ở b512344e4. Lời E6 không đổi.
- Kết nối thẳng hỏng thì lượt ghi qua đường dự phòng mgmt; quá giờ ở đường này báo `[swap]` thay vì `[tran]` (chấm-2 nêu 04/12). Giao dịch
  vẫn lùi trọn. `ap.md` nhận cả hai chữ làm cớ lùi.

## Notes

- Migration local số 153 (GS cấp 01/12): `db/migrations/153_cloud_sync_ledger.sql`, bảng `cloud_sync_ledger` chỉ máy thu, KHÔNG vào
  FILL của sync-cloud (test FILL ghim).
- Vùng thêm ngoài hàng: `db/migrations/153_cloud_sync_ledger.sql`, `pipeline/lib/che-nguoi-ban.mjs`,
  `pipeline/sync-cloud-tang-dan-pg.test.mjs`, `scripts/thuoc-dang-den-invest.test.mjs` (ca đoạn log có hai kiểu lượt), `scripts/do-nhip-cloud-sync*.mjs`.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-04:
  - Ngoài-1: Dữ liệu S16 mới nạp làm một dòng đã có trên cloud chứa mã S16 thì dòng đó có thể nằm trên cloud tới gần 24 giờ, đến lượt đối soát ban đêm mới dọn.
  - Ngoài-2: Sau một đợt đổi dữ liệu rất lớn giữa ngày, lượt đồng bộ có thể hỏng liên tục và tin mới chưa lên cổng Invest cho tới 3 giờ sáng hôm sau, hoặc tới khi có người chạy lượt trọn bằng tay.
  - Ngoài-3: Hiếm khi kết nối máy thu đứt đúng lúc ghi cờ sổ hỏng, hệ thống không ghi lại là sổ đã lệch nên vài dòng trên cloud có thể sai tới lượt đối soát ban đêm.
  - Ngoài-4: Bài thử phần che tên, số người bán chưa chạy trên đúng dạng dữ liệu do cơ sở dữ liệu thật sinh ra.
  - Ngoài-5: Bài thử chặn mã S16 có thể vẫn xanh dù lớp chặn S16 hỏng, nếu lượt dừng vì một lý do khác cùng giai đoạn.
  - Ngoài-6: Bài thử lỗi khoá ngoại có thể báo đúng cả khi lượt dừng vì lỗi khác.
