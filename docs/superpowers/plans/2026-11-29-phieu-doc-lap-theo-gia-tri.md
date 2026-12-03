# Kế hoạch — phieu-doc-lap-theo-gia-tri (NB13)

Hợp đồng: `_acceptance/phieu-doc-lap-theo-gia-tri/contract.md` (Mạnh duyệt 29/11). Thiết kế:
`docs/superpowers/specs/2026-11-29-phieu-doc-lap-theo-gia-tri-design.md`.

| # | Việc | Tệp | Kiểm từng việc | Phục vụ | independent |
|---|---|---|---|---|---|
| T1 | `xetDocLap(prompt, dapAn?)` trả `{docLap, lyDo}`; `phieuDocLap` gọi nó. Vắng `dapAn` thì giữ hành vi NB10 (chỉ vế nhãn) để test NB10 không đổi; có `dapAn` thì tách chữ tin, soi giá trị phần ngoài theo biên chữ sau NFC, hạ chữ. `cumTuCanCu(basis)` rút cụm «…» của căn cứ luật. | `agent/src/enrich/ghi-tam/doc-lap.ts` | `cd agent && npx tsc --noEmit` | E1–E5, E7 | false |
| T2 | `run.ts` truyền `{ tin: text.slice(0, 500), block_raw: [ctx.buildingHint], property_type: [ctx.propertyType, cumTuCanCu(ctx.typeBasis)] }`; evidence thêm `doc_lap_ly_do`. | `agent/src/enrich/run.ts` | `npx tsc --noEmit` | E6 | false (sau T1) |
| T3 | Test `agent/tests/phieu-doc-lap.test.ts`: ma trận viết tay ca `NB13-AC-1…5` (thuần), `NB13-AC-6` trong `withTx` với `resolveContext` thật trên tin fixture cho `typeBasis`; không import `DAU_DAP_AN_LUAT`. | `agent/tests/phieu-doc-lap.test.ts` | `node --import tsx --test tests/phieu-doc-lap.test.ts` (ca thuần) | E1–E7 | false |
| T4 | Probe `cham.sh AC-n` + `dot-bien.mjs` (theo khuôn NB10: cây chép ngoài kho, mỗi đột biến phải đỏ với thông điệp ghim); `AC-7` quét import của tệp test. | `_acceptance/phieu-doc-lap-theo-gia-tri/probes/` | chạy dưới khoá, báo GS trước | E1–E7 | false |
| T5 | `phu-ca.mts` nối đếm theo lý do, ngưỡng, cụm, cấy, so băm 2 đề xuất | `_acceptance/phieu-doc-lap-theo-gia-tri/probes/phu-ca.mts` | chạy chỉ đọc | E8 | false |

Đổi `agent/src/enrich/**` làm cũ các hồ sơ có `paths` phủ nó (ghi-tam-do-sau-co-han, enrich-qua-de-xuat, …): ở S5 cần một lượt
ghim lại nhiều hồ sơ — giám sát xếp.
