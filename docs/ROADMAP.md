# One Invest — ROADMAP v4 MASTER (2026-10-22)

> **NGUỒN CHÂN LÝ DUY NHẤT cho mọi phiên AI / người mới.** Thay thế ROADMAP
> v3 (10/18 — lưu ở ROADMAP-v3-archive.md) và mọi lộ trình rời. Đọc file
> này trước khi đề xuất bất kỳ việc gì. Cập nhật file này mỗi khi chốt
> quyết định mới (luật AGENTS.md).

## 0. Cách dùng

- Mọi phiên bắt đầu: đọc §1 nguyên tắc + §3 quyết định đã chốt (KHÔNG hỏi
  lại user những gì đã chốt), rồi **`LO-TRINH.html` / `docs/plan/lo-trinh.json`** để biết việc kế tiếp.
- Làm xong việc: cập nhật §2 as-built; trạng thái việc máy tự suy từ `_acceptance/<slug>/` lên lộ trình.
- Việc mới phải tra §3 xem đã chốt chưa; quyết mới → ghi §3.

**Mỗi loại thông tin một chỗ** (Mạnh chốt 23/10):

| Loại | Ở đâu | Ai cập nhật |
|---|---|---|
| Mục đích, mục tiêu, thước đo | `docs/product/FRAMING.md` | Mạnh duyệt, có nhật ký §9 |
| Hiến pháp, quyết định đã chốt | §1, §3 của tệp này + `docs/adr/` | phiên làm việc, sau khi Mạnh chốt |
| **Việc phát triển sắp làm + mốc** | **`docs/plan/lo-trinh.json`** (trang `LO-TRINH.html`) | thêm bằng cắt lượt (`/acceptance-gate:scope-slice`) từ một bản phạm vi `docs/plan/pham-vi-*.md`; mốc ở khối `moc` |
| Trạng thái từng việc | máy suy từ `_acceptance/<slug>/`, hiện trên `LO-TRINH.html` | không ai ghi tay |
| As-built + chỉ mục | §2, §4 của tệp này — §4 trỏ mã hàng của lộ trình, không chép danh sách việc | phiên làm xong việc |
| Căn cứ (audit, review, nghiên cứu) | `docs/audit/`, `docs/architecture/`, `docs/research/` | đầu vào của cắt lượt, không phải danh sách việc |
| Bối cảnh khi mở vòng một hàng (đọc gì cho hàng nào, quyết định còn chờ chặn hàng nào, việc của người) | `docs/plan/BOI-CANH.md` | phiên cắt lượt; cập nhật khi cắt đợt mới hoặc chốt quyết định |
| Nguồn của bản phạm vi — nghiên cứu, thảo luận, quyết định đã chưng cất (tầng tri thức, kit 2.34.0) | kho RIÊNG TƯ `phanlemanh/onehub-invest-tri-thuc` (`~/dev/onehub-invest-tri-thuc`, khai `tri_thuc` trong `_acceptance/config.yaml`): `raw/` bất biến + `wiki/nen`, `wiki/dot`; khoá `nguon` của bản phạm vi là đường trỏ băm `onehub-invest-tri-thuc:wiki/dot/<đợt>.md#<băm>` | ghi bằng `/knowledge:ingest`, kiểm `/knowledge:health`; tầng A không vào cả kho riêng |
| Giao việc cho ZCode | kênh tin (issue #9) — **mỗi lời giao ghi mã hàng** của lộ trình | điều phối liên làn |

## 1. Nguyên tắc bất biến (hiến pháp)

> Khung mục đích · mục tiêu · thước đo: **`docs/product/FRAMING.md`** (Mạnh duyệt 23/10). Hiến pháp
> dưới đây là luật kỹ thuật phục vụ khung đó; việc mới nói nó phục vụ phía nào, câu hỏi nào, thước đo nào.

1. **Dữ liệu**: KHÔNG scrape AirDNA cho sản phẩm; RESO-first (ADR-0011 —
   tra DD trước khi bịa field); migration-only (AGENTS.md #3); metrics
   precompute server-side.
2. **LLM-off-data-path**: LLM/agent chỉ gate/judge/extract có audit +
   evidence; KHÔNG bao giờ sửa dữ liệu trực tiếp. Regex/structured là
   đường chính.
   <!-- <<<LUAT7-GT9 -->
   Ngoại lệ duy nhất: bài S03 chỉ có ảnh — Mạnh chốt «Tự vào kho» (22:23Z 18/11 = 05:23 19/11 giờ VN), ADR-0018, §3 mục 57.
   <!-- LUAT7-GT9>>> -->
3. **SPL**: mã nguồn S0x (ADR-0007); tầng A (tên nguồn thật, hồ sơ người dùng app,
   định danh tài khoản thu, phiên/khoá) KHÔNG bao giờ rời máy thu. Người bán, tên nhóm
   thu là tầng C, tên và SĐT người bán lên cloud và cổng Invest; nội dung bài, ảnh tin,
   thẻ duyệt lên cloud cho vai ops (ADR-0007 sửa đổi 23/10, 24/10, 26/10, 02/11).
4. **Observability là điều kiện ra quyết định**: nguồn mới phải hiện trên
   /ops ngay (feed health), hành vi thu phải đo được (CCP/DQO).
5. **An toàn social**: agent LLM không bao giờ gửi tin vào nhóm xã hội
   (lockdown 7 lớp + watchdog runtime guard — 2 sự cố đã xảy ra).
6. **Local-first AI**: Qwen 27B (MTPLX :8000) + Kev-4B gate (81ms) là mặc
   định; cloud (OpenAI Decisions) chỉ cho dữ liệu phi-PII.
   *(23/10: Mạnh nêu cần AI Gateway chọn model theo việc + biết chi phí — đề xuất sửa luật này ở review
   phân loại §0.4 M1, chờ Mạnh chốt.)* **Ngoại lệ có tên (07/11, §3 mục 33):** đọc tin S03 dùng ba model cloud
   qua Vercel AI Gateway (ADR-0007 sửa 06/11), chọn model theo ô bằng bảng `agent/config/doc-gop-s03.json`.
   **Sửa 21/11 (MH1 `_acceptance/model-may-sang-haiku`, Mạnh «Dùng toàn bộ sang cloud model haiku 5.5, không mang sang»):** bỏ Qwen
   trên MTPLX :8000 khỏi mọi đường của làn Claude; agent (`enrich-text`, `judge-entity`, `smoke-echo`) chạy Haiku 5.5 cloud, model đổi
   bằng `agent/config/model-agent.json`, trần tiền mỗi lượt. Đường gọi (Mạnh 22/11): Anthropic thẳng trước, lùi sang Gateway khi hết
   tiền hay khoá sai; nhãn bạc và đọc ảnh bỏ backend `qwen`.
7. **Đơn vị nghĩ là CĂN NHÀ**: "Một Căn Nhà" (entity properties) là đơn vị
   phân tích; nguồn chỉ là evidence.
8. **Đo trước khi build**: không graph/vector/infra mới trước khi số liệu
   chứng minh nhu cầu (bài học Mem0 bỏ graph).

## 2. Kiến trúc AS-BUILT (2026-10-22)

### 2.1 Monorepo onehub-invest (private, ADR-0012)
```
app/        Invest+Ops portal (Next.js; prod Vercel + Supabase)
data-api/   public standalone Hono (subtree → onehub-data-api)
collector/  thu thập (hooks, CCP, source_groups — quản trị /ops/sources)
agent/      onehub-ai-agent (kiến trúc chốt §3.5-3.6)
pipeline/ db/ docs/ tools/sync-public (overlay sanitise)
```
`~/dev/one-invest` = symlink → `~/dev/onehub-invest` (launchd cũ chạy được).
DB local `one-invest-db` (PostGIS :5433 trên colima) tự chạy lại khi Docker/máy khởi động lại:
`restart: unless-stopped` trong `db/docker-compose.yml` (2026-10-23, AU7) — kiểm `bash scripts/check-db-autostart.sh live`.
Public mirrors LIVE: onehub-invest-app + onehub-data-api.

### 2.2 Pipeline dữ liệu 5 tầng
```
thu (S0x, launchd tự động) → raw snapshots (DATA-CONTRACT)
→ stg_* → transform (parser VN + phone + RESO property_type; S03/S05 upsert + đối soát
  offer cũ qua `writeOffers` — đề xuất enrich + thẻ duyệt sống qua nạp lại, 039;
  gạt post thử ở đầu đọc qua `lib/test-posts.mjs` — snapshot giả/agent thử/nhóm TEST, audit
  `transform:reject-test`, PL2)
→ enrichment_proposals (E1/E2 đề xuất → luật xác định / /ops/review;
  E1 trái LLM → thẻ đối chiếu, người chọn; E1 không suy land từ tên nhóm;
  hoàn tác có audit qua `revert_enrichment` (036) + CLI enrich-revert;
  không UPDATE thẳng canonical, không lên cloud)
→ sale_offers (canonical; price_tier P0/P1/P2; CHECK enums VALIDATE ở 043)
→ properties (entity "Một Căn Nhà", Stage A/B) → ruler v_ruler_p2_*
→ sản phẩm: Deals v2 ở /ops/deals (bait_gap; SĐT chỉ admin, local) · G3 calculator (STR tự thu) · /ops panels
```
- Sổ từ vựng một nguồn (PL6, `_acceptance/so-tu-vung-mot-nguon`): khối `enums:` của `pipeline/mappings.yaml` — 9 trục
  (kind, property_type, confidence, price_tier, enrich_field, listing_intent, offer_status, data_level, capability_level)
  theo khuôn RESO Lookup. `node pipeline/vocab.mjs --write` sinh hằng `pipeline/lib/vocab.generated.mjs`,
  `agent/src/vocab.generated.ts`, `app/src/lib/vocab.generated.ts` + khối «Từ vựng dữ liệu» của CONTEXT.md; `--lint` đỏ khi
  có enum viết tay ngoài sổ (8 ngoại lệ có lý do ở `enums_lint_allow`); `--check-db` so `ref_lookup`/`ref_field_lookup`
  (migration 043, chỉ local) và CHECK với sổ; `--check-field-targets` khoá tên trường FIELD_TARGET (G3) theo
  `canonical.fields`.
- Sổ thực thể (BT2, `_acceptance/so-thuc-the`, 16/12): `pipeline/so-thuc-the/so-thuc-the.yaml` khai 12 thực thể lõi (nguồn,
  snapshot, tin, căn, toà, phân khu, dự án, khu vực, người, tổ chức, ảnh, phát biểu) — định nghĩa một câu, nơi giữ, khoá, 19
  quan hệ, tên RESO, ADR, thuật ngữ CONTEXT.md. Sổ chỉ được kiểm, không sinh mã: `node pipeline/so-thuc-the/kiem.mjs` đỏ khi
  sổ nhắc bảng, cột, khoá, giá trị lọc hay khoá ngoại không có trong DB dựng từ migration, hay thuật ngữ, RESO, ADR, trường phát
  biểu không có; chỉ nhận DB thử `oneinvest_suite_*` (hay CI). Quan hệ khoá ngoại tới dự án, phân khu (chung `asset_nodes`) chỉ
  kiểm tới bảng. Thuật ngữ mới «Tổ chức»: chưa có khoá, chủ đầu tư là phát biểu `builder_name`.
- Nạp lại không xoá (PL14, `_acceptance/nap-lai-khong-xoa`, migration 044): `sale_offers`/`listings` là VIEW sống
  (`retired_at IS NULL`) trên bảng bản ghi `sale_offer_records`/`listing_records` — chỗ đọc không đổi, chỉ đường ghi biết
  bảng bản ghi. Tin vắng lượt nghỉ (`het_trong_luot`/`doi_khoa`), listing ngoài phường nghỉ (`ngoai_phuong`); không câu
  DELETE/TRUNCATE nào nhắm hai bảng (bộ quét `pipeline/lib/scan-delete.mjs`). `reconcile_stale_offers` bản 044 chuyển đề
  xuất enrich, thẻ `enrich:`/`pair:`, `property_offers`, ứng viên ghép đã quyết sang tin kế (`superseded_by`); 6 khoá ngoại
  tới hai bảng là RESTRICT. Khoá S03/S05 «dính» (`pipeline/lib/offer-key.mjs`): nhóm repost thừa kế `offer_id` của tin
  chung nhiều post nhất, nhóm mới băm `'<S0x>|<post neo>'`; `originating_system_key` (RESO) cho S03/S05/S06 và listing.
- Gom tin S03 hai tầng (GT5, `_acceptance/khoa-gom-hai-tang`; **bật trên máy thu 26/12**, GT17): bước 4 transform-zalo có công tắc `ops_audit`
  `gom-tin:hai-tang` (`pipeline/lib/gom-tin.mjs` `congTacGom`, dòng mới nhất thắng, mặc định tắt → `repostKey` nguyên văn). Bật →
  `lib/gom-tin-hai-tang.mjs` `gomHaiTang`: tầng một gom bài thành bản chữ, tầng hai gom bản chữ cùng người thành tin theo mã toà/căn
  (`lib/gom-tin-ma.mjs`), phân khu từ danh bạ (`lib/gom-tin-phan-khu.mjs`) và lối B cho bản chữ cùng thiếu đúng các trường
  (Mạnh «GT5 chọn B», 20/11); lượt bật ghi bảng đổi `pipeline/logs/gom-tin-doi-<ISO>.tsv` (post_id, offer_id cũ, offer_id mới).
  Lệnh bật, tắt có kiểm điều kiện: `pipeline/cong-tac-gom-tin.mjs`. Áp 26/12: 18.404 → 22.925 tin S03 sống, 0 cặp tin chỉ khác giá, 175 tin có
  đổi giá (`docs/ops/nhat-ky-ap/2026-12-26-gt17-bat-doi-gia-cung-can.md`).
- Đổi giá cùng căn (GT6, `_acceptance/doi-gia-cung-can`; **bật trên máy thu 26/12**, GT17): sau `gomHaiTang`, công tắc `ops_audit` `gom-tin:doi-gia`
  (`congTacDoiGia`, chỉ có tác dụng khi hai tầng bật, mặc định tắt) gộp tin cùng người, cùng loại, cùng mã căn đầy đủ khi chỉ khác giá
  (`gomDoiGia`, `lib/gom-tin-ma.mjs` `lopMa`/`MA_DAY_DU`); mã dạng tên toà (lớp `toa-hoac-can`, S1.06) và toà + trục chỉ gộp khi
  mọi bài ghi cùng một tầng. Giá tin = giá bài mới nhất; diện tích = bài mới nhất có ghi (theo công tắc hai
  tầng); ba cột `original_list_price`, `previous_list_price`, `price_change_timestamp` và lịch sử giá theo bài (`history_transactional`
  khoá `originating_system_history_key` = post_id, `lib/lich-su-gia.mjs`), trigger 059 bỏ qua qua biến phiên `onehub.gia_tu_bai`
  (migration 176, chỉ máy thu, không sync cloud).
- Gộp trùng S03 vừa tay (`_acceptance/s03-gop-trung-dung`, 27/10): khoá gom repost (`repostKey`, transform-zalo bước 4)
  thiếu phường hoặc diện tích thì thêm người đăng (`sender_id` → SĐT → chữ bài chuẩn hoá) — DB local 349 → 586 tin S03,
  nhóm lớn nhất 177 → 115 bài, đối soát không cho nghỉ tin nào. «Luồng 7 ngày qua» đếm «S03 — bài nhận» bằng đúng tập
  `loadStgPosts` + `testMarker`, cột «S03 — tin rao mới». S05 cùng công thức khoá — chưa đổi.
- Vá hẹp bộ đọc tin S03 (`_acceptance/s03-va-doc-tin`, SV1, 02/11): DT có phẩy, PN viết tắt, phường trùng hướng phải gọi đích danh, số
  ngữ cảnh không thành giá, thuê từ 1 tỷ không đơn vị thời gian thành bán, giá che số lưu số sàn (Mạnh duyệt, sai số tới khoảng 5%, PL13 lo cận
  trên), giá không đơn vị có nhãn. Toà, trục đi qua phát biểu `parser`, trục vào khoá gom. Trên nhãn tác tử gắn (không phải nhãn vàng): PN 61→225/241,
  giá 128→208/237. Có hiệu lực ở lượt 00:00 sau khi gộp (Mạnh duyệt): S03 2.772→3.158 tin, nghỉ 130, mọc do bộ đọc 391; đo chỉ đọc khớp lượt thử trên DB thử.
- LLM đọc toàn bộ chữ S03 (LS1 `_acceptance/s03-llm-doc-toan-bo`, 03/11): lệnh `agent/scripts/doc-toan-bo-s03.ts`, lõi `agent/src/enrich/doc-toan-bo.ts`.
  Đọc bài mới nhất của mọi tin S03 có chữ, trọn chữ đã gạt SĐT, email, link, tên cấm; nhãn ở `silver_labels` prompt `dtb-s03-v1`, không gọi lại cùng chữ đã đọc được; nhãn JSON hỏng được đọc lại trong trần tiền của lượt. Tin
  `unknown` chỉ tự điền căn hộ khi câu trích có thật và chứa từ khoá (`agent/src/enrich/luat-trich-dan.ts`), actor `doc-toan-bo:<runId>`; loại khác và E1 trái model lên thẻ.
  Ý định, giá, diện tích chỉ đối chiếu: lên `evidence.doi_chieu` của thẻ `enrich:<offer_id>`, duyệt hay bỏ ghi `ops_audit` `enrich:doi-chieu`, không đổi tin. Cờ: `--tran-usd`
  (mặc định 3), `--tran-the` (500), `--thu` (không ghi), `--dem`, `--mau N` + tệp nhãn, `--nguong-dung` (0,85 trên ≥ 100 ca); lượt thật từ chối khi chưa có mẫu đạt cùng prompt.
  Đường lui: `--dem` in `run_id`, `revert_enrichment` nhận id các đề xuất `applied` của `run_id` đó. **Chưa chạy lượt thật:** chờ Mạnh ký, `pg_dump` trước; số đo chỉ có sau lượt đó.
  Nới luật (`_acceptance/s03-noi-luat-trich-dan`, 04/11): `LUAT_VERSION = trich-v2` nhận thêm dạng số phòng, `studio`, `stu` (mã `trich-dan:so-phong`), loại khi thân bài có từ loại khác; cổng mẫu gắn phiên bản luật và đòi nhánh mới tự đạt. `--xu-lai-trich` dùng lại nhãn đã đọc. Lượt ghi thật chờ chữ ký.
- S03 lên cổng (SL1 `_acceptance/s03-len-cong`, 03/11): tin không nói phường mang khu vực cấp thị trường qua `transform-zalo.mjs`, không ghép căn ở `resolve-properties.mjs` và tính vào đúng thị trường ở 500, 610; migration 069 cho riêng `property_type` nhận giá trị suy khi chỉ có một ứng viên (`tier: inferred`); thẻ tin S03 có nhãn «Chưa xác minh». Sổ nhóm nháp nằm ở `research-local/`, chưa được duyệt và chưa áp.
- VLM đọc ảnh tin S03 (KC3 `_acceptance/vlm-anh-tin-s03`, 02/11): chọn bài mà chữ còn thiếu giá, loại hình hoặc dấu hiệu tin rao, đọc mỗi ảnh khác nhau một lần bằng
  Qwen trên máy (`agent/scripts/vlm-anh-run.ts`, chọn bài và đếm ở `pipeline/vlm-anh-s03.mjs`), ghi đề xuất vào `silver_labels` nguồn ảnh, không ghi canonical và không lên cloud.
  Từ MH1 (21/11) backend `qwen` đã gỡ: `--model qwen` trả mã 2, đọc ảnh chạy `--model haiku`.
  Lô thật 100 bài: tốt 48, rỗng 51, lỗi 1, lấp đúng lý do thiếu 9, chỉ 1 dòng có giá; JSON hỏng 0, `lo-url` 0, ước 2,3 giờ hết tập đọc 2.406 bài (`docs/research/s03-vlm-anh-do.md`).
  Haiku và DeepSeek chỉ chấm phiếu mẫu Mạnh đã xem (`--gold`), chưa chạy thật nên chưa model nào có số độ đúng. Ảnh lộ nguồn gắn nhãn, không chặn.
- Cầm máu số liệu S03 (N1 `_acceptance/s03-cam-mau-so-lieu`, 30/10): `parsePost` đọc số trên chữ đã gạt URL và SĐT (`gatSo`),
  luật giá môi giới («2.650 tỷ» = 2,65 tỷ, «2400 tỷ thu về» = 2,4 tỷ, «2ty450», «5tr5», «7.000.000», «Giá: 4,000» tin bán),
  DT «64m» (15–500, chặn bề ngang); số đếm sau chữ tỷ («8 tỷ 4 tầng») không thành phần lẻ, đơn giá «45.000.000/m2» ra giá/m²; bài thuê từ 1 tỷ / bán trên 100 tỷ không thành tin (`lyDoGiaPhiLy`, đếm theo lý do);
  khoá gom thiếu phường/DT thêm mã toà/căn (`maToaCan`); `seller_name` = tên bài mới nhất; phường theo `market_codes` của
  nhóm, nhóm chưa khai đối chiếu mọi thị trường có phường, tên trùng hai nơi ra null. DB thử: 0 tin thuê ≥ 1 tỷ (từ 41),
  0 bán > 100 tỷ (từ 94), 0 giá từ URL (từ 4), `seller_name` 96,9% (từ 0), 0 tin TP.HCM sai phường (từ 38).
  Bước gạt SĐT bỏ qua đuôi nhóm nghìn của giá đồng: «3.000.000.000» (`_acceptance/s03-gia-ty-chan-dong`) và cả khi sau giá là
  khoảng trắng/xuống dòng + 1–2 chữ số, «3.000.000.000\n50m2» (`_acceptance/s03-gia-ty-sau-khoang-trang`; nhóm cuối «000», thân
  số tiền không dính chữ — SĐT 3-3-3 kèm đuôi vẫn bị gạt); 21.934 bài thật: 0 bài đổi.
  Ảnh của tin chỉ-ảnh S03 (mỗi ảnh một tin, chữ là URL) vào offer của tin chữ GẦN NHẤT cùng người, cùng nhóm, dưới 2 phút
  — ở bước dựng bảng `media` (`transform-media.mjs` + `lib/gop-anh.mjs`), `sale_offers` và bảng nạp không đổi
  (`_acceptance/gop-tin-chi-anh-o-transform`, PL28): DB thử 276 → 422/885 offer có ảnh (31,2% → 47,7%, ngưỡng ≥ 45%).
  Listing Airbnb transform cho nghỉ ngoài phường mang toạ độ của lần thu mới nhất (thiếu → NULL), giữ mốc + lý do nghỉ cũ
  (`_acceptance/airbnb-nghi-khong-hoi-sinh`) — reassign-areas chỉ đánh thức listing nghỉ khi toạ độ HIỆN HÀNH vào phường.
- Phát biểu + phân xử (PL15, `_acceptance/phat-bieu-va-phan-xu`, migration 045): bảng chỉ-thêm `field_assertions`
  (RESO extension `FieldAssertion`, chủ thể = khoá gốc từng post/list_id); hàm `resolve_offer_fields` dựng năm cột
  `property_type`/`bedrooms`/`bathrooms`/`street_raw`/`block_raw` theo ba lớp căn cứ (sự thật › quan sát có trích dẫn ›
  suy luận; thứ tự tạm trong lớp hitl › trường nguồn; parser › E1 › E2 › legacy — Mạnh đồng ý 26/10) kèm
  `field_provenance`; suy luận không vào cột. Hết fill-gap và `ENRICH_COLS`; người (`hitl:`) thắng mọi phương pháp.
  Cổng «chưa cắt chuyển» chặn phân xử tới khi `pipeline/phat-bieu-cat-chuyen.mjs` ghi giá trị có sẵn thành phát biểu
  `legacy` (runtime-map «Phát biểu + phân xử»). Chỉ local.
  Thước `pipeline/scripts/nap-lai-ba-luot.mjs` (ba lượt, ma trận 7×2, đối chứng 039 / không chuyển). sync-cloud chép view
  sống, bảng con chỉ dòng có cha sống; cột mới ở lại máy.
- Danh bạ Người theo nguồn (DB2b, `_acceptance/ho-nguoi-theo-nguon`, migration 055, ADR-0016 §8): bốn bảng chỉ-thêm
  (rào trigger chặn DELETE/TRUNCATE và sửa khoá) `parties` (khoá mờ `pty_<ULID>`, một nguồn mỗi người) · `registry_aliases`
  (tài khoản tại nguồn, SĐT băm, tên) · `registry_events` · `party_roles` (vai `nguoi_dang` trỏ chủ thể `S0x:<khoá nguồn>`,
  kèm lớp căn cứ + phương pháp). `pipeline/lib/danh-ba-nguoi.mjs` dựng từ mọi tin S03/S05/S06 kể cả tin nghỉ: S06 theo
  `seller_ref`, S03/S05 theo người gửi của bài; SĐT luôn là người riêng (Hỏi-4); rút vai chỉ khi có bằng chứng thay. Chạy
  cuối `refresh-bait-gap.mjs` (`buocDem`) trong giao dịch riêng, khoá advisory 55055; tay: `pipeline/dung-nguoi.mjs [--thu]`.
  Thước `pipeline/scripts/nap-lai-nguoi.mjs` (hai lượt, lượt 2 bằng 0, đối chứng bỏ tra bí danh). Chỉ local, không sync cloud.
- Danh bạ vật thể toà · trục · căn cao tầng (DB1, `_acceptance/danh-ba-toa-truc-can`, migration 082, ADR-0016 §2–§4): ba bảng
  chỉ-thêm `buildings` (khoá `bld_<ULID>`, UPI `urn:vnre:upi:1:VN:<tỉnh>:<khoá toà>` (PB37), cha vùng là khu hoặc phân khu) ·
  `stacks` (`stk_`) · `units` (`unt_`, SubId `<khoá trục>:<tầng>`); bí danh `ma_nguon` S08 mang phạm vi dự án S08; tên toà và
  cách viết trên tin (tin có khu theo sổ nhóm) là bí danh tên; chủ đầu tư `Building.BuilderName` (fact/hitl, từ điển local
  `state/danh-ba-vat-the/chu-dau-tu.json`) và phường (inferred/`registry_inherit`, chỉ khi nút vùng có đúng một phường) là
  phát biểu. Dựng: `pipeline/danh-ba-vat-the.mjs --db <DB thử>` (từ chối DB `oneinvest`), một giao dịch, tra bí danh trước
  khi đúc; căn chỉ khi có mã căn; toà chỉ thấy trên tin là ứng viên. Đo trên bản chép thật 07/11: Ocean Park 1 18 toà ·
  152 trục · 318 căn (95,8% mã tách được), Grand Park 51 · 259 · 1.417 (99,9%); dựng lại 0 khoá mới. Chỉ local, không sync
  cloud; chưa áp 082 lên máy thu.
- Mã xã hiện hành của nút dự án (DV1, `_acceptance/nut-du-an-tro-xa-moi`, không migration): `pipeline/data/xa-nut-du-an.json` ghi
  xã cũ (trước 01/07/2025) của từng nút dự án kèm nguồn có tên; `pipeline/danh-ba-vat-the.mjs --sua-xa [--tep] [--thu]` suy mã mới
  qua `area_aliases` của PX1 theo MÃ (không theo tên — bẫy cùng tên An Phú, Bình Thạnh), ghi `asset_nodes.area_ids`, rút phường kế
  thừa của toà không còn đúng (`sua-xa-nut`); cùng rào đích DB1b. Đo trên bản chép máy thu 10/11: 16 mã lạc → 0, 18/20 nút đổi;
  Grand Park về Long Bình; năm nút chưa chốt xã mang mã tỉnh kèm lý do (Hỏi-2). Áp lên máy thu là lời riêng của Mạnh (Hỏi-1).
- Danh bạ vật thể toàn quốc (DA1, `_acceptance/danh-ba-vat-the-toan-quoc`, migration 088): bảng `iso_regions` 34 tỉnh → mã ISO
  3166-2:VN cũ của tỉnh mang tên được giữ (Huế VN-26; bản chụp `pipeline/data/iso-3166-2-vn.json`); `buildings.iso_region` là khoá
  ngoại tới bảng, `upi` nhận mọi mã. Lệnh dựng suy ISO từ `area_ids` của khu, không đọc `meta.city` (ba khu Hưng Yên ghi `hanoi`);
  chưa áp 088 thì chỉ dựng lại khu đã có toà. Chủ đầu tư ghi `source_field` (tệp + băm). Chưa áp 088 lên máy thu.
- Thuộc tính căn S16 trên Danh bạ Ops (DA40, `_acceptance/thuoc-tinh-can-s16`, migration 113 + 118, PR #491): bảng nạp
  `stg_s16_can_chi_tiet` (DATA-CONTRACT v14, bộ nạp `pipeline/import-s16-chi-tiet.mjs`), `pipeline/scripts/thuoc-tinh-can-s16.mjs --ghi`
  ghi phát biểu `source_field` cấp `Unit` (diện tích, PN, WC, hướng, loại hình, giá chủ đầu tư) cho căn danh bạ khớp mã căn S16; view
  `v_unit_thuoc_tinh`, `v_s16_gia_cdt` (118 loại mã mơ hồ toà); trang `/ops/registry/<id>` hiện ô phủ «Căn có thuộc tính». **Đã áp
  lên máy thu 19/11 15:30–15:52Z**: nạp 95.798, 441.193 phát biểu, 84.822 căn có thuộc tính / 111.331 căn có bí danh S16, khớp số đối
  chiếu (nhật ký ở `docs/ops/nhat-ky-ap/2026-11-19-da40-thuoc-tinh-can-s16.md`). Không job đêm nào nạp lại hay ghi lại: lần thu S16 sau phải chạy tay. Chỉ local, không lên cloud (quyền: mục 84).
- Quy ước thuộc tính căn của nguồn kho (DA77, `_acceptance/chuan-hoa-thuoc-tinh-can`, migration 181 giữ số bù khỏi bản chiếu lên cloud): `docs/architecture/quy-uoc-thuoc-tinh-can.md`
  cho nghĩa cột S16, S10, S08, S17 theo nhà cao hay thấp tầng, khoá mã căn, ngưỡng (≥ 30 căn so được, ≥ 90% khớp S16, lệch ≤ 0,5 m²) và bốn điều kiện
  mở lại thu S17. Lệnh `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs` đối chiếu, bù ô S16 trống bằng phát biểu `observed`, rút khi hết đúng; S16
  luôn thắng. Đếm trên DB máy thu 22/12: bù được 723 ô, đều từ S08; S10 bù 0 ô vì 120 mã dự án chưa nối (DA79). Chưa áp lên máy thu.
- Ngừng rao khi không thấy lại (V6, `_acceptance/tin-ngung-rao-khong-thay-lai`, migration 085, Q4 Mạnh 08/11): tin sống của S03,
  S05, S06 không thấy lại quá N = 21 ngày (`ngung_rao_sau_ngay`) trong khi nguồn vẫn thu thì nhận phát biểu `offer_status =
  withdrawn` lớp suy luận (`inferred`/`e1_rule`, `rule_id khong-thay-lai:<offer_id>`); đo tới mốc thu, không tới giờ chạy —
  S06 từ lần quét cuối (`stg_chotot_ads.captured_at`, vì `last_seen` của S06 là ngày đăng) tới lần quét mới nhất của cùng
  vùng × loại tin, S03 tới bài mới nhất của các nhóm mà tin đã đăng, S05 tới tin mới nhất của nguồn. Thấy lại → rút
  `thay-lai`, về Đang chào, lịch sử ghi «Gỡ tin» rồi «Chào lại». Không xoá, không nghỉ, giữ người bán. 085 thay
  `bang_chung_chao` của 059 để phát biểu luật không bị dội. `pipeline/trang-thai-chao.mjs` chạy luật giữa ghi bằng chứng và
  phân xử, in «ngừng rao S03 · S05 · S06»; chưa áp 085 thì in «chưa áp 085»; `--thu` ROLLBACK. Chưa áp 085 lên máy thu;
  trạng thái chào chưa lên cloud nên Invest chưa ẩn tin ngừng rao (Hỏi-1: hàng riêng đưa `offer_status` vào `CLOUD_ALLOW`).
- Đóng băng Stage B và thẻ Ghép căn (V7, `_acceptance/dong-bang-stage-b-resolve`, Q1 Mạnh 08/11 — gắn căn = nhận diện duy
  nhất, FRAMING §3.4): `pipeline/resolve-properties.mjs` không còn dựng cặp «cùng phường, DT ±15%, giá/m² ±20%» (đo «giống
  nhau», không phải «là cùng một»), không xoá cặp cũ — `property_candidates` giữ làm lịch sử; Stage A (gom cụm S06) như cũ.
  `agent/scripts/judge-run.ts` in một dòng đóng băng rồi thoát, không mở DB, không gọi model. Thẻ `entity_match` ĐANG CHỜ
  không hiện ở `/ops/review` và không vào số chờ nào (đầu trang, viewer, «Hàng duyệt» ở dòng chảy, bản tin cloud, báo cáo
  ngày, HD11), Căn giá tốt thôi báo «đang chờ ghép»; một vị từ `THE_DONG_BANG_SQL` (`app/src/lib/ops/review-dong-bang.ts`,
  chép nguyên văn ở các bên đọc `.mjs`), `scripts/ops-local-dong-bang.test.mjs` quét mọi câu đọc `review_queue`. Thẻ đã quyết
  vẫn xem lại được. Không ghi dữ liệu, không migration, route decide không đổi. Thay thế: danh bạ vật thể (DB1) + chuỗi gắn
  căn GC0–GC3 (bảng nối tin → nút danh bạ).
- SĐT S06 lên tin (`_acceptance/sdt-s06-ghep-tai-khoan`, migration 068): `pipeline/gan-sdt-s06.mjs` gọi cuối `runTransformChotot`, ghi
  `seller_phone` và băm từ `stg_chotot_ads.seller`: tin có số riêng thì lấy số riêng, không có thì lấy số của tài khoản khi tài khoản có đúng
  một số; tin ẩn số không nhận số ghép, số ghép bị rút khi tin chuyển ẩn số hoặc tài khoản có thêm số. Xuất xứ ở `field_provenance.seller_phone`,
  068 giữ khoá này qua phân xử bằng cách vá định nghĩa hàm đang chạy. Chưa áp 068 thì bộ gán bỏ qua và in `CHUA-AP-068`. Tin có số mà mất khoá xuất xứ (hàm phân xử từng bị migration sau ghi đè) được dựng lại bằng cách so với stg, nên tin ẩn số không còn giữ số ghép; không khớp stg thì giữ nguyên và đếm là không rõ gốc (`_acceptance/sdt-s06-khoi-phuc-xuat-xu`). Đo: `node pipeline/gan-sdt-s06.mjs --thu` (ROLLBACK).
- Số ghép S06 và nhãn (`_acceptance/so-ghep-s06-nhan-danh-ba`, migration 070): danh bạ Người và `sellers` chỉ nhận số S06 có dấu `s06-so-tren-tin`. Cột tính
  `seller_phone_inferred` của view `sale_offers` đúng với tin S06 có số mà không mang dấu đó; cột lên cloud (`CLOUD_ALLOW`), `field_provenance` ở lại máy. Hai route
  `/api/v1/listings*` trả `phoneInferred`, `inferred`, thiếu cột hay cột NULL đều coi là chưa xác minh; thẻ tin hiện Badge «Chưa xác minh». Chưa áp 070 thì bộ gán in
  `CHUA-AP-070`, số trực tiếp vẫn ghi, số ghép mới thì không. Năm mốc triển khai ở `docs/ops/cloud-schema-catchup-2026-11-03-so-ghep.sql`: gộp → kéo về → áp cột cloud →
  áp 070 → áp 068; **070 trước 068** để số ghép không lên trang khi chưa có nhãn. Đo trên DB thử: `pipeline/do-so-ghep-s06.mjs`; theo dõi: kiểm `so-chua-xac-minh` ở 450.
- Liên lạc của Người S03 (`_acceptance/enrich-nguoi-s03`, migration 079, ADR-0016 §8 sửa đổi 06/11): bảng chỉ-thêm `party_contacts`
  ghi số mỗi người đăng dùng — số trên tin của chính họ (`so_tren_tin`) hay chỉ trong bài khác như bài trả lời (`so_trong_bai`); số thấy
  ở bài của ≥ 2 người gửi bị loại. `pipeline/lib/lien-lac-nguoi.mjs` dựng sau `dungNguoi` trong `buocDem`; `pipeline/gan-sdt-qua-nguoi.mjs`
  gán số cho tin S03 không số theo luật A (đúng một số trên tin, không có thì đúng một số trong bài), dấu `s03-qua-nguoi-dang` kèm
  `party_key`; gọi cả trong `runTransformZalo` sau `writeOffers` (giữ số đêm trước, không nhấp nháy) và sau bước dựng Người. View 079 mở
  `seller_phone_inferred` cho dấu này, app, API, sync không đổi. Số suy không vào danh bạ, HD13, SD5. Chưa áp 079 thì hai bước in
  `CHUA-AP-079`, không ghi. Đo trên DB thử: `pipeline/do-lien-lac-nguoi.mjs` (06/11: 742 tin, thuê 586, bán 156; `--mau 30` phiếu đọc mù).
- Danh bạ hiện số gốc (SD4, `_acceptance/people-hien-so-goc`, Hỏi-B 30/10, §3 mục 24): ở máy thu, `/ops/people` và trang một người
  hiện số tách nhóm và liên kết `tel:` cho vai Vận hành và `admin`; ô tìm khớp đủ số ở sáu dạng gõ (`chuanHoaSdtTim`); người có số lên
  trước cho hai vai này, vai Người xem giữ thứ tự số tin để thứ tự không lộ ai có số. `/ops/deals`: khối liên hệ hạ từ `isAdmin` xuống
  `xemNoiDungTin`, ảnh và chữ bài giữ `admin` (route `?path=`); `dealTheoVai` lọc trường trước khi vào thẻ, nên vai Người xem không có
  trường liên hệ trong cây phần tử. Bảng danh bạ vẽ đủ hàng máy chủ gửi (trước đó DataGrid dừng ở 10 hàng). Lúc đó số gốc chưa lên cloud; mục 25 của §3 mở sau.
- Căn giá tốt biết căn (CG1, `_acceptance/can-gia-tot-biet-can`, 03/11): `/ops/deals` là bảng có tab và bộ lọc, sheet một căn, trang `/ops/deals/<offerId>`; thay lưới thẻ
  và bản mẫu. `getDeals`, `getDeal` trả căn kèm cờ `mayThu`; `dealHang` tính sẵn tên căn, phần còn thiếu, lý do rời phía máy chủ, giao diện dùng chung `DealBody`. Ảnh, chữ bài
  hạ từ `admin` xuống vai Vận hành (thay lời «ảnh và chữ bài giữ `admin`» của SD4), vẫn chỉ ở máy thu; `dealTheoVai` bỏ trường trước khi vào trang, vai Người xem không nhận
  ảnh, chữ bài, tên, nhóm, số, toà, tầng, số căn, số nhà. Ngưỡng 5, 35, 50 và 45 ngày ở `lib/deals-chi-tiet.ts`, dùng chung cho SQL và chữ trên trang. Không migration, không thu thêm.
- Sửa ba lỗi của Căn giá tốt (`_acceptance/can-gia-tot-sua-ba-loi`, Mạnh ký 04/11): chữ giữ chỗ `unknown` không còn hiện như tên ở `/ops/deals` và ở trang Bán, Cho thuê công khai (`lib/ten-tin.ts`, thẻ hiện «Chưa có tên», `unknown` không tính khi đếm tài khoản nhiều tên); căn đắt hơn thước ghi đúng lý do «Đắt hơn thước phường <số>%, không phải căn giá tốt»; crumb «Căn giá tốt» chỉ mang `?can=` khi căn còn trong kết quả `getDeals()`, nên không quay lại chính trang. Không migration, không đổi bố cục.
- Bảng hạng giá (CG9, `_acceptance/bang-hang-gia-m2`, 14/11): migration 104 `offer_price_rank` — một dòng mỗi tin đang rao, bán và thuê, P1 và P2; `pipeline/xep-hang-gia.mjs` chạy `sql/420_price_rank.sql` sau bước định vị ở ba job đêm (mỗi căn một phiếu; phường × loại × bán/thuê, ± số phòng ngủ khi đủ 10; thuê thiếu m² so giá tháng cùng PN; ≥10 phiếu nhãn «Rẻ trong phường», 5–9 chỉ số, <5 không chấm; rẻ quá 35% mang «Cần xác minh», vẫn hiện). `/ops/deals` (cả S06), `/api/v1/deals`, `/v1/deals` (tham số `kind`, khối `rank`) đọc bảng; bảng chưa có hay rỗng thì lùi về thước CG8. Sync cloud chép bảng, cloud chưa áp DDL (`docs/ops/cloud-schema-catchup-2026-11-14-offer-price-rank.sql`) thì bỏ qua một dòng. Áp 104 lên máy thu và cloud là lời riêng của Mạnh.
- Khu vực S03 không trái tỉnh dự án (DV5, `_acceptance/phuong-khong-trai-du-an`, 30/11, chờ Cổng Bằng chứng): migration 143
  thêm `resolve_offer_area_trai_tinh`, chèn trước lời gọi 099/102 trong `resolve_offer_fields` — tin S03 một dự án mà tỉnh của khu
  vực ngoài tỉnh dự án nhận phường kế thừa (đúng một), hay tỉnh dự án (dự án trọn một tỉnh), hay trống; nhãn `nguon
  du-an-trai-tinh`, `ly_do trai-tinh-du-an`, `goc` giữ G. Kiểm `s03-phuong-trai-du-an` ở 450. Chạy thử trên bản chép máy thu:
  28 → 0 (20 đổi phường, 8 về tỉnh). Áp máy thu sau gộp theo `ap-may-thu/` (chưa áp).
- DATA-CONTRACT v1–2: importer nhận cả hai; ảnh Zalo N1 (`meta.mediaFiles`) →
  `stg_zalo_posts.media_files` (migration 035, PII tầng A — chỉ local, test
  `pipeline/sync-pii.test.mjs` gác FILL).
- Khử trùng ảnh (GT1 `khu-trung-anh-tin`, 05/11): `media-rows.mjs` khử theo `sha256` của tệp trong một tin, giữ lần đầu theo `post_ids`, rồi bên đọc mới áp trần 12; ảnh chưa có tệp khử theo URL; S06 không đổi. Màn gắn nhãn cùng luật ở `labels-anh.ts`. Lượt đêm đầu sau gộp xoá khoảng 8.500 dòng trùng.
- Ảnh tin canonical (NH1, migration 053): bảng `media` theo resource Media của RESO DD 2.1, một dòng mỗi ảnh khác nhau của
  một tin (`resource_record_key` = offer_id). `pipeline/transform-media.mjs` dựng lại theo nguồn ngay sau transform
  (`chotot-daily` S06, `zalo-import-daily` S03 S05), từ `stg_zalo_posts.media_files` + `media` và
  `stg_chotot_ads.images`; `/ops/review` và hồ sơ tin `/ops/data-flow` đọc bảng này (tin S06 có ảnh). Chỉ máy thu:
  không vào FILL, leak gate đếm `media` — `_acceptance/media-canonical-reso`.
- Đường của tin S06 (DS1): `docDuong` đọc `payload.street_name` thành phát biểu `street_raw` (`source_field`), bỏ địa danh
  hành chính và chuỗi mã hoá; nguồn bỏ trống thì `retractRule` rút phát biểu. Căn nhận đường ở Stage A của
  `resolve-properties` (`lib/duong-can.mjs`: ô trống, tin thấy gần nhất, ghi `enrichment_log`); `--hoan-tac-duong` trả về
  trống. Đo trên bản chép 03/11: tin 98,0%, căn 98,1%. Dự án của tin và căn ở hàng DS2 —
  `_acceptance/s06-duong-du-an-len-tin`.
- Thẻ duyệt đủ căn cứ (PL3): sheet `/ops/review` hiện bảng so mười trường Tin A/Tin B kèm lớp căn cứ + phương pháp đọc từ
  `sale_offers.field_provenance` (`lib/ops/review-can-cu.ts`), toàn văn đọc lại ở máy thu theo `post_ids` (S03, S05) và
  `stg_chotot_ads.payload.body` (S06) (`lib/ops/review-context.ts`), không độ tự tin/điểm Stage B, suy luận AI tách khỏi
  căn cứ; vai Vận hành nhận ảnh đã tải, URL gốc chỉ quản trị. Quyết định bắt buộc lý do (1–1.000 ký tự) ghi
  `review_queue.decision_note` + `ops_audit.detail.ly_do` cùng transaction; lượt bổ sung tin không gắn
  `ai_suggestion` — `_acceptance/the-duyet-du-can-cu`.
- Nhịp duyệt + chữ khớp quyết định (OD1, 08/11): mỗi lượt `review.decide` ghi `opened_at`, `decided_at`, `seconds` (giây ở
  thẻ, đồng hồ đơn điệu ở trình duyệt gửi `elapsed_ms`), `since_prev_seconds` (giữa hai lượt của cùng người) và `category`
  (hạng mục duyệt, `lib/ops/review-hang-muc.ts`) vào `ops_audit.detail`; Frame «Nhịp duyệt 7 ngày» trên `/ops/review` (trung vị,
  lượt quá 30 phút đếm riêng) là số trước của OD2. Thẻ Người có nhãn «Người», nhãn trạng thái là nhãn đáp án, tiêu đề Ghép căn
  không còn điểm Stage B, cột So so trên số hiện, ảnh hỏng gom một dòng; `?card=<id>` mở thẳng thẻ; Căn giá tốt báo «Đang chờ
  ghép» kèm liên kết (chỉ máy thu) — `_acceptance/ops-duyet-nhip-va-chu`.
- Hộp hạng mục + chế độ duyệt (OD2, 08/11): `/ops/review` có PageHeader ba số (Chờ duyệt · Quá 3 ngày · Đã quyết hôm nay giờ
  VN), hộp hạng mục bên trái danh sách (cột trái `@reui/solution-agents-9`, `?category=`) thay ô lọc theo `item_type`; «Duyệt
  liền» mở chế độ duyệt: cũ nhất trước, quyết xong thẻ kế hiện trong cùng sheet, phím J/K/1–4/R/? (bảng phím
  `@reui/c-dialog-9`), lệnh giữ 5 giây ở trình duyệt có «Hoàn tác» (xả bằng `keepalive` khi rời trang hay gỡ); lý do trống
  thì gửi nhãn đáp án (Q4), «Bỏ» ở Bổ sung tin còn bắt gõ; «Quyết định gần đây» 20 lượt 7 ngày của chính người duyệt. Route
  decide không đổi — `_acceptance/ops-duyet-hop-hang-muc`.
- S08 (danh mục căn, PL10): `stg_s08_inventory` (migration 040) — một dòng = một căn ở một snapshot
  (khoá `source_id` + `snapshot_id`, `state` notSold/sold), chỉ local (test `sync-pii` + leak gate gác);
  ánh xạ RESO ở `mappings.yaml` `sources.S08`. Chờ importer DATA-CONTRACT v4 của ZCode; chưa có transform.
- Cloud sync (15', `pipeline/sync-cloud.mjs`): nguyên tử từ cloud-sync-atomic (23/10) — nạp
  `sync_stage.rows` (migration 038, schema riêng, anon không đọc được) qua Management API rồi MỘT giao
  dịch DELETE+UPSERT+INSERT; không TRUNCATE (giữ `saved_markets`); đọc local `row_to_json` một snapshot
  (ngày/micro-giây/số jsonb nguyên vẹn); chặn tụt 50% (`sellers` được co khi audit
  `bait-gap:sellers-orphan` ≤24h khớp số dòng — PL2); bảng người bán theo `CLOUD_ALLOW`, `seller_ref`
  → `S0x:<số>`, soát tên nguồn trước khi gửi. Thước `pipeline/scripts/check-cloud-sync.mjs <ca>`,
  máy đo prod chỉ đọc `cloud-sync-watch.mjs`; triển khai: `docs/ops/cloud-sync-atomic.md`.
  Tệp chạy `scripts/cloud-sync.sh` thoát ≠ 0 khi `sync-cloud` hay `push-ops-facts` hỏng (dòng `JOB FAIL [cloud-sync]`,
  hai bước vẫn chạy cả hai); `push-ops-facts` theo `DATABASE_URL` — AU13 `cloud-sync-bao-loi-that` (24/10).
- Nhãn nguồn ở Ops (ON7 `ops-nhan-ma-nguon`, 24/10): ngoài `/ops/sources`, chữ hiển thị chỉ «S0x · vai trò»
  (`sourceLabel` trong `app/src/lib/source-labels.ts`, vai trò từ `source_registry` / `facts.sourceRuns`); nhãn, id và
  dòng log cuối của job (local lẫn payload facts) không còn tên thật — bộ che `mask-source-names` đóng chặt khi không đọc
  được tên. Thước: mục 12 `check-portal-compliance` (quét chữ hiển thị + ma trận viết trước) và HTML/payload thật.
- Một bộ soát tầng A cho mọi đường lên cloud (NT2 `soat-tang-a-moi-duong-len-cloud`, 24/10): `pipeline/lib/tier-a-guard.mjs`
  dùng chung cho `sync-cloud` và `push-ops-facts`; bản tin còn tên thật thì không gửi (`FACTS CHẶN [tầng A] <đường> <S0x>`,
  soi khô `--kho`), tên tài khoản thu gửi `null`; leak gate đỏ khi bảng người bán ở cloud có cột ngoài `CLOUD_ALLOW` hoặc
  bảng tầng A có dòng (soi prod `sync-cloud.mjs --kiem-cot`). Vận hành: `docs/ops/runtime-map.md`.
- Chữ về nguồn trên Invest (CN1 `chu-nguon-tren-cong`, 04/11): các trang công khai gọi S01 là «nền tảng thuê ngắn hạn», S02 là «nguồn tham chiếu trả phí»; giá bán, thuê là trung vị giá rao của tin thật. Thước: `scripts/quet-ten-nguon-html.mjs` (HTML thật), `scripts/check-invest-tier-a.mjs` (mã, chạy ở CI).
- Trang tin (`trang-chi-tiet-tin`, 05/11): thẻ tin bán, tin thuê dài hạn mở được `/listing/<offer_id>`; đọc qua `getPublicOffer`, `getOfferComps` dùng chung `VISIBLE`; `noindex`; tin không hiện 404 chung câu. Chưa có ảnh, bản đồ, so giá phường.
- Tin rao trên Invest (TR1 `tin-rao-tren-invest`, 02/11): `sale_offers.seller_name`, `seller_phone`, `stories`,
  `frontage_length` trong `CLOUD_ALLOW`; tên hay số chứa tên nguồn thật về `NULL` ngay trong câu đọc của sync (`maskedSourceExpr`,
  cảnh báo chỉ đếm), bộ soát tầng A vẫn là lưới cuối. Cloud chưa có bốn cột thì sync gửi cột có và cảnh báo; thêm cột bằng
  `docs/ops/cloud-schema-catchup-2026-11-02-tin-rao.sql`. Đọc công khai qua `app/src/lib/offers-public.ts` và hai route
  `/api/v1/listings*` (khoá `publicOffers`, công cụ MCP `oneinvest_get_listings`); tên lên thẻ, số chỉ trả khi bấm «Xem số»;
  S02, S08 không hiển thị. Trang `/vn/<tt>/listings/sale`, `/rent` dùng chung khung thẻ `ListingCardFrame`.
- Số tổng hợp Ops lên cloud (ON22 `ops-facts-so-tong-hop`, 24/10, ADR-0014): `push-ops-facts` đẩy thêm năm khối có
  `measured_at` — độ tươi, job launchd, lockdown từng lớp, bản ghi 24h, số thẻ chờ (`scripts/lib/ops-local.mjs`, khớp hàm
  app bằng phép đo đối chiếu); khối đo không được ghi `error`; cloud đọc qua `readOpsFacts()` (none/fresh/stale, 45′).
- Sổ nguồn S07, S08 (HT11 `so-nguon-s11-s08-dung-trang-thai`; migration 179 **chưa gộp, chưa áp DB thật**): S08 khai
  `stg_tables` hai bảng nạp nên thước nguồn kho NK2 đo được; S07 `paused` theo lời Mạnh 04/12 và 11/12, dữ liệu đã thu giữ
  nguyên. Bật lại S07 chỉ khi Mạnh có lời riêng; cách áp, cách lùi ở `ap-may-thu.md` của hồ sơ.
- Ô KPI Ops trên cloud (ON3 `o-kpi-chi-do-local`, 24/10): `/ops`, `/ops/collections`, `/ops/review` trên cloud đọc số
  máy local đẩy (`getCloudOpsView`), kèm «Số đo lúc … (GMT+7) từ máy local»; số cũ quá 45′ có Alert vàng và không badge
  xanh; chưa có bản tin thì «—» + một Alert «Chỉ đo ở máy local». Lockdown trên cloud chờ ON23.
- Khoá an toàn trên máy chủ (ON23 `lockdown-cloud-theo-facts`, 25/10): ô và lưới «Khoá an toàn & hạ tầng thu» đọc khối
  `lockdown` máy thu đẩy lên; chưa có số (hay khối lỗi) thì 8/8 lớp «Chỉ kiểm ở máy thu», không lớp nào xanh; Kev gate và
  collector API ở Máy móc lấy trạng thái từ cùng khối nên luôn khớp Khoá an toàn (OPS-3).
- Nhóm S03 trên máy chủ (ON4 `nhom-s03-tren-cloud`, 25/10): bản tin mang khối `s03` (N nhóm bật + số đếm từng nhóm, chỉ tên
  nhóm); bảng nhóm S03 dựng trên máy chủ, cũ thì «Hoạt động» viền xám, chưa có khối thì ở lại Alert gom. «Vào bảng thô» theo
  nhóm nay đúng ở bản tin (trước luôn 0); N đếm theo nhóm hiệu dụng mọi tài khoản (máy thu 7, không còn 4) — OPS-9.
- Độ phủ API trên máy chủ (AU12 `coverage-cloud-got-tang-a`, 25/10): `GET /api/v1/ops/coverage` trên máy chủ đọc khối
  `freshness` máy thu đẩy lên, trả cờ `state` tươi / cũ / không số; không số thì `rows: null` + «Chỉ đo ở máy thu» (trước
  trả `[]` như thể không nguồn nào); phản hồi chỉ trường độ tươi, không tên nguồn thật.
- Chấm bộ đọc theo chữ tin ghép (`eval-classify-theo-chu-ref`, 06/11; không migration): `pipeline/lib/eval-classify.mjs` đọc chữ theo `ghep.chu_ref` (vắng thì `ref_id`); bài ảnh không có tin chữ không vào tập chấm, đếm `khong_chu`; dòng trùng cụm đếm `trung_co_nhan`, mỗi cụm chấm tối đa một lần; `--dry` in hai số này, `dq_check_results` giữ khuôn cũ, `n` chỉ gồm dòng được chấm. Dòng chỉ ảnh mà `ghep` NULL (chưa chạy `label-ghep`) vẫn bị chấm trên URL, xem Known limits của hồ sơ.
- Ghép ảnh trên thẻ gắn nhãn (`ghep-anh-tren-the-gan-nhan`, 05/11; migration 076 đã áp DB máy thu kèm sao lưu, chỉ máy thu): `pipeline/label-ghep.mjs` gọi đúng `ganBaiAnh` (PL28), ghi `eval_label_items.ghep`; `/ops/labels` hiện tin chữ cùng cả cụm ảnh, nhãn «Ghép suy ra · N ảnh», cờ khi có nhiều tin chữ trong 2 phút, trường hợp «Ghép sai»; vẫn gắn mù. Lát `s03-theo-nhom`: 191 dòng có ghép, 144 có nhãn ghép, 11 dòng trùng cụm không vào hàng, 356 thẻ. Đọc tay 30 cụm: 16 đúng, 2 sai rõ, 2 không phán, 10 không tệp. **Trước lần chấm đầu phải sửa `eval-classify`** (còn đọc chữ theo `ref_id`). Phím mũi tên trong hộp xem lớn không có, xem Known limits của hồ sơ.
- Ảnh trên thẻ gắn nhãn (`anh-tren-the-gan-nhan`, 05/11; migration 075 **chưa áp DB thật**, chỉ máy thu, phải áp trước khi gộp): `/ops/labels` hiện ảnh bài trong thẻ, tệp đã lưu trước, không có tệp thì máy chủ lấy hộ qua `/api/zalo-media?nhan=&anh=` nên URL gốc không xuống trình duyệt; chữ hiện bỏ mọi link, chữ lưu và băm chữ không đổi; căn cứ thứ tư «Ảnh». 36/84 bài chỉ có URL đã mất ảnh ở nguồn, giữ trong mẫu với «Ảnh không tải được». Tối đa 3/367 bài mất số điện thoại khỏi thẻ (link S03, danh thiếp JSON): việc riêng.
- Đọc số m² bị sót của S03 (GC1 `doc-so-m2-bi-sot`, 05/11): `parsePost` đọc «Diện tích: 45.7» không đơn vị và số, m2 chữ kiểu Unicode; số đọc được trên chữ gốc không đổi, chỉ khâu diện tích qua NFKC. Đo trên bản sao: 15 tin có thêm số, 0 tin có số bị đổi, 0 nhóm gom đổi. S05 dùng chung bộ đọc, 0 bài đổi. Giá viết chữ kiểu Unicode: hàng `GC1G`.
- Nối dự án S08 của lát vào khu đô thị (DN1 `noi-du-an-s08-khu-do-thi`, 05/11; migration 074 **chưa áp DB thật**): bảng local `s08_project_links`, không sync cloud, ghi bằng `pipeline/noi-du-an-s08.mjs` từ tệp ở máy thu; Ocean Park 1 có 3 dự án, Grand Park 5. Bỏ bí danh `s7`, `s10` trùng mã toà và bí danh sai địa danh, mã vùng OCP1 là Gia Lâm, OCP2, OCP3 cấp tỉnh Hưng Yên. Còn 16 cặp mã vùng chết ở nút khác.
- Gắn nhãn theo nhóm S03 (GC0 `gan-nhan-theo-nhom-s03`, 04/11; migration 072 **chưa áp DB thật**, chỉ máy thu): `/ops/labels` mặc định lát `s03-theo-nhom`, biểu mẫu
  17 trường bản D, mỗi ô một căn cứ, bài dùng ngữ cảnh bắt buộc lý do; lượt hai so với máy đọc rồi ghi trường hợp; bảng trường hợp theo nhóm chỉ có số; `pipeline/label-cases.mjs`
  xuất lý do cho `GCQ1`, không mang người gắn. Lát đời trước giữ biểu mẫu chín trường của PL7. Đọc giá trị máy chỉ ở `app/src/lib/labels-luot-hai.ts`.
- Nhóm S03 đăng ký hai lần là một tầng khi lấy mẫu (`nhom-dang-ky-hai-lan-s03`, 05/11): `pipeline/label-sample.mjs` gộp lúc đọc theo khoá thật, báo «gộp đơn vị trùng»; sổ, bài,
  số trên cổng không đổi.
- Xử gốc nhóm S03 đăng ký hai lần (`nhom-hai-lan-s03-xu-goc`, 05/11): `transform-zalo` gom bài theo khoá thật, một chỗ, đo trên bản sao thật 0 tin rời, 0 tin thêm, 0 tin đổi; lệnh
  `pipeline/don-nhom-hai-lan.mjs` (Hỏi-1 lối A) chuyển dòng phụ sang «Đã gỡ», giữ dòng và mã, hoàn lại được. **Chưa chạy `--ghi` trên DB thật**: ba dòng thừa còn đó, chờ lời Mạnh, sớm nhất 06/11.
- Supabase khoá anon + RLS (migration 037, PR #20, merge ce4ad81): thu quyền anon/authenticated, bật RLS
  (không FORCE) trên bảng public — app/data-api/sync chạy bằng role chủ/BYPASSRLS nên không đổi. **Đã merge,
  CHƯA áp cloud** — Mạnh áp theo `docs/ops/supabase-lock-anon-rls.md`.

- **Đo hằng ngày (DO1, 07/11)**: `pipeline/mau-soat-cuon-chieu.mjs` rút 20 bài S03/ngày vào lát `s03-cuon-chieu`, gọi đọc gộp
  Haiku cho bài thiếu (trần 0,05 USD/ngày) rồi chụp nháp mọi cách đọc vào `eval_label_items.draft` (083); `/ops/labels` lát
  đó điền sẵn nháp. `pipeline/do-hang-ngay.mjs --write` ghi `data_level_unit`/`data_level_change` (083, chỉ máy thu) và bốn
  nhóm số `do1-*` vào `dq_check_results` (lên cloud sẵn) — giữ nháp, bỏ sót, tín hiệu, chuyển bậc, lát thị trường/phường/dự
  án/toà; `pipeline/so-sanh-cach-doc.mjs` so cặp trước/sau. Xem ở `/ops/quality` khối «Đo hằng ngày». Nguyên tắc đo: FRAMING §5.
  Áp 083 lên DB máy thu và thêm hai lệnh vào `scripts/cloud-sync.sh` sau `bac-du-lieu`: giám sát làm sau gộp (Hỏi-3).
- **Đo làm giàu (DO3, 08/11)**: `pipeline/do-lam-giau.mjs --write` (bước `cloud-sync.sh` sau `do-hang-ngay`) đếm theo từng đường
  làm giàu (số qua người đăng, quy ước nhóm; diện tích suy ra, danh mục CĐT hiện «Chưa chạy» tới khi ghi lên tin) số thêm, đổi,
  máy rút, người sửa/rút mỗi ngày (`do3-thay-doi`, ảnh chụp 086 chỉ máy thu) và kiểm ngược bỏ-một-ra mỗi tuần, không gọi model
  (`do3-kiem-nguoc`, tỉ lệ đúng + cận dưới Wilson). Người sửa = nhãn người khác giá trị + phát biểu `hitl` ghi đè khác giá trị
  (`nguoi_sua_de`); hai đường đang chạy đều không có lối người rút (Mạnh chốt 09/11). Xem ở `/ops/quality` khối «Làm giàu». Áp 086
  lên DB máy thu: lời riêng của Mạnh.
- **Đo Một Căn Nhà (DO2, do-mot-can-nha, 21/12)**: `pipeline/do-mot-can-nha.mjs`, chạy trong `do-hang-ngay.mjs` (SAVEPOINT, lỗi chỉ
  `JOB WARN [do2]`), ghi bốn nhóm `do2-*`: gắn đúng theo mức căn/trục/toà từ mẫu soát tin–căn (lát `do2-tin-can`, 8 thẻ/ngày, người
  soát ở `/ops/labels`), tách nhầm (cặp nghi tách lệch ≤ 1 m² và ≤ 3 % giá — Hỏi-1 Cổng Phạm vi 21/12) và gộp nhầm (thẻ cặp
  `gom:do2-` ở `/ops/review`, ≤ 2 + 2/ngày, chép số GT4), độ trễ ngừng rao mỗi nguồn; lát thị trường/phường/dự án/toà (+ trục) kèm ô
  «Chưa gắn». Xem ở `/ops/quality` khối «Một Căn Nhà». Không migration. Số «gắn đúng» chỉ có sau khi người soát mẫu mỗi tuần.
- **Thang bậc 08/11 chạy hằng ngày (thang-bac-moi-b0-b5, 09/11)**: 087 viết lại bậc theo FRAMING §3.4 — B0 Có lời khai · B1
  Tin · B2 Định vị · B3 Gắn căn · B4 Làm giàu · B5 Sống. Một tập đơn vị `data_level_units()` cho `610_data_level.sql` và DO1: mọi
  tin S03/S05/S06 chưa gắn căn (kể cả tin trong cụm — gom cụm không cho bậc) + căn danh bạ có tin gắn; hai vị từ chờ bảng nối
  (`offer_located`, `offer_unit_key`, hôm nay false/NULL) là chỗ cắm của GC. Cột `scale` (`thang-2310`/`thang-0811`) trên ảnh
  chụp và bậc từng đơn vị: DO1 ngày đổi thang lập mốc lại (`ly_do: doi-thang`), báo cáo ngày không so hai ngày khác thang,
  `/ops/quality` hiện «Thang bậc 08/11 áp từ <ngày>». Chưa áp 087 thì `bac-du-lieu` và phần chuyển bậc của DO1 bỏ qua có tên
  (`chua-ap-087`). `checkDb` thôi vớ CHECK chéo của `data_level_change`. Áp 087 lên DB máy thu và cloud: lời riêng của Mạnh.
- **DO1 giữ dấu ngày lập mốc (do1-giu-dau-doi-thang, 10/11)**: dấu `lap-moc`/`doi-thang` của DO1 giữ suốt cả ngày qua mọi
  lượt cloud-sync, ngày ấy 0 dòng `data_level_change`. Ngày áp thang = ngày VN nhỏ nhất có dòng `do1-chuyen-bac` mang
  `thang-0811` (không theo `snap_date` UTC của ảnh chụp). Lệnh `do-hang-ngay.mjs --sua-ngay-doi-thang [--write]` dựng lại dấu
  cho ngày áp đã qua (dấu ghi trong ngày áp, sống qua lượt DO1 kế; từ chối thoát 2). TB-AC-11 dựng lược đồ chưa 087 trong giao
  dịch. Chạy `--write` trên máy thu và bật lại bước DO1 trong `cloud-sync.sh`: lời riêng của Mạnh. Hai giới hạn đã biết ở
  `_acceptance/do1-giu-dau-doi-thang/contract.md` §Notes (chạy tay `--ngay` ngày cũ; lượt cuối vắt qua nửa đêm ngày đổi thang).
- **S03 lên nhanh nấc 1, phần Claude (s03-len-nhanh-nac-1, 10/11)**: lượt nạp nhanh 15′ (`--luot-nhanh`, hàng
  `s03-nap-nhanh`) cho ba bước transform chờ khoá DB tối đa 10 giây (`PGOPTIONS`); đụng khoá → «BỎ LƯỢT», lùi trọn, lượt
  sau làm; bỏ 8 lượt liền → JOB FAIL, thoát 75. Bảy bước đo của cloud-sync có job riêng `scripts/cloud-sync-do.sh` (mỗi
  giờ, plist chờ ZCode); `cloud-sync.sh` tự bỏ chúng khi job giờ vừa chạy trọn dưới 2 giờ, ngược lại tự chạy dưới cùng
  khoá. Đo 10/11 trên DB thử: transform-zalo + media + bait-gap ≈ 76 s/lượt — LT2 chưa cần.
- **Đường nhanh của tin S03 (PL22 `duong-theo-tung-tin`, 27/12, công tắc đang tắt)**: `pipeline/lan-nhanh-s03.mjs` `luot` (chỉ ghi phần đổi) → `day` (đẩy riêng ba bảng
  tin, dải, nơi gắn lên cloud, cùng khoá và cùng bộ soát với lượt đồng bộ thường); ba bước ảnh, giá mồi, hạng giá sang `scripts/s03-nhip-15.sh`. Tắt thì lượt nạp như trước, chỉ thêm một bước rỗng `day-rieng`.
- **Kho thuộc tính dự án (DA15 `kho-thuoc-tinh-du-an`, 05/12; migration 171 (bản đầu 162, làm lại trên nền 169 của TS1 ngày 08/12) **chưa áp DB thật**, chỉ máy thu)**: `field_assertions`
  nhận resource `Subdivision`, `Complex` với khoá `node:<id>` và 21 trường mới theo sổ `assertion_field` của `pipeline/mappings.yaml`
  (RESO DD 2.1 trước, extension khai đủ sáu điều kiện); hai view đọc thuộc tính theo quy tắc chọn giá trị, `v_project_attributes`
  một dòng mỗi nút đang dùng; `legal_note` rời `asset_nodes.meta` (ops_audit giữ). Lệnh `pipeline/ke-thua-chu-dau-tu.mjs` truyền chủ
  đầu tư xuống toà, chạy đếm; ghi thật và lịch là DA16. Áp xong vẫn 0 giá trị — DA16, DA11 đổ sau. Hồ sơ áp:
  `_acceptance/kho-thuoc-tinh-du-an/ap-may-thu/ho-so-ap.md` (dòng Ecopark trên cloud mất `legal_note` ở lượt sync kế).

**Số mốc S03 theo ngày (SM1, 18/11):** lượt làm tươi `pipeline/sql/600_data_flow.sql` ghi mỗi ngày VN một dòng `s03-moc-ngay` vào `dq_check_results` (có dự án, khớp toà, có hạng cấp dự án, có hạng cấp toà, mẫu số là tin S03 đang rao) và chở 30 ngày trong `facts.milestones`; `/ops/data-flow` vẽ mức đổi và cờ đứng yên. Số lên cloud trong khối `dataFlow`; dòng của bảng đo ở lại máy thu (`LOCAL_ONLY_ROWS` của `pipeline/sync-cloud.mjs`, Mạnh chốt Hỏi-4).

### 2.3 Nguồn (source_registry + /ops/collections feed health)
Đo 26/10 trên máy thu (`source_registry`, `launchctl list`, `airdna_markets`). Trạng thái theo vòng đời năm giá trị
`draft · active · paused · retired · completed` (CHECK từ 047, TV2a); script thu hỏi «có được thu» qua `isRunnable` (TV2b).
Mọi đơn vị thu (nhóm S03/S05, vùng S06, market S02) nằm ở MỘT sổ `collection_units` có mã `S0x-[NVM]ddd`, thị trường,
dự án (048, PL12); tên cũ `source_groups` là view gồm mọi dòng. S03 (bản soi gateway, chỉ đọc) và S02 vào sổ bằng
`node pipeline/sync-don-vi.mjs` chạy tay ở máy thu; khai thị trường, dự án ở khu «Sổ đơn vị thu» trên `/ops/sources`.
Văn xuôi gọi nguồn bằng mã + vai trò,
không thêm tên nguồn thật (ADR-0007 sửa đổi 26/10); nhãn job, tên bảng, tên tệp giữ nguyên như trong kho. Bảng giải mã
ở `/ops/sources` của máy thu.

| Mã · vai trò | Trạng thái (`source_registry`) | Lịch thật | Ghi chú |
|---|---|---|---|
| S01 · Tự thu ngắn hạn | active | thu **tuần**: CN 19:30 (`collector`, có jitter); 20:00 hằng ngày là **smoke** (1 trang kiểm selector, `smoke`); riêng thứ Tư từ 06/01/2027 lượt ấy quét đủ 15 trang (ZC42) | |
| S02 · Hiệu chuẩn | active | 19:05 hằng ngày (`airdna-daily`), xoay vòng **43 market** trong `airdna_markets` (transform tự thêm market mới) — không phải «34 tỉnh» | chỉ `/ops/quality` (luật 5) |
| S03 · Cộng đồng | active | gateway nhận liên tục; nạp 00:00 (`zalo-import`); tín hiệu sống 15′; bộ canh 5′ | media CHỜ tin ảnh (dbg-media) |
| S04 · Địa giới mở | completed | một lần, chạy tay | |
| S05 · Mạng xã hội | paused | job vẫn chạy 00/06/12/18h (`apify-facebook`) — `paused` hôm nay chỉ tắt đo độ tươi, chưa script nào tuân (G1, TV2b) | Mạnh chốt 24/10: nhà cung cấp trả 402 hết credit từ ~21/10, chờ reset 7/11; 118 offers giữ |
| S06 · Rao vặt công khai | active | 05:30 (`chotot`: collect → import → transform → refresh → resolve) | ruler 150 phường; phone reveal chưa làm |
| S07 · Cổng rao | không có dòng | — | chưa có collector; tự build nếu cần |
| S08 · Danh mục dự án | paused | — | chưa có collector, `stg_s08_inventory` 0 dòng; ≤ 1 lần/tuần; tin: chỉ nội bộ; thông tin dự án và giá chủ đầu tư: công khai (luật 5, mục 38, mục 84) |

### 2.4 Chạy đêm (launchd)
Đo `launchctl list` 26/10 — 12 nhãn đang nạp.
- **Theo giờ**: 19:05 S02 (`airdna-daily`) · CN 19:30 S01 tuần (`collector`) · 20:00 smoke S01 (`smoke`; thứ Tư từ 06/01/2027 quét 15 trang, ZC42) · 00:00 nạp S03
  (`zalo-import`) · 00/06/12/18h S05 (`apify-facebook`) · 05:30 S06 (`chotot`).
- **Theo nhịp**: 15′ cloud-sync + ops-facts (`cloud-sync`) · 15′ tín hiệu sống S03 (`zalo-heartbeat`) · 5′ bộ canh
  (`zalo-watchdog`).
- **Chạy liên tục** (KeepAlive): `kev-gate` :8009 · `collector-api` (đã chạy dưới launchd) · gateway OpenClaw.
- **Ngoài máy** (GitHub Actions): mỗi 30′ job `dead-man` (VH4, `.github/workflows/dead-man.yml`) đọc route chỉ-đọc
  `/api/v1/ops/dead-man` và mở issue `canh-bao` ở kho riêng tư khi máy thu ngừng đẩy facts hay S03 đứt; tắt tới khi Mạnh bật
  `DEAD_MAN_BAT` (runtime-map mục dead-man).
- **Không chạy dưới launchd**: sao lưu ngoài máy (V1, `scripts/sao-luu-ngoai-may.sh` — công cụ có, chưa nạp lịch); `com.oneinvest.kev.plist` có tệp nhưng không nạp (`kev-gate` thay).
- **Sổ lượt chạy** (BT5, BT6, ZC36, BT33, ZC37): 15′ `so-luot-chay` nạp dòng từng bước của mười bốn lịch vào `job_step_runs`; view `job_runs` cho Ops xem
  bảy ngày. Từ ZC37, lịch S09 và S10 thu xong thì tự nạp bản mới vào DB; bản rỗng thì không nạp, lượt ghi hỏng.
  Lượt kết sớm ở dạng ngắn là «Xong» ngay ở lần nạp kế tiếp, kèm số bước đã chạy (186); bước mới chưa khai đứng đầu lượt nào thì tính vào lượt ấy.

### 2.5 Số liệu hôm nay
> ⚠ 23/10: 1.020/1.102 tin S03 trong `sale_offers` sinh từ snapshot giả `zalo-mock` (chỉ 82 tin thật) — số P1,
> sellers, bait gap dưới đây gồm cả tin giả. Xem `docs/architecture/classification-enrich-review.md` §0.3 (L19).
> PL2 (`_acceptance/canonical-khong-tin-gia`): transform gạt post thử, lượt 00:00 đầu sau merge rút tin giả qua
> đối soát + xoá người bán mồ côi; đo bằng `cd pipeline && node scripts/test-data-residue.mjs` (mô phỏng 23/10:
> 1.023 tin giả · 153 bait gap · 988 người bán → 0).
1.195 P1 + 8.647 P2 offers · 8.270 properties (gộp 375 repost) ·
ruler 150/338 phường · 1.043 sellers · 237 candidates P1↔P2 ·
506 listings (493 ảnh, tên host thật) · G3 live 2 thị trường.

### 2.6 Chuẩn UI/UX ReUI (A) — nhánh `feat/ui-standards-reui`
Thiết kế: `docs/superpowers/specs/2026-10-22-ui-ux-standards-design.md`.
- Skill `reui` (`.claude/skills/reui/`, vendor do installer quản lý, khối luật trong AGENTS.md) + MCP `reui`.
- Skill `onehub-ui` (`.claude/skills/onehub-ui/`): route map máy kiểm, danh mục block/component
  (`catalog.md`), màu dữ liệu, chữ VN, vòng làm việc. `app/DESIGN_RULES.md` thu lại thành con trỏ.
- Lint `onehub-ui` (`app/eslint-plugin-onehub-ui`): 10 luật; baseline `app/eslint-suppressions.json`
  = 138 vi phạm / 31 file, chỉ được giảm (B1–B5 dọn dần).
- CI job `ui-lint` (`.github/workflows/ui-lint.yml`) + hook Stop lint file UI vừa đổi.
- Rule `.claude/rules/ui.md` (tự nạp khi chạm `app/src/components|app`); ổ cắm kit
  `_acceptance/config.yaml`: `feature_loop.ui_standards_skill` và `design_pass.ds_skill` = `onehub-ui`.
- **B1 Cổng Ops** (nhánh `claude/ui-clean-b1-ops-c5a53a`): shell riêng `components/shell/ops-shell/`
  (chuyển thể `app-shell-36`, nav nhóm trong `shell/nav.tsx` có `/ops/review`); `/ops` = solution-dev-ops-5,
  `/ops/collections` = solution-dev-ops-6 + lưới job dev-ops-1, `/ops/sources` = solution-ai-ops-2 + lưới
  dev-ops-6, `/ops/quality` giữ `StatTiles`/`InsightGrid`, `/ops/design` thành trang trưng bày. Harness
  kiểm máy `scripts/ui-standards/b1-ops.mjs`; che chữ tầng A khi chụp `scripts/ui-standards/mask-tier-a.js`.

## 3. QUYẾT ĐỊNH ĐÃ CHỐT (không hỏi lại)

1. **kind ↔ RESO**: sale≈Residential*; rent_lt≈ResidentialLease+Monthly;
   STR (rent_st)=local extension. BusinessType(109 ngành nghề) ≠ bán-vs-thuê.
2. **property_type**: apartment|house|land|room(VN ext)|commercial|unknown.
3. **Monorepo**: private + subtree/overlay public (tools/sync-public). *(Chữ cũ: kho công khai trên GitHub từ cuối tháng 10;
   chế độ kho xem mục 77.)*
4. **Agent = onehub-ai-agent** (thư mục agent/; 2 vai pipeline+advisor).
5. **KIẾN TRÚC AGENT** — harness "3 tầng + 1 hợp đồng": TS + Vercel AI
   SDK; runtime loop (ReAct + step budget + hooks + trace JSONL); tools
   MCP-first; agents-as-config; KHÔNG LangGraph; kev-serve gọi qua HTTP.
   Hợp đồng: questions[] typed + MCP + audit. → agent-harness-survey.md.
6. **MEMORY AGENT** — Postgres-first 3 lớp: episodic (user_events) →
   semantic bi-temporal (user_profile + source+evidence + consolidation
   đêm Qwen local) → procedural (sau); memory là TOOL của runtime; KHÔNG
   graph/vector trước nhu cầu; PII tầng A + user-owned export.
   → agent-memory-survey.md.
7. **Làm tốt từng nguồn trước**; FB/BDS khả thi nhưng là bài toán chi phí.
8. **Decision models**: Kev-4B gate chính (local); upgrade kev-9b cùng
   repo; Laya loại (OOD); OpenAI Decisions chỉ phi-PII.
9. **Hai agent, hai làn** (22/10): ZCode = thu thập (nguồn → raw → `stg_*`),
   Claude Code = phần còn lại + cổng tích hợp (review, `/verify`, `_acceptance`,
   merge). Ranh giới = DATA-CONTRACT; mỗi bên một worktree, checkout chính giữ
   `main`. Chi tiết: AGENTS.md "Phân làn hai agent" + `collector/AGENTS.md`.
10. **Cổng Ops đóng mặc định** (22/10): vào `/ops/**` khi `users.role` ∈
   {`ops`, `admin`} hoặc email trong `OPS_EMAILS`; đăng nhập thôi không đủ
   (`/register` mở). Cấp quyền data-ops bằng `role = 'ops'`, không cần migration.
11. **Người bán là công khai** (23/10): tên, SĐT, ID tài khoản người bán trên tin
   rao là tầng C (hoạt động bán hàng/môi giới), không phải lộ danh tính. Tầng A còn:
   tên nguồn thật, hồ sơ người dùng app. Sửa đổi ADR-0007 mục 9.
12. **Người chỉ đứng ở cổng, không ở từng lệnh** (23/10): bỏ luật ask rộng `git push *` /
   `vercel *` / `npx vercel *` (giữ ask `supabase db push`, `sync-public`); rào push main chuyển
   sang branch protection GitHub (PR bắt buộc, check `gate` + `ui-lint`, admin không vượt, cấm
   force-push) như crm/kit. Làn merge dùng `gh pr merge`. Hồ sơ `_acceptance/narrow-ask-rules`.
13. **Framing** (23/10, `docs/product/FRAMING.md` §2.0): mạng lưới listing tin cậy, **gom vào** (không
   đăng hộ ra kênh khác), OneHub Invest là nơi hiển thị; căn gốc = số nhà / mã căn. D1 dùng/mua danh mục dự
   án · toà · mã căn · D2 người dùng đầu tiên là chính đội (vừa đầu tư vừa môi giới) · D3 căn hộ trước, môi
   giới giữ mã căn · D4 tin P1 hiện công khai, trao đổi tức thời (độ tươi tính bằng phút) · D5 thuê người gắn
   nhãn/duyệt được, nhưng model phải gánh tối đa.
   **Dữ liệu là nỗ lực liên tục, có cấp bậc**: thang căn B0–B5 (lời khai → đọc được → gắn căn → đã đo → xác
   minh → sống), năng lực phân khúc N0–N4; north star = phân bố căn theo bậc; bậc đích: căn hộ có danh mục B5,
   nhà phố B3, Chợ Tốt B3 (FRAMING §3.4).
14. **Tên nhóm là công khai, tên nguồn vẫn bí mật** (24/10, audit Ops prod OPS-6/OPS-13): tên nhóm cộng đồng
   mà S03 thu là tầng C — hiện trên `/ops/**` ở cloud, đi qua `ops_heartbeat`, làm ngữ cảnh cho agent; tên nguồn
   thật vẫn tầng A, ngoài `/ops/sources` chỉ mã `S0x` + vai trò. Tên tài khoản thu chưa chốt. Sửa đổi ADR-0007.
15. **S08 như nguồn hiệu chuẩn** (24/10): chỉ đọc, ≤ 1 lần/tuần, chỉ nội bộ, không tái xuất lên cổng công khai
   (AGENTS.md cạnh luật 5). **Thay bởi mục 38 (08/11)** cho thông tin dự án: còn giữ ≤ 1 lần/tuần, chỉ đọc, `stg_*` không sync nguyên bảng.
   Quyền từng loại dữ liệu của S08: mục 84.
16. **Ops trên cloud đọc số tổng hợp do máy local tính sẵn** (24/10, «Chọn A», ADR-0014): `push-ops-facts.mjs` đẩy
   độ tươi/SLO, job, lockdown, bản ghi 24h, số thẻ chờ (chỉ tổng hợp + mã `S0x`, qua bộ soát tầng A), mỗi khối có mốc
   đo; trang cloud chỉ đọc bảng đó, facts cũ > 45′ báo «máy local không đẩy số». Loại sync bản gọt và tunnel.
17. **Kiến trúc dữ liệu «tin → căn» theo RESO DD 2.1** (23/10, **ADR-0013**): căn = UPI + `Building`, tin = `Property`;
   toà = `BuildingName`, phân khu = `ComplexName`, trục = extension `Stack`; UPI kiểu VN `urn:vnre:upi` (PB37 14/12); phường/xã →
   `City`; mọi giá trị máy/người ghi `FieldAssertion`; trạng thái chỉ theo bằng chứng. Mọi việc chạm dữ liệu tin/căn
   kiểm 8 câu «Luật cho mọi việc sau» của ADR-0013.
18. **Ops tự vận hành nguồn kiểu SaaS** (25/10, `docs/research/ops-tu-van-hanh-nguon-saas.md`): đội vận hành làm **từ xa trên cổng Ops ở
   cloud** — cloud ghi lệnh có khuôn, máy thu kéo về, kiểm bất biến, áp, tự hoàn tác (**ADR-0015**, 26/10);
   **nội dung bài, ảnh tin rao, thẻ duyệt lên cloud không che** cho vai ops trở lên, **tên nguồn thật chỉ ở máy thu**
   (cloud `S08`, local `S08-<tên>`) — **ADR-0007 sửa đổi 26/10** (luật 6); tám quyết định §4.8 (S03 cần người thứ hai duyệt ·
   QR ở lại máy thu · ảnh thu nhỏ, trần 5 GB · S05 tự paused, admin bật lại · quy định AI chạy model local · mã đơn vị
   `S03-N012` · tên thật trong migration cũ chấp nhận như lịch sử). Đợt lộ trình `tu-van-hanh-2510`.
19. **Lát dọc Ocean Park 1** (26/10, Mạnh duyệt gói lát OCP1 «Hỏi-1..7: theo khuyến nghị», `classification-enrich-review.md`
   §7.0): Q2/Q3/Q5/Q11 theo §0.2 F (khoá tin gốc + phát biểu `căn`; bảng phát biểu + phân xử; chỉ tự áp ô đã đo; đo trong
   lát dọc) · lát đầu = OCP1 · Q4/Q9 (ngữ cảnh nhóm chỉ suy luận, Q4 sửa bởi mục 30; thẻ duyệt không hiện độ tự tin) · M1 = model local mặc
   định, cloud khi số đo cho thấy local không đủ; M3 hoãn tới PH4 · Mạnh và đội gắn nhãn khi PL7 xong · chạy F6 · L0 theo thứ
   tự ZC6 → ZC4 → hook Kev v3. Kèm: **PL3 gộp vào PL23**; **`pipeline/mappings.yaml` là nguồn danh sách trường duy nhất**;
   C2–C4 cắt cùng lúc, phần UI của PL9 gộp vào C4. *(Sửa 24/11, mục 63: vế «chỉ tự áp ô đã đo» của Q5 thêm lối «ghi tạm, đo
   sau, có hạn»; tự áp chính thức vẫn cần ô đã đo.)*

20. **Kho tri thức riêng tư đi kèm** (26/10, Mạnh duyệt «đặt tên là onehub-invest-tri-thuc để phân biệt với các kho khác
   và duyệt theo khuyến nghị»): `phanlemanh/onehub-invest-tri-thuc` chỉ phục vụ onehub-invest; khai `tri_thuc` với
   `cong_khai: true` và `kho` — tài liệu thô và trang tóm đều ở kho riêng, kho công khai chỉ giữ đường trỏ băm. Kho riêng
   vẫn nằm trên GitHub nên tầng A (luật 6) không vào; nguồn ngoài kho công khai được che tên nguồn bằng mã S0x trước khi
   ghi. Gói `tri-thuc` cài scope local (không chạm `.claude/settings.json`). Đủ 10 bản phạm vi đổi `nguon` sang trang đợt.
21. **«Listing» là mọi tin niêm yết, theo RESO** (27/10, Mạnh chốt hướng B — thay bản đầu cùng ngày «listing chỉ là thuê
   ngắn hạn»; `docs/audit/2026-10-27-tu-ngu-tin-listing.md`): listing = resource `Property` (bán · thuê dài hạn · thuê ngắn
   hạn); dịch vụ ở `kind` (`sale` · `rent_lt` · `rent_st`), loại hình ở `property_type`; nhiều listing trỏ về một căn (UPI).
   Tin rao = listing bán + thuê dài hạn; listing thuê ngắn hạn = Airbnb tự thu (lịch đêm, ADR là extension). Trục
   `listing_intent` giữ tên; giá trị `wanted` → `inquiry` «Yêu cầu» (Mạnh 27/10; yêu cầu là bên mua, đối xứng
   với listing bên bán; loại con Yêu cầu mua / Yêu cầu thuê theo `kind`; migration 050). Hai bảng `sale_offers` + `listings`
   gộp về một khái niệm listing (đổi tên bảng, nhãn UI «Listing» đang chỉ Airbnb) ở hàng tái cấu trúc riêng, khi các dãy
   khép. Chữ prompt LLM chỉ đổi khi có bench.
22. **Danh bạ vật thể và người** (27/10, Mạnh duyệt «khung đã sửa ba điểm, theo các mặc định»; **ADR-0016**, sửa ADR-0013
   §1/§3/§9): bốn họ danh bạ — Vùng (`areas`, `asset_nodes` khu đô thị/phân khu; «thị trường» là tên cấp vùng, không phải
   danh bạ) · Vật thể (thửa · toà · trục · căn, mỗi cấp một bảng chung khung khoá mờ/bí danh/gộp-tách/phát biểu) · Người
   (vai trò là quan hệ có phát biểu; vai suy luận chỉ ở `/ops`; không thu chủ sở hữu ngoài tin) · Listing. «Một Căn Nhà» =
   nút vật thể listing gắn vào, ở mức sâu nhất biết được; UPI neo toà hoặc thửa, đúc một lần. Kế thừa hai chiều theo năm
   luật (chỉ trường thuộc vật thể, không đè, không tự nuôi, mâu thuẫn ra thẻ, rút dây chuyền). Nhà phố/đất: một vật thể tạm
   mỗi tin, gộp theo bằng chứng — toạ độ S06 chỉ là tín hiệu phụ. S08: vật thể chỉ-S08 ở local, giá trị chỉ-S08 không lên
   Invest (**thay bởi mục 38 và mục 84**, 08/11: thông tin dự án S08 lên cloud và Invest). Hàng code thay PL11, PL24 và thêm hàng Người — giám sát cắt vào lộ trình.
23. **Quỹ hàng là sản phẩm SaaS riêng** (29/10, Mạnh chốt «Chốt app riêng» và «Chốt, viết ADR»; **ADR-0017**): ứng dụng
   quản lý hàng cho sàn môi giới, phía cung của Platform, **không phải cổng thứ ba** của Invest — `app/` không có route nào
   của nó; kho riêng tư `onehub-quy-hang`, cơ sở dữ liệu riêng. Nguyên tắc SaaS: cơ chế ở kiến trúc, mỗi kết nối là một
   thoả thuận bật/tắt, chỉ mở tới trần của lớp dữ liệu (thông tin chủ nhà không bao giờ rời công ty). Invest → Quỹ hàng là
   thoả thuận đầu tiên, một chiều, Invest đẩy theo mẫu ADR-0014: danh mục căn, số thị trường tổng hợp, tin rao đã khớp căn
   — không S08, không AirDNA, không tên nguồn hay đường dẫn bài gốc; bộ soát chạy ở cửa ra của Invest. Chiều ngược tắt,
   mở bằng thoả thuận và qua cửa kiểm của Invest. Việc ở kho này: một bước đẩy nguồn cấp ở `pipeline/`, làm sau.
24. **SĐT là lõi nhận diện Người, lưu số gốc dạng `+84…`** (30/10, Mạnh chốt Hỏi-A/B của
   `docs/research/audit-bang-nguoi-sdt-3010.md`): danh bạ và tin lưu **số gốc**, mọi chỗ một dạng E.164 `+84xxxxxxxxx`
   (RESO `MemberMobilePhone`: số quốc tế có «+» đứng đầu). Băm chỉ còn là khoá cho cloud, tính từ E.164. Khoá Người vẫn là
   `party_key`, SĐT là bí danh mạnh nhất để tìm và gộp. Số gốc hiện ở máy thu cho **vai Vận hành và `admin`**
   (`/ops/people`, `/ops/deals`); vai Người xem không thấy, không tìm theo SĐT. Đưa số gốc lên cloud là quyết định riêng,
   chưa mở (`PII_EXCLUDE` giữ nguyên). Phần cloud và vai xem đã được mục 25 thay.
25. **Tin rao công khai, người bán lên cloud và cổng Invest** (02/11, Mạnh chốt sau
   `docs/research/kiem-tin-dau-ra-toan-thi-truong-0211.md`): mọi tin rao bất động sản là công khai; tên và SĐT người bán lên cloud và
   cổng Invest vì giúp nhà đầu tư tìm căn. Mọi kênh nguồn phải có người bán và SĐT; kênh nào chưa lấy được thì kiểm lại cách lấy, báo cáo
   và cảnh báo liên tục tới khi xong. Không đổi: tên nguồn thật vẫn tầng A, S02 và S08 không hiển thị (luật 5).
26. **Bán, Cho thuê trên header thay mục Listing** (02/11, Mạnh chốt «Làm theo bản này»): header Thị trường · Bán · Cho thuê · Lợi suất · So sánh; `/vn/<tt>/listings/sale`, `/vn/<tt>/listings/rent`, thuê ngắn hạn `?term=short` bằng ô Dài hạn | Ngắn hạn trên hàng lọc, mặc định dài hạn; `/listings` chuyển 308. Listing vẫn là khái niệm cha trong mã, URL, API (mục 21), API giữ `?kind=`. Điện thoại vẫn thấy Bán, Cho thuê ngoài menu.
27. **Chỉ số tổng hợp công khai của S06/S07 cho xu hướng giá** (03/11, Mạnh chọn «B — hiện có nhãn» ở
   `docs/research/price-trend-backfill-proposal.md` §7): chuỗi giá đã hiệu chỉnh được hiện trên cổng, nhãn «hiệu chỉnh từ
   chỉ số công khai», có dải bất định, không chép nguyên văn, không tên nguồn — **với điều kiện điều khoản sử dụng của nguồn
   không cấm**. Kiểm 03/11 (§7.1 của tài liệu): điều khoản của cả S06 và S07 cấm dùng nội dung cho mục đích thương mại và cấm
   tạo sản phẩm phái sinh khi không có văn bản cho phép → **điều kiện chưa đạt, hiệu lực hiện tại là A**: chỉ số tổng hợp của
   S06/S07 chỉ dùng nội bộ (hiệu chuẩn, kiểm chiều ở `/ops`), cổng chỉ hiện số tự đo. B có hiệu lực khi có văn bản cho phép
   của nguồn hoặc ý kiến pháp lý xác nhận được dùng.
28. **Danh bạ là định danh nhà, môi giới của sàn xác nhận qua Quỹ hàng** (03/11, Mạnh duyệt cả năm câu của
   `docs/superpowers/specs/2026-11-03-danh-ba-xac-nhan-toan-quoc-design.md` §9): mọi căn có một khoá, kể cả căn off-market (suy ra: không có tin công khai còn hiệu lực), cùng ý với
   Housing Dictionary của Beike. Tra căn khi giao dịch và xác nhận nằm ở Quỹ hàng, đội mình đi cùng đường như một công ty;
   trang Ops để kiểm độ phủ và vận hành. Máy thu kéo sự kiện lớp danh mục về, thành phát biểu qua cửa kiểm; Invest không mở
   cửa vào (ADR-0017 §6 sửa). Vật thể ra khỏi máy thu khi có tin hoặc có xác nhận; thứ chỉ từ S08 ở lại, kể cả tên toà
   (ADR-0016 §9 sửa; vế «chỉ từ S08 ở lại» **thay bởi mục 38 và mục 84**, 08/11). Lát đầu Ocean Park 1 và Grand Park cao tầng, mở thêm bằng cấu hình. Không trả theo lượt; hai công ty độc
   lập cùng giá trị thì lên lớp sự thật. Hàng: DB1, DN1–DN4; mục chờ DN5–DN7.
29. **S01 thu theo ID có trong danh sách S02** (03/11, Mạnh chốt «Cho dùng ID S02», sửa luật 5 và ADR-0009): tìm kiếm S01 chạm
    trần 15 trang nên chỉ phủ khoảng 2,3% số căn hoạt động ở 3 thành phố. Mở thẳng trang chi tiết theo ID; số S02 không lên cổng, doanh thu
    S02 chỉ xếp thứ tự. Đo thử 100 căn trước (`claudedp-0311-13`), chạy lớn theo nấc 200 → 500 → 1.000 → 2.000 căn/đêm sau 05/11, đứng trên hàng ZC5.
30. **Gắn tin S03 vào căn làm đầu tiên sau 05/11, diện tích đi theo** (04/11, Mạnh chốt «Gộp, làm đầu tiên»): chuỗi `GC0`, `GCQ1`, `GCQ2`, `GC1`, `DN1`, `DB1`,
    `PL13`, `PL20`, `GC2`, `GC3` (mốc `GCM1`), bắt đầu từ Ocean Park. Đo 04/11: 0/3.708 tin S03 gắn căn; chỉ 45/2.175 tin thiếu m² có trục.
    Diện tích tin ghi thành phát biểu, tin khác nhận dải kèm nhãn «suy ra», không vào `area_m2`, giá/m², thước giá. S08 chỉ đối chiếu nội
    bộ, luật 5 và ADR-0016 §9 không đổi (vế này **thay bởi mục 38 và mục 84**, 08/11: giá trị S08 là thông tin dự án công khai; diện tích suy ra vẫn theo luật «suy ra» ở trên). Ba câu còn mở chốt ở Cổng Phạm vi của `GC3`: `docs/plan/pham-vi-gan-can-s03-0411.md`.
    Mạnh và đội kiểm tay theo từng nhóm trước, thống kê trường hợp rồi mới làm bộ đọc: đo 04/11 chưa có nhãn người nào.
    **Sửa Q4/H5** (Mạnh chốt «Cho ghi suy ra»): mỗi nhóm có quy ước chuẩn hoá; quy ước đã qua người và đạt eval theo nhóm được tự ghi giá trị kèm nhãn
    «suy ra» và căn cứ, chữ bài nói khác thì chữ bài thắng; người duyệt một lần cho mỗi phiên bản. Ngữ cảnh chưa qua eval vẫn không tự quyết. Hàng `GCQ1`, `GCQ2`.
31. **Gom, tách, gộp tin S03** (05/11, Mạnh duyệt «Theo khuyến nghị», `docs/plan/pham-vi-gom-tach-gop-tin-0511.md`): S03 thiếu đơn vị «bài đăng» giữa sự kiện thô và tin.
    Khử trùng ảnh `GT1` làm ngay. Tách bài nhiều căn là hàng có sẵn `PL18`, kéo lên đứng trước `GCQ1`. Lớp bài đăng `GT2`, kiểm định gộp trùng `GT4` đứng sau `GCQ1`.
    Lưu bảng riêng hay tính lại quyết sau khi có câu trả lời của ZCode về mã album và nhóm nhãn đầu tiên. Chưa mở thu Nhật ký của S03, hỏi ZCode trước (mục chờ `GTH1`).
32. **Mô hình dòng chảy dữ liệu làm căn cứ kiến trúc** (07/11, Mạnh «Đồng ý với khuyến nghị khi rà soát tài liệu»,
    `docs/architecture/mo-hinh-pipeline-mot-can-nha.md` bản 4): tám chặng bài → căn; Một Căn Nhà là nút họ Vật thể (thửa · toà ·
    trục · căn), khu đô thị và phân khu là họ Vùng; đo bốn tầng chép vào FRAMING §5. Kèm:
    - Hàng đo thu hẹp DO1–DO3 (#336): mẫu soát cuốn chiếu 20 bài/ngày theo cách «máy nháp, Mạnh feedback» (Mạnh chốt 06/11, thay
      gắn mù cho việc gắn hằng ngày), số có neo chỉ để thấy trôi; không thay GNH2. Chi phí lên bậc ở PL31, độ tươi ở PL22, lý do
      rơi cùng DF3.
    - Cổng tự áp PL21 và bậc B3 đo trên tập test mù đóng băng hay mẫu nháp: **hoãn, quyết lại khi mở PL21**.
    - DB1 lượt đầu dựng khung toà, trục từ S08 + phát biểu toà, trục của bộ đọc luật, không chờ PL13; mã căn từ PL13 bổ sung sau.
    - Kết quả đọc gộp đi một đường: PL30 ghi `silver_labels` → PL18 thành phát biểu → GC2/GC3 đọc phát biểu.
    - Từ vựng: «nhãn bạc» = bảng `silver_labels` (kết quả máy đọc); lớp nhãn của GNH2 gọi «nhãn nháp Opus».
33. **Đọc tin S03 bằng ba model cloud qua Gateway, chọn theo ô** (06–07/11): Mạnh chốt chỉ ba model Haiku, DeepSeek V4.1 Flash,
    GLM-5.3 Flash, gửi nội dung bài nguyên văn (ADR-0007 sửa 06/11), «Chọn AI Gateway của Vercel», «xây dựng tính năng để có thể
    dễ dàng thay đổi các model và hiện tại sử dụng haiku». Thay Hỏi-4 cũ của review phân loại §7.0 (M1 local mặc định, cổng
    Gateway hoãn tới PH4) cho việc đọc tin; ngoại lệ có tên của §1.6. Hàng PL30.
34. **Đọc gộp S03 chạy hằng ngày, trần 20 USD/ngày** (07/11, Mạnh «Đồng ý trần 20 usd/ngày. Còn lại theo khuyến nghị»;
    đóng Hỏi-1 của PL30): chạm trần thì dừng có tên. 08/11 Mạnh «1. Bật toàn bộ bài 2. Nghiệm thu sau»: phạm vi là toàn bộ bài
    S03 mới đã khử trùng theo tin (~9.000 bài, ~15 USD/ngày), không chỉ dự án GCM1; đọc lại kho cũ ước tiền và trình riêng; phiên
    nghiệm thu PL30 làm sau khi DO1 có số đo hằng ngày. Hàng PL34. *(Phạm vi của trần: đã thay bởi mục 82, 23/12; trần nay
    chung cho mọi việc dùng model. Phần còn lại của mục này giữ nguyên.)*
37. **Danh bạ phường/xã toàn quốc và 150 dự án S08** (08/11, Mạnh «Đồng ý»): nạp đủ 3.321 xã, phường, đặc khu theo mã của
    Cục Thống kê (dữ liệu công, sinh ở repo onehub-quy-hang), tên xã cũ là bí danh, ranh giới OSM khớp vào mã; mở danh bạ
    toà–trục–căn ra 150 dự án của danh mục S08 (từ 08/11 công khai, mục 38). Hàng PX1, PX2.
35. **Duyệt trên Ops theo hạng mục** (07/11, Mạnh duyệt báo cáo `docs/research/soat-ops-0711.md`, «Đồng ý, tôi đã đăng
    nhập lại Reui pro»):
    - Thẻ Đối chiếu (chỉ ghi nhật ký) rời Hàng duyệt thành lát chấm mẫu ~30 thẻ/tuần, đáp án bốn lựa chọn.
    - Màn gắn nhãn: nháp của máy là lớp riêng ở mọi thẻ; tắt chế độ hai người; đo bằng tỉ lệ giữ/sửa nháp. Không gắn mù
      (Mạnh 06/11; tập test mù hoãn tới PL21 theo mục 32).
    - Hoãn và Không chắc không bắt lý do; đáp án hoặc chip tính là lý do. Hoàn tác 5 giây cho mọi hạng mục, kể cả Ghép căn.
    - Thẻ luật: quyết một lần cho cả loạt thẻ cùng căn cứ luật E1, kèm năm bài mẫu, có nhật ký và đảo được — là sửa luật
      xác định (§1 luật 7), khác duyệt hàng loạt đã loại ở GD10. *(Sửa 21/11: chấp thuận lô có điều kiện mở lại cho «Bổ
      sung tin», và tập mở cổng PL21 đã chốt — xem mục 61.)*
    - Hàng tồn Bổ sung tin không trả lại hàng loạt: máy rút thẻ trùng giá trị đang lưu, phần còn lại duyệt tay.
    - Khuôn giao diện lấy từ ReUI (gói Pro), không tự vẽ. Hàng OD1–OD7; OD2–OD5 là nấc 1 của PL23.
36. **S01 dừng sau nấc 1, thử lại theo lịch** (07/11, Mạnh «Dừng S01» rồi «duyệt lịch s01»): lượt 1 thu 40 căn, 12.410 đêm
    nhưng 24/30 căn không giá dù ngày hỏi còn trống (nghi chặn mềm). Nghỉ tới hết 09/11; 10/11 dò 20 căn đối chứng nhịp
    12–20 giây; ≥50% có giá → 50 căn rồi 150 cách ngày; 20–50% → dò lại 13/11; <20% → chỉ thu lịch/đêm. Hàng ZC10.

38. **Thông tin dự án là công khai** (08/11, Mạnh: «Đây là dữ liệu thông tin dự án, dữ liệu công khai của chính phủ và chủ đầu tư
    dự án cho toàn bộ người dân nắm thông tin, nên tôi quyết định cứ bỏ các luật nội bộ, để thuận lợi hơn cho mình trong việc sắp
    xếp và liên kết thông tin»): thông tin dự án (tên, địa chỉ, chủ đầu tư, pháp lý, quy mô, phân khu, toà, trục, căn, bàn giao,
    tiện ích, mặt bằng) từ S07, S08, S09 và nguồn nhà nước lên cloud, Invest và API qua danh bạ. Sửa AGENTS luật 5, ADR-0016 §9,
    `.claude/rules/pii-spl.md`. Giữ: tên nguồn thật tầng A; `stg_*` thô không sync nguyên bảng; S02 theo luật 5; chỉ số giá tổng
    hợp S06/S07 theo mục 27. Giá chủ đầu tư và trạng thái quỹ căn S08 cũng công khai (Mạnh «Có, công khai», 08/11). Rủi ro đã nêu: điều khoản S07 cấm thương mại, S09
    chưa kiểm điều khoản. Code (sync-cloud, DN4) và `CONTEXT.md` đổi theo hàng sau. Căn cứ `docs/research/danh-ba-du-an-0811.md`.

39. **Đối chiếu nhất quán danh bạ dự án** (08/11, Mạnh «Đồng ý với các khuyến nghị», `docs/research/doi-chieu-nhat-quan-0811.md` §5):
    - Hỏi-1: chữ hiển thị «**Dự án**» thay «Khu đô thị» (UI, văn xuôi, tiêu chí, CONTEXT); khu đô thị, đại đô thị là quy mô của dự án.
      **Đã thay bởi mục 81** (23/12) với tên chỉ gom nhiều dự án, như «Ocean Park»: đó là khu lớn, không phải quy mô.
      **Chỉ đổi nhãn**: mã `project`, `asset_nodes.node_type`, RESO `SubdivisionName`, tên bảng, cột, URL không đổi.
    - Hỏi-2: khác chủ đầu tư hoặc mở bán riêng → dự án con có dự án cha (`parent_id`); cùng chủ đầu tư → phân khu. Ba nút Grand
      Park đổi loại ở hàng DA1, không chặn DB1. ADR-0016 §7 mở kế thừa từ nút vùng (chủ đầu tư, phường).
      **Sửa 10/12** (Mạnh «Theo N5, là cụm», ca Park Hill Premium): «mở bán riêng» không đủ để thành dự án con. Dự án con chỉ khi
      chủ đầu tư hay căn cứ pháp lý riêng (N5, `docs/research/nguyen-tac-phan-loai-du-an-1012.md`); đợt bán cùng chủ đầu tư là
      phân khu hay cụm. So chủ đầu tư theo mã số doanh nghiệp, không theo tên.
      **Đã thay bởi mục 81** (23/12): vế «hay cụm» và câu so theo mã số doanh nghiệp. Nhóm toà có tên riêng như Park Hill
      Premium là phân khu; «chủ đầu tư khác» là bên đứng tên mở bán, mã số chỉ là một thông tin.
    - Hỏi-3: căn sơ cấp S08 **chưa** thành tin trong danh sách Bán, thước giá, metrics; giá chủ đầu tư và quỹ căn hiện ở trang dự án,
      danh bạ. Câu «S02, S08 không tính là tin hiển thị được» giữ nguyên.
    - Hỏi-4: gói Invest đẩy sang Quỹ hàng được mang thông tin dự án S08; vẫn không mang tên nguồn, đường dẫn bài gốc (sửa ADR-0017
      khi hàng đẩy mở).
    - Hỏi-5: thứ tự code — mở `buildings.iso_region` toàn quốc (migration mới) trước PX2; sửa mã căn S06 và khoá gộp căn ngay sau
      GCM1; ghi thẳng cột, `mappings.yaml`, sync-cloud gộp vào DA0 và DN4.
    Sửa văn bản (CONTEXT, ADR-0011 Qđ 2, ADR-0013 §2, ADR-0016 §1/§3/§7) theo hàng DA0.
    Cùng ngày Mạnh «phê duyệt cả 4 khuyến nghị câu hỏi» của `danh-ba-du-an-0811.md` §0: thêm Q3 phần còn lại (thu thử S09 đúng Ocean Park 1
    và Grand Park, ≤ 60 lời gọi, rồi mới thu toàn bộ) và Q4 (làm với dữ liệu sẵn có trước: DA1, DS2+, DA2, chưa thu mới). Trần/nhịp
    §8.2 cho S09 toàn bộ và S07 chờ chốt riêng.
    Sau đó Mạnh chốt nguyên tắc: «Phần thu thì tôn trọng giải pháp của ZCode, chỉ hỗ trợ khi ZCode không thể thực hiện hay không hiệu
    quả». Trần, nhịp, đường thu (kể cả cách xử robots.txt của S09) do ZCode đề xuất và chọn; Claude chỉ góp ý và giữ phía sau `stg_*`.
    Kế hoạch: `docs/plan/ke-hoach-danh-ba-du-an-0811.md` §8.
    Nhãn dự án theo vòng đời (Mạnh «Theo khuyến nghị», 08/11): một nhãn «Dự án» không đổi; trạng thái là huy hiệu «Sắp mở bán», «Đang mở
    bán», «Đã bàn giao» từ RESO `DevelopmentStatus` cộng extension `SalesStatus`, `HandoverDate`. URL, tìm kiếm và bộ lọc không đổi theo trạng thái.
    Kế hoạch thi công bản 2 (Mạnh «Theo khuyến nghị», 08/11): (1) cặp nối dự án do máy đề xuất, đội ops duyệt trên thẻ, cặp cùng căn cứ duyệt
    loạt bằng «thẻ luật», Mạnh xem mẫu; (2) mở thu toàn bộ S09 khi S09 phủ ≥ 50% trong 282 dự án S06 và phân giải ≥ 70% mã toà S03 ở hai dự
    án thử; (3) dự án hiện trên Invest khi có ít nhất một nguồn danh mục **đã qua thẻ luật** (sửa bởi mục 44 Hỏi-1, 11/11) hoặc đã
    người duyệt cặp nối, có xã/phường, và có tin đang rao hoặc quỹ căn chủ đầu tư. Hàng việc: `docs/plan/ke-hoach-danh-ba-du-an-0811.md` §5 (giám sát đặt mã chính thức).
    Mốc S09 hai thước (Mạnh, 08/11: «Điều quan trọng nhất của tôi là nguồn S03», chọn «cả hai»): nấc 1 thu S09 cho các dự án S03 nói
    tới khi phủ đo trên bài S03 ≥ 50% và phân giải ≥ 70%; nấc 2 thu toàn bộ khi thêm phủ 282 dự án S06 ≥ 50%. Số sơ bộ: thước S03 ≈ 99%,
    thước S06 ≈ 4,6% (S09 là danh mục Hà Nội). Hàng DA10, DAZ2.
    Đường thu toà S09 (Mạnh, 08/11: «Dùng đường API, Trang Chủ đầu tư, Tìm từ Google Search để có thêm nguồn»; «Có ở đây là dùng
    qua API»): đường công khai cộng S08 mới phân giải 51% mã toà S03 (thiếu toà Grand Park, Zurich OP1). Để tăng, dùng cả ba đường:
    đường API mà robots.txt của S09 cấm (chỉ danh sách toà của các dự án S03 nói tới, một lần, không quỹ căn, raw local, ZCode chọn
    trần và nhịp; vòng `claudedp-0811-13`), trang chủ đầu tư, và tìm kiếm web. Quỹ căn S09 qua đường cấm vẫn chưa được duyệt.

40. **Danh bạ dự án thông tin toàn diện** (09/11, Mạnh «Theo khuyến nghị»; bản phạm vi `docs/plan/pham-vi-danh-ba-du-an-toan-dien-0911.md`,
    nghiên cứu ở kho tri thức riêng `wiki/chu-de/danh-ba-du-an.md`): kế hoạch 08/11 phủ định danh và gắn tin; phần thông tin của chính dự án
    (bảy nhóm: danh tính, vị trí, phân loại và quy mô, pháp lý, tiến độ, sản phẩm sơ cấp và giá, mô tả và media) làm theo hàng mới.
    - Q1: chỗ ghi thuộc tính dự án và phân khu (resource `Subdivision`, `Complex`) tách khỏi DA11 thành **DA15**, không chờ thu S07.
    - Q2: người được tạo nút dự án, toà từ bằng chứng tin (**DA18**); toà ứng viên chưa cấp UPI tới khi người duyệt.
    - Q3: quỹ căn chủ đầu tư S08 thành **tin sơ cấp** (**DA17**, extension `MarketTier`), giữ mục 39 Hỏi-3: không vào danh sách Bán,
      thước giá, metrics.
    - Q4: khảo sát nguồn nhà nước (**DAZ4**) mở ngay, gồm mã định danh nhà ở và công trình theo NĐ 357/2025 (hiệu lực 01/3/2026). Mã nhà
      nước là bí danh, không thay UPI; toà ghi ở RESO `BuildingId`.
    - Q5: **độ đủ hồ sơ** (**DA20**) là thước «toàn diện», cạnh DA14. Mốc M2: ≥ 80% dự án S08 và 100% dự án S03 nói tới đủ năm nhóm đầu.
    - Q6: toà cho hay cấm thuê ngắn hạn (RESO `ShortTermRentalAllowedYN`) vào mục chờ DA28.
    Kiểm RESO DD 2.1 (09/11): thêm field chuẩn bị sót (`BuildingId`, `ShortTermRentalAllowedYN`, `LeaseRestrictionsYN`,
    `CertificateOfOccupancyYN`, `ParcelNumber`, `Zoning`, `CommonInterest`, `AssociationName`…); bỏ extension `BalconyDirection` (dùng
    `direction_faces` của GN1) và `BuildingFootprintArea` (dùng `FoundationArea`); không điền `SourceSystemName`, `OriginatingSystemName`
    (là tên nguồn thật, tầng A). Hàng mới: DV1, DA15–DA20; mục chờ DA21–DA28; sửa lời DA3, DA4, DA8, PX2, DA10, DA11, DN4, DA13.
    Ba câu của phiên Định vị S03 (Mạnh xác nhận «Đúng», 09/11):
    - Q7: tin nhóm một dự án chỉ nhận dự án «suy ra» và tính B2 khi quy ước nhóm đạt ≥ 95% trên mẫu GC0 của nhóm (hàng GCQ2).
    - Q8: người bán lặp lại (≥ 3 tin đã biết dự án, ≥ 80% một dự án) cho phát biểu dự án `inferred`, chỉ cho tin không có tín hiệu
      khác; đo kiểm bỏ-một mỗi ngày, tụt dưới ngưỡng thì tắt. Chưa có hàng; phiên Định vị S03 đề xuất DV2.
    - Q9: phường kế thừa từ dự án tính là phường thật, mang nhãn «suy ra từ dự án»; DA9 gộp trước hoặc cùng DF7 (DF7 đứng trên DA9).
41. **Định vị và gom tin S03** (10/11, Mạnh «Đồng ý cả 7»; bản phạm vi `docs/plan/pham-vi-dinh-vi-gom-tin-s03-1011.md`, phân tích ở kho tri
    thức riêng `wiki/chu-de/dinh-vi-gom-tin-s03.md`): mất giá trị của S03 nằm ở bước đọc bài, trước khi có tin. Định vị và tách căn làm ở
    mức bài, trước khi gom; khớp danh bạ (B2, B3) làm sau khi có tin; bước thu chỉ giữ ngữ cảnh. Ba trong bảy câu đã ghi ở mục 40 (Q7, Q8,
    Q9); bốn câu còn lại:
    - Q1: hai môi giới rao cùng một căn là **hai tin**, nối vào cùng căn ở bậc Gắn căn (ADR-0013), không gộp ở bậc Tin.
    - Q2: cùng người đổi giá cùng căn là **một tin**; giá cũ vào lịch sử giá, giữ tín hiệu tăng, giảm giá (**GT6**).
    - Q3: rổ hàng và bảng giá quảng cáo khi chưa tách được thành căn **không tính vào số tin trên cổng**, đếm riêng ở Ops (**GT8**, tới
      khi PL18 E2 tách rổ).
    - Q4: Haiku được chạy trên đường ống để **đề xuất** gom (nghi gộp nhầm, nghi cùng căn → thẻ duyệt) và gom mù một mẫu mỗi tuần làm
      **thước** (GT4), trong trần tiền PL34. Opus, Sonnet chỉ làm thước ngoài đường ống; luật ba model của luật 6 không đổi. Luật 7 giữ:
      model không vào khoá gom, không ghi vào tin.
    Số đo nền (audit 09–10/11): trong tin có nhiều bản chữ khác nhau, gộp nhầm 25% [17–35%] (đọc tay), 15% [5–36%] (đồng thuận hai
    model lớn); tách nhầm 2–4%; Haiku gom mù gộp đúng 98% [88–100%]. Hàng mới: GT5–GT8, DV2–DV5; sửa lời GT4 (thành thước, T2), PL18
    (E2 tách rổ lên đầu).
    **DV4** `tang-tren-tin-s03` (11/11, Mạnh duyệt Cổng Phạm vi và kế hoạch): tầng của tin S03 qua phát biểu có trích dẫn, migration
    095 — số tầng → `floor_raw` (RESO `UnitFloorLocation`, tra DD 2.1), dải «tầng thấp/trung/cao» → extension `floor_band`
    (`lower`·`middle`·`upper`, không có cột); 747 tầng S06 giữ bằng phát biểu legacy; DQ `s03-floor-fill`. DV4 nhận trọn phần tầng
    của SV2; SV2 khi nối lại chỉ còn hướng và phải giữ hai trường tầng trong CHECK. Áp 095 lên máy thu là lời riêng của Mạnh.
    **DA2** `truong-du-an-tren-tin` (12/11, Mạnh duyệt Cổng Phạm vi và kế hoạch, T3): migration 096 — tin (resource Property) nhận
    phát biểu `project_node_id` (RESO `SubdivisionName`, id nút `project`), `subzone_node_id` (extension, id nút `subzone` hay ba nút
    `building` Grand Park tới DA1) và `area_id` (phường, trước chỉ ở Building); nhãn sổ «Phường». Chỉ phát biểu, chưa dựng cột,
    bộ phân xử không đổi — GCQ2, DA9 đọc phát biểu. Migration sau phải giữ hai trường trong CHECK. Áp 096 lên máy thu là lời riêng của Mạnh.
42. **Căn giá tốt theo vị trí** (09/11, Mạnh «Chốt theo đề xuất»; bản phạm vi `docs/plan/pham-vi-can-gia-tot-vi-tri-0911.md`, phân tích ở
    kho tri thức riêng `wiki/chu-de/can-gia-tot-vi-tri.md`): «giá tốt» = giá/m² nằm trong **20% thấp nhất** của nhóm so sánh, so với
    **trung vị**. Nhóm = nút vị trí sâu nhất đủ căn (toà → phân khu → dự án → phường) × loại hình × bán/thuê, thêm số phòng ngủ khi nhóm
    vẫn đủ; tầng, hướng, view, nội thất là bộ lọc, không chia nhóm. Chấm sẵn ở pipeline (luật 10), app và API chỉ đọc; LLM không quyết điểm.
    - Q1: nhãn «giá tốt» chỉ từ **cấp dự án trở xuống**; nhóm cấp phường gắn «rẻ trong phường».
    - Q2: nhóm từ **10 căn** mới gắn nhãn; 5–9 căn chỉ hiện số; dưới 5 không chấm.
    - Q3: giá tốt = top 20% **và** thấp hơn trung vị **từ 5%**; trần 35% → «Cần xác minh» giữ nguyên.
    - Q4: trung vị tính **chung P1 (S03, S05) và P2 (S06)**, mỗi căn một phiếu.
    - Q5: **CG8** (so cùng loại hình ở `/ops/deals` và `/v1/deals`) làm trước mọi hàng khác, tách khỏi PL26.
    - **Sửa 14/11 (mục 48, QĐ4):** tin thuê thiếu m² so **giá thuê/tháng theo số phòng ngủ** trong nhóm thay giá/m²; tin thuê có m²
      và tin bán giữ giá/m². QĐ3: căn đạt chuẩn lên Invest do máy tự hiện, chưa dựng rào.
    Số đo nền (DB máy thu 09/11): thước hiện nay gộp mọi loại hình theo phường, trung vị giá/m² căn hộ thấp hơn trung vị cả phường 45,5%
    (127 phường), nên căn hộ đúng giá hiện «rẻ» khoảng 45% cả trên API công khai. Ở cấp phường p20 thấp hơn trung vị 17,6%, ở cấp dự án
    5,3%. Hàng mới: CG8–CG14; viết lại CG3 (tra theo vị trí bất kỳ); CG2, CG4 chuyển khỏi hàng, CG9 gánh; CGP1 giao cùng CG11.
43. **Bảng Yêu cầu** (10/11, Mạnh «Đồng ý theo khuyến nghị»; bản phạm vi `docs/plan/pham-vi-bang-yeu-cau-1011.md`, phân tích ở kho tri
    thức riêng `wiki/chu-de/bang-yeu-cau.md`): Yêu cầu (bài người cần thuê, mua trong nhóm S03, S05) thành bảng có cấu trúc, xem và ghép
    ở Ops; Invest chỉ có chỉ số tổng hợp. Tiêu chí dùng lại trường RESO phía bán (`ListPriceLow` cho đầu dưới ngân sách); cặp Yêu cầu ↔
    tin rao theo ContactListings, người bấm, máy không gửi gì (luật 7).
    - Q1: nối bảng `inquiry_records` (nhánh `feat/bang-yeu-cau`, đã ký 30/10) **ngay**, ý định từ luật `laYeuCau` cộng nhãn model đọc
      tin, lớp cao nhất thắng; **không chờ PL5**, Kev thêm vào sau. AC-4, AC-7 của hồ sơ đã ký sửa theo.
    - Q2: thêm **gom mềm 7 ngày** theo người đăng · dự án · dịch vụ · số phòng · ngân sách ± 15%; bảng giữ khoá theo người và chữ, chỉ
      số đếm theo nhu cầu đã gom và luôn kèm số bài.
    - Q3: người đăng Yêu cầu là **tầng C** như người bán: chỉ hiện trên Ops, nối `/ops/people`, SĐT chỉ qua «Xem số»; không lên Invest.
      Ghi thành sửa đổi ADR-0007 cùng PR của YC5.
    - Q4: Invest **chỉ có chỉ số tổng hợp** theo dự án × số phòng, nhãn «ước từ bài nhóm», bật sau **4 tuần** đo trên Ops; không có
      từng Yêu cầu.
    - Q5: Yêu cầu **hết hạn sau 7 ngày** không có bài mới cùng nhu cầu (nghỉ, không xoá; đăng lại thì mở lại).
    Số đo nền (DB máy thu 10/11): 11.616 bài Yêu cầu S03, luật bỏ sót thêm khoảng 1.300 bài viết tắt; số phòng đọc được 96%, ngân sách
    73%, dịch vụ suy được 86%; dự án theo tên nhóm 42%, phường 0,1%; 670 người đăng, 317 người viết 94% số bài; gom theo người và chữ
    còn 4.832. Hàng mới: YC0–YC8 (YC1 sửa bộ đọc ngân sách đi trước YC0). SH12 (tín hiệu cầu, chờ Q8b) nay do YC7, YC8 gánh.
44. **Mô hình dòng chảy danh bạ dự án** (11/11, Mạnh «Theo khuyến nghị» cả năm câu Hỏi-1..Hỏi-5; căn cứ
    `docs/architecture/mo-hinh-danh-ba-du-an.md` bản 2, §7): bản song song của `mo-hinh-pipeline-mot-can-nha.md` (mục 32) cho
    **bản ghi nguồn → dự án** — tám chặng D1–D8, khuôn chung bản ghi nguồn, căn cứ đề xuất cặp K1–K5, phân xử thuộc tính, đo hằng ngày.
    Phần lớn ghép từ ADR-0016, mục 38–40, DAZ4; điều mới chỉ ở năm câu:
    - Hỏi-1: bản ghi danh mục không khớp nút nào thì máy **đúc nút ứng viên** hàng loạt; nút chỉ được nối tin và lên Invest sau khi qua
      **thẻ luật theo nguồn** (Mạnh xem mẫu) hoặc người duyệt. Thêm vào DA18. **Siết** điều kiện Invest ở mục 39: «có nguồn danh mục»
      thành «có nguồn danh mục đã qua thẻ luật».
    - Hỏi-2: điểm do nguồn danh mục công bố (S07 trong trang, S08 trong bản đồ nhúng) làm **điểm dự án**, ghi nguồn S0x; không gọi dịch
      vụ định vị bên ngoài. Thêm vào DA16. Đa giác, tâm từ OSM vẫn thuộc mục chờ DA21.
    - Hỏi-3: thêm **mức hồ sơ dự án** M0–M5 (Có tên → Có nguồn → Có xã → Đối chiếu ≥ 2 nguồn khớp → Có pháp lý từ nguồn nhà nước →
      Đang bán) vào DA20, là thước phụ ở Ops cạnh độ đủ bảy nhóm; không thành north star; mã M, khác bậc B0–B5. CONTEXT thêm thuật ngữ.
    - Hỏi-4: thu danh mục S07 (**DAZ3**) **trước** DA3, ưu tiên Hà Nội và HCM thay cho «dự án có tin mà chưa nối»; bỏ DA3 khỏi
      `dung_tren` của DAZ3. Thu chậm (≥ 10 s/trang, ~16 giờ) theo giải pháp ZCode.
    - Hỏi-5: **khuôn chung bản ghi nguồn** (§1.1) làm trong DA3, không mở hàng riêng.
    Theo §6 (đối chiếu mã): DA3 kèm migration mở `registry_aliases`, `registry_events` (055) cho nút dự án và nguồn S10–S15.
    Sửa lời hàng: DA3, DA16, DA18, DA20, DAZ3. Không hàng mới.
45. **Kiểm kê danh bạ dự án: trang gốc ↔ dữ liệu** (11/11, Mạnh «Theo khuyến nghị» cả sáu câu Q1–Q6; căn cứ: bản kiểm kê local
    ngày 11/11 (research-local, không vào kho vì có ảnh trang gốc)). Phát hiện chính:
    - Mất lớn nhất ở bước **raw → stg**: lớp dự án S08 (177 dự án: địa chỉ, chủ đầu tư, điểm 174/177…) không bảng nào đọc;
      S09, S10, S11 có raw nhưng chưa có bảng stg.
    - **0 phát biểu cấp dự án**; bảng nối S08 mới nối **8/177** dự án (vào 2 nút), 27 dự án mới chưa có trong bảng nối.
    - App **chưa có trang danh bạ, chưa có trang dự án** (Ops không có mục, Invest không có route).
    Sáu câu đã duyệt:
    - Q1: thêm màn «Hồ sơ đối chiếu trường × nguồn» cho từng dự án (mỗi ô có giá trị, ngày snapshot, trạng thái khớp/lệch/trống;
      nút mở trang gốc chỉ ở máy thu). Sửa DA20, DN2.
    - Q2: hàng stg cấp dự án S08 (**DA30**, đã có) đứng trước DA3. Sửa ghi chú DA30, DA3; `dung_tren` của DA3 thêm DA30.
    - Q3: S10, S11 vào stg đã có mã (DA29, DA24a); mở rộng DA16 sang S11 (pháp lý, quy mô), DA16 đứng trên DA24a. S10 đi cùng DA17.
      Sửa DA16, DA17.
    - Q4: S09 lấy toà từ trang công khai (dữ liệu nền của trang có 115 toà Ocean Park 1, 61 toà Grand Park, kèm ngày bàn giao từng
      toà); đóng DAZ1 với số đo mới, việc thu là làn ZCode. Sửa DAZ1.
    - Q5: bản ghi nguồn cấp lô/toà (S11: Ocean Park 1 là 4 bản ghi cấp lô, tên pháp lý khác) nối vào toà/phân khu có sẵn qua thẻ
      từng cặp; đủ 20 mẫu thì viết thẻ luật. Cùng DA3: quy ước giá trị rỗng giả («Đang cập nhật», «--», «0»), nối lại S08 theo
      snapshot mới. Sửa DA3.
    - Q6: lượt thu S10 kế tiếp lấy thêm danh mục dự án (id → tên), làn ZCode. Sửa ghi chú DA29.
    Mục chờ DA22 thêm ghi chú: 3/3 mẫu lệch tên chủ đầu tư, đo lệch ngay khi có stg; chưa chuyển thành hàng. Không hàng mới.
46. **Kho tư liệu dự án, ảnh có vòng đời, sao lưu mã hoá** (11–12/11, Mạnh chốt QĐ1–QĐ17 ở phiên bàn lưu trữ ảnh và tư liệu;
    căn cứ: bản quyết định và bản phân tích local ngày 11/11 ở research-local, không vào kho). Mỗi QĐ: lời Mạnh, cách hiểu, điều
    chưa chốt:
    - QĐ1: máy thu giữ **kho tư liệu** của dự án và chủ đầu tư (media, tài liệu bán hàng, văn bản pháp lý, hợp đồng mua bán) làm
      nguồn tư liệu cho người dùng. Mạnh «Đồng ý, chỉ công khai»: chỉ tài liệu công khai; hợp đồng chỉ bản mẫu, hợp đồng đã ký có
      thông tin người mua thì không thu, hoặc che hết trước khi lưu.
      **Sửa đổi 18/11 (đảo phần người mua, hàng ZC12).** Phiên điều phối liên làn, giờ UTC: 09:25:27Z Mạnh hỏi «Hiện nay ảnh khi thu
      mình có giảm kích thước hay không? Và các file media và tài liệu đi kèm?», trợ lý trả lời giấy tờ người mua «Không lưu tệp, chỉ
      ghi là đã bỏ qua»; 09:34:26Z Mạnh gõ «Lưu luôn hợp đồng và giấy tờ người mua»; 09:35:20Z trợ lý hỏi «Lưu hợp đồng và giấy tờ
      người mua theo cách nào?»; 09:36:13Z Mạnh chọn «Kho riêng, xoá được». Tức: hợp đồng đã ký và giấy tờ người mua lưu ở kho riêng mã
      hoá trên máy thu, ngoài raw snapshot; không cloud, không model, không cổng, không kênh; xoá được từng tệp, có sổ xoá. Chưa chốt,
      hỏi ở Cổng Phạm vi của ZC12: sao lưu ngoài máy, hạn giữ, ai được mở tệp, ý kiến pháp lý, tải lại tệp đã xoá ngày 12/11.
    - QĐ2: **video thu thử 2 tuần có trần dung lượng** (Mạnh «Thu thử có trần»); video vượt trần chỉ ghi đường dẫn và vài khung
      hình. Số trần chốt ở QĐ14. Chưa chốt: giữ bản gốc, bản nén hay chỉ khung hình — hết 2 tuần đo rồi trình.
    - QĐ3: **bản sao lưu mã hoá** (Mạnh «Cho, khoá giữ ở máy», trả lời câu «Có cho một bản sao lưu đã mã hoá ra kho ngoài máy
      không?»). Tầng A được rời máy **chỉ** trong bản sao lưu đã mã hoá ngay trên máy thu; khoá chỉ ở máy thu và một bản Mạnh giữ
      riêng, không lên cloud, kho git hay kênh nào. Phạm vi bản sao lưu: raw snapshot, kho gốc ảnh và tư liệu, bản dump DB. Mọi chỗ
      khác tầng A giữ nguyên. Sửa đổi ADR-0007 (mục «Sửa đổi 2026-11-11»), AGENTS luật 6 và `.claude/rules/pii-spl.md`. Chưa
      chốt: cách Mạnh giữ bản khoá riêng, lịch chạy, phép thử khôi phục.
    - QĐ4: **ảnh thu nhỏ trên cloud đặt ở Supabase Storage đang có** (Mạnh «Kiểm tra gói supabase và vercel trước», rồi «Đặt ở
      Supabase»). Hai thùng: thùng kín cho ảnh Ops (vai `ops` trở lên, xoá sau 90 ngày, trần 5 GB theo mục 18) và thùng công khai
      cho ảnh bìa, ảnh dự án Invest. Chỉ lớp dẫn xuất lên cloud; không mở thêm R2. Tạo thùng và chính sách truy cập là thay đổi cloud
      thật, xin Mạnh duyệt lúc làm hàng.
    - QĐ5: **bản sao lưu mã hoá đặt ở Backblaze B2**, tài khoản riêng tách khỏi Supabase (Mạnh «Tách, dùng B2»), để bản sao lưu không
      chết cùng bản chính. Mạnh đã tạo tài khoản; còn phía Mạnh: thùng kín, khoá ứng dụng giới hạn theo thùng, đặt ở tệp ngoài kho
      trên máy thu. Chưa chốt: lịch chạy, thử khôi phục định kỳ, có bật khoá chống xoá (Object Lock) không.
    - QĐ6: **kho gốc theo băm nội dung làm sớm**, không chờ máy mới (Mạnh «Làm sớm»). Mỗi tệp một bản đặt tên theo sha256, bất biến;
      manifest ghi mỗi lần gặp; dùng chung cho ảnh, tư liệu, video. Luật 1 giữ: chỉ đổi cách sắp xếp, có bảng đối chiếu đường dẫn
      cũ → mới. Bước chuyển kho cũ chỉ chạy sau khi có bản sao lưu đã thử khôi phục đạt, và xin Mạnh duyệt riêng.
    - QĐ7: **ảnh S06 tải tối đa 8 ảnh mỗi tin** (Mạnh «Tải tối đa 8 ảnh»; trợ lý khuyên 3). Ảnh thứ 9 trở đi chỉ ghi đường dẫn; ảnh
      S06 lên Invest vẫn phải xem mẫu dấu tên nguồn trước. Chưa chốt: có tải bù ảnh của tin đã thu không.
    - QĐ8: **ảnh có vòng đời** (Mạnh «Cho xoá có hạn»). Gom ảnh gần giống về căn bằng pHash, mỗi căn một bộ ảnh chọn lọc. Giữ lâu dài:
      ảnh thu nhỏ, dấu vân tay, ảnh gốc của bộ chọn lọc và của dự án, tư liệu theo phiên bản. Ảnh gốc còn lại xoá sau một hạn tính
      từ khi tin gỡ, mỗi lần xoá ghi sổ. Sửa luật 1 theo nghĩa hẹp (AGENTS luật 1). Chưa chốt: con số hạn giữ (sau 2 tuần đo), số
      ảnh gốc giữ mỗi căn, có áp cho S03 như S06 không.
    - QĐ9: **Invest cho tải nguyên tệp tư liệu dự án** (Mạnh «Cho tải tệp»; trợ lý khuyên chỉ hiện dữ kiện). Trong phạm vi QĐ1; mỗi
      tệp qua bước soát có người duyệt ở Ops trước khi công khai; tệp in tên hay dấu nguồn thu không lên nguyên trạng. Đã nêu rủi ro
      bản quyền và băng thông. Chưa chốt: tải có cần đăng nhập không, có xin ý kiến pháp lý trước khi mở không, xử tệp có dấu nguồn.
    - QĐ10: **tệp tải trên trang dự án lấy từ Supabase, Google Drive chỉ là cửa nạp tệp cho đội** (Mạnh «Supabase, Drive nạp»). Kho
      gốc ở máy thu, bản sao lưu ở B2; Drive không phục vụ tải, không là kho chính; bản gốc chưa soát không lên Drive ở dạng đọc
      được. Chưa chốt: tài khoản giữ thư mục nạp, ai được thả tệp, nhịp kéo; thư mục nạp cần mã S0x và mục DATA-CONTRACT.
    - QĐ11: **thu tư liệu dự án từ nhóm S03 trước**, S11, S10, S08, S07 sau (Mạnh «Nhóm S03 trước»; trợ lý khuyên S11). QĐ13 làm rõ.
    - QĐ12: **sửa lỗi tải ảnh S03 trước khi thêm nhánh thu tệp** (Mạnh «Sửa lỗi trước»); lượt đếm tệp không phải chờ. Chưa chốt
      trong bản quyết định: ngưỡng «đã sửa xong» (đề xuất lỗi dưới 5% trong 3 ngày liền), có tải bù ảnh đã lỗi không.
      Bổ sung 11/11 (Mạnh «Theo đề xuất»): ảnh chat cũ của S03 hỏng vì máy chủ ảnh (host) — **chấp nhận mất**; không dùng phiên
      đăng nhập, không sửa plugin kênh, ghi là lỗi vĩnh viễn, không thử lại; ngưỡng xong giữ dưới 5% trong 3 ngày liền, không tính
      các host đã chấp nhận mất.
    - QĐ13: **thu tư liệu sau các link Drive mở công khai mà bài S03 dẫn tới, trước S11** (Mạnh «Thu link Drive trước»); làm rõ
      QĐ11 sau số đo (tệp gửi thẳng trong nhóm chỉ 14, tư liệu nằm sau link Drive). Ba giới hạn: chỉ link ai có link cũng xem
      được, không xin quyền, không đăng nhập; đếm trước rồi mới tải; soát từng tệp trước khi lên Invest. Chưa chốt: đi sâu bao
      nhiêu tầng thư mục, link chết có ghi lại để hỏi người đăng không.
    - QĐ14: **trần thu thử video: 20 GB cả đợt, 300 MB mỗi tệp** (Mạnh «Đồng ý trần này»), chốt số cho QĐ2; vượt trần chỉ ghi
      đường dẫn và vài khung hình.
    - QĐ15: **chạy bản sao lưu mã hoá lên B2 luôn, không chờ ổ ngoài** (Mạnh «Chạy B2 luôn»). Khoá sinh trên máy thu; lượt gửi đầu
      chỉ chạy sau khi Mạnh xác nhận đã cất bản khoá (bước chặn trong job; không dán khoá vào hội thoại, kho git, Drive). Bản B2 đã
      thử khôi phục đạt là điều kiện cho bước chuyển kho (QĐ6) và job xoá ảnh (QĐ8). Chưa chốt: Mạnh cất bản khoá ở đâu, lịch
      chạy, Object Lock và thời hạn (không dài hơn hạn giữ ảnh của QĐ8).
    - QĐ16: **lượt tải link Drive S03 đầu tiên: tải hết trừ PSD, dừng ở trần 5 GB** (Mạnh «Bỏ PSD»); bỏ biểu mẫu Forms; video tính
      vào trần QĐ14. Trần sửa ở QĐ17.
    - QĐ17 (12/11): **nâng trần đợt tư liệu Drive S03 lên 15 GB** (Mạnh «Nâng trần»), đủ cho tài liệu và ảnh của 3.554 tệp đã liệt
      kê; tài liệu trước, ảnh sau; vẫn bỏ PSD; video vẫn vào trần QĐ14; gặp dấu xác minh của Drive thì dừng và nghỉ, không vượt.
      Bổ sung 11/11 (Mạnh «Theo đề xuất»), giữ ở 12/11: tệp mà Drive trả trang cảnh báo không quét được virus **được bấm xác nhận
      để tải, chỉ với tệp ≤ 300 MB**; tệp trên 300 MB chỉ ghi mục bỏ; tệp tải về để ở máy thu, không mở, không chạy. Trần 15 GB
      áp cho cả đợt Drive.
    Số đo căn cứ (máy thu, 11/11): 34.063 ảnh, 8,8 GB; 73% là bản trùng; 26,6% lượt tải ảnh S03 lỗi lúc thu; chưa có bản sao lưu ảnh
    nào; chi phí lưu trữ khoảng 0–5 USD/tháng.
    Còn mở: các điều «chưa chốt» ở từng QĐ. Thứ tự đề xuất: hàng sao lưu B2 → kho theo băm → vòng đời ảnh, kho tư liệu và video.
    Chưa cắt hàng.
47. **Lịch thu tự động, ưu tiên tăng thu** (12/11, Mạnh «Đồng ý với các lời khuyên ở 6 câu»; căn cứ: bản rà soát lịch thu local
    ngày 12/11 ở research-local, không vào kho). Nguyên tắc Mạnh nêu: «Nếu chưa có đặt lịch trước, tính năng sau. Nhưng ưu tiên giai
    đoạn này tăng thu» — nguồn nào chưa có lịch thì đặt lịch trước, tính năng làm sau; giai đoạn này ưu tiên tăng lượng thu. Đường
    thu, trần và nhịp cuối cùng vẫn do làn ZCode chọn; gặp 403, 429 hay trang thử thách thì dừng lượt, không vượt lớp chặn.
    - S02: Mạnh tự đăng nhập lại phiên thu (tầng A, chỉ ở máy); nguồn trả 401 từ 29/10. Thực tế 12/11: Mạnh đã đăng nhập lại; lượt
      kiểm lại do làn ZCode.
    - S06: bật các vùng đang nháp. Thực tế 12/11: hai vùng đã bật sau khi đo thử; vùng thứ ba giữ nháp vì nguồn không có mã vùng
      riêng, chờ transform gán tỉnh theo từng tin.
    - S05: bật lại, 2 lượt/ngày thay vì 4; đo chi phí một tuần rồi quyết tiếp.
    - S10: một lượt mỗi tuần, giờ hành chính, bằng phiên của Mạnh; hết phiên thì dừng, không tự đăng nhập. Đây là lời chấp nhận rủi
      ro tài khoản.
    - S07: ba lượt/ngày; trần 100 lời gọi mỗi lượt do liên làn đặt (khuyến nghị trình Mạnh là 150). Thực tế 12/11: nguồn chặn,
      bộ thu tự nghỉ 24 giờ.
    - Gỡ dịch vụ model cục bộ bị trùng trong launchd (bật lại liên tục vì trùng cổng), giữ bản «gate». Đã gỡ 12/11.
    Hàng «lịch thu trên Ops» (xem đủ job, mã thoát, bật/tắt, đổi nhịp từ `/ops/collections`) mới là đề xuất, chưa cắt.
48. **Mỏ neo đợt: «ở dự án B, tháp X, tầng A — căn nào giá tốt nhất»** (14/11, Mạnh «Đồng ý theo khuyến nghị» cho chín quyết định
    QĐ1–QĐ9; quyết định nguồn S16 cùng ngày; S09 ngày 13/11; bản phạm vi `docs/plan/pham-vi-mo-neo-1411.md`, căn cứ ở kho tri thức
    riêng `wiki/dot/mo-neo-1411.md`). Nguyên văn: «Đồng ý theo khuyến nghị, mục 2 lên invest chưa cần rào, rào chỉ dựng sau khi rõ
    tôi trải nghiệm thực tế và đánh giá lại nếu cần thiết. Về giá thuê thông lệ thị trường đang so với nhu cầu như giá căn 2pn, 1pn
    đây cũng là cách so nếu chưa có m2. Cũng bỏ rào sau khi lên thực tế đánh giá.»
    - **Mỏ neo và ba nhịp** (QĐ9): nhịp 1 cấp dự án trên Ops (mốc MN1) → nhịp 2 cấp toà ở Ocean Park 1 và Grand Park (MN2) → nhịp 3
      tầng, ngoài hai khu, lên Invest (MN3). Thước chính: số tin căn hộ đang rao được xếp hạng giá từ cấp dự án trở xuống và hiện
      trên màn (14/11: 0). Việc đang làm giữ nguyên, xếp theo mỏ neo. Chỉnh lộ trình: tách DA3 hai lát, lát mỏng DA32 đi trước (QĐ5), tự mở
      `registry_aliases` cho nút dự án bằng migration 100; DS2 đứng thẳng trên DA32, DA7 rời đường găng (GS quyết 14/11 theo mục 44
      Hỏi-1);
      PL20 thành nhịp toà, trục và căn ở PL36 (QĐ6); hàng nạp S16 DA33 (QĐ7). QĐ1, QĐ2 (lời ghi thật DV6 rồi DA5, sao lưu và chạy
      thử lại trước) và QĐ8 (mở ngay CG9, gộp DA6) là việc vận hành, không vào lộ trình.
    - **QĐ3 — lên Invest chưa dựng rào**: căn giá tốt lên Invest do máy tự hiện. Bỏ bước «gọi thử mẫu, đạt mới mở» và bỏ việc giấu căn
      rẻ quá 35%; rào chỉ dựng sau khi Mạnh dùng thật và đánh giá lại. Giữ nghĩa «giá tốt» ở mục 42 (20% thấp nhất, dưới trung vị từ
      5%, nhóm từ 10, từ cấp dự án trở xuống) vì đó là định nghĩa nhãn; căn rẻ quá 35% vẫn hiện với nhãn «Cần xác minh»; giữ dấu
      «chưa xác minh» / «đã xác minh», dòng «so với N căn, thấp hơn trung vị X%» và thước đang dùng. CG7, CG14 không còn chờ
      CG5 → CG6; CG5, CG6, CG13 chạy song song.
    - **QĐ4 — thước tin thuê** (sửa mục 42): tin thuê thiếu m² so giá thuê/tháng theo số phòng ngủ trong nhóm (1PN với 1PN, 2PN với
      2PN), đúng thông lệ thị trường; tin thuê có m² và tin bán giữ giá/m². Cùng ngưỡng 20% và 5%, nhóm từ 10. Chưa dựng rào; đánh giá
      sau khi lên thật. Giao ở CG10, CG11.
    - **Nguồn S16** (14/11, Mạnh «Cả phần đăng nhập»; «Phần đăng nhập là mã chính từ chủ đầu tư, nên sự tin cậy cao»): danh mục do
      một chủ đầu tư tự công bố. Lời «Cả phần đăng nhập» trả lời câu «đưa dữ liệu S16 có sẵn vào đường ống tới đâu», nên mọi phần
      đã có — danh mục, tin rao và mã căn lấy bằng đăng nhập — vào đường ống. Mã căn S16 là nguồn tin cậy cao nhất khi dựng cây
      toà → căn ở các dự án của chủ đầu tư đó, xếp trên S08 và trên mã suy từ tin S03. **Chưa có lời**: thu định kỳ bằng phiên đăng
      nhập; hiện mã căn lấy bằng đăng nhập lên cổng Invest hay API công khai; hiện tin rao S16 lên cổng — mặc định **chỉ nội bộ** tới
      khi Mạnh nói khác (**thay bởi mục 84**, 25/12: thông tin dự án S16 ra cổng và API; tin rao, giá, quỹ căn S16 vẫn chỉ nội bộ). Trường nguồn và tên thư mục bản thu mang tên thật nên chỉ ở máy thu; mọi thứ rời máy đổi về `S16`. Phiên
      đăng nhập, định danh tài khoản thu vẫn là tầng A (luật 6). Hàng DA33: bộ nạp `import-s16*` vào bảng stg là làn thu (ZCode viết,
      Claude duyệt hợp đồng); Claude viết migration 103 và phần từ stg vào danh bạ.
    - **Nguyên tắc thu chung** (14/11, Mạnh ở phiên liên làn): «nơi nào dùng API để thu được thì để làn thu thu nhanh và thu hết,
      nơi nào chặn thì tuân thủ, không làm máy móc quá».
    - **Nguồn S09** (13/11, Mạnh «Thu như vừa rồi, đó trách nhiệm của S09, nhiệm vụ của bạn là giao việc và kiểm tra kết quả và hỗ
      trợ»): thu định kỳ qua đường API (miền API riêng), trách nhiệm ở nguồn; không trình lại câu robots, điều khoản. Luật thu chung
      giữ: không đăng nhập, dừng khi gặp 403, 429 hay trang thử thách, không vượt chặn. Giữ bản thu ngày 13/11 kèm ghi chú phần meta
      bị sửa (bản thu bất biến, luật 1: ghi chú đi kèm, không ghi đè).
    Số đo nền (DB máy thu 14/11): tin căn hộ đang rao bán 11.716, thuê 24.900; nhóm dự án từ 10 tin phủ 5.082 tin bán và 6.710 tin
    thuê; tính thử ra 855 căn bán, 1.280 căn thuê đạt chuẩn «giá tốt» ở cấp dự án; 268 mã dự án S06 phủ 11.045 tin; tin thuê S03
    có m² 622/3.459; tầng có ở 17% tin bán, 6% tin thuê căn hộ S03. Hàng mới: DA32, DA33, DA34, PL36 và nợ RP1, FR1, PB1, IT4, IT6, IT5,
    CI3; sửa lời DA3, DA7, PL20, CG7, CG10, CG14, GC2, TN1. AGENTS.md không đổi: S16 chưa có trong luật 5, 6 nên không mâu thuẫn.
49. **Vận hành ổn định sau sự cố S03 đứt 34 giờ (13–14/11)** (14/11, phiên điều phối liên làn, Mạnh «Theo khuyến nghị» cho cả sáu
    việc ở §7 của `docs/ops/de-xuat-van-hanh-on-dinh-1411.md`; bản phạm vi `docs/plan/pham-vi-van-hanh-on-dinh-1411.md`, căn cứ ở kho
    tri thức riêng `wiki/dot/van-hanh-on-dinh-1411.md`). Sự cố: kênh S03 ngừng thu từ 13/11 00:54Z tới 14/11 khoảng 11:00Z, 0 bài.
    Máy phát hiện đúng lúc (heartbeat DOWN, bộ canh L6) nhưng không lớp nào đẩy tin tới người — cảnh báo chỉ nằm trong tệp log và
    một banner trên máy thu. Bộ tự khởi động lại của kênh hẹn lịch mà không chạy, rồi phiên mất hiệu lực nên phải quét QR lại.
    - **D1 — kênh đẩy cảnh báo**: issue trong kho riêng tư trên GitHub, mọi nội dung qua bộ chặn tầng A (`tier-a-guard`). Hàng VH1.
    - **P1 — watchdog tự khởi động lại gateway** khi bộ hẹn treo: trần 1 lần mỗi 6 giờ, chỉ khi mọi lớp lockdown xanh và không có
      lượt agent dở; không bao giờ tự quét QR, không đổi cấu hình. Hàng VHZ2 (làn thu).
    - **D2 — token chỉ-đọc cho dead-man** (GitHub Actions): đồng ý chủ trương; tạo và cất token do Mạnh làm theo quy trình secret,
      agent không cầm token. Hàng VH4 chỉ mở vòng khi đã có token.
    - **P2 — quy ước**: tài khoản thu S03 chỉ gateway dùng. Câu H1 (sáng 13/11 Mạnh có mở tài khoản ở nơi khác không) **chưa trả
      lời**. Việc của người, không vào lộ trình.
    - **Đăng nhập lại S02** (401 từ 13/11): việc tài khoản của Mạnh, không vào lộ trình.
    - **P3 — vá gốc bộ hẹn khởi động lại** cài vào runtime gateway theo quy trình `docs/ops/runtime-map.md`. Hàng VHZ3 (làn thu).
    D3–D8, R1, O1 trong quyền giám sát tự xếp. SLO độ tươi 72 giờ của S03 **giữ nguyên** (đã chốt, AU4); «nhịp sống» là thước riêng
    thêm vào (D5, hàng VH2). Mốc VHM1, thứ tự VH1 (D1) → VH2 (D5) → VH3 (D4) → VH4 (D2) → VH5 (D6) → VH6 (R1) → VH7 (D8) → VH8 (O1);
    làn thu VHZ1 (D3) → VHZ2 (P1) → VHZ3 (P3), VHZ4 (dòng chuẩn `AUTH FAIL [S0x]` của D7). Runbook một trang: §6 của tài liệu.
50. **Mạnh ở cổng, giám sát chịu hiệu quả lộ trình** (15/11, Mạnh gõ ở phiên giám sát: «Tôi muốn chốt lại luật, tôi chỉ xuất hiện ở
    các cổng, hiệu quả của lộ trình do bạn điều phối», rồi «Có, kèm luôn» cho câu về lời áp). Căn cứ: điều tra tiến độ chậm
    `docs/research/dieu-tra-tien-do-cham-1511.md`. Tới sáng 15/11 màn «Chất lượng từng chặng» vẫn báo 0 tin định vị, trong khi
    4.934/6.102 tin S03 đã mang dự án từ 14/11: ô trên màn nối vào bảng rỗng và không hàng nào trong lộ trình nối lại. Từ 05/11 gộp
    140 PR, khoảng 23 nằm trên chuỗi định vị → giá; 43 là sửa cái vừa làm; 42% lượt chấm bị trả; 182 câu hỏi tới Mạnh trong 10 ngày.
    - **Mạnh chỉ xuất hiện ở các cổng** (Phạm vi, 1.5, Bằng chứng, Đáng và phiên nghiệm thu).
    - **Giám sát chịu hiệu quả lộ trình**: đường găng, cắt và gom hàng, thứ tự gộp, số dãy; báo bằng con số trên màn.
    - **Hàng trên đường găng xong khi số trên màn đổi trên dữ liệu thật**, không xong ở «gộp».
    - **Chữ ký Cổng Bằng chứng kèm lời áp lên DB máy thu** những gì hồ sơ ghi đủ năm thứ (lệnh áp, số chạy thử, sao lưu, cách
      lùi, lệnh kiểm sau). Sửa câu «DDL và ghi dữ liệu thật cần lời riêng» ở các mục trước cho phần máy thu; cloud không đổi.
    - **Vẫn cần lời riêng**: tiền, DDL hay ghi dữ liệu trên cloud, xoá dữ liệu và việc không lùi được, sửa luật an toàn.
    - **Bảng phủ ca trước khi viết mã** cho transform, bước khớp, lời gọi ngoài.
    Cùng ngày Mạnh cho ba lời ở phiên điều tra: «Có, cấp dự án» (dải diện tích suy ra theo dự án × số phòng ngủ là phát biểu «suy
    ra» riêng, không ghi đè diện tích, không dùng để chia giá khi chấm giá tốt; gộp vào CG10), «Áp 104 và thẻ luật S06 luôn»,
    «Gộp nhanh #457 và #456». Đường găng nhịp 1 (MN1): nguồn «dự án của tin» mọi nguồn + ô Định vị (hàng `du-an-cua-tin-len-dinh-vi`,
    migration 105) → CG10 xếp hạng cấp dự án + lọc dự án trên `/ops/deals` (một lát). Hàng ngoài đường găng tạm dừng tới khi MN1
    xong, trừ cảnh báo vận hành (VH1).
    **Sửa 19/11 (CG16, Mạnh «Duyệt cả hai», «Tính, có nhãn riêng», Cổng Phạm vi 19/11):** nhãn «Giá tốt · suy ra» là **ngoại lệ có
    tên** của câu «không dùng để chia giá khi chấm giá tốt». Tin thiếu m² (căn hộ, một dự án, có PN) có «Khoảng giá/m²» = giá ÷
    [p90, p10] của dải dự án × PN, ghi riêng ở bảng `offer_inferred_price_range` (migration 121, bước `pipeline/sql/425`, chỉ máy
    thu); tin bán mang nhãn khi đầu đắt của khoảng đạt ngưỡng Căn giá tốt của nhóm dự án × PN dựng từ m² thật, tự tắt khi kiểm
    ngược mỗi lượt dưới 90% hay dưới 30 tin gắn (sổ `inferred_label_backtest`). Dải **vẫn không** vào thước, hạng phần trăm,
    `offer_price_rank`, `area_m2`, lọc diện tích hay API `/v1/deals`. Cổng Invest và đồng bộ dải lên cloud đi theo hàng GC3.
51. **S03 là nguồn lõi; bối cảnh nhóm là mặc định cho địa chỉ của tin** (15/11, Mạnh gõ ở phiên rà soát lộ trình, rồi «Tôi đồng ý
    duyệt cả hai»). S03 là tin của cộng đồng môi giới, đúng cách họ làm việc và tức thời; S06 là kênh quảng cáo nên giá có thể
    lệch. Vì thế **thước chính đếm trên S03**, S06 là mặt bằng so sánh; không đặt đích bằng tổng số tin.
    - **Sửa quyết định 24/10** (RV-Q4/H5 «ngữ cảnh nhóm chỉ phá hoà, không tự quyết») và nối tiếp «Cho ghi suy ra» 04/11: bài nằm
      trong nhóm nào là dữ kiện. Thẻ địa chỉ của nhóm (dự án, phường và tỉnh, phân khu mặc định, bán hay thuê) là **mặc định**
      cho tin của nhóm; chữ bài nêu rõ dự án khác thì chữ bài thắng.
    - **Đóng dấu ở bước nạp** (transform), không ghi vào raw snapshot (luật 1), nên sửa thẻ nhóm thì tin cũ của nhóm tính lại.
      Vẫn là luật xác định có căn cứ và phiên bản (luật 7); thẻ do người duyệt.
    - Đo 15/11 trên máy thu: 32 nhóm S03 có bài, các nhóm trỏ tới 6 dự án; 15 nhóm ghi đúng một dự án chiếm 73% số bài; 73% tin
      căn hộ S03 không nêu dự án trong chữ (đo 04/11). Chưa đo: tỉ lệ bài lạc dự án trong nhóm chuyên một dự án; độ lệch giá
      S03 so S06 cùng dự án. Hàng: `TG1` (thẻ nhóm), `TG2` (đóng dấu lúc nạp), `CG15` (độ lệch hai nguồn).
52. **Bỏ Kev** (15/11, Mạnh «Bỏ kev»). Từ 23/10 Kev chỉ gắn nhãn, không lọc; không bước nào trong `pipeline/` đọc nhãn ấy; lượt đọc
    bằng model (PL34) đã phủ mọi bài S03 mới từ 10/11; Kev chiếm 22 GB RAM máy thu (đo 15/11). Rút mọi việc về Kev khỏi lộ trình
    (`PL5`, `PL33`, `PH1`, `PH3`, `KC2`, `SH7` vào `da_bac`); ý định tin lấy từ lượt đọc bằng model. Gỡ khỏi hook là hàng `KV1`
    (làn thu, T3 vì chạm vùng an toàn của kênh S03): sửa cùng lượt bộ canh an toàn, lớp máy móc trên `/ops/collections`,
    `audit-all`, `push-ops-facts`, `docs/ops/runtime-map.md`. **Khởi động lại gateway và gỡ plist vẫn cần lời riêng của Mạnh.**
    Nên đi cùng cảnh báo «lời gọi model hỏng hàng loạt» (VH1) vì bỏ Kev là hết nhãn dự phòng chạy tại máy. **Model đọc ảnh chưa
    được duyệt** (Mạnh ngắt lời «Làm cả hai», chỉ chốt bỏ Kev): không bật khi chưa có lời riêng về tiền.
53. **Đặt lại lộ trình: sáu mốc, mười một lát** (15/11, Mạnh duyệt hai lần ở phiên rà soát: khung mục tiêu, rồi «Chốt» bản lộ trình
    cũ ↔ mới). Bản phạm vi `docs/plan/pham-vi-dat-lai-lo-trinh-1511.md`. Mục tiêu: chọn một dự án, xuống tới toà và tầng, và thấy
    căn hộ nào giá tốt nhất theo tin S03, đặt cạnh mặt bằng S06 (giữ mỏ neo 14/11 của mục 48, đổi thước theo mục 51).
    - **Sáu mốc, mỗi mốc một con số trên màn**, thay mười mốc cũ: `MS1` tin S03 có dự án ngay lúc nạp → `MS2` hạng giá cấp dự án
      trên Ops (thay MN1) → `MS3` tin S03 tới toà, hạng cấp toà (thay MN2) → `MS4` một căn là một dòng → `MS5` lên Invest (thay
      MN3); `MSV` vận hành S03 chạy song song (thay VHM1, thêm gỡ Kev). Mốc GCM1, DAM1, TVM1–TVM3, KHM1 bỏ.
    - **Mười một lát** là giá trị `nhom` của hàng (`l01-the-dia-chi-nhom` … `l11-mat-bang-s06`). Thứ tự: L1 → L2 → L3 → L5 → L6 →
      L7 → L10; L8 → L9 song song; L4 (danh bạ toà cho các dự án còn lại) mở khi có dãy rảnh, không chặn MS3 vì tin S03 đã có
      dự án nằm gần hết ở hai dự án đã có toà; L11 (mặt bằng S06, danh bạ mở rộng, gồm DA7) sau MS3.
    - **Thước MS1 là đúng con số ô «Định vị» trên màn** (view `offer_project` của DV7: tin có ít nhất một bài mang dự án, không
      xung đột; chạy thử 15/11: 4.934). Phép đếm theo bài đầu của tin (4.260 / 6.295) là phép đo phụ.
    - **Xếp lại 175 hàng chưa xong**: 73 giữ trong lát, 29 nền (`nen-giu-nha`, chỉ làm khi đỏ hay khi chặn một lát), 61 hoãn và
      7 gộp thành mục chờ điều kiện có điều kiện mở lại, 5 bác. 16 mã chờ lỗi thời bác. 137 hàng đã xong không đổi. Thêm 9 hàng
      và 12 mục chờ cho việc mục tiêu cần mà lộ trình chưa có và việc nợ ngoài lộ trình.
    - Trạng thái thật của một hàng đọc cả trên nhánh đang làm, không chỉ trên `main`. Ngưỡng 90% (MS1) và 50% (MS3) là đề
      xuất, chốt ở Cổng Phạm vi của hàng mang thước.
54. **Cấu trúc danh bạ: nguồn chủ đầu tư S16 thắng về cấu trúc, cây Dự án → Phân khu → Toà** (17/11). Căn cứ: phân tích cấu
    trúc danh bạ 17/11 (phiên phân tích, chỉ đọc DB máy thu 06:15–06:45Z; bản đầy đủ ở `research-local/`, không vào kho).
    54/198 toà treo thẳng dưới dự án vì luật xếp phân khu lúc đúc chỉ xét nút `node_type = building` khớp tên tuyệt đối (view
    `v_toa_nut_vung` của migration 097 đưa về 14, nhưng `/ops/registry` đọc cột gốc); 0/344 dự án có cha; 524 mã nguồn chưa nối
    (S06 8, S08 172, S09 344), phần lớn vì thiếu nút, nhất là Hà Nội (11 nút dự án), và S09 chưa có bảng nối; trong mã không có
    thang tin cậy: nguồn đúc trước thắng, lệch thì ra thẻ.
    - **Ba câu Q-A, Q-B, Q-C** — Mạnh «Theo khuyến nghị cả ba câu» (gõ ở phiên phân tích, 07:57Z):
      - **Q-A dự án con từ hậu tố khu S08.** Dự án S08 có hậu tố khu (OCP1, OCP2…) → máy đúc nút dự án con, gắn cha theo hậu
        tố, qua thẻ luật Mạnh xem mẫu. Áp luật dự án con của mục 39 và luật nút ứng viên của mục 44 Hỏi-1.
      - **Q-B S16 thắng về cấu trúc.** Ở dự án có S16, S16 tự thắng về toà, mã căn, căn thuộc toà nào, toà thuộc phân khu nào.
        S08, S09 lệch thì giữ làm bí danh và đếm số lệch trên Ops, không ra thẻ từng cái. Giá, pháp lý và mọi thuộc tính khác
        vẫn lệch → thẻ. **Sửa mô hình 11/11 §1.3 (mục 44)** «Không có thứ tự nguồn tự thắng» cho riêng phần cấu trúc ở dự án có
        S16 (thang theo thuộc tính ở `docs/architecture/mo-hinh-danh-ba-du-an.md` §1.3). Hàng DA33 đi tiếp nguyên hành vi đã
        ký (lệch → thẻ); hành vi mới là hàng nối tiếp dựng trên dữ liệu DA33, tính phân khu hiệu lực ở view `v_toa_nut_vung`
        (cột gốc của toà giữ nguyên vì rào chỉ-thêm 082).
      - **Q-C phân khu từ danh sách khu S16.** S16 đúc nút phân khu từ danh sách khu chủ đầu tư công bố, qua thẻ luật (mục 38:
        phân khu là thông tin dự án công khai). Mã căn lấy bằng đăng nhập vẫn không lên cloud (quyền: mục 84).
    - **«Trong hệ VGP»** (Mạnh gõ ở phiên P4, theo nhật ký giám sát 01:32Z): khi đếm bài lạc dự án trong nhóm S03 (TG2 AC-10),
      bài Masteri Centre Point và Lumière Boulevard tính trong hệ Grand Park. **Chỉ là cách chấm**, không gộp nút danh bạ; bài
      có chữ nêu rõ hai dự án này mà khớp nút riêng vẫn giữ dự án của chữ.
    - **«Có» sửa AC-9, AC-10 của DA33** (Mạnh gõ ở phiên P2, 06:09Z): bộ soát mã S16 soát mã toà và mã khu S16 ở mọi bảng sắp
      đẩy lên cloud; mã căn S16 chỉ soát ở chỗ dữ liệu S16 chạm được (thẻ duyệt `review_queue`, bảng nút `asset_nodes`); bỏ
      token toàn số. Lý do: lời cũ chặn trọn đồng bộ cloud ngay lượt đầu (69 dòng trúng, 47 mã trúng đều là mã căn người bán
      ghi công khai hoặc số trùng định danh; 0 mã toà, 0 mã khu).
    - **«Làm VHZ1 trước rồi VHZ2»** (Mạnh gõ ở phiên U2, theo nhật ký giám sát): hàng `l6d-down-keo-dai-ly-do` (VHZ1) trước,
      `watchdog-tu-khoi-dong-gateway` (VHZ2) sau, thay phán gộp một hàng của giám sát.
    - Hàng (bản phạm vi `docs/plan/pham-vi-danh-ba-cau-truc-1711.md`): DA36 `danh-ba-toa-theo-phan-khu-hieu-luc` (trang đọc
      view, 54 → 14), DA37 `danh-ba-s16-thang-cau-truc` (Q-B + Q-C, sau DA33), DA38 `du-an-con-tu-hau-to-khu` (Q-A, sau DA8 ba
      nút Grand Park của mục 39 Hỏi-2), DA39 `nut-ung-vien-s08-s09-ha-noi` (nút thiếu + bảng nối S09, lát mỏng của DA18, DA3).
55. **Tra hồ sơ Zalo từ SĐT người bán** (18/11). Làn thu đề xuất (tin BÁO zcode-1811-2): dịch vụ tra cứu độc lập trên máy
    thu, một tài khoản Zalo riêng chỉ tra không chat, cache 7 ngày (dương) / 30 ngày (âm); 13.730 SĐT người bán distinct trên
    tin rao. Ghi nhớ cũ 04/11 «chưa có quyết định dùng với SĐT người bán» hết hiệu lực. Mạnh trả lời ba câu riêng ở phiên điều
    phối liên làn, 04:11Z, nguyên văn:
    - **Câu 1 — dùng cho SĐT người bán trên tin rao:** «Có và tôi muốn nó là một API service để các ứng dụng trong họ onehub
      có thể dùng».
    - **Câu 2 — ngày sinh, giới tính:** «Đây là thành viên của mạng lưới lưu trữ chung với thông tin profile để chăm sóc
      khách hàng. GIữ đầy đủ, nhưng không đưa 2 thông tin này lên cloud». Thành sửa đổi ADR-0007 ngày 18/11 và luật 6 của
      `AGENTS.md`.
    - **Câu 3 — tài khoản tra cứu vào lockdown Zalo 7 lớp:** «Có». Lớp kiểm và đoạn runtime-map là việc làn thu (tin
      claudedp-1811-10); không lượt tra thật nào, kể cả đo, trước khi lớp này chạy trên máy thu và runtime-map đã ghi.
    - Hàng (bản phạm vi `docs/plan/pham-vi-tra-ho-so-zalo-1811.md`): EN3 `tra-ho-so-zalo-vao-danh-ba-nguoi` (migration 116),
      EN4 `api-tra-ho-so-zalo`. Câu còn mở của Cổng Phạm vi EN4: API chạy ở đâu, ai gọi (ứng dụng trên cloud không được nhận
      ngày sinh, giới tính), thuộc cổng nào, xác thực thế nào — data-api công khai không hợp. Ngoài đường găng, sau các hàng
      MS3; dãy dự kiến U2 sau VHZ2.
56. **Duyệt nối nguồn danh mục theo loại căn cứ, một lần; phân khu chỉ tự nhận khi khớp trọn 1–1** (19/11). Căn cứ: DA46
    `noi-phan-khu-trung-s16`. Thẻ luật phân khu S16 số 2 (DA37) đúc 7 nút trùng nơi với phân khu đã có, kéo 50 toà khỏi nút cũ, vì
    bước khớp chỉ so tên. So tập toà S16 với S09 trên 61 khu (DB máy thu, chỉ đọc): 11 khu khớp 1–1, 3 khu chứa trọn nhiều nút, 0
    khu chồng chéo, 47 khu không có toà chung. Mỗi nguồn mới đang tốn 6–7 hàng việc; S07, S11 và S12–S15 còn ở phía trước.
    - **Câu đã trình** (phiên P2, trả lời lời Mạnh 02:08Z «khi bổ sung một nguồn có thể pipeline tự giải quyết được»), khuyến nghị
      đồng ý cả hai:
      - *Luật cho DA46:* «Khu chỉ tự nhận nút cũ khi toà khớp trọn 1–1 và có ít nhất 3 toà chung, các ca khác chỉ cảnh báo.»
      - *Cách duyệt tự động:* «hiện thẻ luật duyệt theo từng nguồn (chốt 11/11). Muốn nguồn mới tự chạy, anh duyệt theo từng loại
        căn cứ một lần, sau đó nguồn mới đạt ngưỡng chạy bóng thì được áp luôn.»
    - **Lời Mạnh:** «Theo khuyến nghị» (phiên P2, 2026-11-19T02:21:44Z).
    - **Quyết định 1, luật tự nhận phân khu.** Khu S16 chỉ tự nhận phân khu đã có khi: mọi toà có S09 của khu về một nút, nút đó
      không nhận toà từ khu S16 khác, có ít nhất 3 toà chung, và ít nhất một nửa số toà của khu có S09. Ca có bằng chứng mà không
      đạt thì giữ luật so tên và hiện cảnh báo trên thẻ luật. Phân khu trùng giữ nút cũ (rào chỉ-thêm 082 không cho đổi cột vùng của
      toà), tên S16 thành bí danh của nút đó; tên hiển thị của nút chưa đổi. **Sửa mục 54 Q-C** ở chiều nút giữ lại.
    - **Quyết định 2, duyệt theo loại căn cứ.** Mạnh duyệt mỗi loại căn cứ một lần, không duyệt lại cho từng nguồn. Nguồn mới đạt
      ngưỡng ở lượt chạy bóng thì được áp theo căn cứ đã duyệt. **Sửa mục 44 Hỏi-1** («thẻ luật theo nguồn»).
    - **Phạm vi áp dụng** của quyết định 2:
      - *Loại căn cứ:* các căn cứ đang đi thẻ luật ở mô hình 11/11 §1.2 (K1, K2, K3, K5), căn cứ nhận nút ứng viên của Hỏi-1, và tập
        toà chung khớp trọn 1–1 ở cấp phân khu.
      - *Nguồn:* các nguồn danh mục đi qua khuôn chung bản ghi nguồn (S07, S08, S09, S10, S11 đến S16).
      - *Hiệu lực:* chưa loại căn cứ nào được duyệt theo cách mới và chưa có bước chạy bóng. Cho tới khi Mạnh chốt ngưỡng, nguồn
        mới vẫn đi thẻ luật như cũ. Việc nối 7 cặp của DA46 vẫn cần chữ ký riêng kèm băm thẻ nối.
    - **Không đổi:**
      - Mỗi loại căn cứ vẫn do Mạnh xem mẫu và duyệt lần đầu.
      - Mẫu soát 20 cặp mỗi tuần chỉ để thấy trôi, không mở cổng tự nối (FRAMING §5).
      - K4 và ca khó vẫn lên thẻ từng cặp; không nối khi lệch tỉnh.
      - Lời khai từ tin (mã dự án S06, nhóm S03, tên trên tin) không thuộc phạm vi, vẫn đi DA7 và DA18.
      - S16 thắng về cấu trúc (mục 54 Q-B). Giá, pháp lý, chủ đầu tư, tiến độ lệch vẫn lên thẻ.
      - LLM không quyết định ghi dữ liệu (luật 7). Điều kiện lên Invest của mục 39 giữ nguyên.
    - **Câu còn mở**, trình ở Cổng Phạm vi của hàng đầu tiên thuộc lớp hợp nhất nguồn: ngưỡng tự áp cho mỗi căn cứ; phần trùng với danh
      bạ đã xác nhận có được làm tập đối chiếu không (đụng FRAMING §5); quan hệ cha–con do máy suy có qua thẻ luật lần đầu không.
57. **Bài S03 chỉ có ảnh tự vào kho** (19/11, ADR-0018, hàng GT9 `bai-anh-thanh-tin-s03`). Được hỏi «tin đọc từ ảnh vào kho
    qua duyệt tay hay tự vào», Mạnh chọn **«Tự vào kho»** (22:23Z 18/11, tức 05:23 19/11 giờ VN, phiên ĐT2) sau khi được báo phải sửa luật 7 và chấp nhận
    khoảng 4% tin sai. Cổng Phạm vi 19/11 «Đồng ý 3 khuyến nghị trên»: dòng tin ở máy thu, không lên Invest, vẫn tính vào số giá;
    có nạp bù bằng bước áp riêng có số chạy thử; trần sai là cận trên Wilson 95% không quá 10% trên mẫu 100 tin, vượt thì tắt
    công tắc. Luật 7 mở đúng một ngoại lệ này (khối LUAT7-GT9 ở `AGENTS.md` và §1 mục 2); mọi đường khác giữ nguyên.
58. **Đo nguồn không phải tin: hai họ nguồn, thẻ nguồn kho năm trục** (20/11; số 57 dành cho hàng GT9 đang mở). Căn cứ:
    bản soát nguồn và đồng bộ trên Ops ngày 20/11 (11 phát hiện L1–L11). Gốc của chỗ «mờ» là việc «xong ở gộp» chưa chạy
    thật: nạp S07 (DAZ3) và S10 (DA29) đã ký nhưng bảng `stg_*` 0 dòng, 93 và 239 bản thu chờ, không hàng nào sở hữu «chạy
    thật kèm lịch»; S09 không có dòng trong sổ nguồn; S02 xanh giả. Mạnh trả lời bốn câu Cổng Phạm vi ở phiên rà soát, 02:27Z,
    nguyên văn: «Theo khuyến nghị».
    - **Hai họ nguồn.** *Luồng* là tin rao: S03, S05, S06. *Kho* là danh mục S07–S16, tham chiếu S01 và S02, nền S04.
    - **Thẻ nguồn kho năm trục:** T1 vận hành · T2 phủ · T3 biến động · T4 chất lượng · T5 nối và giá trị. Nguồn mới chỉ khai
      `family`, `cadence_hours`, `universe`, `stg_tables` trong `source_registry`.
    - **Lời riêng cho đúng ba plist launchd mới: S07, S10, S16.** Nhịp do làn thu quyết. S11 không nằm trong lời này (nạp S11
      vẫn hoãn, mục 53).
    - **Tổng thể (`universe`)** lấy số nguồn tự công bố, kèm mốc và nơi lấy; chưa có thì để trống, không ước.
    - **Bốn lát.** A: chạy thật (làn thu nạp bù và đặt lịch; sổ nguồn khai báo, migration 122). B: thước vận hành và biến
      động, gồm kiểm co rút (migration 123, bước SQL 605). C: phễu và phủ, đi cùng các hàng danh bạ toà (DA39, DA42, DA44).
      D: chất lượng kho (mở lại DA20), giữ sau MS3.
    - **Không đổi:** hàng nguồn kho xong khi con số trên màn đổi trên dữ liệu thật (mục 50); cloud chỉ nhận số gộp và mã
      `S0x`; tên nguồn thật vẫn tầng A.
    - **Lỗ thấy thêm 20/11:** sổ nguồn máy thu thiếu dòng S09 và S17, nên bộ quét tên nguồn mù với hai nguồn này. Hàng sổ
      nguồn khai báo thêm cả hai dòng; tên thật điền trên máy thu, không vào kho.
59. **S05 bỏ Apify, thu bằng Playwright trên máy thu** (20/11). Mạnh chốt trực tiếp với làn thu, rồi xác nhận với giám sát
    ~03:34Z (mã câu hỏi `h-20261120T030758Z-245`), nguyên văn: «Đã chốt, giao đi». Bộ thu chạy trên máy thu với profile riêng và tài khoản
    thu riêng, chỉ đọc. Mở lại thu S05 theo đường mới trước mốc «giữ dừng tới 24/11» cũ. Bảy điều kiện phải đủ trước lượt
    thu thật đầu tiên:
    1. Chỉ được bấm nút đóng trong hộp thoại che trang. Ngoài ra không bấm, không gõ, không đăng, nhắn, thích hay xin vào nhóm.
    2. Gặp đăng nhập lại, checkpoint, xác minh hay CAPTCHA thì dừng lượt, không vượt.
    3. Có test cho nhận diện bị chặn, trần mỗi lượt và khuôn snapshot.
    4. Danh sách nhóm nằm trong tệp cấu hình. Tài khoản thu, phiên và profile là tầng A.
    5. Chỉ Mạnh tự đăng nhập.
    6. Không qua OpenClaw hay gateway, không LLM, không plist mới; dùng lại lịch S05 cũ.
    7. Không thu thật trước khi mã vào `main` và có tin GIAO triển khai.
    - DATA-CONTRACT không đổi. Phía Claude: mở khoá nạp S05, SLO và trạng thái `source_registry` cùng nhịp tích hợp.
    - Huỷ gói Apify là việc của Mạnh (tiền).
60. **Một trình duyệt chuyên dụng cho mọi bộ thu, Mạnh không đụng tới** (20/11). Bốn bộ thu đang chung một ứng dụng trình
    duyệt, mỗi bộ một profile rải ở chỗ khác nhau; đăng nhập phải qua lệnh riêng nên ba lần Mạnh đăng nhập S02 đều vào nhầm
    chỗ, S02 đứt từ 28/10. Mạnh ~03:54Z (mã câu hỏi `h-20261120T034556Z-247`), nguyên văn: «Giao, theo thứ tự đó».
    - **Phạm vi:** mọi bộ thu có trình duyệt — S01, S02, S05 mới, S06 phần lấy số.
    - **Thứ tự ứng viên, làn thu đo rồi chọn:** (1) Chrome for Testing ghim bản; (2) Chrome kênh Beta cài riêng; (3) nếu cả
      hai không qua chống bot thì giữ Google Chrome nhưng khoá «chỉ bộ thu».
    - **Luật kèm:** bộ thu mới không ghi cứng kênh trình duyệt, chọn ở một chỗ cấu hình; profile bộ thu gom về một gốc ngoài
      kho (tầng A); mỗi nguồn một lệnh đăng nhập, Mạnh tự đăng nhập; ứng viên được chọn phải có số đo qua chống bot.
    - **Không dùng cho bộ thu:** ego lite và trình duyệt Mạnh dùng hằng ngày. Bộ thu tự mở profile riêng bằng Playwright, đó
      là kho phiên khác.
    - **Trạng thái 20/11:** Chrome for Testing bị chặn ở bước đăng nhập Google của S02, làn thu chuyển sang đo Chrome Beta;
      bản cài nằm ngoài kho. Đăng nhập lại S02: Mạnh «Chờ trình duyệt mới». Khi chốt xong thì sửa bẫy kỹ thuật số 2 của
      `AGENTS.md`.
61. **Người ở biên: thang tự chủ nấc 0–4, duyệt theo bảng lô** (21/11). Căn cứ: `docs/research/nguoi-o-bien-khung-2111.md`
    (khung, kiểm kê, đánh giá, thiết kế, lộ trình). Sáng 21/11 Mạnh gắn lát nhãn `hai-khu-ghep-b` cùng trợ lý (model lớn điền
    nháp hai ô Toà, Phân khu). Nhóm đầu 110 thẻ Mạnh nhìn và lưu từng thẻ: giữ nguyên nháp 105, tự quyết 5, sửa ngược 0 (tỉ lệ
    giữ nháp, chưa phải độ đúng; khoảng Wilson 95%: 89,8%–98,0%). Nhóm sau 110 thẻ có 105 thẻ trợ lý lưu sau khi Mạnh duyệt theo
    bảng lô; bảng nhãn chỉ có một mã người gắn nên DB không tách được hai loại nhãn. Cùng lúc Hàng duyệt chờ 1.117 thẻ, bảy ngày
    vào 267, người quyết 0; trong 2,01 triệu phát biểu dữ liệu người ghi trực tiếp 2 dòng.
    - **Lời Mạnh, nguyên văn** (21/11):
      - Nhận định mở đầu, ở phiên gắn nhãn: «Có một điều tôi thấy bạn gắn thẻ rất chính xác, tôi nghĩ bạn gắn hết được và tôi sẽ
        nhìn từng cái xong chấp thuận một lượt. Điều này chỉ chứng minh một hướng là một model lớn như opus 5.5 hoàn toàn có thể
        hỗ trợ gắn tag với semi con người và dần model càng thông minh hơn và chính xác hơn thì tỉ lệ người thấp dần. Tôi nghĩ
        đây mới là cách đúng để thực hiện không chỉ trong gắn nhãn và cả phê duyệt. Con người chỉ nằm biên».
      - Ở phiên phân tích, ~00:51Z: «Tôi xem n2 thì với những gì hiện lên thì hoàn toàn tin cậy».
      - ~00:53Z: «Và một điều nữa là cách duyệt lô lúc mới nãy rất dễ dàng, vì duyệt từng thẻ tôi phải đảo mắt liên tục và nhận
        ra nó là cái gì tìm ở đâu? Nhưng khi duyệt lô thì mọi thứ được sắp xếp có quy tắc thì việc kiểm nó đã nhanh hơn rất
        nhiều. Sự tin cậy bản thân tôi cũng cao hơn.»
      - ~00:55Z: «Duyệt theo lô còn có một điểm đó là thấy rõ bằng chứng và suy luận việc đọc như vậy rất dễ nếu claude sai thì
        thấy ngay».
      - 01:05Z, trả lời bốn câu đã trình kèm khuyến nghị: «Theo khuyến nghị cả bốn câu».
    - **Quyết định 1, chấp thuận lô ở Hàng duyệt.** Người được chấp thuận cả một lô thẻ khi lô có đủ ba thứ: ca biên đã tách
      riêng, mẫu ngẫu nhiên 75 thẻ đã soát, và lệnh rút cả lô. Áp cho hạng mục «Bổ sung tin», bắt đầu ở ô số (số WC, số phòng
      ngủ); ô loại hình và toà chỉ nhận lô khi mẫu 75 thẻ không có lỗi nào. **Sửa mục 35** ở câu «duyệt hàng loạt đã loại ở
      GD10». Đường quyết thẻ hiện chỉ nhận người, từng thẻ, kèm lý do: dùng được sau khi có hàng thi công.
    - **Quyết định 2, tập mở cổng tự áp (PL21).** Tập test đóng băng gồm nhãn người duyệt nháp, mỗi dòng ghi xuất xứ; độ đúng
      hiệu chỉnh bằng hệ số bắt lỗi của người duyệt, đo bằng thẻ cài lỗi. Nhãn «máy lưu, người duyệt lô» dùng theo lời duyệt
      của Mạnh và báo tách, vào tập mở cổng khi cách duyệt lô có hệ số bắt lỗi riêng. Nhãn gắn mù vẫn dùng được, không cần hiệu
      chỉnh. **Sửa FRAMING §5** ở chỗ để ngỏ «tập mù hay mẫu nháp» và mục 32, 35 ở chỗ hoãn tới PL21.
    - **Quyết định 3, thẻ cài lỗi.** Từ lát gắn nhãn và lô duyệt kế tiếp, 8–10% số thẻ mang nháp sai có chủ ý, sinh bằng luật
      xác định; người duyệt biết có, không biết thẻ nào. Thẻ cài không vào tập nhãn. Hai loại, đo riêng: «suy luận sai từ
      trích đúng» và «trích thiếu phần bài nói khác».
    - **Quyết định 4, thang tự chủ theo loại việc.** Năm nấc: nấc 0 người làm hết; nấc 1 máy nháp, người duyệt và lưu từng ca;
      nấc 2 máy gắn hết lô vào lớp chờ, người soát ca biên và mẫu rồi chấp thuận lô; nấc 3 máy tự áp, người quyết ca biên và
      kiểm mẫu sau; nấc 4 máy tự áp, người vào khi thước trôi bật đỏ. Mỗi loại việc một nấc theo từng ô (loại việc × trường ×
      phân khúc); lên nấc là một chữ ký của Mạnh ở cổng cho mỗi ô, tụt nấc máy tự làm rồi báo; đổi model hay lời nhắc là một
      lần đo lại, không phải lý do lên nấc.
      - *Không bao giờ quá nấc 1:* ký cổng (Phạm vi, 1.5, Bằng chứng, Đáng, phiên nghiệm thu), tiền, DDL hay ghi dữ liệu trên
        cloud, xoá dữ liệu và việc không lùi được, sửa luật an toàn (tầng A, an toàn nhóm xã hội, raw snapshot), mọi việc gửi tin vào nhóm xã hội (luật 8).
      - *Máy chỉ bấm Lưu vào lớp chờ.* Từ nấc 2, nhãn hay quyết định của máy nằm ở lớp chờ cho tới khi người chấp thuận; bảng
        nhãn và bảng thẻ ghi được ai bấm Lưu, model nào, nấc lúc lưu, giờ người duyệt. Nhãn chưa có giờ người duyệt không vào
        tập đóng băng. Trong lúc chưa có lớp chờ (hàng NB2), gắn nhãn tiếp tục duyệt theo bảng lô như sáng 21/11, sổ của phiên
        gắn nhãn ở máy thu là bản ghi tạm về ai lưu, lô nào, giờ duyệt.
      - *Bảng lô là bề mặt duyệt của nấc 2:* một dòng một thẻ, cột cố định, bằng chứng và suy luận nằm ngay trên dòng, dòng nào
        cũng mở được thẻ gốc. Màn duyệt và màn gắn nhãn dựng theo bảng này, không thêm nút «duyệt hết» lên màn từng thẻ.
      - `AGENTS.md` luật 7 giữ nguyên câu chữ, thêm câu dẫn tới mục này. ADR-0007 thêm sửa đổi 21/11 «trợ lý gắn nhãn trong
        phiên».
    - **Ca biên** (lên người từng ca ở mọi nấc): máy bỏ trống hoặc trả «không suy ra được»; hai lần đọc độc lập lệch nhau, hoặc
      chữ bài trái thẻ địa chỉ nhóm, hoặc hai nguồn danh bạ lệch; giá trị chưa có tiền lệ (chưa quy được về danh bạ, nguồn hay
      loại căn cứ lần đầu); ca hiếm mà đắt có tên (nối, tách nút danh bạ, gộp hai căn, đổi dự án của cả một nhóm). Điểm tự tin
      model tự khai không dùng để chia ca (review phân loại §3.1 điều 4). *(Sửa 24/11, mục 63 quyết định 1: ca «chưa quy
      được về danh bạ» và ô nhóm A dưới ngưỡng lên người theo nhóm, một ứng viên danh bạ hay một kiểu lệch là một quyết
      định, không mỗi tin một ca.)*
    - **Không đổi:**
      - Luật 7: LLM chỉ phát biểu kèm trích dẫn; ghi dữ liệu qua người hoặc luật xác định. Nấc 3 đi đường «luật xác định» của
        PL21 (ô đã đo đạt ngưỡng F3), không mở ngoại lệ mới. *(Bổ sung 24/11, mục 63 quyết định 3: ô chưa đo được ghi tạm
        theo bốn điều kiện; ghi tạm không phải lên nấc.)*
      - Ngưỡng F3 (A 0,95 · B 0,90 · C 0,80, cận dưới Wilson 95%).
      - Mục 50: Mạnh ở cổng; lời riêng cho tiền, cloud, xoá dữ liệu, luật an toàn.
      - Mục 56: K4 và ca khó vẫn lên thẻ từng cặp; mỗi loại căn cứ vẫn do Mạnh duyệt lần đầu.
      - Tầng A; ba model đọc tin của đường ống (ADR-0007 sửa 06/11).
      - Mẫu soát cuốn chiếu vẫn chỉ để thấy trôi.
    - **Câu còn mở**, chốt ở Cổng Phạm vi của từng hàng: ngưỡng lên nấc (đề xuất: từ 100 thẻ đã duyệt ở nấc 1, sửa ngược ≤ 3%,
      hệ số bắt lỗi ≥ 0,7, tỉ lệ soát ≥ 70%, 4 tuần không tụt trước nấc 4); cỡ mẫu theo nấc (đề xuất: 75 thẻ mỗi lô ở nấc 2, 30
      thẻ mỗi tuần mỗi ô ở nấc 3); cách ghi «ai bấm Lưu» khi trợ lý thao tác qua phiên Ops của người (đường lưu riêng cho trợ
      lý chạm quyền Ops); xếp ô số WC, toà vào nhóm F3 nào; 232 thẻ «Bổ sung tin» chờ mà không còn đề xuất nối vào là gì.
      *(Trả lời 24/11, đo lại còn 230 thẻ: đây là thẻ đối chiếu, chưa từng có đề xuất nào — bộ làm giàu dựng thẻ khi tin có
      đối chiếu lệch: lệch ý định 124, lệch giá 103, lệch diện tích 5. Không đóng theo luật; sang NB5 xử theo nhóm — xem mục 63.)*
      *(Trả lời 29/12, hàng NB6 danh tính riêng cho trợ lý gắn nhãn: trợ lý nộp lô bằng khoá máy mang tên riêng, khoá chỉ mở cửa nộp vào lớp
      chờ và thu hồi được; sổ kiểm toán ghi ai nộp. Trong phiên Ops của người, trợ lý không bấm Lưu, Chấp thuận, Trả, Rút nhãn: câu ấy
      đã vào luật 7. Khoá dùng thật cấp khi ký ô nấc 2 đầu tiên. Mạnh duyệt phạm vi 29/12, ký bằng chứng 30/12.)*
    - **Hàng:** đợt `nguoi-o-bien-2111`, cắt ở lượt riêng: NB1 chấm bóng hàng «Bổ sung tin» và chấp thuận lô; NB2 xuất xứ nhãn,
      lớp chờ, thẻ cài lỗi (có migration, T3); NB3 mở PL21 cho một ô; NB4 ngưỡng chạy bóng thẻ luật danh bạ (câu còn mở của
      mục 56), sau MS3. Ngoài đường găng MS3; giám sát xếp dãy.
62. **Phiên giám sát toàn quyền điều phối và gộp, phải tham gia quyết định cùng các phiên** (24/11). Bổ sung mục 50. Bối cảnh:
    máy thu vừa chuyển sang máy mới, đợt chạy lại với bảy phiên dãy mới; Mạnh nhắc điều này lần thứ mười kể từ 30/10 và bảo ghi
    thành nguyên tắc.
    - **Lời Mạnh, nguyên văn** (24/11): «Bạn giữ toàn quyền điều phối, tiến trình gộp và quyết định gộp. Tôi chỉ xuất hiện ở các
      cổng, nên hiệu quả của toàn bộ quá trình chạy mốc và lộ trình quyền quyết định ở bạn, bạn cần tham gia vào các quyết định
      hỗ trợ các phiên. Điều này cần được ghi lại thành nguyên tắc để không bị mất trong chat.»
    - **Quyền của vai giám sát** (đi theo vai, không theo phiên hay tài khoản; phiên giám sát mới đọc mục này là dùng ngay):
      xếp và đổi thứ tự hàng, chuyển hàng giữa các dãy, cắt, gộp, tách hàng; mở, thay và dọn phiên; phán mọi yêu cầu của phiên
      thợ; gỡ chặn hạ tầng và sự cố lùi được; thứ tự gộp và quyết định gộp PR đủ điều kiện; áp lên DB máy thu đúng hồ sơ đã ký;
      giao việc liên làn qua phiên điều phối liên làn.
    - **Trách nhiệm mới so với mục 50:** giám sát tham gia quyết định cùng các phiên. Phiên hỏi cách làm, kẹt, lệch số hay tranh
      tài nguyên thì giám sát trả lời dứt khoát trong cùng lượt (đồng ý kèm điều kiện, hoặc chỉ lối khác), ghi lý do vào sổ;
      thấy tín hiệu xấu (tải máy, khoá chấm đứng, hai dãy chồng vùng tệp, thước đo lệch) thì can thiệp trước khi phiên hỏi.
      Mốc hay lộ trình chậm vì phiên chờ lời giám sát là lỗi của giám sát.
    - **Không đổi — vẫn cần lời riêng của Mạnh:** chữ ký ở các cổng và phiên nghiệm thu; tiền; DDL hay ghi dữ liệu trên cloud;
      xoá dữ liệu và việc không lùi được; sửa luật an toàn (tầng A, Zalo, raw snapshot); gateway, plist launchd mới, khởi động
      lại dịch vụ nền, gỡ phanh `ops-apply`, sao lưu ra ngoài máy; vượt trần vòng chấm.
    - **Ghi ở đâu:** `AGENTS.md` mục «Ai quyết gì»; quyết định từng ngày ở sổ trạng thái giám sát trong thư mục đợt.

63. **Phê duyệt bằng máy ở khối lượng lớn: ca chưa chắc theo nhóm, toà như bài viết, ghi tạm đo sau có hạn** (24/11). Căn cứ:
    audit phân loại và làm giàu sáng 24/11 và phiên tư vấn phê duyệt cùng ngày (chỉ đọc DB máy thu); diễn tiến và bảng rà mâu
    thuẫn ở trang tri thức của đợt `phe-duyet-may-2411`. Đo 24/11: Hàng duyệt chờ 1.047 thẻ «Bổ sung tin», tuổi trung bình 16
    ngày, 21 ngày qua người quyết 6 thẻ; bộ làm giàu đã tự ghi 2.290 giá trị (2.180 loại hình, 110 toà) khi luật và model cùng
    đáp án, ở ô chưa đo, trái mục 19 Q5. Luật «đo xong mới ghi» đứng cạnh một thước chưa có (lớp xuất xứ nhãn NB2 chưa dựng, thẻ
    cài lỗi bắt 0/35) nên không ô nào lên được nấc và mọi giá trị dồn về người.
    - **Lời Mạnh, nguyên văn** (24/11, phiên tư vấn phê duyệt):
      - 01:53Z: «Cho đóng 462 thẻ».
      - 02:12Z: «Đầu tiên dọn trước. Sau đó sẽ nghĩ về giải pháp vì nếu số lượng volume lớn thì không thể duyệt bằng tay được.»
      - 02:31Z, đáp đề xuất «ngoài danh bạ thì máy không tự ghi»: «Bản chất danh bạ cũng là nguồn sống cần cải thiện theo thời
        gian giống như mô hình một ngôi nhà, phân loại và làm giàu,...nên tôi nghĩ Không được cực đoan hoá mà là một tiến trình.»
      - 02:35Z: «Kiểm lại trước khi tôi chốt và rà soát mô hình phân loại enrich, một ngồi nhà và những quyết định mới nhất xem
        có điều gì mâu thuẫn thì giải quyết trước khi chốt.»
      - 02:48Z, đáp đề xuất «dừng tự ghi mới»: «Nếu không tự ghi thì lại kẹt?»
      - 02:56Z, trả lời ba điểm đã trình kèm khuyến nghị: «Chốt cả ba».
    - **Dọn thẻ tồn: máy đóng 232 thẻ, không phải 462.** Lời «Cho đóng 462 thẻ» dựa trên mô tả của phiên tư vấn: 232 thẻ mà mọi
      đề xuất trùng giá trị tin đang có (đúng mục 35 «máy rút thẻ trùng giá trị đang lưu») và 230 thẻ «không còn đề xuất». Hàng
      đóng thẻ (NB9) đo lại cùng ngày: 230 thẻ ấy là **thẻ đối chiếu chưa từng có đề xuất** (lệch ý định 124, lệch giá 103, lệch
      diện tích 5; chưa có dòng nhật ký quyết định nào), tức còn điều để quyết. Giám sát phán khoảng 03:10Z cùng ngày, theo hướng
      hẹp hơn lời đã cho: NB9 chỉ đóng 232 thẻ trùng giá trị, máy
      ghi lý do, không đổi dữ liệu tin; 230 thẻ đối chiếu sang NB5, xử theo nhóm của quyết định 1 (ba kiểu lệch là ba quyết
      định) và NB5 ghi lại phán quyết đối chiếu. Câu còn mở của mục 61 về các thẻ này đã có trả lời.
    - **Quyết định 1, ca chưa chắc xử theo nhóm.** Ô nhóm A dưới ngưỡng và giá trị chưa quy được về danh bạ không sinh mỗi tin
      một thẻ: một ứng viên danh bạ hoặc một kiểu lệch là một quyết định cho mọi tin cùng nhóm, kể cả tin về sau. Tin vẫn hiện
      «chưa biết» ở ô đó tới khi có quyết định, trừ quyết định 2. **Sửa mục 61** ở câu ca biên «lên người từng ca» và cột «dưới
      ngưỡng» nhóm A của F3 (`mo-hinh-pipeline-mot-can-nha.md` §1.2, review phân loại §3.3).
    - **Quyết định 2, toà và phân khu hiện như bài viết.** Ô toà, phân khu chưa đối chiếu được với danh bạ: trang tin hiện
      nguyên văn kèm nhãn «theo tin đăng, chưa đối chiếu»; giá trị này không dùng để so sánh giá theo toà và không gắn nút danh
      bạ. **Sửa** hành vi dưới ngưỡng nhóm A của F3 cho riêng hai ô này. Nhãn mới vào `CONTEXT.md` cùng hàng PL37.
    - **Quyết định 3, ghi tạm, đo sau, có hạn.** Máy được tự ghi trước khi ô có số đo khi đủ bốn điều kiện: (1) hai phiếu độc
      lập trùng nhau (luật và model, hoặc hai model khác họ), có trích dẫn; (2) mỗi đợt ghi có mã lô và lệnh rút cả lô; (3) giá
      trị ghi tạm không tính là «đã đo», không làm căn lên bậc B3; (4) đo bù trong hạn hai tuần bằng lô nhãn có thẻ cài, không
      đạt hoặc quá hạn thì ô tự tụt và rút lô. Áp ngay cho đường tự ghi đang chạy (không tắt) và là lối chung cho các ô về sau.
      - *Độc lập, đo 24/11* (giám sát đọc mã, phiên tư vấn đếm trên DB máy thu): 2.290 giá trị đến từ hai đường. Lượt đọc toàn
        bộ 03–05/11 ghi 1.993 loại hình; model nhận chữ bài đã gạt tên nhóm, không thấy đáp án của luật, nên hai phiếu độc lập.
        Lượt làm giàu hằng đêm ghi 187 loại hình và cả 110 toà; lời nhắc của nó mang «loại hình từ nhóm» và «mã toà phát
        hiện» của luật (`agent/src/agents/enrich-text.ts`), nên model trùng luật ở đường này **chưa phải hai phiếu độc lập**,
        chưa đạt điều kiện (1). Đường hằng đêm đứng từ 23/11.
      - *NB10 sửa chỗ đó:* phiếu thứ hai phải độc lập — bỏ hai dòng đáp án của luật khỏi lời nhắc và giữ tên dự án, hoặc lấy
        phiếu thứ hai từ đọc gộp vốn không thấy đáp án của luật; chốt ở S1 của NB10. 297 giá trị của lượt hằng đêm mang mã lô
        riêng «trước độc lập»; cả hai lô vẫn là ghi tạm chưa đo, lô đo bù quyết giữ hay rút. Giám sát giữ đường không tắt.
      - *Lượt hằng đêm chờ sửa xong* (Mạnh, 24/11 03:35Z, đáp câu «lượt hằng đêm có được tự ghi tiếp trước khi sửa xong độc
        lập không»: **«Chờ sửa xong»**; sửa vế «không tắt» ở dòng trên cho riêng lượt này). Lượt làm giàu hằng đêm không tự áp
        theo đường có căn cứ (model trùng luật, model trùng tên toà của danh bạ) cho tới khi NB10 được áp lên máy thu; trong
        lúc chờ, các đề xuất ấy đi thẻ và xử theo nhóm (quyết định 1). Lượt đọc toàn bộ không đổi. 297 giá trị đã ghi giữ
        nguyên, lô đo bù quyết. Hàng NB11 dựng chốt chặn này; NB10 mở lại tự ghi khi phiếu thứ hai đã độc lập.
      - *Hạn đo bù* tính hai tuần từ ngày NB10 được áp lên máy thu; trước ngày đó chưa có cờ ghi tạm và chưa có cơ chế tự
        tụt. Thứ tự lô đo bù: lát nhãn có tên toà trước (hiện chưa có bài nhãn nào nối được, thiếu thì 110 toà tự rút), rồi lô
        khoảng 80 thẻ loại hình.
      **Sửa mục 19** (Q5 «chỉ tự áp ô đã đo»), luật phân xử 4 và lời hàng PL21. Ghi tạm không phải lên nấc: lên nấc chính thức
      vẫn là một chữ ký của Mạnh cho từng ô (mục 61).
    - **Số đo kèm theo** (24/11, so với nhãn do trợ lý nháp và Mạnh duyệt, chưa hiệu chỉnh hệ số bắt lỗi): phần loại hình máy
      tự ghi nối được với nhãn đúng 56/56 (52 của lượt đọc toàn bộ, 4 của lượt hằng đêm), cần 73 nhãn không sai để cận dưới Wilson
      đạt 0,95; phần toà tự ghi chưa có bài nhãn
      nào nối được. Trên toàn bộ tin có nhãn: loại hình 190/196 (cận dưới 93,5%, chưa đạt nhóm A), số phòng ngủ 188/189 (cận
      dưới 97,1%, đạt ngưỡng số của nhóm B). Ô đầu tiên xin lên nấc là số phòng ngủ; số WC chờ sửa lời nhắc.
    - **Không đổi:**
      - Luật 7 và danh sách «không bao giờ quá nấc 1» của mục 61; tầng A.
      - Ba model đọc tin của đường ống (mục 33); model lớn chỉ làm thước và trợ lý trong phiên (mục 41 Q4, mục 61). Lần đọc thứ
        hai trên đường ống dùng model khác họ trong ba model đó.
      - Thước mở cổng: nhãn người duyệt nháp kèm hệ số bắt lỗi đo bằng thẻ cài (mục 61 quyết định 2).
      - Không lập thang tin cậy mới: lớp căn cứ của phát biểu và bậc dòng danh mục (xác minh · suy ra mạnh · một lời khai) giữ
        nguyên; điểm tự tin model tự khai không là căn cứ.
      - Nút ứng viên danh bạ chỉ nối tin và lên Invest sau thẻ luật hoặc người duyệt (mục 44, DA18); lời khai từ tin vẫn ngoài
        phạm vi «duyệt theo loại căn cứ» của mục 56.
      - «Không tự nuôi» (ADR-0016): giá trị tin thừa hưởng từ thẻ nhóm hay danh bạ không đếm làm bằng chứng cho ứng viên danh bạ.
      - Nối vào danh bạ là luật xác định, làm sau khi có tin (mục 41, PL20); model chép nguyên văn kèm trích.
    - **Để ngoài, chưa quyết:** kênh người dùng báo sai trên cổng Invest (đụng tầng A về hồ sơ người dùng); mục danh bạ tự lên
      bậc từ tin (chờ DA18 có số); nhà phố và đất nền (mục 22 giữ nguyên).
    - **Hàng** (bản phạm vi `docs/plan/pham-vi-phe-duyet-may-2411.md`): NB11 `luot-hang-dem-khong-tu-ap-truoc-doc-lap` (T2,
      làm trước) · NB10 `ghi-tam-do-sau-co-han` (T3) · PL37
      `hien-toa-phan-khu-nguyen-van` (T2). Sửa lời: NB3 (ô đầu là số phòng ngủ), NB5 (xử theo nhóm, theo kiểu lệch), PL21 (thêm
      lối ghi tạm), DA18 (chỉ đếm giá trị đọc từ chính bài). Việc của Mạnh, ngoài hàng: một buổi duyệt lô đo bù khoảng 80 thẻ
      loại hình có trộn thẻ cài lỗi và một lát nhãn có tên toà.
64. **Chạy dự án trên hai máy: Mac mini lập kế hoạch và gộp, MacBook M5 thực thi cổng Invest và API — mở nhỏ, đo một tuần**
    (24/11). Mạnh nêu đây là ý định sơ khởi. Bối cảnh: máy thu chỉ chạy một lượt chấm nặng mỗi lúc (khoá `s4`, ~80′ mỗi lượt);
    cổng Invest và `data-api/` chỉ đọc dữ liệu nên tách máy ít vướng nhất. M5 là máy thu cũ, chung mạng nội bộ với Mac mini. Đo trên
    M5 chiều 24/11: phần thu đã gỡ (không `~/.oneinvest`, không `~/.openclaw`, không job thu, không DB cũ), nhưng còn một bản sao lưu
    cũ ngày 18/10 chứa tầng A (trên đĩa M5 và trong thư mục tải về). Mạnh «Xoá», rồi «Xoá hẳn» (24/11, khoảng 10:58Z): hai bản
    trên đĩa M5 đã xoá hẳn sau khi đối chiếu 110/110 tệp snapshot của bản sao lưu có đủ trên máy thu. **Còn một bản trên dịch vụ
    đồng bộ đám mây cá nhân của Mạnh**, không nằm trên đĩa M5, Mạnh tự quyết. Bản chốt và số đo: phiên tư vấn hai máy 24/11.
    - **Lời Mạnh, nguyên văn** (24/11): sau trang tư vấn đầu, «Kiểm lại lần nữa trước khi tôi quyết»; khoảng 10:17Z, sau bản đã
      kiểm lại và sửa, «Chốt bản đã sửa». «Bản đã sửa» là tám quyết định (a)–(h) dưới đây.
    - **(a) DB cho M5.** Dựng lược đồ từ migration bằng `scripts/ci-db-init.mjs`, đúng như CI, dùng ngay. Sau đó một hàng T3
      «bản chép đã lọc»: đúng các bảng `pipeline/sync-cloud.mjs` đang cho lên cloud, cùng lớp che, chép qua mạng nội bộ. Không
      khôi phục từ cloud (M5 sẽ phải giữ khoá quản trị cloud, và cloud có hồ sơ người dùng app). Chưa đo: cỡ khi xuất ba view
      (tin rao, người bán, listings); cổng Invest có cần bảng `nights` không.
    - **(b) Tài khoản Claude.** Hai máy dùng chung một tài khoản, đo phần M5 tiêu trong tuần đầu. Từ 95% hạn mức tuần M5 ngừng mở
      phiên trước (đường găng ở Mac mini); từ 98% giám sát Mac mini bàn giao cho cả hai máy. Dự báo vượt 95% trước kỳ đặt lại thì
      chuyển M5 sang tài khoản riêng.
    - **(c) Ranh giới.** M5: `app/src/app/(app)/**`, `app/src/app/(marketing)/**`, `app/src/components/**` trừ `ops/`, `ui/`,
      `reui/`, `app/src/app/api/v1/**` trừ `ops/`, và `data-api/**`. `app/src/lib/**`: giám sát khai từng tệp trong lời giao.
      `CONTEXT.md`: chỉ thêm mục. Đổi phụ thuộc và `package-lock.json`: chỉ Mac mini. Mọi tệp trong `t3_paths` ở lại Mac mini.
      Hàng sang M5 trước: PB1, rồi CI3; PL37 chuyển hay không do giám sát; EN4 và CI1 ở lại Mac mini.
    - **(d) Lượt chấm trên M5.** Chấm theo chuẩn CI bằng `scripts/ci-test-local.mjs` (năm job của `ci-test.yml` trong docker,
      DB dựng từ migration, bỏ qua ca cần dữ liệu thật theo `scripts/ci-bo-qua.json`). Bằng chứng kiểu này hợp lệ cho hàng của M5
      không cần nhìn giao diện trên dữ liệu thật; hàng cần dữ liệu thật chờ bản chép đã lọc ở (a). Giao việc cho M5 sau khi
      hàng HT17 gộp (ba ca test đọc trạng thái máy thu sẽ đỏ trên M5 trước đó), hoặc ghi ba ca ấy là đỏ có tên.
    - **(e) Hàng gộp.** Giám sát Mac mini gộp mọi PR. M5 báo `XONG` kèm số PR và sha trên kênh `phanlemanh/onehub-coord#4`.
      Trong mỗi cửa sổ gộp, PR của M5 gộp sau cùng. Main đổi sau lúc M5 chấm thì M5 tự gộp main và chấm lại trên M5, không dùng
      khoá `s4` của Mac mini. Về `paths` của eval trỏ bộ test: từ hàng mới, khai đúng tệp nhánh sửa thay cho cả vùng (đo 24/11
      trên mười nhánh đang chạy: 76/90 cặp làm cũ nhau với cách khai cả vùng, 3/90 nếu khai hẹp); đây là nới điều kiện «bằng
      chứng cũ», giám sát nêu với Mạnh ở cổng kế tiếp, chưa phải luật.
    - **(f) An toàn.** M5 không giữ tầng A (bỏ 26/11, xem «Sửa đổi 25–26/11» dưới), khoá thu, khoá cloud, khoá model hay token Ops; không chạy bộ thu, gateway, launchd
      thu, `sync-cloud`, `push-ops-facts`. `app/.env.local` của M5 chỉ có `DATABASE_URL` trỏ DB trên chính M5; `data-api` thêm
      `DATA_API_KEYS` để trống. Mạnh tự bật FileVault trên M5. Không thêm hook hay rào mới; cách chia ghi ở mục này và một dòng
      trong `AGENTS.md` mục phân làn.
    - **(g) Sao lưu ngoài nhà.** Giữ mục 46 (QĐ5, QĐ15): bản sao lưu mã hoá lên B2; công cụ đã ký. Gấp hơn vì đĩa máy thu cũ đã
      xoá, bản sao hiện chỉ có Mac mini và ổ SSD cùng nhà. Còn phía Mạnh, đều cần lời riêng: tạo thùng kín và khoá ứng dụng giới
      hạn theo thùng; xác nhận đã cất bản khoá mã hoá; lời chạy lượt gửi đầu và lời nạp lịch launchd. Chưa bật khoá chống xoá
      (Object Lock); quyết sau khi thử khôi phục đạt.
    - **(h) Quy mô.** Mở nhỏ: một phiên trên M5, làm PB1, đo một tuần; chưa dựng đợt riêng với phiên giám sát riêng cho tới khi
      Mạnh cắt thêm việc Invest và API. Căn cứ: hôm nay lộ trình có 139 hàng mở, 3 hàng nằm trọn vùng Invest và API (AC1, PB1,
      EN4), chỉ PB1 làm được ngay; 30 ngày qua 22 trên 311 PR có mã nằm trọn vùng này. Sau một tuần giám sát báo Mạnh số hàng
      M5 xong, phần hạn mức M5 tiêu và số lượt ghim lại do PR của M5 gây ra; Mạnh quyết mở rộng hay dừng.
    - **Hàng:** HT18 `ban-chep-da-loc-cho-may-phat-trien` (T3) cho bước hai của (a). **Ghi ở đâu:** `AGENTS.md` mục phân làn
      (dòng «Máy M5»); luật kênh ở thân issue `phanlemanh/onehub-coord#4`.
    - **Sửa đổi 25–26/11 — M5 là máy mở rộng, giữ nguyên DB máy thu kể cả tầng A.** Ba lời Mạnh gõ trong phiên giám sát, ghi
      lại 30/11 từ sổ trạng thái giám sát (`.acceptance-runs/dieu-phoi-dot0-cam-mau/ban-giao/trang-thai-gs-20261117T2300Z.md`)
      và bộ nhớ dự án `hai-may-mini-m5-2411`:
      1. **25/11 khoảng 14:30Z**, sửa «mở nhỏ, đo một tuần» của (h): «Đồng ý chốt, M5 hoạt động lâu dài và ở nhà và xem nó như
         máy bàn. Máy macbook pro hiện nay của tôi mới là máy xách tay tôi di chuyển. Nên setup nó hiệu quả cao như máy ở nhà và
         tăng tốc tiến trình.» Áp: M5 là máy mở rộng tính toán của Mac mini, chung một hàng việc và một giám sát; M5 tự chấm
         vùng Invest và API; Mac mini giữ khoá quản trị vào M5 lâu dài.
      2. **26/11 khoảng 05:45Z**, sửa (a) và (f): ba câu liền «Trước đây dữ liệu nó nằm trên M5 bạn đang làm quá» · «Đã quyết
         định M5 là bản mở rộng của Mac mini rồi?» · «Bỏ luật đó với máy M5 nhé». Áp: **bỏ luật «M5 không giữ tầng A»**. DB máy
         thu, kể cả tầng A, được chép nguyên sang M5 để M5 chấm mọi suite cần dữ liệu; đường Mac mini → M5 không cần bộ lọc.
      3. **26/11 khoảng 09:21Z**: «Cắt cả hai». HT18 (bản chép đã lọc) và HT25 (đường đẩy bản chép) bị cắt, thay bằng HT32
         «chép nguyên DB sang M5», không thêm plist mới.
    - **Vẫn giữ sau sửa đổi** (Mạnh chưa nói đổi):
      - tầng A không lên cloud, GitHub, kênh tin hay chat;
      - M5 không chạy bộ thu, gateway, launchd thu, `sync-cloud`, `push-ops-facts`;
      - M5 không có khoá vào Mac mini;
      - gộp `main` chỉ ở Mac mini;
      - lịch đẩy hằng đêm (plist mới) cần lời riêng.
    - **Hệ quả:** HT32 chỉ được giao sau khi sửa đổi này vào `main`, để phiên đọc `AGENTS.md` không từ chối việc chép DB.
65. **Quản lý khách API cho data-api** (28/11).
    - **Lời Mạnh:** 06:00Z, gõ «Đồng ý» ở phiên kiểm data-api, trả lời bản đề xuất «Quản lý khách API». GS đã đối chiếu bản ghi
      phiên. Bản đề xuất nằm ở thư mục điều tra cục bộ (gitignored), sau bản kiểm data-api 28/11.
    - **Vì sao cần:** hôm nay `data-api` giữ khoá trong biến môi trường `DATA_API_KEYS`, so bằng chuỗi nguyên văn, và mọi khoá
      đúng đều gọi được mọi đường, kể cả `/v1/listings` (tin rao từng tin). Chưa có tên khách, phạm vi, hạn mức hay đo dùng.
    - **Năm câu chốt theo khuyến nghị:**
      - (1) Tài khoản khách API (tên tổ chức, người liên hệ, thoả thuận, khoá đã băm, lượt dùng) sống trên cloud, là dữ liệu
        của mặt điều khiển data-api, **không thuộc tầng A**. Đây là sửa đổi luật 6, xem `AGENTS.md`.
      - (2) ~~Đối tác thử chỉ được L0 (danh mục) và L1 (thị trường tổng hợp). L2 (tin rao từng tin) chỉ cho khách nội bộ, tới
        khi rà pháp lý xong.~~ **Đã thay bằng (7)(c), 06:53Z** (xem «Bổ sung» dưới): L2 và L3 mở cho mọi đối tác.
      - (3) Chỉ owner cấp khoá và mở lớp; admin xem và thu hồi.
      - (4) Tự xây trên Vercel và Supabase đang có, cộng trang `/ops/api-clients`; không dùng dịch vụ ngoài. Xét lại khi có
        khách trả tiền.
      - (5) Hạn mức thử: khách nội bộ 50.000 lượt/ngày, đối tác thử 5.000 lượt/ngày. Chỉnh sau một tuần đo.
    - **Lời này KHÔNG phủ** (mỗi việc cần lời riêng của Mạnh khi tới bước):
      - DDL và quyền role trên cloud;
      - triển khai AH2;
      - cấp khoá thật đầu tiên.
    - **Rào:** tới khi PB14 gộp, không đưa khoá `DATA_API_KEYS` cho bên ngoài. Lý do: khoá hôm nay không gắn tên khách, không
      thu hồi được nếu không triển khai lại, và chưa có hạn mức. Hạn mức của câu (8) là lớp chặn việc lấy số hàng loạt, nên
      phải có PB14 và PB15 trước khi mở L2, L3 cho đối tác theo (7)(c). Khoá chỉ hiện một lần trên Ops, không gửi qua kênh
      điều phối hay issue GitHub. Dữ liệu khách không bao giờ nằm trong `data-api/` (thư mục đẩy sang kho công khai).
    - **Hàng:**

      | Mã | Việc | Hạng | Sau |
      |---|---|---|---|
      | PB10 | Nguồn ẩn fail-closed: sổ nguồn ẩn rỗng thì API đóng, không mở S02/S08; thêm ô «không lọc» của AC-3 (Ngoài-2 của PB7) | T2 | PB7 |
      | PB12 | Bảng đường → lớp ở một chỗ trong `data-api/src/contract/`; đường chưa khai thì đóng; bảng in vào `/openapi.json` | T2 | — |
      | PB13 | Migration bốn bảng (khách, thoả thuận, khoá, lượt dùng ngày) + quyền role data-api; lược đồ mẫu có bảng rỗng | T3 | — |
      | PB14 | data-api kiểm khoá băm, lớp, thoả thuận từ DB; giữ fail-closed của PB3 | T3 | PB12, PB13, PB7, PB10 |
      | PB15 | Hạn mức ngày, 429, header hạn mức, bảng `api_usage_daily` | T2 | PB14 |
      | PB16 | Trang `/ops/api-clients`: cấp, thu hồi, xoay khoá, sửa thoả thuận, xem lượt | T2 (UI) | PB13 |
      | PB17 | Property thôi phụ thuộc `source_registry` (hợp đồng mới từ PB6 Ngoài-1, Ngoài-2) | — | — |
      | HT44 | Sửa executor `chm_api` gãy sau khi insights trả 410 (hợp đồng mới từ HT20 Ngoài-1) | — | — |

    - **Bổ sung 06:51Z và 06:53Z (Mạnh, cùng phiên):** «Tin phải bao gồm cả liên hệ người bán là thông tin và số điện thoại.
      Hiện nay đường enrich thông qua zalo đã có ở repo zalo-lookup và có cả api.» Bốn câu chốt:
      - (6) Sửa luật 02/11 «số không nằm trong danh sách API» cho **riêng data-api**: tin mang khối `listAgent` (tên, SĐT E.164,
        căn cứ của số `phoneBasis`) khi khoá có L3. Cổng Invest giữ nút «Xem số».
      - (7) **06:53Z sửa sang (c): L2 và L3 mở cho mọi đối tác.** Khoá đối tác mặc định có L0–L3; owner vẫn tắt được từng khách.
        Câu này **thay câu (2)** ở trên. Hạn mức của câu (8) là lớp chặn việc lấy số hàng loạt.
      - (8) Hạn mức tin có liên hệ, tách khỏi hạn mức lượt gọi: nội bộ 20.000 tin/ngày, đối tác 2.000 tin/ngày. Vượt hạn mức
        thì tin vẫn trả về, chỉ không có `listAgent`. Chỉnh sau một tuần đo.
      - (9) Trường Zalo trả về: `hasZalo`, `zaloDisplayName`, `zaloCheckedAt`, **`zaloAvatarUrl`** (Mạnh thêm ảnh đại diện).
        Không bao giờ trả ngày sinh, giới tính, `uid`, `global_id`, ảnh bìa, dữ liệu gốc.
      - EN4 (API tra hồ sơ Zalo) coi như đã có: chính là kho zalo-lookup. Data-api không làm lại đường tra Zalo, chỉ đọc kết
        quả EN3 đã nạp.
    - **Hàng thêm:**

      | Mã | Việc | Hạng | Sau |
      |---|---|---|---|
      | PB18 | Khối `listAgent` (tên, SĐT, căn cứ) trong tin cho khoá có L3, hạn mức tin có liên hệ; ca chiều đỏ cho trường cấm | T3 | PB14, PB15 |
      | PB19 | Trường Zalo trong `listAgent` (có Zalo, tên hiển thị, lúc tra, ảnh đại diện) | T3 | PB18, EN3 |

    - **Đường găng** tới khách nội bộ đầu tiên: (PB7 → PB10) ∥ (PB12 → PB13 → PB14) → PB15 → PB16 → AH2 → áp cloud.
    - Áp cloud và cấp khoá đầu tiên là việc vận hành của người, đi cùng AH2, cần lời riêng; không vào lộ trình.
66. **Danh bạ môi giới ở `/ops/people`: hồ sơ liên hệ đầy đủ và quy trình mời ngay trong Ops** (28/11).
    - **Lời Mạnh:** «Bên cạnh tôi muốn thu hút để acquire chính các môi giới này tham gia cùng mạng lưới… xây dựng lại chi tiết
      hơn cho màn này như một danh bạ contact có thông tin chi tiết. Như các biểu đồ vùng hoạt động, danh sách tin, lịch sử hoạt
      động, thông tin chi tiết profile». Chốt 06:51Z: nhóm B theo khuyến nghị, trừ câu 1 và câu 5 dưới đây. Câu 2 chốt ngay sau
      06:53Z. Bảng phủ ca được «Đồng ý và tiếp tục».
    - **Số đo 28/11 (DB máy thu):**
      - 6.383 môi giới suy luận (có từ 5 tin), 4.784 người còn hoạt động trong 14 ngày.
      - Người nối được với tin: 99,8%.
      - Ở S06, người đăng và người mang số là **hai dòng `parties`**: trong 5.152 cặp số của môi giới, chỉ **2** số gắn đúng
        người đăng; 13.887 người có 0 tin.
      - 13.913 SĐT khác nhau trên tin; chỉ 30 số chưa từng xuất hiện trực tiếp trên tin nào. 83.138 tin S06 mang số ghép (gắn qua tin khác của cùng người).
      - Dữ liệu tin có ở 5 / 34 thị trường.
    - **Câu chốt:**
      - (1) **Quy trình mời** (trạng thái tiếp cận, người phụ trách, ghi chú, hẹn gọi lại, cờ «không liên hệ») **đặt ngay trong
        `/ops` của onehub**; sau này mở API riêng cho khách nội bộ. **Sửa đổi ADR-0017** và lời chốt 03/11, vốn đặt mạng
        lưới môi giới ở Quỹ hàng.
      - (2) Nền tảng không giới hạn khu hay dự án: «Làm API nền tảng nên không giới hạn ở khu vực hay dự án. Ở khu vực hay dự
        án chỉ là cách lựa chọn tối ưu nguồn lực và thời điểm.» Danh bạ, điểm tiềm năng và API phủ toàn bộ. Khu và dự án là
        bộ lọc hoặc trọng số của từng đợt mời.
      - (3) Danh bạ Người lên cloud, chỉ ở `/ops`, vai ops trở lên. DDL cloud cần lời riêng khi tới bước.
      - (4) Người thật gọi từng người. Ai từ chối thì ghi «không liên hệ». Không gửi tin hàng loạt tự động (luật 8). Rà pháp lý
        (Nghị định 13/2023, 91/2020) trước khi chạy chiến dịch có kịch bản.
      - (5) **Ở máy thu, `/ops` hiện đủ hồ sơ Zalo, gồm ngày sinh và giới tính**, vì chỉ Mạnh xem. Chặn hai lớp: trang chạy ở
        máy thu **và** vai owner. Luật 18/11 giữ nguyên: hai trường này không bao giờ lên cloud.
    - **Thời điểm tra hồ sơ Zalo (Mạnh «Đồng ý» 07:15Z):**
      - Tra **sau bước dựng Người** (SĐT đã chuẩn E.164 và đã gộp người, nên mỗi số tra một lần).
      - Là **một nhánh chạy song song** với chuỗi đêm, không nằm giữa chuỗi thu, không chặn `resolve-properties`,
        `xep-hang-gia`, `sync-cloud`. Kết quả vào danh bạ ở lượt chạy kế.
      - Hàng tra theo thứ tự ưu tiên:
        - số mới trong 24 giờ;
        - môi giới đang hoạt động chưa từng tra;
        - số của người có tin mới mà đệm đã hết hạn;
        - phần còn lại theo hạn đệm;
        - người đang ở quy trình mời được làm tươi trước khi gọi.
        - Người có cờ «không liên hệ» không tra lại.
      - Ranh giới làn:
        - lập hàng tra và transform kết quả vào danh bạ Người là **làn Claude**;
        - tra và nạp `stg_*` là **làn thu ZCode**.
      - **KHÔNG lượt tra thật nào** trước khi lớp kiểm lockdown của tài khoản tra chạy trên máy thu và `runtime-map` đã ghi
        (ràng buộc EN3 giữ nguyên).
    - **Bảng tiếp cận của NG7 ghi ở đâu:** chốt ở Cổng Phạm vi của NG7; ghi lên cloud thì cần lời riêng về DDL.
    - **Luật phủ ca:** tính năng không viết riêng cho nơi nào. Thiếu dữ liệu thì tách ba trạng thái «có», «không», «chưa biết».
      «Xong» đo trên toàn bộ DB máy thu. Mỗi hàng chép bảng phủ ca vào `contract.md` ở S1.
    - **Hàng:** xem bản phạm vi `docs/plan/pham-vi-danh-ba-moi-gioi-2811.md`.
      Đường găng: NG0 → NG1 → (NG2 ∥ NG3) → NG7.

67. **Giám sát là vai điều phối: chịu hiệu quả toàn bộ các phiên và lộ trình, xếp tải cho cả hai máy** (29/11). Bổ sung mục 50,
    62 và 64. Bối cảnh: đổi tài khoản, phiên giám sát mới nối đợt bằng `/dispatch:resume` rồi mở phiên dạng thẻ chờ Mạnh bấm,
    hỏi «có mở tiếp không», và để phiên chấm trên M5 đứng không trong khi còn hàng đã viết mã chưa chấm. Mạnh nhắc điều này lần
    thứ mười hai kể từ 30/10 và bảo đưa thành luật.
    - **Lời Mạnh, nguyên văn** (29/11 04:35Z): «Bạn đóng vai trò điều phối, nhiệm vụ của bạn không chỉ dừng lại giám sát mà là
      chịu trách nhiệm hiệu quả cho toàn bộ quá trình thực hiện của các phiên và lộ trình, có nghĩa bạn chịu trách nhiệm gỡ các
      vấn đề phát sinh, mở phiên mới, sắp lượt gộp và gộp. Sắp xếp tải cho cả máy Mac mini và M5 để không máy nào lãng phí tài
      nguyên tận dụng tối đa. Tôi chỉ xuất hiện ở các cổng.» Tiếp đó: «Bạn đưa các điều đó thành luật không chỉ giữ trong phiên
      chat.»
    - **Vai:** giám sát là điều phối. Việc của vai gồm gỡ vấn đề phát sinh ở mọi phiên, mở phiên mới, sắp lượt gộp và gộp. Giám
      sát mở phiên mà không hỏi Mạnh và không để thẻ chờ bấm; kế hoạch do lệnh nối đợt in ra chỉ là mức tối thiểu, dãy có cổng
      đang chờ Mạnh hay có việc có giờ vẫn phải có phiên.
    - **Tải hai máy là việc của giám sát.** Không máy nào đứng không khi còn hàng chạy được. Mỗi lần thức, giám sát lập bảng tải:
      - Mac mini: khoá chấm `s4` (ai giữ, ai kế), các khung có giờ (lượt áp, đêm thu);
      - M5: khe soát và phiên chấm đang làm gì;
      - phiên nào đứng chờ cổng.
    - **Luật xếp tải:**
      - Phiên đứng chờ cổng thì nhận hàng kế của dãy, làm song song tới sát cổng kế.
      - Hàng đã viết mã chưa chấm thì đẩy sang phiên chấm M5 ngay khi M5 rỗi.
      - Hàng buộc DB máy thu hay làn `s4` thì xếp nối đuôi trên Mac mini, tránh các khung có giờ.
      - Máy rỗi mà còn hàng có mã chưa mở thì mở, theo đường găng của nhịp đang làm.
      - Hai dãy không cùng sửa một tệp; hàng chung tệp xếp nối tiếp.
    - **Trần:** cân hạn mức tuần của tài khoản (đo tốc độ dùng trước khi mở thêm; các ngưỡng 90%, 95%, 98% giữ nguyên) và giữ số
      dãy đang làm việc cùng lúc ở mức máy và hạn mức chịu được. Phiên đứng chờ không tính vào trần.
    - **Báo Mạnh:** kết quả và con số, kèm bảng việc ở cổng. Không tường thuật tin nhận việc, không hỏi xin phép cho việc nằm
      trong quyền của vai.
    - **Không đổi — vẫn cần lời riêng của Mạnh:** danh sách ở mục 62.
    - **Ghi ở đâu:** `AGENTS.md` mục «Ai quyết gì»; bảng tải từng lần thức ở sổ trạng thái giám sát trong thư mục đợt.

68. **Làn thu S01 và S02 tách sang phiên ZCode riêng, kênh `s02`** (29/11). Sửa đoạn «Ba phiên ZCode» của mục phân làn (24/11).
    - **Lời Mạnh** (29/11, qua phiên điều phối liên làn): S01 và S02 tạm ra khỏi phiên ZT, sang phiên ZCode «lưu trú ngắn hạn»,
      tên kênh `s02`, worktree `~/dev/onehub-s02`. ZT giữ S05 và S06. Nhập lại với ZT khi việc thu ổn định.
    - **Ràng buộc:** phiên `s02` chỉ đọc tới khi Mạnh duyệt từng nấc của kế hoạch S01/S02 (nấc 1, thử 100 căn S01 lấy mã từ danh
      sách S02, duyệt 29/11). Phiên `s02` không đổi launchd; việc đó vẫn của ZV. Phiên điều phối liên làn vẫn là đầu mối duy
      nhất với mọi phiên ZCode.
    - **Căn cứ:** S02 hỏng 30 đêm từ 29/10 tới 27/11 mà không có cảnh báo (SLO đang 35 ngày). Hai việc của làn Claude đi kèm,
      chưa mở: SLO S02 về 8 ngày kèm cảnh báo đêm đầu lỗi; `cadence_hours` của S02 từ 840 về 24.

69. **Lập lại lộ trình theo năm mục tiêu và chín mốc đang mở** (30/11). Sửa thứ tự mốc của mục 53, thêm mốc cho mục 65 và 66.
    - **Lời Mạnh, nguyên văn** (30/11 08:21Z, phiên lập lại lộ trình): «Theo khuyến nghị» — trả lời bảy câu ở mục 5 của
      `.acceptance-runs/dieu-phoi-dot0-cam-mau/ban-giao/lap-lai-lo-trinh-theo-moc-20261130.md` (bản 2), câu 3 chọn (A).
    - **Căn cứ:** khung sáu mốc 15/11 chỉ còn phủ 50 trong 215 hàng chưa xong; mục 65 (khách API) và 66 (môi giới) chưa có mốc.
      Số đo trên DB máy thu 30/11, giao dịch chỉ đọc: ô Định vị S03 9.778 / 10.331 = 94,6%; tin S03 có hạng cấp dự án 8.181 /
      10.331 = 79,2%; máy thu có khoảng 4.170 tin nhãn giá tốt cấp dự án (S03 1.680, S06 2.487), Invest hiện 0.
    - **Năm mục tiêu:** G1 mỏ neo sản phẩm (mục 42, 48, 51, 53) · G2 vận hành S03 tin cậy và tức thời (mục 49, 52) · G3 data-api
      cho khách thật (mục 65) · G4 mạng lưới môi giới (mục 66) · G0 năng lực giao hàng — không làm mốc, thước là số phút `s4`
      mỗi vòng chấm.
    - **Bảy câu đã chốt:**
      1. Đóng MS1 và MS2. DS2 sang MS5b; NN8 mở lại theo điều kiện «MS2 đạt».
      2. Mốc mới **MS5a**: căn giá tốt cấp dự án của S03 và S06 lên Invest, làm trước MS3, MS4, trên M5. CG7 làm thêm hai việc
         hiển thị: tin «Cần xác minh» xếp cuối; tin cùng người, cùng dự án, cùng cỡ gom thành một dòng «+N tin tương tự». CG7
         vẫn qua Cổng 1.5. Đích chỉ chốt sau khi đếm được `offer_price_rank` trên cloud.
      3. Đích MS3 theo (A): ô 1 là tin căn hộ S03 có **toà hoặc phân khu**; ô 2 là tin có hạng cấp toà hoặc phân khu, đích từ
         50% số tin ở ô 1; tầng là bộ lọc, chỉ đếm. CG11 thêm hạng cấp phân khu ở Cổng Phạm vi. GCH1 mở lại từ chân trời.
      4. MSV tách thành **MSV1** báo động (thêm HT27, HT48, HT49) và **MSV2** tin lên màn nhanh (gộp TT1–TT4, HT10).
      5. Hai mốc mới: **MSA** khách API (đóng ở PB18) và **MSB** danh bạ môi giới (nhận PB19, EN3).
      6. Cổng Đáng: build cho HT32, HT51 (gộp lệnh test trùng), VH1 và DA75 (bí danh toà còn thiếu).
      7. Ký gom các hàng đã máy-thông trên một bảng: `docs/plan/bang-ky-gom-3011.md`, 23 hồ sơ xanh-sạch. Khi dựng bảng mới
         thấy PL39 và PL41 đã có chữ ký từ 26–27/11 (verdict BLOCKED giữ nguyên theo luật ký trên cạnh gãy), nên hai hồ sơ này
         không vào bảng. Kit đã xếp 23 hàng ở ô «Đã giao»; chữ ký chỉ đóng cửa veto, không đổi số hàng mở.
    - **Dọn kèm:** 23 hàng nền cũ chưa động từ hai tuần sang chân trời, mỗi hàng có điều kiện mở lại; PB1 đóng vì đã phủ bởi
      PB8 và PB21. Bốn hồ sơ nháp T1 (ON1, TV0, CI1, CI3) và PL31b ở lại hàng: đóng hồ sơ cần dòng nghỉ kèm chữ ký người, và
      PL34 đã giao còn đứng trên PL31b.
    - **Không đổi — vẫn cần lời riêng của Mạnh:** tiền; DDL và ghi dữ liệu trên cloud (DN4, NG5, DDL của MSA); xoá dữ liệu.
    - **Ghi ở đâu:** khối `moc` và các hàng của `docs/plan/lo-trinh.json` (đợt `chin-moc-3011`, bản phạm vi
      `docs/plan/pham-vi-chin-moc-3011.md`); thứ tự hàng trong mốc là thứ tự làm.

70. **Xếp tám hàng của audit trường tin vào lộ trình; vị trí của tin kế thừa từ danh bạ** (30/11). Bổ sung mục 69.
    - **Lời Mạnh, nguyên văn** (30/11, phiên audit trường tin KT.TT): 11:34:30Z «Báo GS xếp các hàng đề xuất vào lộ trình»;
      12:53:59Z «Đồng ý», trả lời bản báo có danh sách hàng và chỗ chèn.
    - **Căn cứ:** `docs/research/audit-truong-tin-invest-3011.md` (PR #620), số đo chỉ đọc trên DB máy thu và cloud 30/11. Tập
      tin hiện được 98.700 ở máy thu, 98.693 trên cloud. Cloud có dự án cho 10.645 tin và hạng giá cho mọi tin, nhưng Invest
      không hiện hai thứ ấy ở tin nào. Kế thừa danh bạ → tin mới chạy cho `area_id`.
    - **Nguyên tắc vị trí** (Mạnh 30/11, audit mục 3c): căn gắn toà, toà gắn dự án. Địa chỉ và toạ độ đi theo danh bạ dự án,
      không theo thông tin S03; khi hiển thị thì ghép. Theo RESO DD 2.1 (audit mục 3d), tin và toà gặp nhau qua UPI; địa chỉ, toạ
      độ là field của `Building`; dự án, phân khu không có resource nên khai là extension.
    - **Tám hàng (đợt `audit-truong-tin-3011`):**
      - MS5a theo thứ tự VT0 → CG7 → HG1 → VT1 → PL37 → CG16, CG19 (PL37 dựng thêm trên VT1; VT1 đề xuất gộp với DN4 quanh UPI);
      - TS1 vào MS5c trước CG12;
      - API1 vào MSA, dựng trên PB12;
      - S3D1 vào MS3 cạnh PL13;
      - KT1 rồi VT2 vào MS5b.
      Chỉnh DA15 (khai Subdivision, Complex là extension; thêm địa chỉ, toạ độ dự án) ghi ở `ghi_chu`, hợp đồng chưa đổi.
    - **Không phủ — vẫn cần lời riêng của Mạnh:** DDL và ghi trên cloud của VT1 và TS1; đưa toạ độ tin rao lên cloud; chữ ký
      Cổng Đáng của từng hàng; chính sách hiện câu hạng giá cho mọi tin hay chỉ tin giá tốt (Cổng Phạm vi của HG1).
    - **Ghi ở đâu:** `docs/plan/lo-trinh.json` (bản phạm vi `docs/plan/pham-vi-audit-truong-tin-3011.md`).

71. **Luật cấu trúc danh bạ: mười hai luật; thấp tầng mỗi nhà một toà; cây gập về hai tên của DD 2.1** (02/12). Bổ sung mục 22,
    39, 54, 56; sửa ADR-0013 §2, §9 và ADR-0016 §2, §3.
    - **Lời Mạnh, nguyên văn** (02/12, phiên audit cấp dự án):
      - «Hiện nay ở cấp độ dự án đang có 2 cấp độ nhưng tôi thấy gom lại hoặc chưa rõ ràng, ví dụ như Dự án Vinhomes Ocean Park
        là dự án lớn Trong dự án lớn có dự án con, nhưng một số lại gọi là phân khu? […] bảng này nó đang đại diện cho dự án nó
        chưa phản ánh được cấu trúc mô hình dữ liệu chung cho cả cao tầng và thấp tầng?»
      - «Phần này đã thảo luận nhiều và xem các quyết định của nó để chuẩn hoá tránh thu dữ liệu sai lệch?»
      - «Thực hiện kiểm tra lại xem đã đúng với reso dd 2.1 phủ hết các tình huống hiện nay trước khi thành một quyết định chuẩn
        hoá và đưa thành luật.»
      - 04:26Z «Theo khuyến nghị», trả lời bốn câu ở §6.6 của bản audit.
    - **Căn cứ:** `docs/research/audit-cap-du-an-phan-khu-0212.md` (§5 sổ quyết định, §6 kiểm DD 2.1 và bảng phủ ca). Số đo chỉ
      đọc trên DB máy thu 02/12. DD 2.1 tra trên tệp máy đọc chính thức (`generatedOn 2026-10-07`).
      - Cây: 0/660 dự án có cha; còn 3 nút loại `building`; 5 ca phân khu trùng tên còn sống.
      - Thấp tầng: nguồn S16 nạp mỗi khu thành một «toà» (25 «toà», 15.187 căn không trục); nguồn S09 đúc mỗi dãy thành một toà
        rỗng (64 toà ở Ocean Park 1). Nguồn kho có nhiều thấp tầng: S10 khoảng 111 nghìn dòng, S16 30.221 căn, S08 9.353 căn.
      - DD 2.1: không có resource cho dự án, phân khu, căn, thửa; trên toà chỉ có hai tên phẳng `SubdivisionName` và
        `Building.ComplexName`; SubId dành cho phần con của một bất động sản, nhà trên lô riêng dùng UPI.
    - **Bốn câu đã chốt:**
      1. **Loại hình không phải một cấp của cây.** Nguồn tách phần cao tầng, thấp tầng, shophouse thành «dự án» riêng thì nối
         về một dự án; tên nguồn thành bí danh.
      2. **Mô hình thấp tầng.** Khu chủ đầu tư công bố là phân khu. Mỗi nhà nguyên căn là một toà, UPI không SubId, không trục.
         Dãy, lô là thuộc tính của nhà. Shophouse chân đế là căn trong toà; shophouse thấp tầng là toà. Bộ nạp dừng đúc toà cho
         dòng thấp tầng tới khi 25 «toà» hiện có được tách. DA12 mở từ mục chờ, ngay sau MS3.
      3. **Gập cây về hai tên của DD.** `SubdivisionName` là dự án gần toà nhất (dự án con nếu có). `ComplexName`, `ComplexId`
         là phân khu hay cụm gần toà nhất. Dự án cha và phân khu đứng trên cụm là extension.
         **Đã thay bởi mục 81** (23/12): vế «hay cụm» và vế «phân khu đứng trên cụm». `ComplexName` là phân khu; cụm (S1, S2,
         R1) không trả ra ngoài. Dự án cha vẫn là extension.
      4. **Tin và nhóm so giá theo dự án con.** Tin chỉ nêu tên dự án cha («Ocean Park») gắn dự án cha, và chỉ có hạng khi cha
         đủ 10 phiếu. **Đã thay bởi mục 81** (23/12) với tên chỉ gom nhiều dự án: «Ocean Park» là khu lớn, chỉ để tìm và lọc.
         Với dự án cha thật, như Ocean Park 1 của Masteri Waterfront, câu này vẫn đứng.
    - **Bảng luật L1–L12:** `docs/architecture/mo-hinh-danh-ba-du-an.md` §3.2, là nơi ghi duy nhất. ADR-0016 thêm câu 12 vào
      «Luật cho mọi việc sau». Tám luật không cần câu hỏi mới vì đã có căn cứ ở mục 22, 39, 40, 44, 54, 56.
    - **Không phủ — vẫn đi cổng hoặc cần lời riêng của Mạnh:**
      - tách 25 «toà» (15.187 căn) trên DB máy thu: hồ sơ áp và Cổng Bằng chứng của DA12, có sao lưu và cách lùi;
      - dãy, lô dùng `TaxBlock`, `TaxLot` của DD hay khai extension: Cổng Phạm vi của DA12;
      - tách `house` thành `Townhouse` và `SingleFamilyResidence`: vẫn chờ Q7 (**mục 81**, 23/12: tiêu chí tách là cách xây;
        việc thêm trường vẫn là hàng riêng);
      - mọi DDL hay ghi dữ liệu trên cloud;
      - nhà, đất, phòng, mặt bằng ngoài dự án (114.497 tin): ngoài bộ luật, vẫn theo mục 22, chờ ADR-0016 Đợt 2.
    - **Hàng (giám sát cắt và xếp, chưa vào `lo-trinh.json`):**
      - bộ nạp S16, S09, S10 không đúc toà cho dòng thấp tầng (làm trước);
      - DA12 mở lại, đứng trên việc đó;
      - kiểm hằng đêm L1–L8 vào `dq_check_results`;
      - DA8 rồi DA38 (dự án cha, dự án con), mang câu 4 (**mục 81** thay câu 4: viết lại câu giao của hai hàng);
      - DA19 lát năm cặp phân khu trùng tên;
      - CG11 đổi nhãn ô «Có hạng cấp toà» thành «Có hạng cấp phân khu, toà».
72. **Hạn tám mốc theo phương án B, chỉ hàng lõi** (02/12; lời Mạnh nguyên văn «Mốc: B, chỉ hàng lõi», GS chuyển trước 09:56Z): MS5a giữ 05/12; MSV2, MS3 07/12; MSA, MSV1 08/12; MS4 10/12; MS5c 13/12 (CG12 giữ lại: Mạnh duyệt Cổng Phạm vi CG12 cùng ngày; +1 ngày cho một lượt chấm T3 trên M5); MS5b 14/12; MSB 15/12. Hàng cắt sang mốc nối tiếp `<mốc>-sau` chưa có hạn; DA13 bỏ DA10, DA19 khỏi `dung_tren`. GCQ1 về MS4 vì GT2 (lõi) đứng trên nó; GCQ1 bỏ PL18 khỏi `dung_tren` vì đã dựng và đang chấm mà không cần PL18 (GS phán 02/12). Căn cứ, danh sách giữ và cắt: bản kiểm mốc `kiem-moc-20261201.md` §9 (đợt dot0-cam-mau); ghi ở `docs/plan/lo-trinh.json`.
73. **Một việc một tên gọi: `<mã> <tên ngắn>` ở mọi chỗ người nhìn** (06/12; Mạnh gõ ở phiên giám sát khoảng 01:35Z «Điều chỉnh lại cách đặt tên tôi không thể nhận diện được Ví dụ bạn kêu GT0 tôi không thể tìm thấy?», rồi khoảng 01:36Z «Nên nhất quán cách đặt và gọi tên ghi thành luật»). Bối cảnh: giám sát gọi «GT0» trong bảng việc chờ, nhưng phiên giữ việc mang tên «U2.GT9 …», PR #711 mang chữ «mã album S03», còn tên các phiên dùng chữ tắt nội bộ (r3, E8, s4, mã tin kênh). Luật ở `AGENTS.md` mục «Gọi tên việc»: tên gọi = mã hàng của `docs/plan/lo-trinh.json` + tên ngắn tiếng Việt chốt ở tiêu đề PR; tên phiên `<dãy>.<mã> <tên ngắn> (<trạng thái>)`, việc chờ người đứng đầu kèm «CHỜ ANH»; báo người mỗi dòng có tên gọi, một câu «việc này là gì», link PR và link phiên giữ việc; dòng gõ gõ ở phiên giữ việc. Thay khuôn tên phiên chốt 30/11 (giữ «dãy.mã» đứng đầu, thêm tên ngắn bắt buộc, bỏ chữ tắt).
74. **MS3 khép; TT2 sang MSV2-sau; MSA đổi đích thành «một đối tác tích hợp xong», hai pha, AH2 vào MSA** (06/12; Mạnh gõ ở phiên giám sát 10:10:44Z, nguyên văn ba dòng: «MS3: khép, chuyển GCH1 GT10 sang MS3-sau» · «TT2: rút sang MSV2-sau» · «MSA: đổi đích — một đối tác tích hợp xong; Pha 1 09/12, Pha 2 13/12; AH2 vào MSA làm A0»). MS3 khép với ô 2 = 4.659 / 5.987 = 77,8% (đích từ 50%), ghi ngày khép ở trường `that`; GCH1, GT10 (Mạnh dừng 05/12) sang MS3-sau. MSA: hạn Pha 1 09/12 là trường `ngay` của mốc, Pha 2 13/12 ghi ở trường `pha`; AH2 «data-api có bản deploy chạy được» rời chân trời thành hàng của MSA (A0 trong đề xuất «đối tác tích hợp trước, dữ liệu cải thiện liên tục sau» bản 2, đợt dot0-cam-mau). Các việc A1–A5 của bản 2 chưa cắt thành hàng. Triển khai thật, đổi cấu trúc bảng trên cloud và cấp khoá thật vẫn cần lời riêng (mục 65). Ghi ở `docs/plan/lo-trinh.json`.
75. **Ảnh thu nhỏ qua mặt API — sửa luật 6** (02/12; Cổng Phạm vi AC1, Hỏi-4, lời Mạnh nguyên văn «có, sửa luật 6 cho mặt API»):
    mặt API (PB4) được trả URL ảnh thu nhỏ trong thùng, cùng điều kiện qua cổng ảnh như cổng Invest. Sửa đổi lời 02/11 và ADR-0007;
    chữ luật ở AGENTS.md luật 6. Không đổi chữ nào khác của luật 6.
76. **Cổng nhà phát triển cho data-api ở `vnre.io` — sửa luật 9** (12/12).
    - **Lời Mạnh** (gõ ở phiên hướng dẫn API cho đối tác, giờ UTC): 00:10:45Z «dùng vnre.io cho API»; 00:15:58Z «Theo khuyến nghị»
      cho ba câu dưới. Bối cảnh: Mạnh mua tên miền `vnre.io` sáng 12/12 và gắn vào project Vercel của data-api (`vnre.io`,
      `www.vnre.io`); lúc chốt, DNS chưa phân giải. Bản chạy hiện ở địa chỉ mặc định của Vercel, phiên bản 0.2.0.
    - **Ba câu chốt theo khuyến nghị:**
      - (1) **Mặt thứ ba ngoài Invest và Ops:** tài liệu tĩnh ở `vnre.io/docs`, chung project Vercel của data-api; trang tra cứu
        sinh từ `/openapi.json` (Scalar hoặc Redoc); không đụng app Invest. Sửa luật 9 (`AGENTS.md`) và
        `docs/architecture/portals.md`, chỉ cho mặt tài liệu tĩnh này.
      - (2) **Giai đoạn 1 giữ mục 65 câu (3):** chỉ owner cấp khoá; chưa làm bảng điều khiển cho khách. Thêm đường `/v1/me` để
        khách tự xem lớp, hạn mức và lượt dùng hôm nay bằng khoá của mình. Bảng điều khiển có đăng nhập để giai đoạn 2 (cần
        quyết cách đăng nhập của khách).
      - (3) **Sandbox:** đối tác mới nhận khoá trên dữ liệu mẫu (`data-api/seed.sql`) trước, rồi mới nhận khoá dữ liệu thật.
    - **Đợt 1:** chín trang — Tổng quan · Bắt đầu nhanh · Xác thực · Tra cứu API · Lớp dữ liệu và hạn mức · Mã lỗi · Nhật ký
      thay đổi và phiên bản · Điều khoản và chính sách dữ liệu · Trạng thái; cộng `/v1/me`. Đợt 2 (chưa cắt): Khoá của tôi ·
      Lượt dùng · Gói và thoả thuận. Đợt 3 (chưa cắt): thử gọi trên trang, SDK, báo tin đổi/rút, thanh toán.
    - **Phát hiện đi kèm:** `/openapi.json` in `servers` dựng cứng `http://localhost:${PORT}` (`data-api/src/app.ts`); README khai
      biến `PUBLIC_URL` mà mã không đọc. Đổi biến Vercel không đủ, phải sửa mã (hàng PB27).
    - **Lời này KHÔNG phủ** (mỗi việc cần lời riêng của Mạnh khi tới bước): đặt `PUBLIC_URL=https://vnre.io` trên Vercel; triển
      khai; nơi chạy sandbox (DB mẫu ở đâu); cấp khoá thật; `/sync-public`; bảng điều khiển có đăng nhập của khách.
    - **Hàng** (đợt `cong-nha-phat-trien-1212`, `docs/plan/pham-vi-cong-nha-phat-trien-1212.md`): PB27 `/openapi.json` in địa chỉ
      công khai · PB28 đường `/v1/me` · PB29 khung tài liệu và bốn trang vào việc · PB30 năm trang tham chiếu và chính sách ·
      PB31 khoá thử trên dữ liệu mẫu; chờ điều kiện: PB32 cấp khoá thử trên Ops, PB33 bảng điều khiển khách, PB34 đợt 3.
    - **Nơi chạy bản mẫu** (Hỏi-1 của PB31; Mạnh gõ ở phiên P3 lúc 09:55Z 13/12, nguyên văn «Hỏi-1: (a) project Vercel riêng + DB
      Postgres riêng cho bản mẫu»): bản mẫu chạy trên một project Vercel riêng (ví dụ `sandbox.vnre.io`) với DB Postgres riêng dựng từ
      `data-api/db/schema.sql` + `data-api/seed.sql`, `DATA_API_ENVIRONMENT=test`. Hàng PB38 triển khai bản mẫu (sau PB31, PB36).
      Lời này KHÔNG phủ: tạo project, tạo DB cloud, gắn tên miền, cấp khoá thử thật đầu tiên — mỗi bước cần lời riêng của Mạnh.

77. **Kiến trúc ba tầng; khối thu thành kho riêng sau khi đầu ra chuẩn hoá** (15/12; ADR-0020). Việc: chưa có mã · tên ngắn
    «quy hoạch nền dữ liệu».
    - **Lời Mạnh** (gõ ở phiên «Refactor onehub-invest repo», giờ UTC): khoảng 01:48Z «Chỉ bất động sản trước»; khoảng 02:04Z
      «Chốt, ghi vào» cho câu «Chốt tách khối thu thành kho riêng, sau khi chuẩn hoá đầu ra?»; khoảng 02:18Z «Theo khuyến nghị»
      cho bốn câu còn lại. Lý do tách do Mạnh nêu: «thu biến đổi thường xuyên còn các hạng mục còn lại ít thay đổi. Chỉ cần
      output đầu ra của thu chuẩn hoá thì nên tách biệt.»
    - **Sáu điều chốt:**
      - (1) **Ba tầng** thu → đường ống → sản phẩm (API dữ liệu, cổng Invest, cổng Ops), ba phần khung cắt ngang là điều phối,
        cửa agent, sổ nguồn; kèm luật ranh giới đích: sản phẩm chỉ đọc bảng tính sẵn và không nhập mã của đường ống; agent gọi
        model qua một cửa và không ghi thẳng bảng chính.
      - (2) **Điểm cắt của khối thu là «sau snapshot, trước nạp».** Bước nạp thuộc đường ống. Bảng phân làn trong `AGENTS.md`
        sửa theo khi làm chặng 2, không sớm hơn.
      - (3) **Khối thu thành kho riêng, sau bốn việc chuẩn hoá đầu ra:** chốt điểm cắt · hợp đồng thu thành bản máy kiểm có test
        hai phía · hợp đồng chỉ thêm, không sửa nghĩa cũ · cắt đôi lệnh chạy hằng ngày.
      - (4) **Kho chính giữ công khai tới khi CI chạy được trên máy nhà, rồi về riêng tư.** Trong lúc chờ, tài liệu chiến lược
        không đẩy lên kho này.
      - (5) **Phạm vi: chỉ bất động sản trước.**
      - (6) **Chặng 2 vào lộ trình sau khi đường găng hiện tại khép,** qua cắt lượt; phần chỉ thêm tài liệu và rào chỉ đo được
        làm sớm hơn.
    - **Số làm căn cứ** (30 ngày, 15/11–15/12): khối thu chạm 33 trên 223 lượt vào `main` có đổi mã, trong khi các nhánh `zcode/*`
      có 241 commit trên 51 nhánh; hợp đồng dữ liệu đổi 4 lượt và chưa có bản máy kiểm. Bảng đầy đủ và lệnh đo ở ADR-0020.
    - **Xong chặng 2 khi sáu số đạt** (ADR-0020): lượt chạy tra được bằng truy vấn · 0 tệp gọi model ngoài cửa agent · 0 tệp thu
      ngoài khối thu · 0 chỗ nhập mã trái bảng luật · hợp đồng thu có bản máy kiểm · 0 lệnh hằng ngày nối thu với chế biến.
    - **Lời này KHÔNG phủ** (mỗi việc cần lời riêng của Mạnh lúc làm): tạo kho thu mới và chế độ của nó; đổi lịch chạy trên máy
      thu; sửa bảng phân làn; đổi kho chính sang riêng tư và dựng máy chạy CI; cắt việc của chặng 2 vào lộ trình. Không luật an
      toàn nào đổi, không nấc tự chủ nào được nâng.
78. **Khung năm vòng tự động hoá; cắt việc của chặng 2 vào lộ trình** (15/12; đợt `nen-ba-tang-1512`). Việc: chưa có mã · tên
    ngắn «quy hoạch nền dữ liệu».
    - **Lời Mạnh** (gõ ở phiên «Refactor onehub-invest repo», 15/12, sau mục 77): «Soạn bản phạm vi chặng 2, có sổ thực thể»;
      về cách cắt, «nên bắt đầu từ những deliverable/output từ đó gom các hàng và đặt các mốc»; nêu bốn ý định tự động hoá (bài
      mới thành tin đã làm giàu tới người dùng API sau 5–10 phút · lô đêm phân loại, nhóm, gộp, xoá · tự gắn nhãn bằng model
      đối kháng và model lớn phân xử · tự lập lịch thu theo chuẩn đầu ra); rồi «Lấy năm vòng» cho câu «lấy năm vòng này làm
      khung mốc để cắt lượt cùng chặng 2, hay sửa khung trước?».
    - **Khung:** năm vòng của một băng chuyền, mỗi vòng một mốc không ngày: MSD1 vòng thu · MSD2 vòng phút · MSD3 vòng đêm ·
      MSD4 vòng học · MSD5 vòng canh; thêm MSD6 quyền dùng của nguồn một chỗ (mốc nền). Mỗi mốc có người nhận, phép thử nhận
      hàng và số đo. Sáu số của ADR-0020 vẫn là điều kiện khép chặng 2. Bản mục tiêu: `docs/plan/muc-tieu-tu-dong-hoa-1512.md`;
      bản phạm vi: `docs/plan/pham-vi-nen-ba-tang-1512.md`.
    - **Lượt cắt:** 19 hàng `BT`, 9 mục chờ điều kiện. Việc đã có trên lộ trình mà năm vòng cần giữ nguyên mốc; dời là quyền
      của phiên giám sát. Theo mục 77 điều 6, chỉ BT1, BT2, BT22 (chỉ đọc, chỉ thêm tài liệu) mở vòng trước khi đường găng
      hiện tại khép.
    - **Lời này KHÔNG phủ** (mỗi việc cần lời riêng của Mạnh ở cổng của nó): model trọng tài nhận chữ bài (luật 6); nâng bất kỳ
      ô nào lên nấc tự áp (luật 7, mục 61); trần tiền model cho bước đọc 24/7 *(23/12: đã có lời, mục 82)*; job nền mới và đổi lịch trên máy thu; luật rút
      tin; và mọi điều mục 77 đã ghi là không phủ, trừ việc cắt lượt. «Xoá» trong ý định lô đêm cắt thành «rút» (rời màn và
      API, không xoá khỏi kho). Đích «10 phút» của vòng phút là đề nghị, chốt ở Cổng Phạm vi của BT22 *(24/12: điểm cuối đã có lời,
      mục 83)*.
79. **Gom hàng tồn vào sáu mốc MSD; giải ba mốc «phần sau»; dọn mục chờ** (17/12). Việc: chưa có mã · tên ngắn «gom hàng
    vào sáu mốc MSD».
    - **Lời Mạnh** (gõ ở phiên rà sáu mốc, 17/12): «Từ MSD1 -> MSD6 Kiểm tra lại deliverable của từng mốc phân tích thời
      gian của máy từ đó xác định thời gian hoàn thành. Đứng từ các cột mốc này rà soát lại những hạng mục tồn hoặc đang
      dang dở nhưng vẫn còn giá trị đóng góp cho mốc thì gom lại để có một kế hoạch hoàn chỉnh. Những dãy/mã nào lỗi thời
      thì đề xuất dọn.»; sau bản rà, chọn «Làm PR lộ trình». Bản rà: `docs/plan/ra-sau-moc-msd-1712.md`.
    - **Gom (sửa câu «giữ nguyên mốc» của mục 78):** 41 hàng vào sáu mốc. MSD1 14 hàng · MSD2 6 · MSD3 10 · MSD4 9 ·
      MSD5 11 · MSD6 7. GT5, GT6 ở lại MS4; PB40, AC5 đang dở ở lại mốc của chúng.
    - **Giải mốc (sửa mục 72):** MSV1-sau, MSV2-sau, MS4-sau không còn; hàng của chúng sang MSD1, MSD2, MSD3, MSD5. TT4 về
      hàng chưa có mốc, chờ trả lời câu «kéo hay đẩy» của bản mục tiêu.
    - **Dọn:** đóng DAZ1, DAZ2 (S09 đã thu và nạp ngoài hồ sơ của hàng) và bảy mục chờ có căn cứ trong hồ sơ đã ký hay
      trên main (KH-KV3, NN10, HD12, OH2, DF7, RM2, GD11); TV18, ON17 ghi lại là «chưa giao, cắt thành hàng của MSD1» vì
      hồ sơ của VH2 ghi hai việc này là hàng riêng; chín mục chờ khác trỏ điều kiện mở về hàng của MSD; 17 mục «MS5
      đạt» ghi lại theo MS5a, MS5b, MS5c; mục chờ trùng mã NH2 đổi thành NH5.
    - **Đối chiếu tiếp** (Mạnh gõ «Đối chiếu tiếp», 17/12): đóng thêm năm hàng có căn cứ trên main và DB máy thu — ON1, TV0,
      CI1, CI3 (đã gộp từ tháng 10–11, hồ sơ T1 còn ghi draft), PB11 (gộp vào HT43) — và năm mục chờ CG4, CGP1, YC2, TV14,
      PL26. DA10, DA39, PX2, PL10b, DA8, DA38, ON20 nhận số đo 17/12 vào ghi chú (DA10: đề nghị đóng, chờ giám sát đóng cùng
      hồ sơ Cổng Đáng); SH8, DA27 ghi «AH2 đã giao, điều kiện mở đã đạt».
    - **Không đổi:** hạn của các mốc có ngày, hạng và câu giao của mọi hàng, luật an toàn. Sáu mốc MSD vẫn không gắn
      ngày; khoảng ngày trong bản rà là ước theo giờ máy đo từ 24/11, không phải hạn.
    - **Lời này KHÔNG phủ:** năm lời riêng của mục 78; đóng các hàng và mục chờ mà bản rà ghi «chờ giám sát phán»; xoá
      nhánh, worktree; đóng đợt đang chạy.
    - **Bối cảnh trong kho tri thức** (19/12): trang đợt gom khung năm vòng và hàng của sáu mốc,
      `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e`; ghi chú của sáu mốc MSD trỏ về đó.

80. **Nâng kit lên Delivery Loop 3.9.0 ở ranh giới đợt, phương án (b)** (17/12 và 19/12). Việc: chưa có mã · tên ngắn «nâng
    kit Delivery Loop 3.9.0» (giám sát cấp mã cho vòng nâng kit khi tới bước 4).
    - **Lời Mạnh:** 17/12 «Duyệt chuyển ở ranh giới: gộp xong bốn việc, đóng đợt, nâng kit, mở đợt MSD» và «Cho chặn Delivery
      Loop trong kho tới khi nâng kit»; 19/12 gõ ở phiên phân tích nâng kit «Chốt (b), giao giám sát làm theo bảng bước».
    - **Bảng bước (b):** 0 chặn nạp hai chợ trong kho bằng `settings.local.json` (đã xong 17/12) · 1 gộp BT22, BT1, AC5, AC6
      bằng kit 2.37.0 (đã gộp: #785, #790, #787, #791) · 2 DN8 ghim lại rồi gộp trước khi đóng đợt, hoặc mang sang đợt MSD ·
      3 đóng đợt `dot0-cam-mau` khi khoá trống · 4 vòng nâng kit hạng T3, một hàng, chấm trên M5 · 5 cài sáu gói 3.9.0 phạm vi
      kho trên Mac mini và M5 trước khi gộp bước 4 · 6 ghim lại các hồ sơ đo ra cũ ở bước 4, một làn · 7 mở đợt MSD với nguồn
      hàng là sáu mốc MSD1–MSD6 · 8 bật dần các khoá mới, mỗi khoá có số đo trước và sau.
    - **Lời này KHÔNG phủ** (mỗi việc cần lời riêng khi tới): thẻ đóng đợt; ba cổng của vòng nâng kit, kèm phán việc đổi
      đường lệnh kiểm trong hồ sơ đã ký có tính là đổi phép đo đã ký không; lệnh cài gói trên hai máy (Mạnh chạy); thẻ khởi
      tạo đợt MSD; quyền tự gộp và mọi khoá chạm quyền gộp.
    - **Vì sao:** kit cũ đóng băng ở 2.39 nên ở lại là mất đường vá; bản mới chỉ nâng khi không có đợt đang chạy; kho nạp cả
      hai bộ kit cùng lúc là cùng loại lỗi HT41.
    - **Bản phân tích** (17/12, phiên phân tích nâng kit trên Mac mini): trước nằm ngoài kho, từ 19/12 ở kho tri thức,
      `onehub-invest-tri-thuc:wiki/chu-de/nang-kit-delivery-loop.md#ded061ad3cb65bd3631e4b48de13b4465acae363` (bản thô
      `raw/2026-12-19-nang-kit-delivery-loop-1712/`).
    - **20/12** Mạnh nhận gói soát north star: bước 6 không ghim lại hàng loạt (ghim khi lưới gọi tên), bước 5 chạy cùng lượt
      Cổng 1.5; đích đổi sang Delivery Loop 3.10.0 (Mạnh «Chốt 3.10.0»); giám sát phán bước 8 theo bảng ở
      `docs/plan/nang-kit-3-9-0.md`. Vòng nâng kit mang mã HT65, hồ sơ `_acceptance/nang-kit-delivery-loop-3-9-0/`.
    - **20/12 gộp:** HT65 qua Cổng Bằng chứng, gộp PR #803 (main `1db0262f8`); đợt `dot0-cam-mau` đã đóng trước đó cùng ngày.
      Bước 7 (mở đợt MSD) và bước 8 (bật dần khoá) do phiên giám sát chạy kit 3.10.0 làm tiếp.

81. **Bốn luật dữ liệu chung với Inventory, thay mười lời cũ** (23/12). Việc: DA82 · tên ngắn «sổ luật theo bốn luật
    chung». Sửa mục 39, 71; ADR-0011 Quyết định 2; ADR-0013 §2, §8, §9; ADR-0016 §1, §2, §3; luật L2, L11 của bảng cấu trúc;
    nguyên tắc N1 (10/12).
    - **Lời Mạnh ở kho này:** 23/12 lúc 14:06:28 giờ Việt Nam (07:06:28Z), gõ ở phiên rà kho, «Theo khuyến nghị», trả lời bốn
      câu ở mục 7 của bản rà. Khuyến nghị là lối 1 ở cả bốn câu.
    - **Lời Mạnh ở kho onehub-inventory**, 23/12, giờ Việt Nam. Chép theo gói PR #844; kho này không đọc được bản ghi phiên bên ấy.
      - 07:06 «Tạm chốt luật, nhưng tôi muốn còn một phân vùng theo ranh giới địa lý hành chính và đường. Đây là cách phân loại
        song song ví dụ như Tỉnh -> Phường/Xã để mapping vào nhà, dự án. Một công ty môi giới họ không chỉ hoạt động theo dự án
        mà còn bên ngoài dự án.»
      - 07:52 «Tạm chốt. Một điểm nữa đó là loại hình nhà ở và tôi muốn rà lại giữ RESO là chuẩn, chỉ chấp nhận bổ sung thêm nếu
        đặc trưng riêng của thị trường Việt Nam mà RESO không có, về từ nhãn để hiển thị thì có thể thiết lập trong ứng dụng để
        hiển thị theo cách gọi ngôn ngữ riêng của mỗi sàn, địa phương. Hãy rà soát.»
      - 08:45, chốt luật loại hình: «Chốt và còn hạng mục cuối tôi cũng muốn làm rõ đó là Nhà đã hình thành và Nhà chưa hình thành
        (Hay gọi dự án) Hãy dùng nguyên tắc gốc, chuẩn reso, luật việt nam, thông lệ thị trường để đề xuất.»
      - 09:22, chốt luật nhà đã, chưa hình thành: «Chốt»
      - 09:24 «Chốt luôn hai luật dự án và phân vùng địa lý»
      - gói không ghi giờ: «vnre cũng là một dự án của tôi họ onehub nên gửi tất cả luật đã chốt cùng dữ liệu hành chính kèm
        những tài liệu liên quan (nếu có) đến kho để vnre đồng bộ.» · «Nên dùng chung danh bạ phường xã để khi đồng bộ nhất
        quán.»
    - **Căn cứ:** gói `docs/research/bon-luat-chung-2312/` (chữ đủ của bốn luật ở README §1–§4, đính chính ở §8) và bản rà
      `docs/research/ra-soat-bon-luat-chung-2312.md`: trong 27 ý, kho khớp 8, lệch 15, chưa có 3, không áp dụng 1.
    - **Bốn luật, bản gọn:**
      1. **Dự án.** Với mỗi tên, hỏi lần lượt và dừng ở câu «có» đầu tiên:
         - có quyết định đầu tư riêng, hoặc do chủ đầu tư khác đứng tên mở bán → **dự án**, kể cả khi nằm trong dự án khác;
         - chỉ là tên gom nhiều dự án → **khu lớn**, chỉ để tìm và lọc;
         - một khối nhà có dãy số căn riêng → **toà**;
         - nhóm toà hoặc nhà trong một dự án → **phân khu**, một cấp, lấy nhóm gần toà nhất;
         - chỉ là đợt mở bán hoặc loại hàng → tên gọi khác, không phải cấp;
         - chưa đủ căn cứ → dự án riêng của sàn (việc của phần mềm sàn, kho này không dùng).

         «Chủ đầu tư khác» là bên đứng tên mở bán, không phải công ty đứng sau; tên và mã số công ty vẫn lưu như một thông tin.
         Căn là đơn vị bán riêng hoặc cho thuê riêng được, kể cả căn chỉ cho thuê. Dự án một toà vẫn lưu cả dự án lẫn toà. Mã
         không chứa tên, cấp đổi được về sau. Sang RESO: dự án vào `SubdivisionName`, phân khu vào `ComplexName`, toà vào
         `BuildingName`; khu lớn không có ô riêng và không mượn trường khác.
      2. **Phân vùng địa lý**, song song với luật dự án. Chỉ hai cấp là tỉnh và phường, xã, theo danh sách nhà nước. Đường ghi
         riêng, không nằm dưới phường. Mỗi nhà thuộc đúng một phường. Nhà không bắt buộc có dự án. Địa chỉ là tên gọi, không phải
         mã. Số nhà chỉ dùng trong sàn.
      3. **Loại hình.** Loại chuẩn lấy đúng từ RESO, không thêm. Tên Việt Nam mà RESO không có nằm ở tầng dưới, mỗi tên gắn đúng
         một loại chuẩn: liền kề, shophouse, song lập, tứ lập, đơn lập; thêm officetel, condotel khi có sàn bán. Nhà phố hay biệt
         thự là do cách xây: sát nhau thành dãy là nhà phố (`Townhouse`); đứng riêng, ghép hai hay ghép bốn là nhóm biệt thự
         (`Single Family Residence`); mặt phố hay trong ngõ không đổi loại. Đất nhận bằng nhóm `Land`. Chữ hiển thị do mỗi sàn
         đặt, trang khách giữ chữ chung.
      4. **Nhà đã, chưa hình thành.** Một phép thử: nhà đã xây xong và nghiệm thu chưa. Không biết thì để trống, máy không đoán.
         «Dự án» chỉ là nơi chốn, không dùng để gọi nhà chưa hình thành. Ghi ở toà hoặc dãy, căn lấy theo, căn nào khác thì ghi
         riêng; không gán một tình trạng cho cả dự án. Giấy tờ và người bán là chuyện riêng. Nhà chưa hình thành thì hỏi ngày dự
         kiến nhận nhà, và trang khách nói rõ. Đất không dùng ô này.
    - **Bốn câu Mạnh chọn cho kho này:**
      - **Shophouse** có đất riêng là nhà phố; shop chân toà vẫn là mặt bằng. Thứ tự: DA12 thấp tầng mỗi nhà một toà → xem
        lại view `v_toa_l4` → mới đổi mã; đổi trước thì 12 khu (1.177 căn) rời API (suy từ mã, chưa gọi thử). Tới lúc ấy 3.845
        căn đã ghi mặt bằng giữ nguyên, 519 căn còn trống để trống. 430 căn nguồn khai thẳng là dịch vụ thương mại vẫn là mặt
        bằng.
      - **Cụm** (S1, S2, R1): trả ra ngoài chỉ có phân khu, nên toà S1.05 thuộc The Sapphire (31 toà, 18.674 căn đổi tên, đều ở
        Ocean Park 1). Cụm giữ bên trong kho để đọc bài chỉ nêu «S1». Nhóm so giá theo phân khu. Cụm có tên riêng như Park Hill
        Premium thành phân khu.
      - **«Ocean Park» đứng trơn** là khu lớn, chỉ để tìm và lọc, không đúc thành nút cha. 94 tin giữ Ocean Park 1 vì có căn cứ
        khác; 84 tin xét lại, không có căn cứ thì để trống dự án. Dự án cha thật vẫn đứng, như Ocean Park 1 của Masteri Waterfront.
      - **Ba lời cũ thay cả ba** (dòng 1, 8, 9 của bảng dưới). `Room` của tin phòng cho thuê giữ tới khi làm cho thuê phòng.
    - **Mười lời cũ, đã thay bởi mục này:**

      | # | Lời cũ, nguyên văn | Ghi ở | Nay |
      |---|---|---|---|
      | 1 | «So chủ đầu tư theo mã số doanh nghiệp, không theo tên.» | mục 39, sửa 10/12 | So theo bên đứng tên mở bán |
      | 2 | «đợt bán cùng chủ đầu tư là phân khu hay cụm» | mục 39, sửa 10/12 | Nhóm toà có tên riêng là phân khu; chỉ là đợt bán thì là tên gọi khác |
      | 3 | «`ComplexName`, `ComplexId` là phân khu hay cụm gần toà nhất. Dự án cha và phân khu đứng trên cụm là extension.» | mục 71 câu 3; L11; ADR-0013 §2 | `ComplexName` là phân khu, cụm không trả ra. Dự án cha vẫn là extension |
      | 4 | «Tin chỉ nêu tên dự án cha («Ocean Park») gắn dự án cha, và chỉ có hạng khi cha đủ 10 phiếu.» | mục 71 câu 4; L2; ADR-0016 §3; câu giao của DA8 | Tên khu lớn không nhận tin. Dự án cha thật vẫn theo lời cũ |
      | 5 | «khu đô thị, đại đô thị là quy mô của dự án» | mục 39 Hỏi-1 | Vẫn đúng với một dự án, như Grand Park. Tên gom nhiều dự án là khu lớn |
      | 6 | «Thứ bậc chung hai khu: Dự án → Phân khu → Cụm (khi có) → Toà → Trục → Căn» | `CONTEXT.md` «Cụm», 24/11 | Trả ra thì không có bậc cụm |
      | 7 | «năm mã shophouse/thương mại phát biểu commercial ngay» | `_acceptance/thuoc-tinh-can-s16/decisions.jsonl`, 18/11 | Bốn mã shophouse, phần nhà thấp tầng, là nhà phố. Mã dịch vụ thương mại và shop chân toà giữ nguyên |
      | 8 | «`Condominium`, `Unimproved Land`; `Room` cho phòng trọ» | `_acceptance/data-api-hop-dong-reso-dd-2-1/contract.md`, 27/11 | Đất trả nhóm `Land`, loại con để trống (15.371 tin bán đất, 671 tin cho thuê đất, đo 24/12 trên bản chép DB máy thu) |
      | 9 | «Đơn vị gốc là đơn vị được cấp quyền sở hữu riêng (căn hộ, nhà trên thửa, lô đất); phòng trọ là đơn vị thuê» | N1, tạm chốt 10/12 | Không đòi quyền sở hữu riêng |
      | 10 | «`complexName` là tên cụm (phân khu hay cụm gần toà nhất)» | hợp đồng PB42 AC-1, cùng ý ở AC-9, 22/12 | Tên phân khu |

      Vế «mở bán riêng» của mục 39 Hỏi-2 đã bỏ từ 10/12; nay bỏ nốt ở `CONTEXT.md`, L2 và ba ADR. Dòng 7, 8 nằm trong hồ sơ đã
      ký: không sửa hồ sơ, mã đổi ở hàng riêng.
    - **Không bị thay:** ba huy hiệu trạng thái của dự án (mục 39), nhưng huy hiệu không nói tình trạng xây của từng căn; mục 71
      câu 1, câu 2; mục 54 Q-A về dự án con từ hậu tố khu; vế Park Hill Premium không phải dự án con (10/12).
    - **Chưa chốt** (hỏi Mạnh ở Cổng Phạm vi của hàng chạm tới, không tự suy):
      - 111 căn shophouse của S16 xây kiểu song lập, đơn lập, biệt thự (61, 35, 15): luật 3 xét cách xây thì ra nhóm biệt thự,
        câu shophouse thì ra nhà phố.
      - Nhà thấp tầng trao đổi với Inventory: kho này coi mỗi nhà là một toà (mục 71 câu 2), bên ấy coi dãy là toà và mỗi nhà là
        căn.
      - Hai nhóm lồng nhau đều có tên riêng (Diamond Alnata Plus trong Diamond ở Celadon City): luật lấy nhóm gần toà nhất, chưa
        nói nhóm ngoài còn là gì.
      - Trung tâm thương mại trong dự án: tài liệu 10/12 (§3.8) để ngoài cây vì không bán căn có sổ riêng. Nay căn không đòi quyền
        sở hữu riêng, câu ấy chưa được xét lại.
      - Số nhà: gói ghi luật này là của phần mềm sàn. API và trang tin của kho này bỏ số nhà, số ngõ tới đâu thì chưa hỏi.
      - Phần giải nghĩa trong gói («Chưa rõ phường», «Ngoài dự án») và cách dùng chung danh bạ phường, xã (README §5) là đề xuất,
        không phải lời đã chốt.
    - **Lời này KHÔNG phủ:** đổi mã, dữ liệu hay `pipeline/mappings.yaml` (mỗi hàng đi cổng của nó); lược đồ và dữ liệu trên cloud,
      gồm danh bạ phường, xã; chữ ký Cổng Bằng chứng của DA77 chuẩn hoá thuộc tính căn.
    - **Hàng** (giám sát cấp mã và xếp, chưa vào `lo-trinh.json`): mười lăm hàng còn lại ở bảng mục 6 của bản rà.
      - Việc đang mở phải sửa: PB42 gán dự án cho toà treo sâu đổi AC-1, AC-9 sang tên phân khu trước khi viết mã; DA81 ghi thuộc
        tính S16 còn thiếu để trống loại nhà của 519 căn shophouse, đo lại rồi trình.
      - Câu giao viết lại trước khi mở, lý do từng hàng ở mục 1 của bản rà: DA8 ba nút Grand Park và dự án cha · DA11 dự án S07
        vào bảng nối · DA12 thấp tầng mỗi nhà một toà · DA16 thuộc tính danh mục thành phát biểu đúng cấp · DA38 dự án con từ
        hậu tố khu · DA47 phân khu Senique và toà treo. Thêm PH5 `property_subtype` theo RESO: ghi tiêu chí tách là cách xây.

82. **Trần chung tiền model: 20 USD mỗi ngày, 500 USD mỗi tháng, cho mọi việc dùng model** (23/12). Việc: chưa có mã · tên ngắn
    «mục 82 trần chung tiền model». Sửa phạm vi của mục 34.
    - **Lời Mạnh:** 23/12 lúc 17:30:45 giờ Việt Nam (10:30:45Z), gõ ở phiên báo cáo đợt, «Duyệt trần chung».
    - **Câu đã hỏi**, nguyên văn, cùng phiên lúc 17:20 (10:20Z):
      - Câu cuối tin: «Anh duyệt trần chung 20 USD mỗi ngày, 500 USD mỗi tháng cho mọi việc dùng model, hay giữ trần cũ?»
      - Mục 1 của phần «Cần anh chốt» trong tin ấy: «Trần chung 20 USD mỗi ngày, 500 USD mỗi tháng. Báo cáo trước em ghi TT2 đọc
        gộp S03 liên tục «chờ anh chốt trần tiền», chưa đủ ý. Anh đã duyệt 20 USD mỗi ngày từ 07/11, nhưng chỉ cho lượt đọc đêm;
        nay cần mở cho mọi việc và chạy cả ngày.»
    - **Nội dung:** một trần cộng chung tiền của mọi việc dùng model, tính cả ngày chứ không riêng lượt đêm. Thay phạm vi của lời
      07/11 (mục 34), vốn chỉ cho lượt đọc đêm. Phần khác của mục 34 giữ nguyên: chạm trần thì dừng có tên; đọc lại kho cũ vẫn ước
      tiền và trình riêng. Trần nhỏ hơn đã đặt cho từng việc, từng lượt vẫn đứng, nằm trong trần chung.
    - **Số đã trình cùng câu hỏi:** đang chi khoảng 5,7 USD mỗi ngày; mở đủ các việc khoảng 13,2 USD mỗi ngày (397 USD mỗi tháng);
      số bài tăng một nửa thì 21,2 USD mỗi ngày, vượt trần, khi đó dừng lần đọc thứ hai trước. Lần đọc một là tiền thật của 22
      lượt đêm tháng 12; lần đọc hai và phân xử suy từ bộ 48 thẻ, mẫu nhỏ. Bảng tính này chưa gồm bài S05, gói thuê bao Claude Code
      và ZCode, máy và cloud.
    - **Model của BT25 model trọng tài:** 23/12 lúc 17:34:55 (10:34:55Z), cùng phiên, Mạnh «Model thứ ba đã duyệt», trả lời câu «BT25
      model trọng tài dùng model thứ ba đã duyệt, hay model lớn?». Phần giải thích kèm câu hỏi: «em nghiêng về model thứ ba trong ba
      model anh đã duyệt, khoảng 1,9 USD mỗi ngày. Model lớn như Sonnet 5.6 khoảng 36 USD mỗi ngày, vượt trần vừa duyệt và phải sửa
      luật về model được đọc bài.» Câu hỏi không nêu tên; bảng tính ở tin 17:20 ghi model ấy là DeepSeek V4.1 Flash, phân xử khi Haiku
      5.5 và GLM-5.3 Flash đọc lệch nhau. Lời này chọn model, chưa mở BT25 và chưa cho ô nào tự quyết (luật 7, mục 61).
    - **Bản model:** 23/12 lúc 17:36:16 (10:36:16Z), cùng phiên, ngay sau hai lời trên và không trả lời câu hỏi nào, Mạnh «dùng các
      model mới nhất cùng giá». Phiên báo cáo hiểu là: giữ ba họ model của luật 6, mỗi họ dùng bản mới nhất có giá bằng hoặc thấp hơn
      bản đang ghim. Tra cùng ngày: Haiku 5.5 và GLM-5.3 Flash đã là bản mới nhất cùng giá; DeepSeek V4.1 Flash có bản 1214, giá 0,25 và
      1,00 USD mỗi triệu token vào và ra, thay bản 1017 giá 0,30 và 1,20. Việc đổi là BT32 đổi DeepSeek sang bản 1214, đo lại bộ 48 thẻ
      trước. Vẫn ghim đúng mã, không để mã tự nhảy bản. Luật 6 không đổi chữ.
    - **Đơn vị ghi sổ:** 24/12 lúc 17:47:36 (10:47:36Z), cùng phiên, Mạnh «PL31b ghi sổ theo USD», trả lời câu «PL31b giá model Gateway
      ghi sổ theo USD hay đồng». Không cần tỉ giá USD sang đồng nữa. Giá bán, tiền nhà trên cổng vẫn là đồng.
    - **Các lời này KHÔNG phủ:**
      - đổi lịch hay plist launchd (cần lời riêng);
      - model ngoài ba model đã duyệt để đọc tin (luật 6, mục 33).
    - **Thi hành:** HT87 trần chung tiền model. Lúc ghi mục này, trần trong mã còn đặt theo từng việc, từng lượt; chưa có chỗ nào cộng
      chung theo ngày và tháng, nên trần chung chưa tự chặn được cho tới khi HT87 chạy.
    - **As-built (24/12, HT87, chờ Cổng Bằng chứng, chưa áp lên máy thu):** mọi lời gọi model trả tiền đi qua một lớp trần và ghi sổ `ai_spend`
      (migration 183); số trần ở `agent/config/tran-chung.json`. Đơn vị ghi sổ là USD, theo hợp đồng Mạnh duyệt 23/12, nên PL31b giá model
      Gateway nằm chung hồ sơ. Đo trên bản chép DB máy thu: tháng 12 có 97.712 lời, 126,63 USD, ngày cao nhất 10,84 USD, phát lại qua luật trần
      thì không lời nào bị từ chối. Cách vận hành: `docs/ops/runtime-map.md`, mục «Trần chung tiền model».

83. **Đích 10 phút của vòng phút tính tới lúc tin hiện; PL22 xếp ngay sau HT85** (24/12). Việc: chưa có mã · tên ngắn «gói lộ
    trình 25/12». Sửa vế «tin đã làm giàu» trong đích 10 phút của mục 78 và của `docs/plan/muc-tieu-tu-dong-hoa-1512.md`.
    - **Lời Mạnh về đích:** 24/12 lúc 18:39:34 giờ Việt Nam (11:39:34Z), gõ ở phiên báo cáo đợt, «Lúc tin hiện», trả lời câu «Đích 10
      phút của tin S03 tính tới lúc nào?», hai lựa chọn «Lúc tin hiện» và «Lúc làm giàu xong».
    - **Nội dung:** điểm cuối của đích 10 phút ở MSD2 vòng phút là lúc tin S03 hiện được trên cổng Invest và API. Thời gian làm giàu báo
      riêng.
    - **Lời Mạnh về thứ tự:** 24/12 lúc 22:14:37 (15:14:37Z), cùng phiên, «Xếp PL22 ngay sau HT85», trả lời đề xuất xếp PL22 tin P1 đi
      thẳng tới Invest ngay sau HT85 bật lại đồng bộ tăng dần. PL22 đứng trước các hàng chưa mở khác của cùng dãy.
    - **Điểm đầu:** lúc bài vào máy, chung cho PL22 và BT22 thước vòng phút (giám sát thống nhất 24/12, không phải lời Mạnh).
    - **Hai lời này KHÔNG phủ:** mở lại TT2 đọc gộp S03 liên tục (vẫn xếp lại) · phạm vi và kế hoạch của PL22 (hạng T3, còn Cổng Phạm vi và
      Cổng 1.5) · bật thật đồng bộ tăng dần · đổi hẹn đồng bộ 15 phút xuống 2 phút · đổi nhịp nạp trên máy thu · mức p90 ≤ 30 phút (vẫn
      là số đề nghị) · tin chỉ có ảnh (giữ ở máy thu, không hiện trên cổng).
    - **Chốt thêm 25/12 khi duyệt phạm vi PL22 tin P1 đi thẳng tới Invest** (hồ sơ `duong-theo-tung-tin`): mức p90 ≤ 30 phút là thước của S03; nhịp nạp S03 5 phút một lần, cả ngày
      đêm. Đổi lịch thật trên máy thu và đẩy riêng lên cloud vẫn cần lời riêng của Mạnh, kèm số đo sau khi gộp.

84. **Quyền dùng của từng nguồn khai ở một sổ, theo từng loại dữ liệu** (25/12). Việc: BT11 quyền dùng của nguồn một chỗ, hồ sơ
    `quyen-dung-cua-nguon-mot-cho`. Sổ: khối `source_rights` của `pipeline/mappings.yaml`.
    - **Lời Mạnh:** 25/12, hai lần, gõ ở phiên của hàng. Lúc 17:02 (giờ Việt Nam), lệnh duyệt Cổng Phạm vi kèm chữ «duyệt», nhận cả bốn khuyến nghị dưới.
      Lúc 17:26, Cổng 1.5: «BT11 kế hoạch: duyệt; bộ quét: chặn; đoạn luật 5: duyệt».
    - **Bốn câu đã hỏi và khuyến nghị được nhận:**
      - S16: thông tin dự án ra cổng ở mức tên toà, ra API ở mức tra từng căn, theo ba lần Mạnh ký sau mục 48; tin rao, giá và quỹ căn S16
        chỉ nội bộ.
      - S10: thông tin dự án, giá và quỹ căn chỉ nội bộ tới khi có lời. Mục 38 không kể tên S10.
      - Nguồn chưa có lời nào: giữ đúng cái đang chạy. S04 (thông tin dự án) và tin rao S05 công khai; ảnh S05, tin rao S07, thông tin dự án
        S12, S13, S14, S15, S17 chỉ nội bộ.
      - S08: theo lời 08/11 (mục 38): thông tin dự án, giá chủ đầu tư, trạng thái quỹ căn công khai; tin rao S08 không bao giờ hiện.
    - **Không phải câu hỏi, có trong bảng quyền Mạnh duyệt cùng lúc:** ảnh tin S01 ra cổng (trang thuê ngắn hạn, đang chạy), không ra API.
    - **Thi hành:** nguồn hay loại dữ liệu chưa khai thì bị chặn. Đổi quyền là sửa sổ và cần lời riêng của Mạnh. CI chặn gộp khi mã ghi cứng
      quyền theo mã nguồn ngoài sổ.
    - **Chưa phủ:** đường lên cloud và view danh bạ chưa đọc sổ (BT11b); tới lúc ấy, tắt quyền thông tin dự án hay giá chủ đầu tư thì CI đỏ
      và nêu đường phải sửa, chứ dữ liệu chưa tự ngừng ra.

86. **Ngày khép bảy mốc, việc trong từng mốc và ba câu đo** (01/01/2027). Việc: HT129 ngày mốc và việc vào mốc. Sửa vế «không gắn ngày» của sáu
    mốc MSD (mục 78) và hạn 10/12 của MS4 (mục 72).
    - **Lời Mạnh:** 01/01 lúc 09:08:31 giờ Việt Nam (02:08:31Z), gõ ở phiên giám sát, nguyên văn: «Thẻ ngày mốc 30/12: theo khuyến nghị cả năm
      câu, ngày theo bảng 01/01: MS4 11/01, MSD6 14/01, MSD1 24/01, MSD2 25/01, MSD3 28/01, MSD5 28/01, MSD4 30/01».
    - **Câu 1, ngày khép:** MS4 một căn một dòng 11/01 · MSD6 quyền dùng của nguồn 14/01 · MSD1 vòng thu 24/01 · MSD2 vòng phút 25/01 · MSD3 vòng
      đêm 28/01 · MSD5 vòng canh 28/01 · MSD4 vòng học 30/01. Ngày trên thẻ 30/12 đã bị bảng này thay. Căn cứ: lượt tính lại sáng 01/01, mức 8 trên
      10, giả định bốn việc chạy song song. Phiên audit so nhịp mỗi sáng và báo khi hụt.
    - **Câu 2, chín việc ra khỏi mốc, làm sau** (mốc mới MSD0-sau, chưa có hạn): VH8 RAM và swap máy thu trên Ops · DO1b mẫu soát theo khu trọng
      tâm · HD18 tên đường ghi thêm ngõ · DV8 dọn khu không làm dừng lượt nạp · TVN1 đúng danh sách nhóm đang thu · CG21 soát tên nguồn bằng bộ
      chung · HT38 so cột với lược đồ thật · HT42 chuỗi kết nối giả hết tài khoản · NG7 giao người phụ trách môi giới (vẫn tạm dừng).
    - **Câu 2, mười việc vào mốc:** MS4: GT21 gom tin thuê cùng căn, HT118 ô Gom cụm đếm đúng S03 · MSD1: ZC43 S06 một trang hỏng không mất cả
      mục · MSD2: AC7 ảnh cho tin mới, BT37 biểu đồ vòng phút · MSD3: GT22 tin S03 ngừng rao, BT23 rút tin ở lượt đêm · MSD5: HT111 cảnh báo
      tới điện thoại, HT114 báo máy thu chết đúng hẹn, HT121 báo khi một mục thu tụt hẳn.
    - **Câu 3, thước khép MS4:** còn 0 cặp dòng S03 trên Căn giá tốt có bằng chứng cùng căn mà không có lý do để tách. Sáng 30/12 còn 126 dòng lặp
      (thuê 109, bán 17). Định nghĩa bằng chứng và lý do ở ghi chú mốc MS4.
    - **Câu 4, căn đạt chuẩn:** đếm theo khung 08/11 (mỗi loại nhà một đích riêng), chỉ tính S03, S06 làm thước so, nối 78 tin đã gắn đúng căn vào
      phép đếm. Làm trong DO5 nối căn vào thang bậc; có số đúng rồi mới trình đích mới.
    - **Câu 5, thước 1 của đợt:** 100% lượt của 18 lịch có sổ, bảy ngày liền. Sáu lịch được miễn, có tên: nhịp S03, canh S03, dịch vụ nhận bài, gửi
      cảnh báo, tự bật cơ sở dữ liệu, áp lệnh từ Ops. Chữ đầy đủ: `docs/plan/dot/msd-nam-vong/LUAT-rieng.md`.
    - **MSB danh bạ môi giới khép**, ngày khép 19/12 (ngày hàng cuối giao): đo lại 30/12, 7.368 trên 7.983 môi giới S06 có SĐT của chính mình.
    - **Lời này KHÔNG phủ:** phạm vi GT21, phạm vi và việc áp luật 21 ngày của GT22, luật rút tin của BT23 (mỗi việc một thẻ riêng) · gửi cảnh báo
      thử và khoá của HT111, HT114 · ghi cloud, lịch launchd mới, xoá dữ liệu.

## 4. LỘ TRÌNH THỐNG NHẤT

> Từ 23/10 việc sắp làm và mốc nằm ở `docs/plan/lo-trinh.json` (đợt `phan-loai-2310` PL1–PL31, `cam-mau-2310`
> AU1–AU12; lượt cắt chung 23/10 thêm `giao-dien-2310` UI1–UI17, `nen-tang-2310` NT1–NT7, `zcode-2310` ZC1–ZC5,
> `san-pham-sau-2310` chờ điều kiện SH1–SH14; bối cảnh `docs/plan/BOI-CANH.md`). Các bảng track dưới đây là chỉ mục
> lịch sử; đồng bộ với lộ trình ở hàng AU8.
>
> **Từ 14/11 (mục 48):** mỏ neo của đợt là «ở dự án B, tháp X, tầng A — căn nào giá tốt nhất»; ba mốc MN1 (cấp dự án trên Ops),
> MN2 (cấp toà ở hai khu), MN3 (tầng, S16, Invest) đứng đầu `docs/plan/lo-trinh.json`, thứ tự hàng trong mốc là thứ tự làm.
>
> **Từ 15/11 (mục 51–53):** lộ trình đặt lại quanh S03. Sáu mốc `MS1`–`MS5` và `MSV` thay MN1–MN3 và VHM1; hàng gom theo
> mười một lát (trường `nhom`). Bản phạm vi: `docs/plan/pham-vi-dat-lai-lo-trinh-1511.md`.
>
> **Từ 30/11 (mục 69): chín mốc theo năm mục tiêu.** MS1, MS2 đã đạt và đóng. Thứ tự: **MS5a** (căn giá tốt cấp dự án lên
> Invest, S03 + S06) → MS3 (tin tới toà hoặc phân khu) → MS4 (một căn một dòng) → MS5b (trang dự án) → MS5c (vị trí, thông
> số). Song song: **MSV1** (báo động S03), **MSV2** (tin lên màn nhanh), **MSA** (khách API), **MSB** (danh bạ môi giới). Ngoài
> mốc vì đang chờ điều kiện hay đã thành luật vận hành: mục 43 (sổ nhóm Ops), 46 (sao lưu, giấy tờ người mua), 61 (thang nấc
> người ở biên), 68 (làn S01, S02 của ZCode) — mỗi mục có dòng «khi nào mở» ở mục 7 của bản lập lại lộ trình.
>
> **Từ 06/12 (mục 74):** MS3 khép (đạt 77,8%). TT2 sang MSV2-sau. MSA đổi đích thành «một đối tác tích hợp xong»:
> Pha 1 09/12 (tích hợp được), Pha 2 13/12 (đồng bộ tăng dần); AH2 (bản chạy của data-api) vào MSA làm hàng của Pha 1.
>
> **Từ 17/12 (mục 79):** hàng tồn gom vào sáu mốc MSD1–MSD6 (41 hàng); ba mốc MSV1-sau, MSV2-sau, MS4-sau giải vào MSD. Bản
> rà giờ máy và ngày ước: `docs/plan/ra-sau-moc-msd-1712.md`.
>
> **Từ 20/12:** đợt `dot0-cam-mau` đóng (Mạnh duyệt, báo cáo `.acceptance-runs/dieu-phoi-dot0-cam-mau/bao-cao-dong-dot.md`);
> kho chạy kit Delivery Loop 3.10.0 (HT65, PR #803). Sáu mốc có ngày đã đủ hàng và đóng: MS5a (07/12), MSV2 (05/12), MSV1
> (11/12), MSA (08/12), MS5c (16/12), MS5b (19/12); MS3 đã khép 06/12. MS4 và MSB chưa đóng vì thước chưa đổi trên màn. GT6
> sang MSD3, ZC29 sang MSD2, NG5 và NG7 sang MSD6; đợt kế là MSD.
>
> **Từ 01/01 (mục 86):** bảy mốc có ngày khép: MS4 11/01, MSD6 14/01, MSD1 24/01, MSD2 25/01, MSD3 28/01, MSD5 28/01, MSD4 30/01. Mười việc vào
> mốc, chín việc sang MSD0-sau. MSB khép (19/12).

### Mục tiêu dữ liệu ra mắt 05/11 (Mạnh chốt 31/10, mức «thách thức»)

> **LS1 (03/11):** lệnh đọc toàn bộ S03 đã viết, chưa chạy thật; mẫu 383 bài và lượt chính chờ chữ ký hồ sơ `s03-llm-doc-toan-bo`.
>
> **SL1 (03/11):** mã, migration 069 và nhãn đã ký hồ sơ `s03-len-cong`; số đo trên DB thử: 962 tin lên cổng, sai nặng 2/30 (nhãn do tác tử gắn). Trên cloud chưa đạt tới khi Mạnh duyệt sổ nhóm và giám sát xếp lượt áp 069, sổ, nạp lại.

> **Sửa 02/11 (Mạnh chốt):** mốc S06 29.762 không phải tin bán; đo ngày 02/11: bán 20.873, thuê 27.626. S06 báo tách bán, thuê;
> đích là độ phủ so với tổng nguồn báo, con số 45.000 chỉ để tham khảo. Chất lượng chỉ đo, không chặn. Tám chỉ số, kế hoạch ba
> ngày và thứ tự cắt: `docs/plan/ra-mat-0511-so-luong-chat-luong.md`.

ZCode khảo sát và đề xuất (vòng claudedp-3110-11); số là tin bán đang sống ở canonical, đo từ DB local mỗi ngày.
Theo dõi: giám sát đợt báo một dòng mỗi ngày (hiện tại so với mục tiêu); việc thu đi qua các vòng claudedp-3110-5/6/7/10.

| Kênh | Mốc 31/10 | Mục tiêu 05/11 | Điều kiện |
|---|---|---|---|
| S06 | 29.762 tin bán · 2 vùng · ~2.200 mới/ngày | ~45.000 tin bán · 5 vùng · 2 lượt/ngày | bộ thu vùng mới (tham số vùng đúng, T2); sửa deadlock resolve trước khi lên 2 lượt |
| S03 | 1.153 tin · ~130 mới/ngày · 28 nhóm | 2.500 tin · 200 mới/ngày | thêm nhóm; chỉ đọc, an toàn Zalo |
| S01 | 611 căn · thu tuần một lần | 1.000 căn · 15 mới/ngày | chạy hằng ngày; rủi ro chống bot |
| S08 | 148 dự án / 19.669 căn | 200 dự án / 30.000 căn | ≤1 lượt/tuần; thông tin dự án lên Invest/API qua danh bạ từ 08/11 (mục 38) |
| S05 | 28 tin, paused | không tính | không nạp credit |
| S02 | — | không tính | chỉ hiệu chuẩn |

### Track 1 — AGENT (onehub-ai-agent) — chốt, sẵn sàng thực hiện
| # | Việc | Trạng thái |
|---|---|---|
| A1 | runtime/ loop TS (AI SDK) + trace JSONL | ✅ 1fd762e |
| A2 | judge-entity eval 3 cặp (prefetch, không tool) — cần hand-label | 🔶 5440759 |
| A3 | MCP server tools (gom C3-wrap + data-api) | ⬜ |
| A4 | extract-text fallback (coverage 44-65% → tăng) | ⬜ |
| A5 | evals suite agents (pattern kev 620 mẫu) | ⬜ |
| A6 | advisor + compaction (chỉ khi agent dài xuất hiện) | ⬜ hoãn có chủ đích |
| M1 | migration user_events + user_profile + seed (saved/G3) | ✅ 8422289 |
| M2 | memory tool + wire app events (view_market + dau_tu_input) | ✅ 8422289 |
| M3 | consolidation đêm (Qwen local, source+evidence) | ⬜ |
| M4 | form hồ sơ + export JSON (consent, user-owned) | ⬜ |
| M5 | pgvector — chỉ khi đo thấy cần | ⬜ kháng cự |
| HITL | /ops/review Review Queue (12 entity_match seeded) | ✅ c6eea64 |
| MH1 | agent làn Claude sang Haiku 5.5 cloud (bỏ Qwen/MTPLX), model theo `agent/config/model-agent.json`, Anthropic thẳng rồi Gateway, trần tiền mỗi lượt; đo thật 130 lời: JSON 96 %, giải thích 100 %, kết luận đổi 0, 0,049 USD | 🔶 chờ chấm S4 (`_acceptance/model-may-sang-haiku/`) |
| HT87 | trần chung tiền model 20 USD/ngày, 500 USD/tháng cho mọi việc, kèm PL31b giá model Gateway bằng USD: sổ `ai_spend` (183), hai số tiền ở `/ops/ai-calls`, cảnh báo 80% và khi chạm trần | 🔶 chờ chấm S4 (`_acceptance/tran-chung-tien-model/`) |
| M-3 | enrich qua đề xuất: `enrichment_proposals` (033) + luật xác định + thẻ `agent_output` /ops/review; E1 trái LLM → thẻ đối chiếu chọn một bên | ✅ PR #14 (`_acceptance/enrich-qua-de-xuat/`) |
| M-3b | hậu kỳ enrich: đề xuất sống qua nạp lại (039 + `writeOffers`, khoá ngoại RESTRICT) · hoàn tác có audit (036 + `enrich-revert`) · E1 không suy land từ tên nhóm | 🔶 chờ Cổng Bằng chứng (`_acceptance/enrich-hau-ky/`); sau merge: áp 036 → 039 lên DB local TRƯỚC lượt nạp đêm kế, rồi hoàn tác 639/644 (Hỏi-2) |
| R-PL | Review kiến trúc phân loại + enrich (`docs/architecture/classification-enrich-review.md`, khung `docs/product/FRAMING.md`): sổ 20 lỗi (L01–L20), kiến trúc đích, việc theo làn; khung RESO ở ADR-0013 | 🔶 FRAMING đã duyệt; chờ Mạnh quyết Q2–Q12 (Q1 Kev thành nhãn đã chốt) |

### Track 2 — "Một Căn Nhà" hoàn thiện
| # | Việc | Trạng thái |
|---|---|---|
| G-1 | property_type + DQ + asset_nodes R1 | ✅ 3313a9c |
| G-2 | properties + ruler dedup + candidates | ✅ 50005b7 |
| G-2.5 | pHash ảnh — khi ảnh P1 nhiều hơn | ⬜ |
| PL6 | Sổ từ vựng một nguồn (mappings.yaml → hằng + CONTEXT.md + `ref_*`; lint enum viết tay; VALIDATE CHECK 025) — `_acceptance/so-tu-vung-mot-nguon` | ✅ PR #120 (migration 043 đã áp local; Supabase đã áp 26/10 — `docs/ops/cloud-schema-catchup-2026-10-26-043.sql`) |
| PL14 | Nạp lại không xoá: bảng bản ghi + view sống (lối A, 044), khoá dính S03/S05, tin/listing nghỉ (`retired_at`) thay DELETE, 6 khoá ngoại RESTRICT, đối soát chuyển quyết định sang tin kế — `_acceptance/nap-lai-khong-xoa` | 🔶 vòng S4; sau merge: áp 044 lên DB local NGAY (launchd chạy code main); cloud không đổi lược đồ (`docs/ops/cloud-schema-catchup-2026-10-26.md`) |
| PL15 | Bảng phát biểu chỉ-thêm + bộ phân xử ba lớp dựng năm cột phân loại kèm nguồn gốc, chạy lại ra y nguyên (045) — `_acceptance/phat-bieu-va-phan-xu` | 🔶 vòng S4; sau merge: áp 045 + `phat-bieu-cat-chuyen.mjs` trên DB local TRƯỚC lượt nạp đêm kế; cloud không đổi lược đồ |
| DB2b | Danh bạ Người theo nguồn (ADR-0016 §8, 055): bốn bảng chỉ-thêm `parties` · `registry_aliases` · `registry_events` · `party_roles`; mỗi tài khoản/SĐT tại một nguồn là một người (khoá `pty_<ULID>`), vai «Người đăng» trỏ từ tin (`S0x:<khoá nguồn>`); bộ dựng chạy cuối bước bait gap trong giao dịch riêng; chỉ local — `_acceptance/ho-nguoi-theo-nguon` | 🔶 vòng S3; sau merge: áp 055 lên DB local (trước đó job đêm in «bỏ qua»); KHÔNG áp Supabase, không sync cloud |
| NH1 | Ảnh tin canonical theo RESO Media (bảng `media`, 053) cho S03/S05/S06; `/ops/review` + hồ sơ tin đọc bảng này — `_acceptance/media-canonical-reso` | 🔶 vòng S4; sau merge: `pg_dump` → áp 053 lên DB local → chạy `transform-media.mjs` một lần → xoá DB thử `oneinvest_p2_media`; không áp Supabase |
| DS1 | Đường của tin S06 đi tới tin và căn, không migration — `_acceptance/s06-duong-du-an-len-tin` | 🔶 vòng S4; sau merge: job đêm tự chạy, lượt đầu đo 74 phút trên bản chép, đồng bộ cloud đầu chở khoảng 39.000 tin đổi đường; sau job đêm chạy `node pipeline/scripts/do-duong-s06.mjs --chi-doc` |
| PL3 | Thẻ duyệt đủ căn cứ: mọi trường kèm căn cứ, toàn văn, ảnh cho vai Vận hành, không độ tự tin/gợi ý mặc định, lý do bắt buộc ghi audit cùng transaction — `_acceptance/the-duyet-du-can-cu` (T3) | 🔶 vòng S4; không migration; sau merge: khởi động lại app ở máy thu để đồng hồ nghiệm thu 7 ngày bắt đầu |
| KC3 | VLM đọc ảnh tin S03 ghi nhãn bạc nguồn ảnh — `_acceptance/vlm-anh-tin-s03` | 🔶 đã ký Cổng Bằng chứng 02/11; chờ chấm phiếu ba model ở Cổng Giá trị; việc riêng: `--gold` thiếu giá trị rơi sang chạy lô phải sửa trước lần chấm phiếu thật |
| SDT-S06 | SĐT người bán S06 lên tin, ghép theo tài khoản có đúng một số, xuất xứ tách được — `_acceptance/sdt-s06-ghep-tai-khoan` (T3, 068) | 🔶 Mạnh ký 03/11, chờ gộp; chưa áp 068, chưa ghi thật. **Chưa áp 068 tới khi xong việc riêng Ngoài-1, 4**: lượt S06 ghi thật đưa số S06 kể cả số ghép vào danh bạ, `sellers` và băm lên cloud ngay trong job (`dungNguoi` đọc cả S06), trái mô tả OOS-2. Mở hợp đồng riêng thêm Ngoài-5 (mất xuất xứ khi hàm bị ghi đè), Ngoài-6 (harness s06-vung-moi). Thứ tự Mạnh duyệt 02/11: importer v5 vào main → gộp → `pg_dump` → áp 068 → lượt S06 kế ghi thật. Chưa làm: số gốc và xuất xứ lên cloud, hiển thị và nhãn «chưa xác minh» (Hỏi-3: PR #274 chỉ hiện số ghép khi có nhãn), `dung-nguoi` |
| SDT-S06-KP | Khôi phục xuất xứ SĐT S06 sau khi hàm phân xử bị ghi đè; tin ẩn số không còn giữ số ghép; nhật ký thêm số khôi phục và không rõ gốc — `_acceptance/sdt-s06-khoi-phuc-xuat-xu` (T2, không migration) | 🔶 chờ Mạnh ký Cổng Bằng chứng |
| SO-GHEP-S06 | Danh bạ chỉ nhận số S06 có dấu trực tiếp, số còn lại mang nhãn «Chưa xác minh» tới cloud và thẻ tin — `_acceptance/so-ghep-s06-nhan-danh-ba` (T3, 070; Ngoài-1, Ngoài-4 của SDT-S06) | 🔶 đang làm, chưa ký; chưa áp 070, 068, chưa áp cột cloud. Thứ tự năm mốc: gộp → kéo về → áp cột cloud → áp 070 → áp 068 |
| ENRICH-NGUOI-S03 | Tin S03 không số lấy số qua người đăng: sổ liên lạc `party_contacts`, luật chọn số, nhãn «Chưa xác minh» — `_acceptance/enrich-nguoi-s03` (T3, 079) | 🔶 Mạnh ký Cổng Bằng chứng 06/11 (PR #329), chờ gộp. Chờ sau gộp: áp 079 trên máy thu + một lượt gán (lời riêng của Mạnh, `pg_dump` trước, sau khi đọc mù 30 Người đạt ngưỡng); liên lạc `chat_profile` theo `sender_id` giao làn ZCode qua liên lạc (rào an toàn kênh chat, lời Mạnh trước khi gọi thật) |
| SD4 | Danh bạ người hiện số gốc cho vai Vận hành: thấy, gọi, tìm theo SĐT, người có số lên trước; `/ops/deals` hạ cổng liên hệ; vai Người xem không nhận số — `_acceptance/people-hien-so-goc` | 🔶 Mạnh ký Cổng Bằng chứng 02/11, chờ gộp; số gốc không lên cloud; việc riêng Mạnh chọn mở: đổi cách chụp ảnh bằng chứng để không có số thật ngay từ đầu; tên người đăng và tên nhóm trên `/ops/deals` qua bộ che tên nguồn |
| CG1 | Căn giá tốt biết căn: bảng, sheet, trang một căn trên dữ liệu thật; ảnh, chữ bài cho vai Vận hành ở máy thu — `_acceptance/can-gia-tot-biet-can` | ✅ Mạnh ký 03/11, chờ gộp; căn chỉ còn link ảnh gốc đã hết hạn hiện «Ảnh hỏng», E10 đếm riêng; AC-9 đưa ra hạn chế đã biết (bảng ở 390 px còn thanh cuộn ngang bên trong); ba lỗi người vận hành thấy chờ hợp đồng mới |
| CG1-SUA | Sửa ba lỗi của CG1 (tên `unknown`, lý do căn đắt hơn thước, crumb) và lọc `unknown` ở trang tin công khai — `_acceptance/can-gia-tot-sua-ba-loi` | ✅ Mạnh ký 04/11, đã gộp (#303); Ngoài-9 đổi sang Known limits, không mở việc mới |
| CN1 | Chữ hiện trên các trang công khai Invest không mang tên S01, S02, nói đúng giá rao là tin thật — `_acceptance/chu-nguon-tren-cong` | 🔶 vòng S4; nút mở trang gốc `/listing/[id]` giữ link trên miền S01 (Mạnh chốt 04/11) |
| DB1 | Danh bạ toà · trục · căn cao tầng Ocean Park 1 và Grand Park từ S08 + bí danh tên toà trên tin; UPI neo toà; chủ đầu tư, phường là phát biểu cấp toà; ba dòng `asset_nodes building` là phân khu, ở lại họ Vùng — `_acceptance/danh-ba-toa-truc-can` (T3, 082) | 🔶 vòng S4; Mạnh duyệt Cổng Phạm vi và kế hoạch 07/11; sau gộp: áp 082 lên máy thu + chạy bộ dựng là lời riêng của Mạnh (`pg_dump` trước); Grand Park chưa có phường cấp toà (cần toạ độ toà, hàng riêng) |
| V6 | Tin ngừng rao khi không thấy lại quá 21 ngày (nguồn vẫn thu), thấy lại thì về đang rao; không xoá, giữ người bán — `_acceptance/tin-ngung-rao-khong-thay-lai` (T3, 085) | ✅ Mạnh ký Cổng 2 09/11, gộp PR #383; áp 085 lên máy thu là lời riêng của Mạnh (`pg_dump` trước); Invest ẩn tin ngừng rao là hàng riêng |
| V7 | Đóng băng Stage B + thẻ Ghép căn: không dựng cặp, không gieo thẻ, thẻ chờ không hiện và không vào số chờ; dữ liệu giữ nguyên — `_acceptance/dong-bang-stage-b-resolve` (T2) | 🔶 Mạnh duyệt Cổng Phạm vi 09/11 (Hỏi-1 A ẩn thẻ chờ, Hỏi-2 A không thêm chữ), đang chấm |
| DV1 | Mọi nút dự án trỏ mã xã/phường hiện hành: tệp xã cũ có nguồn + `danh-ba-vat-the.mjs --sua-xa` — `_acceptance/nut-du-an-tro-xa-moi` (T2) | 🔶 Mạnh duyệt Cổng Phạm vi 10/11, đang làm; sau gộp: `--sua-xa --thu` rồi `--sua-xa --db-that` trên máy thu, dựng lại danh bạ, so số toà và UPI trước–sau là lời riêng của Mạnh (Hỏi-1) |
| DA1 | Danh bạ vật thể dựng toà ở cả 34 tỉnh: bảng ISO trong migration 088, ISO suy từ khu vực, chủ đầu tư `source_field` — `_acceptance/danh-ba-vat-the-toan-quoc` (T3, 088) | 🔶 Mạnh duyệt Cổng Phạm vi và kế hoạch 10/11, đang làm; sau gộp: áp 088 lên máy thu là lời riêng của Mạnh (`pg_dump` trước) |
| PL20 | Ghép tin S03 vào toà hoặc vùng của Danh bạ (Ocean Park 1, Grand Park): phát biểu `universal_property_id`/`subzone_node_id` trên từng bài theo bốn `rule_id` `ghep-toa-*`, view `offer_building` (một tin một nơi gắn hoặc xung đột), bước gắn cuối mỗi lượt nạp S03 trong giao dịch riêng — `_acceptance/ghep-tin-vao-danh-muc` (T3, 117) | 🔶 vòng S3→S4; bản chép 19/11: 3.448/6.757 = 51,03% tin căn hộ S03 hai khu, xung đột 0,44%, khớp phép đếm độc lập lệch 0,09%; sau gộp: áp 113 → 118 (DA40) → 117 + lượt gắn đầu theo `ho-so-ap.md`; đo lại sau DA46; không lên cloud |
| DA40 | Thuộc tính căn S16 (diện tích, PN, WC, hướng, loại hình, giá chủ đầu tư) trên Danh bạ Ops máy thu — `_acceptance/thuoc-tinh-can-s16` (T2, 113 + 118) | ✅ gộp PR #491; áp lên máy thu 19/11 15:30–15:52Z, số thật khớp số đối chiếu (+2 căn grand-park, lời Mạnh 02:39Z), nhật ký `docs/ops/nhat-ky-ap/2026-11-19-da40-thuoc-tinh-can-s16.md`; việc theo sau: DA48 rút thuộc tính khi căn thành mơ hồ toà |
| GT5 | Gom tin S03 hai tầng sau công tắc `gom-tin:hai-tang` (mặc định tắt): bản chữ → tin theo mã toà/căn, phân khu, người đăng — `_acceptance/khoa-gom-hai-tang` (T3) | ✅ bật trên máy thu 26/12 cùng GT17 |
| GT17 | Bật đổi giá cùng căn: áp 176, bật gom hai tầng rồi đổi giá trên máy thu — `_acceptance/bat-doi-gia-cung-can` (T3, 176) | ✅ áp 26/12 22:08–22:29, kiểm XANH; nhật ký `docs/ops/nhat-ky-ap/2026-12-26-gt17-bat-doi-gia-cung-can.md` |
| GT19 | Căn giá tốt không lặp căn: các tin bán S03 đang rao cùng một căn thành một dòng ở `/ops/deals`, kèm mục «Tin cùng căn» — `_acceptance/gia-tot-khong-lap-can` (T3, 189) | ✅ gộp PR #899, áp máy thu 27/12 20:56–20:57: 701 tin thành 532 dòng; cột trên cloud thêm 27/12 21:58 theo lời riêng của Mạnh; nhật ký `docs/ops/nhat-ky-ap/2026-12-27-gt19-can-gia-tot-khong-lap-can.md` |
| G-3 | Kev-V media gate + VLM collage + LLM judge (≡ A2) | ⬜ |
| R2-R4 | asset_nodes mở rộng (subzone/building; geo-polygon; dedup căn) | ⬜ |

### Track 3 — Nguồn thu
| # | Việc | Trạng thái |
|---|---|---|
| N1 | media Zalo: đọc dbg-media khi tin ảnh về → map → bỏ debug | ⏳ chờ dữ liệu |
| N2 | FB: Apify Starter (chốt 22/10) chưa có hiệu lực — vẫn 402 hết credit; S05 TẠM DỪNG từ 24/10 tới khi credit reset 7/11 (bật lại: `status=active` khi lượt thu chạy được) | ⏸ |
| N3 | AirDNA rotation (passive) | 🔄 sống |
| N4 | S06 phone reveal per-ad (cap 50/ngày, top-deals) | ⬜ |

### Track 4 — Sản phẩm
| # | Việc | Trạng thái |
|---|---|---|
| P-A | Deals v2 + G3 + ảnh/tên listing + ops panels | ✅ |
| P-A2 | Vá cổng: /deals → /ops/deals (SPL tầng A), gỡ AirDNA khỏi /dau-tu (luật 5) — chờ quyết gộp /dau-tu vào /yield | 🔄 nhánh fix/portal-deals-airdna |
| P-B | G4 khai thác sau mua (comps giá đêm — data sẵn) | ⬜ |
| P-A3 | Gỡ ảnh/chữ AirDNA khỏi /listing/[id] (luật 5) — chỉ ảnh tự thu, căn chưa thu PDP không ảnh | 🔄 nhánh fix/listing-airdna-photos |
| P-C | Advisor chat trên app (dựa A6+M4) | ⬜ xa |
| TR1 | Tin rao trên Invest: người bán lên cloud, API tin rao công khai, trang Bán và Cho thuê — `_acceptance/tin-rao-tren-invest` | 🔨 chờ Cổng Bằng chứng; sau ký: Mạnh bật tường lửa, gộp, chạy catch-up, sync |
| PB37 | PB37 đổi không gian tên mã nhà: mã nhà (`buildings.upi`, `universalPropertyId` của data-api) sang `urn:vnre:upi:1:VN:<tỉnh>:<khoá toà>` — bộ đúc một hằng, migration 172 (đổi tại chỗ, dựng lại hai CHECK), data-api, tệp lùi, script chạy thử, hồ sơ áp, rào kho — `_acceptance/data-api-doi-khong-gian-ma-nha` (T3) | 🔨 đang viết mã, chờ S4; chưa áp máy thu/cloud |
| PB41 | PB41 đường tìm dự án cho Inventory: sổ dự án từng công bố ở máy thu (migration 180, `pipeline/lam-tuoi-so-du-an.mjs`) → `sync-cloud` bảng `registry_projects` → `/v1/projects` có lọc tỉnh, tên khác, trạng thái, `updatedSince` và `meta.asOf` cho bên giữ bản sao; mã đã giao ra luôn tra được (`404 MERGED`, `404 RETIRED`); tài liệu bản 0.3.0 — `_acceptance/data-api-du-an-cho-inventory` (T3) | ✅ đã ký 23/12 (PR 843), áp đủ máy thu, cloud và data-api 23–24/12: sổ 706 dự án; kiểm bằng khoá thật trên 0.3.1 đạt 24/12, 706 mã ở cả hai cách đọc; đã trả lời issue 822 theo bản mới |
| PB42 | PB42 gán dự án cho toà treo sâu: mỗi toà thuộc dự án gần nó nhất khi leo cây danh bạ, `/v1/properties` và sổ dự án dùng cùng một luật; `complexName` là tên phân khu, không bao giờ là cụm (mục 81); tài liệu bản 0.3.1 — `_acceptance/du-an-cho-toa-treo-sau` (T2) | ✅ Mạnh ký 24/12, gộp PR 857, đang chạy: data-api 0.3.1 ở vnre.io và bản mẫu từ 09:47, sổ dự án mới ở máy thu và cloud từ 10:55: 865 → 913 toà, 287.207 → 310.390 căn, chỉ dự án mã 1 và 16 đổi, đúng số chạy thử; số áp ở `ap.md` của hồ sơ |
| DA83 | DA83 trả ra phân khu thay cụm: đầu ra cho người ngoài chỉ có phân khu có tên riêng, bỏ cụm toà (S1, R1) và khu theo loại hàng (TMDV, Parking zone); một luật dùng chung ở `/v1/properties`, `/v1/projects`, sổ dự án và cổng Invest (mục 81); tài liệu bản 0.3.2, mang cả PB43 số nhà không ra ngoài và PB44 đất trả nhóm Land — `_acceptance/phan-khu-thay-cum` | ✅ Mạnh ký 25/12, gộp PR 876, đang chạy: data-api 0.3.2 ở vnre.io và bản mẫu từ 18:03, sổ dự án mới ở máy thu từ 18:04 và cloud từ 18:23: số phân khu của dự án mã 1, 2, 3, 4, 16 thành 13, 12, 8, 8, 11; 33 toà thôi trả tên cụm hay loại hàng; tổng 706 dự án, 913 toà, 310.390 căn không đổi; máy thu và cloud bằng nhau, đúng số chạy thử |

### Track 5 — Vận hành
| # | Việc | Trạng thái |
|---|---|---|
| V1 | Sao lưu ngoài máy mã hoá: `scripts/sao-luu-ngoai-may.sh` (restic, mã hoá trên máy thu, đích B2 — QĐ3/QĐ5/QĐ15 11/11) — `chay` hằng ngày (dump DB → backup raw snapshot + `collector/state` trừ tệp phiên/khoá + kho ảnh + dump → giữ 7/4/6), `kiem` tuần (≥50 tệp + dump so sha256), `kiem-db` tháng (khôi phục vào DB thử, so `so-dong.tsv`), bước chặn tệp xác nhận «đã cất bản khoá», `check-freshness` đỏ khi quá 36 giờ — `_acceptance/sao-luu-ma-hoa-b2` (T3) | 🔄 S4; chứng minh trên dữ liệu giả + kho cục bộ. Lượt gửi thật chờ luật 6 sửa, thùng + khoá B2 của Mạnh, lời Mạnh; nạp launchd sau hàng P4 (runtime-map); cảnh báo `/ops` hàng riêng |
| V2 | sync-public sau mỗi milestone | 🔄 thủ công |
| V3 | Soak đêm tự động; soi /ops mỗi sáng | 🔄 |
| V4 | Siết quyền: cổng Ops đóng mặc định (role `ops`/`admin` hoặc `OPS_EMAILS`); `/api/zalo-media` chỉ ảnh trong `~/.openclaw/media` + `/tmp/openclaw` (realpath, không khớp tiền tố) — `_acceptance/ops-access-hardening` | ✅ Cổng 2 ký 23/10 — PR #5 (xếp chồng trên #3). Trước deploy: kiểm Vercel prod — user không phải admin cần `role='ops'` hoặc `OPS_EMAILS` |
| V5 | Tài khoản ops thử chỉ ở DB local (`scripts/dev-ops-account.mjs`) — máy tự đăng nhập dev để chụp/ui-check `/ops/**` | ✅ 2026-10-22 |
| V6 | Giảm hỏi quyền ngoài cổng: bỏ luật ask rộng, rào push main = branch protection GitHub (ngang crm/kit) — `_acceptance/narrow-ask-rules` | ✅ Cổng 2 ký 23/10 — PR #23; branch protection main bật 23/10 |
| V7 | Cloud sync nguyên tử — prod không còn cửa sổ trống, không xoá `saved_markets`, ngày đúng — `_acceptance/cloud-sync-atomic` | 🔄 PR #24 — Cổng 2 ký 23/10; migration 038 ĐÃ áp cloud 23/10; chờ merge |
| V9 | Tạm đóng `/api/v1/deals` — chỉ bearer `OPS_API_TOKEN` hoặc phiên ops; người gọi khác nhận 401 trước khi truy vấn. Lý do: audit 23/10 P7 (29/30 căn giá tốt trả công khai là tin mock S03), Q3 «đóng ngay, yêu cầu token ops». Mở lại khi PL2 đã rút tin mock khỏi canonical — quyết riêng, hàng riêng — `_acceptance/deals-api-tam-dong` | ✅ Cổng 2 ký 23/10 — PR #33; prod đo 23/10: khách 401, token ops 200 (`do-prod.md`). Project Vercel cũ `app` (`app-lilac-one-49.vercel.app`, bản 22/10) Mạnh đã xoá 24/10 — audit Q2 đóng (404 `DEPLOYMENT_NOT_FOUND`) |
| V10 | DB local tự khởi động lại sau khi Docker/máy khởi động lại — `restart: unless-stopped` trong `db/docker-compose.yml`, thước `scripts/check-db-autostart.sh` (AU7, audit L7) — `_acceptance/db-tu-khoi-dong` | 🔄 đợt 0 «Cầm máu»; xem `docs/ops/runtime-map.md` mục DB local tự khởi động |
| V12 | Sổ bề mặt API — mọi route khai ở `app/src/lib/api-surface.ts`, CI đỏ khi lệch; đóng `/api/v1/offers` (chế độ `ops` như căn giá tốt), beacon khách 204, `/api/zalo-media` chặn ảnh QR đăng nhập Zalo — `_acceptance/so-be-mat-api` | 🔄 NT4, đợt 0 |
| V8 | Khoá anon + bật RLS trên Supabase (037) — đóng lỗ PostgREST đọc được `users`/`sessions`/`sale_offers` bằng anon key — `_acceptance/supabase-lock-anon-rls` | ✅ merge PR #20 (ce4ad81); ⏳ CHƯA áp cloud — Mạnh áp theo `docs/ops/supabase-lock-anon-rls.md` |
| V13 | Luật tự vận hành từ xa: ADR-0015 đường lệnh kéo một chiều cloud → máy thu + ADR-0007 sửa đổi 26/10 (bài, ảnh, thẻ duyệt lên cloud cho vai ops; tầng A còn bốn thứ) + thuật ngữ Đơn vị thu, Lệnh, Quy định ngữ cảnh, Mục tiêu phủ — TV0 `_acceptance/adr-duong-lenh-keo` (T1) | ✅ Mạnh duyệt ADR 26/10; chờ gộp PR — cửa của TV1–TV14 |
| V14 | Tầng tri thức (kit 2.34.0): kho riêng `onehub-invest-tri-thuc` (12 raw, 2 trang nền, 10 trang đợt), `nguon` của 10 bản phạm vi là đường trỏ băm, 7 tệp kit `[only-if-declared: tri_thuc]` đã chép — `_acceptance/kho-tri-thuc-invest` (T2) | 🔄 chờ Cổng 2 |
| V15 | Vòng đời nguồn: `source_registry` + `source_groups` năm trạng thái có CHECK (paused bắt buộc lý do), `enabled` thành bản soi do trigger giữ khớp; `isRunnable` + CLI `pipeline/lib/vong-doi.mjs` cho TV2b — migration 047, TV2a `_acceptance/vong-doi-nguon` (T3) | 🔄 Cổng 2 Mạnh ký 26/10 — PR #129; 047 áp DB local SAU gộp |
| V16 | Sổ đơn vị thu: `source_groups` đổi tên `collection_units` (view tương thích gồm mọi dòng), mã đơn vị không cấp lại, thị trường + dự án nhóm chuyên (khu đô thị) kiểm bằng trigger; `pipeline/sync-don-vi.mjs` đưa S03 (chỉ đọc cấu hình gateway, nhóm biến mất → tạm dừng giữ mã) và S02 vào sổ; khu «Sổ đơn vị thu» + action `set-meta` (admin, audit cùng giao dịch) — migration 048, PL12 `_acceptance/so-nhom-mot-noi` (T3) | 🔄 Cổng 2 Mạnh ký 26/10 — PR #139; 048 áp DB local SAU gộp, rồi chạy `sync-don-vi` |
| V17 | Công tắc nhóm thu theo ma trận 5 × 2 của TV2a: không hồi sinh nhóm đã gỡ/đã xong qua tắt rồi bật (409 có chữ), tắt nhóm nháp/tạm dừng không đổi — `_acceptance/cong-tac-khong-ha-nhom-go` (T3) | 🔄 S4 chấm |
| V18 | Ca thử công tắc nhóm thu đối chứng với route trước sửa đã ghim (fixture), không đọc `origin/main` lúc chạy — vẫn xanh sau khi #142 gộp — `_acceptance/cong-tac-test-ghim-ban-cu` (T2) | 🔄 S4 chấm |
| V19 | Một bảng quyền bốn vai (viewer < ops < admin < owner) ở `app/src/lib/ops-access.ts` cho 11 route `/api/v1/ops/**`; route quản trị nhóm thu và Zalo chỉ admin, bearer chung chỉ đọc và nạp số; mỗi thao tác ghi đúng một dòng `ops_audit` mang `user:<id>`, cùng transaction; `users.role` CHECK (049, prod chờ Mạnh áp) — `_acceptance/quyen-bon-vai-mot-cho` (T3, TV1) | 🔄 S4 chấm |
| V20 | Vai viewer vào Ops nhưng không nhận nội dung tin: `xemNoiDungTin` (ops trở lên) ở `app/src/lib/ops-access.ts`; `/ops/review` cho viewer chỉ số thẻ chờ theo loại (không truy vấn cột nội dung), `/ops/data-flow` xoá bài gốc + tên nhóm trước khi gửi xuống trình duyệt; bảng kiểm kê 22 trang/route Ops; tài khoản thử `--vai viewer` — `_acceptance/viewer-khong-thay-the-duyet` (T3, Ngoài-9 của TV1). Định danh tài khoản thu ở `/ops/collections` để hàng riêng (P1-40): chưa cấp vai viewer cho người thật | 🔄 S4 chấm |
| V21 | Định danh tài khoản thu theo vai: `xemDinhDanhThu` (ops trở lên) ở `app/src/lib/ops-access.ts` + `cheDinhDanhThu` (giữ số dòng, mã về null) — `GET /api/v1/ops/collections` (thân ở `lib/collections-api.ts`) và trang `/ops/collections` che mã tài khoản, hồ sơ, mã nhóm, tài khoản giữ nhóm với Người xem và bearer chung, cả máy thu lẫn cloud; bản tin `push-ops-facts` gửi `soNhomBat` thay mã nhóm, `factsChan` chặn mã nhóm — `_acceptance/dinh-danh-tai-khoan-thu-theo-vai` (T3, Hỏi-1 của V20) | 🔄 S4 chấm |
| V22 | Cầm máu số liệu S03: transform-zalo đọc số không lẫn URL/SĐT, luật giá VN, DT «Nm», chặn giá phi lý, khoá gom có mã toà/căn, `seller_name`, phường theo thị trường của nhóm — `_acceptance/s03-cam-mau-so-lieu` (T2, N1) | 🔄 S4 chấm |
| V23 | Bộ `npm test` của app, pipeline, agent tự chạy trên DB của riêng lượt: `db/db-thu.sh oneinvest_suite_<bộ> --chay` chép từ bản mẫu `oneinvest_suite_mau` (dấu lược đồ + 24 giờ, có VACUUM ANALYZE), xoá khi lệnh dừng; thiếu container thì dừng, đĩa VM dưới 10 GB thì dừng; executor `sellers_chip` cùng đường. 86 executor đơn tệp còn lại vẫn vào DB chung (24 mở giao dịch trên bảng thật), đọc `probes/dem-deadlock.mjs` sau ba ngày — `_acceptance/test-suite-db-thu` | 🔄 05/11 |
| V24 | Đường lệnh kéo, hai lệnh đầu `source.pause`/`source.resume`: sổ Lệnh (`change_requests`, 14 loại, 9 trạng thái), token máy theo tên (`machine_tokens`, băm sha256, `ops:pull`), sổ áp chống lặp ở máy thu (`change_request_applies`); route tạo/duyệt/danh sách/kéo (`/api/v1/ops/change-requests/**`, chế độ sổ bề mặt mới `machine`), kết quả qua `push-ops-facts --chi-lenh` → `ingest`; bộ áp `pipeline/ops-apply.mjs` + phanh `~/.oneinvest/ops-apply.dung`; plist `com.oneinvest.ops-apply` 60″ CHƯA nạp — migration 091 (kèm `ops_heartbeat`, `ops_audit` cho cloud), TV4 `_acceptance/so-lenh-bo-ap` (T3) | 🔄 S4 chấm; sau gộp: áp 091 máy thu rồi Supabase (mỗi nơi lời Mạnh), cấp token, nạp plist |
| V11 | Leak gate kiểm anon: sync cloud dừng đỏ khi anon/authenticated SELECT được quan hệ nào trong `public` (chừa 3 quan hệ PostGIS), kèm lệnh gỡ; `--kiem-anon` soi prod chỉ đọc (AU1, audit P12) — `_acceptance/leak-gate-kiem-anon` | 🔄 đợt 0; merge SAU khi Mạnh áp 037 và `--kiem-anon` trên prod sạch |
| V25 | Nhịp sống S03 (VH2, D5): thước riêng «kênh còn gửi bản thu không» — ngưỡng 30 phút ban ngày, 3 giờ ban đêm, kênh đứt từ ban ngày thì đêm giữ đỏ; `scripts/lib/nhip-song.mjs`, một dòng «Nhịp sống S03» của `check-freshness` (đứt thì thoát 1, vào WEBHOOK), khối `liveness` của ops facts; SLO 72 giờ giữ nguyên — `_acceptance/nhip-song-tach-slo` (T3) | 🔄 S3 xong, chờ chấm S4 |
| V26 | Job dead-man ngoài máy: GitHub Actions 30′ đọc `GET /api/v1/ops/dead-man` (token máy `ops:dead-man`, thân đúng `{pushed_at, s03:{connected, down_since}}`), mở đúng một issue `canh-bao` ở `onehub-coord` khi facts cũ hơn 90′ hay S03 DOWN quá 60′, đọc route hỏng thì `dm-doc-hong`, tự đóng khi hồi; `ops-flow` thêm `health.downSince` — VH4 `_acceptance/dead-man-ngoai-may` (T3) | 🔄 S4 chấm; sau gộp: Mạnh cấp token đọc + token Issues, bật `DEAD_MAN_BAT` (năm việc ở design doc) |
| V27 | BT22 thước vòng phút: lệnh chỉ đọc `scripts/thuoc-vong-phut/thuoc-vong-phut.mjs` in độ trễ «bài S03 vào máy → tin đã làm giàu có trên API» theo ngày vào máy (giờ VN), bốn chặng (thu · nạp và thành tin · model đọc · lên cloud) p50/p90 cạnh ngân sách 3′·3′·2′·2′, đầu cuối so đích p50 ≤ 10′, p90 ≤ 30′; tin chưa xong ở lại mẫu theo bốn nhóm, phân vị chưa tới in «> X′ (chưa tới)»; mốc kẹp tăng dần, tổng chặng = đầu cuối; mẫu = vị từ `sale_offers` của sync-cloud (nhập, không chép), tin chỉ-ảnh đếm «không lên API»; câu mốc `pipeline/sql/461_thuoc-vong-phut.sql`; dựng trên TT1, không sửa TT1 — `_acceptance/thuoc-vong-phut` (T2) | 🔄 S4 chấm; còn hai ô chờ Mac mini: đếm bảng phủ ca (`bang-phu-ca.sql`) và E8 trên DB máy thu (`scripts/thuoc-vong-phut/that.mjs`) |
| V28 | HT65 nâng kit Delivery Loop 3.10.0: kho chạy trên sáu gói `@delivery-loop` (settings.json khai chợ `delivery-loop` ref v3.10.0, tắt đích danh sáu gói cũ), lớp chép CI 3.10.0, 32 khoá lệnh và sáu script trỏ bố cục mới, tên lệnh mới trong tài liệu sống — `_acceptance/nang-kit-delivery-loop-3-9-0` | ✅ Cổng Bằng chứng Mạnh ký; gộp PR #803 (main `1db0262f8`, 20/12). Sau gộp: gỡ dòng chặn `@delivery-loop` và hai dòng kit cũ khỏi `settings.local.json`; `chuyen-kho` K1–K6 ĐẠT trên Mac mini (K5 ĐẠT từ PR tài liệu 20/12). Hồ sơ cũ không ghim lại hàng loạt, chỉ ghim khi lưới trước-gộp gọi tên; bước 8 bật khoá theo `docs/plan/nang-kit-3-9-0.md` |
| V29 | NK2 thước vận hành nguồn kho (lát B của §3 mục 58): job đo giờ `do-lam-giau.mjs` cuối mỗi lượt chạy `pipeline/lib/nguon-kho.mjs` + `sql/605_kho_luot_thu.sql`, ghi một dòng `dq_check_results` `kho-luot-thu` mỗi nguồn `family=stock` mỗi ngày VN (lần thu gần nhất, dòng nạp, biến động, tổng; đỏ `nap-0-dong` · `bang-thieu` · `co-rut` > 5%, vàng `chua-khai-bang-nap`; chỉ mã + số đếm, qua `chanLo`); khối «Nguồn kho» trên `/ops/collections` máy thu và máy chủ, khoá `nguonKho` của `GET /api/v1/ops/collections`. Không migration, không đổi sync-cloud/push-ops-facts — `_acceptance/thuoc-van-hanh-nguon-kho` | ✅ Mạnh ký, gộp PR #816 và #829 (22/12), đã áp máy thu |
| V30 | HT69 chặn tin ảnh lên cloud: tin S03 đọc từ bài chỉ có ảnh giữ cả dòng con lẫn ảnh ở máy thu — `media_public`, `offer_area_band` có bộ lọc, bộ dựng ảnh công khai và thước «tin có ảnh» bỏ qua tin này theo cùng một luật; hai phép soát trong `npm test` bắt bảng con mới quên lọc. Bản chép 20/12: 199 trong 7.823 dòng ảnh rời cloud ở lượt đồng bộ đầu sau gộp. 193 tệp cũ trên thùng: lệnh `pipeline/scripts/don-anh-tin-anh.mjs` (thùng thật chỉ trên DB máy thu; chỉ trả lời «không thấy tệp» đúng khuôn Storage mới tính là đã mất), chờ lời riêng của Mạnh. Phép quét lược đồ chạy thật trên CI (DB thử riêng của job `pipeline`) — `_acceptance/chan-tin-anh-len-cloud` (T3) | 🔄 vòng 2: sửa sau Cổng Bằng chứng |
| V31 | HT11 thẻ S08 có số thật: migration 179 sửa dữ liệu hai dòng `source_registry` — S08 khai hai bảng nạp `stg_s08_inventory`, `stg_s08_project`, bỏ `reason` cũ, `note` mới; S07 `paused` kèm lý do và điều kiện thu lại (giữ nguyên khi đã có lần bật lại qua Ops hay có bản thu từ 05/12). Thẻ S08 trên `/ops/collections` hết cảnh báo «chưa khai bảng nạp» và hiện số; thẻ S07 «Tạm dừng», vẫn còn lần thu cuối. Không đổi cột, bộ đo, giao diện, sync-cloud — `_acceptance/so-nguon-s11-s08-dung-trang-thai` | 🔄 chưa gộp, chưa áp |
| V32 | HT86 thước TT1 theo kịp chữ giữ chỗ: `pipeline/sql/460_thuoc-do-tre.sql` đếm cả tin S03 thiếu m² hiện nhờ dải diện tích (GC3), mốc «đủ trường» của tin ấy là muộn hơn giữa dữ kiện đầu tiên và dải đầu tiên (Mạnh duyệt 23/12); tập tin thước bằng đúng tập cổng. Ca DB của thước tự dựng DB riêng ở lượt chấm và CI GitHub, nơi khác thì từng ca bỏ qua có tên; ca canh `scripts/thuoc-dang-den-invest-noi-chay.test.mjs` đỏ khi một tệp `scripts/*.test.mjs` tự thoát mà không khai. Không đổi luật tin nào lên Invest — `_acceptance/thuoc-tt1-theo-chu-giu-cho` | 🔄 chưa gộp |
| V33 | BT21 lệnh kiểm chuẩn đầu ra từng nguồn: lệnh chỉ đọc `scripts/chuan-dau-ra/chuan-dau-ra.mjs` in cho mỗi nguồn đang thu bốn ô (đúng khuôn theo bộ kiểm BT3, tươi theo sổ nguồn, đủ theo `pipeline/sql/470_chuan_dau_ra.sql`, nhịp và trần theo bản thu trên đĩa); mức Mạnh duyệt 24/12 nằm ở `scripts/chuan-dau-ra/muc-chuan.json`, đổi mức là một PR sửa tệp ấy, cần lời Mạnh. Ô thiếu mức hiện «chưa khai chuẩn», không bao giờ «đạt». Dòng cuối «được phán n/tổng · đạt cả bốn chuẩn m/tổng»; thước MSD1 đọc số thứ hai. Không migration; bước đo mỗi ngày là C2 (V34) — `_acceptance/chuan-dau-ra-cua-nguon` | 🔄 chờ Cổng Bằng chứng |
| V34 | C2 ghi chỉ số thu thập mỗi đêm: `scripts/chuan-dau-ra/moi-dem.mjs` chạy lệnh BT21 một lần mỗi ngày từ 11:00 giờ VN, trong job đo `pipeline/do-lam-giau.mjs` của chuỗi 15 phút, ghi mỗi nguồn đang thu một dòng `dq_check_results` `scorecard:chuan-dau-ra` (bốn ô kèm số đo, mức, số thu hôm trước); hỏng thì thử lại tối đa ba lần, không đổi mã thoát của chuỗi. Báo cáo sáng đếm nguồn chưa đạt và nguồn không có số; hiện ở bảng «Kiểm chất lượng» của `/ops/quality`; `scripts/chuan-dau-ra/chuoi-dat.mjs` đếm số ngày đạt liền, thước của MSD1. Không migration, không plist mới, không đụng `cloud-sync.sh` — `_acceptance/chuan-dau-ra-moi-dem` | 🔄 chờ Cổng Bằng chứng |
| V36 | PL22 tin P1 đi thẳng tới Invest: lượt nạp S03 chỉ ghi tin đổi, rồi đẩy riêng tin đổi lên cloud không chờ lượt đồng bộ thường; đích p50 ≤ 10, p90 ≤ 30 phút từ lúc bài vào máy (Mạnh chốt 25/12). Công tắc `s03:lan-nhanh` ba nấc, gộp xong vẫn tắt; bật nạp nhanh kèm lịch 5 phút và bật đẩy cloud là hai lời riêng của Mạnh. Lượt 00:00 vẫn ghi toàn bộ và đếm tin khác. Thước `scripts/thuoc-dang-den-invest.mjs` đọc cả hai đường, đếm tin kẹt quá 30 phút, in làm giàu riêng — `_acceptance/duong-theo-tung-tin` (T3) | ✅ vào main 30/12 (PR 908); công tắc `tat`, chưa bật nấc nào |
| V37 | BT34 biểu đồ số thu theo ngày: khối «Số thu theo ngày» ở `/ops/collections` (S02 ở `/ops/quality`) vẽ mỗi nguồn đang thu số thu từng ngày 14, 30, 60 ngày, mức phải có và dấu bốn chuẩn của ngày; đọc dòng C2 (V34) trong `dq_check_results`. Lệnh `scripts/so-thu-cu.mjs` ghi một lần số thu cũ tối đa 60 ngày, mỗi nguồn một dòng, tên kiểm `scorecard:so-thu-cu`. Không migration, không lịch mới. BT38 hai chữ trang số thu sửa hai lỗi chữ còn lại: mức chưa duyệt nói «đang chờ duyệt» ở mọi chỗ in mức, `completeness.limit` có nhãn — `_acceptance/bieu-do-chuan-dau-ra-theo-ngay` | ✅ gộp 30/12 (PR 914); 17:08 cùng ngày ghi 7 dòng số cũ trên máy thu: 7 trên 7 nguồn có hình, 28 → 406 điểm, lệch 0. Dấu bốn chuẩn và hình mức chỉ có từ 29/12 |
| V38 | LC3 kiểm luật cấu trúc hằng đêm: `pipeline/do-luat-danh-ba.mjs` đếm tám luật danh bạ L1–L8 (§3 mục 71) một lần mỗi ngày từ 06:00 giờ VN, trong job đo `do-lam-giau.mjs`, ghi tám dòng `luat-danh-ba:L1`…`L8` vào `dq_check_results`; vàng khi chỉ còn vi phạm có từ lần đo đầu, đỏ khi có vi phạm mới. Khối «Luật cấu trúc danh bạ» trên `/ops/quality` vẽ số từng ngày với mức phải về là 0. Chỉ báo, không sửa danh bạ. Không migration, không lịch mới, không đổi đường gửi cloud — `_acceptance/kiem-luat-cau-truc-hang-dem` | 🔄 chưa chấm |
| V39 | HT115 mất mạng không tính đồng bộ hỏng (nhận phần thử lại của HT39): lượt không tới được cloud trước khi gửi không buộc lượt kế chép trọn, và thước «Đồng bộ cloud» đếm chúng theo đợt (đỏ từ 3 đợt trong 24 giờ, Mạnh chốt 30/12) thay vì từng lượt; cổng soát sau khi ghi tự soát lại tối đa ba lần trong trần 45 giây, không được trả lời thì báo hỏng «đã ghi, chưa soát được» mà không để cờ; vi phạm đã thấy không bị lỗi nào sau đó che. Sửa `pipeline/sync-cloud.mjs`, `scripts/check-freshness.mjs`; không migration, không công tắc — `_acceptance/mat-mang-khong-tinh-dong-bo-hong` (T3) | 🔄 chưa chấm, chưa gộp |

### Track 6 — Chuẩn UI/UX ReUI
| # | Việc | Trạng thái |
|---|---|---|
| A | Chuẩn: skill reui + onehub-ui, lint 10 luật + baseline, CI ui-lint, hook Stop, ổ cắm kit | ✅ (chờ Mạnh ký) |
| B1 | Cổng Ops (`/ops/**`): shell riêng `app-shell-36` + block Solutions (dev-ops-5/-6/-1, ai-ops-2; agents-5 cho `/ops/review`), primitive, AlertDialog, sonner, PageHeader + Frame — nhánh `claude/ui-clean-b1-ops-c5a53a`, hồ sơ `_acceptance/ui-clean-b1-ops/` (T2, Cổng Phạm vi + Cổng Bằng chứng đã ký 2026-10-23, S4 PASS 16/16 sau 3 lượt). Baseline 138 → 85 (sau B3). `/ops/review` (Task 12, agents-5 theo hướng (a)) TÁCH sang vòng sau — chờ backend ảnh tin vào main | 🔨 PR mở |
| B3 | Biểu đồ: bảng màu chung, gom code trùng, tách file > 200 dòng | ⏳ |
| BĐ | Bản đồ đích cổng Invest: block đích cho mọi route Invest (cột "Block đích" ở `onehub-ui/routes.md`, test chặn dòng thiếu), shell giữ `app-shell-30`, `/dau-tu` gộp vào `/yield`, slug đích tiếng Anh (cột "Slug đích"), bản đồ nguồn `mapcn`, bước tra Mobbin trong `loop.md` — `_acceptance/invest-target-map` | ✅ Mạnh chọn 23/10 (theo khuyến nghị) — chờ ký PR |
| I1 | Finder `/[country]`: `solution-analytics-1` + `@mapcn/choropleth`, PageHeader, trạng thái "đang thu thập" | ⏳ |
| I2 | Insight thị trường + phường: khung `solution-analytics-8`, giữ chart-6/chart-13/InsightGrid, bản đồ `@mapcn/map`, neo mục lục tiếng Anh | ⏳ |
| I3 | Listing: `/listing/[id]` `product-detail-5` (ảnh tự thu) · `/listings` product-grid-2 + `filters` + `@mapcn/store-locator` | ✅ `/listing/[id]`: hồ sơ `listing-detail-product-detail-5` (UI5) — đầu trang gallery ảnh tự thu (khung 3:2, ảnh dọc hiện trọn; một hàng ảnh nhỏ 1:1 trượt ngang; ảnh chết rời gallery) + hộp Đặc điểm, lịch form-5 hết nút tay/cỡ chữ 9px (baseline −3), KPI và Listing tương tự tải trong Suspense + lỗi tại vùng + Empty; quy định khung ảnh chung ghi ở `onehub-ui/catalog.md` «Ảnh (khung)» (Mạnh 25/10). `/listings`: hồ sơ `listings-filters-store-locator` (UI6) — một cây lọc cho thanh chip `@reui/filters` (màn rộng) và ngăn `filter-sidebar-5` (màn hẹp; điều kiện ngăn không chỉnh được giữ nguyên + báo), bốn trường Phường · Loại phòng · Phòng ngủ · Giá/đêm (Hỏi-5); bản đồ `@mapcn/map` theo khuôn store-locator (cụm + nhãn giá, popup «Xem listing», lọc lưới theo khung chỉ khi người dùng di chuyển); thẻ có ảnh tự thu 3:2; vùng Suspense + lỗi tại chỗ; registry `@mapcn` khai trong `components.json` |
| I4 | Lợi suất: `/yield` form-11 + `data-grid-advanced-7` (chi phí + dòng tiền vốn vay), `/dau-tu` → chuyển hướng `/yield` | 🟡 hồ sơ `yield-dong-tien-von-vay` (UI3) — mục «Dòng tiền vốn vay» `#financing` (chuyển thể chỉ đọc ở `yield/financing/`, mô hình trả góp đều `lib/financing.ts`), nhóm Vốn vay `eq`/`rate`/`term` trên form-11, `/<country>/<market>/dau-tu` → 301 `/yield?area=<market>#financing`, `/yield` suy thị trường từ mã phường; gỡ bộ mô phỏng cũ, baseline −16 |
| I5 | So sánh + Đã lưu: giữ comparison-1 / wishlist-2, thêm PageHeader + trạng thái; `/so-sanh` → `/compare` (301) | ⏳ |
| I6 | Trang chủ / Phương pháp (`faq-3`, `/phuong-phap` → `/methodology` 301) / Auth (giữ auth-4/5) | 🟡 trang chủ + Phương pháp: hồ sơ `trang-chu-methodology` (UI2) — `/methodology` faq-3 mở sẵn, nền hero/thẻ thị trường không màu cứng, `(marketing)/error.tsx` + `global-error.tsx`, baseline −18; auth giữ nguyên |
| B5 | Ops còn lại (`/ops/deals`) + gỡ baseline (phải rỗng) | ⏳ |

Cắt lại 23/10: B2 (khung & KPI) và B4 (trạng thái) không còn là đợt riêng — phần Invest của chúng đi
vào đợt nhóm trang I1–I6, mỗi đợt làm trọn khung + KPI + biểu đồ (bảng màu B3) + trạng thái; phần Ops
nằm ở B1/B5.

Phát hiện khi chụp bản đồ đích (chưa kiểm nguyên nhân, việc dữ liệu — chưa mở phiên): bản đồ Hà Nội ở Finder
và Insight mở ra cả nước vì ranh giới "phường" của `vn-hanoi` trải khắp VN (vùng tô gần Cần Thơ; bảng xếp hạng
có "Tỉnh Phú Thọ", "Tỉnh Hưng Yên"). Nghi gán khu vực/ranh giới ở pipeline (`reassign-areas.mjs`); mapcn không sửa được.

**Tích hợp nhánh fix/portal-deals-airdna sau A** (nhánh dời `(app)/deals/page.tsx` → `ops/deals/page.tsx`, sửa `dau-tu/page.tsx`, `investment-simulator.tsx`):
1. Rebase lên `main` đã có A.
2. `.claude/skills/onehub-ui/routes.md`: dòng `/deals` thành `/ops/deals` (file `ops/deals/page.tsx`, operational, Table-backed management, Frame); nếu không `routes-map.test.mjs` đỏ.
3. `app/eslint-suppressions.json`: đổi khoá `src/app/(app)/deals/page.tsx` thành `src/app/ops/deals/page.tsx`, giữ nguyên số đếm (hoặc `npx eslint . --prune-suppressions`), rồi kiểm bằng `node eslint-plugin-onehub-ui/check-baseline-growth.mjs <suppressions-của-main> eslint-suppressions.json`.
4. `cd app && npm run lint && npm run test:lint-rules` xanh.

**Thứ tự khuyến nghị tiếp**: A2 (judge 12 cặp qua /ops/review) → A4 (extract-text) → A3 (MCP) → M3 (consolidation).

## 5. Chỉ mục quyết định

ADR: 0001 stack · 0002 insight-core · 0003 collector · 0004 đa nguồn ·
0005 AirDNA hiệu chuẩn · 0006→0007 SPL+SOC · 0008 scope VN · 0009
boundaries · 0010 bán dài hạn · 0011 RESO-first · 0012 onehub-ai-agent ·
0013 tin → căn RESO · 0014 Ops cloud đọc số tổng hợp · 0015 đường lệnh kéo một chiều ·
0016 danh bạ vật thể và người · 0017 Quỹ hàng SaaS riêng, kết nối một chiều có thoả thuận ·
0018 nhãn đọc gộp bài ảnh thành tin · 0019 chép nguyên DB sang M5 · 0020 ba tầng, tách khối thu sau khi chuẩn hoá đầu ra.
Research nền: investment-pipeline-4-stages (north star) ·
unified-property-pipeline · decision-models-landscape ·
agent-harness-survey · agent-memory-survey · reso-standards.
