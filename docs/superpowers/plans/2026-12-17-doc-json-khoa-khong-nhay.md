# AC6 đọc JSON khoá không nháy — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** `docJson` trả `null` khi lời trả có khối JSON hỏng dạng khoá (nháy kép, nháy đơn, định danh chữ kể cả có dấu nối `:`) hay
khối hỏng đã đóng ngoặc chứa `giay_to`/`lo_nguon` — Hỏi-1 lối c, Mạnh duyệt 17/12.

**Architecture:** một hàm thuần trong `agent/src/agents/cong-anh.ts`; không đổi `dongNgoac`, `hoiCong`, câu hỏi, pipeline.

**Tech Stack:** TypeScript strict, node:test qua tsx.

**Spec:** `docs/superpowers/specs/2026-12-17-doc-json-khoa-khong-nhay-design.md` · hợp đồng `_acceptance/doc-json-khoa-khong-nhay/contract.md`.

## Global Constraints

- Không gọi model thật: Gateway giả 127.0.0.1, khoá `khoa-gia`. Không DB.
- Không sửa bốn tệp test cổng ảnh cũ (E7).
- Lệnh chấm: `config:executors.test.ac6_thuan`, `ac5_thuan`, `script.ac6_test_cu_khong_doi`. Suite chạm DB chỉ chạy trên M5.

## Review Focus

1. Khoá có dấu dạng tổ hợp (NFD) — lớp đuôi định danh nhận cả `\p{M}`.
2. Khối hỏng nháy đơn có `}` trong chuỗi — cắt sớm vẫn là dạng khoá → null (ô AC-2).
3. Chữ thường có ngoặc chứa dấu hai chấm sau khoảng trắng (`{lưu ý: …}`) không đóng (ô AC-4).
4. Object JSON hợp lệ chứa `giay_to` vẫn được nhận — điều 2 chỉ áp khi parse lỗi (đối chứng dương AC-3).
5. Khối không đóng được mà không dạng khoá vẫn bỏ qua (ô AC5 «chữ trước có {không phải json}»).

---

### Task 1: Test AC6 và sửa docJson

**Files:**
- Create: `agent/tests/cong-anh-ac6.test.ts`
- Modify: `agent/src/agents/cong-anh.ts` (`DANG_KHOA_JSON`, thân `docJson`)

**Interfaces:** Consumes `docJson(raw: string): unknown`, `hoiCong`, `kiemCong`, `CAN_CU_LOI` (không đổi chữ ký).

- [ ] Viết `cong-anh-ac6.test.ts`: ma trận AC-1 (5 ô), AC-2 (3 ô), AC-3 (2 ô tên khoá + 2 ô lỏng + 1 đối chứng dương), AC-4 (4 ô),
  AC-5 (kiemCong → hoiCong → Gateway giả: 2 ô đóng + 1 đối chứng), bản chép bộ đọc AC5 vòng 2 + đối chứng 21 ô; thông điệp ghim theo evals.yaml.
- [ ] Chạy `cd agent && node --import tsx --test tests/cong-anh-ac6.test.ts` → đỏ ở ca chính AC-1/2/3, xanh ở ca chiều đỏ và AC-4.
- [ ] Sửa: `DANG_KHOA_JSON = /^\{\s*(?:"|'|[\p{L}_$][\p{L}\p{M}\p{N}_$]*\s*:)/u`; nhánh parse lỗi trả `null` khi `dangJson || /giay_to|lo_nguon/.test(khối)`.
- [ ] Chạy lại `ac6_thuan` → xanh; `ac5_thuan` thuần phía agent (`cong-anh-khuon.test.ts`) → xanh; `npx tsc --noEmit` trên tệp đổi.
- [ ] Commit.
