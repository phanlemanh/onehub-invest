# Kế hoạch thi công DA75 bi-danh-toa-con-thieu

Hợp đồng: `_acceptance/bi-danh-toa-con-thieu/contract.md` (Mạnh duyệt 30/11). Thiết kế: `docs/superpowers/specs/2026-11-30-bi-danh-toa-con-thieu-design.md`.

| Task | Tệp | Kiểm từng task | Phục vụ | Độc lập |
|---|---|---|---|---|
| 1. Chặn đơn vị giống tên toà (`boDonVi` trong `chuDo`) | `pipeline/lib/ghep-tin-danh-muc.mjs` | `node --test pipeline/scripts/ghep-tin-danh-muc*.test.mjs` (không lùi) | E3 | true |
| 2. Phạm vi `DU_AN_GAN` + hệ `HE_DU_AN_CON` + hàm thuần `danhBaDuAn` | `pipeline/lib/ghep-tin-danh-muc-doc.mjs` | như trên | E1, E2 | true |
| 3. Test hàm thuần BDT-1..3, phá thử từng ca | `pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs` | `config:executors.test.bdt_ham` + ba lượt phá | E1–E3 | false (sau 1, 2) |
| 4. Lệnh đo chạy khô + mẫu 30 tin | `pipeline/scripts/bi-danh-toa/do-that.mjs` | `--chi-doc` trên DB máy thu, ba cờ đỏ | E4–E6 | false |
| 5. itest bước ghi | `pipeline/tests/bi-danh-toa.itest.mjs` | `config:executors.script.bdt_ghi` (DB lượt — chạy ở soát M5) | E7 | false |
| 6. Sao lưu / lùi / so tập + hồ sơ áp + diễn tập | `pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs`, `_acceptance/…/ho-so-ap.md`, `ap-may-thu/dien-tap.sh` | `CHI_HO_SO=1` + chiều đỏ; trọn diễn tập dưới khoá s4 | E8 | false |

Thứ tự S4 (lời GS 30/11): nhóm chạy được trên M5 (E1–E3, E7, E9 suite `pipeline_that`) giao phiên chấm M5; nhóm buộc DB máy
thu (E4–E6 đo trên `oneinvest`, E8 diễn tập trên bản chép) chạy trên Mac mini dưới khoá s4.
