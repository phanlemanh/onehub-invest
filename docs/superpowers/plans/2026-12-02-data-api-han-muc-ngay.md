# PB15 data-api-han-muc-ngay Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mỗi khách có hạn mức lượt gọi theo ngày giờ VN, đếm nguyên tử trong Postgres trên tổng mọi khoá của khách. Vượt trần
thì 429 kèm `Retry-After` tới 0h giờ VN. Phản hồi có khoá mang `X-RateLimit-Limit` và `X-RateLimit-Remaining`. Đếm hỏng thì 503.

**Architecture:** Middleware `quota.ts` đứng sau `layer-grant` (PB14). Mỗi lời gọi chạy một giao dịch: khoá tư vấn theo khách
(`pg_advisory_xact_lock(hashtextextended(client_id, 15))`), rồi một câu `INSERT … ON CONFLICT (key_id, day) DO UPDATE … WHERE tổng < trần
RETURNING tổng`. Không dòng trả về nghĩa là đã chạm trần → 429, `calls` không tăng (Hỏi-1, Mạnh duyệt 02/12). Trần rỗng thì không
đếm.

**Tech Stack:** Hono, `pg`, `node --test` + `tsx`, `db/db-thu.sh --chay-trong`.

**Spec:** `docs/superpowers/specs/2026-12-02-data-api-han-muc-ngay-design.md` · `_acceptance/data-api-han-muc-ngay/contract.md` (approved
02/12 09:52Z) · `evals.yaml`.

## Global Constraints

- Không migration mới (`api_usage_daily` có ở 141). Ngày là ngày giờ VN (UTC+7), không theo múi giờ máy chủ.
- Lời gọi 429 không tăng `calls`; `calls` luôn ≤ trần.
- Đếm lỗi → 503 `USAGE_UNAVAILABLE`, không cho qua.
- Nhánh đứng trên PB14; PB18 đứng trên nhánh này. Gộp sau PB14.

### Task 1: Middleware đếm (AC-1..5) — ĐÃ XONG ở nhánh (b36afe2e8)

- [x] `ngayVN`, `giayToiNuaDemVN`, câu `CAU_DEM`, `demLuot` trong giao dịch có khoá tư vấn theo khách; `taoQuota` nối vào `app.ts` sau `layerGrant`.
- [x] Test `data-api/test/han-muc.test.ts` (AC-1..5: dưới trần, chạm trần, hai khoá đồng thời một khách, trần rỗng, hạ trần giữa ngày); một tệp trên M5 5/5.

### Task 2: Chiều đỏ (AC-6) — ĐÃ VIẾT, CHƯA CHẠY

- [ ] `probes/pha.mjs` 8 ô (mẫu `bo-tran` đã sửa giữ `$4`) chạy trong lượt S4.

### Task 3: S4

- [ ] Lượt S4 trên M5 theo cách chấm-2 khi GS xếp; merge PB14 mới nhất vào trước lượt.
