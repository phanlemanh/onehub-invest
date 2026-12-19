# PB16 ops-khach-api Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang `/ops/api-clients`: owner tạo khách API, cấp khoá (hiện đúng một lần), xoay, thu hồi khoá, sửa thoả thuận (lớp
L0–L3, hai hạn mức), xem lượt dùng hôm nay; admin xem và thu hồi; mọi thao tác ghi `ops_audit`.

**Architecture:** Đọc `docKhachApi` (`app/src/lib/khach-api.ts`) trong server component; ghi qua MỘT route `POST /api/v1/ops/api-clients`
với bảng hành động → `kiemQuyen(req, "api_client.<x>")` viết tường minh trong thân POST (sổ bề mặt `api-surface.ts`). Mỗi hành động
một giao dịch, ghi audit trong cùng giao dịch. Xoay: khoá mới + đặt `expires_at` khoá cũ = `least(hạn cũ, now() + 24 giờ)` cùng giao
dịch (Hỏi-1, Mạnh duyệt 02/12). Khuôn khoá dùng chung bản chép `app/src/lib/khoa-khach.ts` của PB14.

**Tech Stack:** Next.js 16 App Router, ReUI (Frame, data-grid, Sheet, Dialog, AlertDialog, Badge, Empty, Skeleton), `pg`, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-02-ops-khach-api-design.md` · `_acceptance/ops-khach-api/contract.md` (approved 02/12 09:53Z) ·
`evals.yaml` · `reuse-plan.md`.

## Global Constraints

- Route trong `/ops/**`, đăng nhập bắt buộc; quyền `api_client.read|revoke_key|disable` từ admin, còn lại owner; bearer không được.
- Khoá thô chỉ trong phản hồi của lời cấp/xoay, không vào audit, log hay HTML trang.
- Bảng khách chưa áp (141 vắng) → 503 `API_CLIENTS_NOT_SET_UP`, trang hiện thông báo chỉ-máy-thu.
- Luật ReUI + onehub-ui; route có dòng ở `routes.md`; thuật ngữ «Khách API», «Khoá khách» ở `CONTEXT.md`.
- Nhánh đứng trên PB14; gộp sau PB14.

### Task 1: Đọc, ghi, quyền (AC-1..6) — ĐÃ XONG ở nhánh (e9f54ccd2)

- [x] `lib/khach-api.ts` (`docKhachApi`, `ghiKhachApi`, `HANH_DONG`), `ops-access.ts` (8 hành động, `coQuyen`), `api-surface.ts`, route POST.
- [x] Test `app/tests/khach-api-ops.test.tsx` AC-1..7; một tệp trên M5 7/7.

### Task 2: Màn (AC-7) — ĐÃ XONG ở nhánh

- [x] Trang + 9 thành phần trong `components/ops/api-clients/`, mục «Khách API» ở nhóm Quản trị; `reuse-plan.md`.
- [ ] Design-pass trên bản chạy (dev :3456, DB có 141) và ảnh chụp trong lượt S4.

### Task 3: Chiều đỏ (AC-9) — ĐÃ VIẾT, CHƯA CHẠY

- [ ] `probes/pha.mjs` 7 ô trong lượt S4.

### Task 4: S4

- [ ] Lượt S4 trên M5 theo cách chấm-2 khi GS xếp; merge PB14 mới nhất vào trước lượt.
