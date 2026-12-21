# BT9 một cửa gọi model (mot-cua-goi-model) — kế hoạch

Hồ sơ `_acceptance/mot-cua-goi-model/` · thiết kế `docs/superpowers/specs/2026-12-20-mot-cua-goi-model-design.md`.
Các task phụ thuộc nhau (cửa trước, bên gọi sau, test sau cùng) — làm tuần tự ở phiên chính, không fan-out.

- [x] T1 Cửa một lời `agent/src/runtime/cua.ts` + hai móc `traceSo`, `kiemDauRa`, `maxOutputTokens` ở `loop.ts`; `taoTran` nhận
  trần token ra (`model-agent.ts`). Test `agent/tests/cua-mot-loi.test.ts` BT9-E1..E5 (AC-1..4).
- [x] T2 Mặt stdio `agent/src/runtime/cua-dong.ts` (BT9-E6) + bên gọi `pipeline/lib/cua-agent.mjs` (`cua-agent.test.mjs`) (AC-5);
  thông điệp lỗi nhà cung cấp chỉ tên lớp + mã HTTP (AC-4).
- [x] T3 `pipeline/label-nhap-ghep.mjs` qua cửa (`tacTuCua`, `loiTuCua`), việc `label-nhap-ghep` trong `model-agent.json`; sửa ba test
  đường ống; itest sổ đầu-cuối (AC-6, AC-7).
- [x] T4 `pipeline/scripts/bench-extraction.mjs` qua cửa (`--llm`), việc `bench-extraction`; bộ đo `probes/bench-cua.mjs` (AC-8).
- [x] T5 Bộ đo rào `probes/rao.mjs` (AC-9).
- [ ] T6 Lượt so trước/sau dưới khoá `s4` (AC-10): commit sạch → `node --env-file=.env probes/so-truoc-sau.mjs --nhap evidence`
  (DB máy thu) → `bash db/db-thu.sh oneinvest_suite_bt9so --chay-trong node probes/so-truoc-sau.mjs --bench evidence` →
  `--kiem evidence --ghi` → commit tệp thô + bảng. Ước 0,02 USD; vượt 0,10 USD dừng hỏi giám sát.
- [ ] T7 S4: `s4-args` + Workflow `acceptance-verify.js` (E7, E8 `chay_rieng`).
