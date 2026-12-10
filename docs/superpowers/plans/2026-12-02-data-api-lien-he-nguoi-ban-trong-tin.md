# PB18 data-api-lien-he-nguoi-ban-trong-tin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Khoá có lớp L3 nhận khối `listAgent` (tên, SĐT E.164, `phoneBasis`) trong tin của `/v1/listings` và
`/v1/listings/:listingKey`, trong hạn mức tin có liên hệ mỗi ngày THEO KHÁCH (Hỏi-1, Mạnh duyệt 02/12). Khoá thiếu L3 không nhận;
vượt hạn mức thì tin vẫn trả, không khối; cột cấm cấy vào nguồn không bao giờ ra.

**Architecture:** Sau khi route dựng trang tin, `ganLienHe` (`data-api/src/lib/lien-he.ts`) chạy khi khoá có L3 và thoả thuận có trần.
Một câu đọc cột tường minh (`offer_id, seller_name, seller_phone, seller_phone_inferred`) qua điều kiện nguồn hiển thị của PB7. Rồi
một giao dịch giữ khoá tư vấn theo khách (`'lh:' || client_id`) giành `n = min(số tin có liên hệ, trần − đã dùng)` vào
`api_usage_daily.contact_listings`. `n` tin đầu theo thứ tự trang nhận khối. Header `X-Contact-Limit`, `X-Contact-Remaining`. Giành lỗi thì
không khối nào, tin vẫn trả.

**Tech Stack:** Hono, `pg`, `node --test` + `tsx`, `db/db-thu.sh --chay-trong`.

**Spec:** `docs/superpowers/specs/2026-12-02-data-api-lien-he-nguoi-ban-trong-tin-design.md` · `_acceptance/data-api-lien-he-nguoi-ban-trong-tin/contract.md`
(approved 02/12 09:54Z) · `evals.yaml`.

## Global Constraints

- Không migration mới; không áp cloud, không cấp khoá thật (lời riêng).
- Không bao giờ ra API: ngày sinh, giới tính, mã tài khoản Zalo, tin S02, S08 (ROADMAP §3 mục 65). Không `SELECT *`, không `to_jsonb`.
- Khoá phần tử chỉ thêm qua `src/contract/listing.ts` (`LISTING_OPTIONAL_KEYS`, `LIST_AGENT_KEYS`); `phoneBasis` khai
  `api_extensions.listing` trong `pipeline/mappings.yaml` đủ sáu điều kiện ADR-0011. `listAgent` không vào `required`.
- Nhánh đứng trên PB15; API1 (`data-api-truong-vi-tri`, PR #653) cũng sửa `listings.ts` và `listing.ts`: gộp API1 trước rồi merge vào
  nhánh này.

## Review Focus

- Đếm theo khách chính xác dưới đồng thời: hai lời gọi một khách, hai khoá một khách (E3).
- Cột lạ cấy vào `sale_offers` không tới đầu ra (E5); tin S02/S08 đoán từ mã không lộ (E5).
- Giành lỗi không mở cửa liên hệ (E6).

### Task 1: Hợp đồng RESO (AC-7) — ĐÃ XONG ở nhánh (ace07d23e)

- [x] `listAgent` (Property/ListAgent/object) + `LIST_AGENT_KEYS` + `PHONE_BASIS`; `/openapi.json` sinh schema; README; `mappings.yaml` `phoneBasis`; `db/schema.sql` ba cột người bán.

### Task 2: Gắn liên hệ + hạn mức theo khách (AC-1..6) — ĐÃ XONG ở nhánh

- [x] `lib/lien-he.ts` (`giaLienHe` có khoá tư vấn theo khách, `khoiLienHe`, `ganLienHe`); gọi ở ba chỗ của `routes/listings.ts`.
- [x] Test `data-api/test/lien-he-nguoi-ban.test.ts` AC-1..7; một tệp trên M5 7/7.
- [x] AGENTS.md luật 6 «theo khách» (commit Cổng 1).

### Task 3: Chiều đỏ (AC-9) — ĐÃ VIẾT, CHƯA CHẠY

- [ ] `probes/pha.mjs` 8 ô trong lượt S4.

### Task 4: S4

- [ ] Merge API1 khi gộp, merge PB15 mới nhất; lượt S4 trên M5 theo cách chấm-2 khi GS xếp (AC-8 gồm mọi test data-api và probe PB8).
