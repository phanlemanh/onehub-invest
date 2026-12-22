# DO4 báo số lệch ở Một Căn Nhà — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Số nào của khối «Một Căn Nhà» có dòng tự soát lệch thì mang nhãn «Lệch tự soát» kèm tên phép soát, ở cả năm tab.

**Architecture:** Bên đọc thêm hai hàm thuần `lechCua`, `chuLech`. Một thành phần `NhanLech` vẽ nhãn, đặt thêm vào ô có sẵn; bỏ nó ra thì HTML y như dòng không lệch. Không đổi pipeline.

**Tech Stack:** Next.js 16, TypeScript strict, `reui/badge`, `node:test` + tsx + jsdom, PostGIS của riêng lượt.

**Spec:** `docs/superpowers/specs/2026-12-21-mot-can-nha-bao-so-lech-design.md` · hợp đồng `_acceptance/mot-can-nha-bao-so-lech/contract.md` (duyệt 22/12)

## Global Constraints

- Nhãn «Lệch tự soát», `variant="warning-light"`. `lat-lech` → «Tổng các ô theo khu vực khác số chung»; `chua-gan-mat` → «Thiếu ô «Chưa gắn»»; mã lạ → nguyên mã; vắng → chỉ nhãn.
- Không thêm Alert đầu khối (Hỏi-2). Nhãn ở cả năm tab (Hỏi-1). Cột «Gắn đúng» và Tuần trước không bao giờ mang nhãn.
- Không sửa `pipeline/**`, `db/**`, `components/ui`, `components/reui`.
- Ca chạm DB chỉ chạy khi giữ khoá; không giữ khoá thì chỉ `tsc`, `eslint`, ca thuần.

## Review Focus

- Nhãn làm ô Tuần này cao lên → Căn, Trục, Toà của ba cột phải còn thẳng hàng. (Task 1; nhìn ở E5)
- Dòng vừa chưa soát vừa lệch → còn «chưa soát» và đường soát. (AC-2)
- `ten_soat` là tên thuộc tính có sẵn của object (`constructor`) → hiện nguyên chữ. (AC-3)
- Hai nguồn lệch khác tên phép → không gán lý do của nguồn này cho nguồn kia. (AC-4)
- Tám dòng cùng lệch → đầu cột xuống dòng, trang không cuộn ngang. (E5)

### Task 1: nhãn lệch trong khối

**Files:** Modify `app/src/lib/ops/quality-mot-can-nha.ts`, `app/src/components/ops/quality/mot-can-nha-bang.tsx`, `mot-can-nha.tsx`, `CONTEXT.md` · Test `app/tests/mot-can-nha-lech.test.tsx`

**Interfaces:** Produces `type PhanLech = { phan: string | null; ten: string | null }` · `lechCua(dong, phan?): PhanLech[]` · `chuLech(ds: PhanLech[]): string[]` · `TEN_SOAT` · `Cot.lech: PhanLech[]` · phần tử nhãn mang `data-lech`.

- [ ] Viết ca «DO4-AC-1 … AC-4» theo `evals.yaml` E1–E4, chạy AC-3, AC-4: đỏ vì thiếu `lechCua`
- [ ] Viết mã; AC-3, AC-4 xanh; `tsc`, `eslint` sạch; ca DO2 không cần DB còn xanh
- [ ] Thuật ngữ «Lệch tự soát» vào `CONTEXT.md`; commit

### Task 2: lệnh đo

**Files:** Create `_acceptance/mot-can-nha-bao-so-lech/rang/chay.sh`

- [ ] `chay.sh AC-<1..4>`: DB trống của riêng lượt; 0 ca chạy hay có ca bị bỏ qua → thoát 1
- [ ] Giữ khoá: chạy bốn lệnh và `do-mot-can-nha/rang/chay.sh app`; nhìn ba trạng thái ở ba khung nhìn; commit
