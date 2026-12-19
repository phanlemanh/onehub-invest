# DA7 noi-du-an-s06 — kế hoạch S2

Theo `design.md` §2 điểm 1–7, `contract.md` AC-1..AC-9, `evals.yaml` E1–E9. Làm tuần tự (các task chạm cùng lệnh
`noi-du-an-s06.mjs`), mỗi task một commit.

| # | Task | Tệp | Ca test | AC / E |
|---|---|---|---|---|
| T1 | Lib thuần tờ quyết: `deXuat` (≤ 3 nút có xã cấp phường, tên/bí danh ≥ 8 ký tự trong tên mã hay chữ tin, cùng tỉnh; mã không biết tỉnh → mọi tỉnh, cờ `chua_biet_tinh`), `docQuyet` (sáu khuôn), `kiemDong`/`kiemTo` (mười rào, tên ở `RAO`), `bamTo`, `dungTo` (JSON + Markdown), `vaoTo`, `laNguoiQuyet` | `pipeline/lib/noi-du-an-s06-quyet.mjs` | `pipeline/tests/noi-du-an-s06-quyet.test.mjs`: tám ca `DA7-AC-1/<ca>` + chiều đỏ (bản sao bỏ điều kiện cùng tỉnh → `DA7-AC-1/khac-tinh` đỏ); ca phụ `DA7-quyet/*` cho khuôn, rào, băm | AC-1 / E1 |
| T2 | Nhánh «giữ quyết người»: `phanLop` nhận `daNoi.nguoiQuyet` → `status: "giu"`, `ketCucChuan` → `giu-quyet-nguoi`, thẻ thêm tầng; `dungTheLuat` đọc luật của dòng và luật đúc nút (nút do tờ đúc không tính «nút ứng viên của chính mã»); `apTheLuat` bỏ qua mã `giu`. Mã không có quyết người: kết cục và băm như DA32 | `pipeline/lib/noi-du-an-s06-lop.mjs`, `pipeline/noi-du-an-s06.mjs` | ca phụ `DA7-quyet/giu-*` (thuần); `DA7-AC-5/*` (DB) gồm so băm với bản DA32 ghim sha | AC-5 / E5 |
| T3 | Ba lệnh con: `--to-quyet <tệp>` (tờ JSON + `.md`, dòng cuối «băm tờ trống»), `--kiem-quyet <tệp>` (rào từng dòng, «băm tờ đã điền», không ghi), `--ap-quyet <tệp> --bam --nguoi` (một dòng `project_link_rules` `S06-nguoi-duyet`; noi/duc/tu-choi; từ chối cả tờ khi một rào đỏ; áp lại cùng tờ → «đã áp, không đổi») | `pipeline/noi-du-an-s06.mjs` | `pipeline/tests/noi-du-an-s06-quyet.itest.mjs`: `DA7-AC-2/*`, `DA7-AC-3/*`, `DA7-AC-4/<rào>` (mười ca + hai đối chứng dương), mỗi AC một chiều đỏ bằng bản sao đột biến chạy tiến trình con | AC-2, AC-3, AC-4 / E2–E4 |
| T4 | Lệnh soát chỉ đọc: số mã, trạng thái, noi theo hạng nút, chua_noi theo lý do máy/người, chưa người quyết; đỏ `thieu-trang-thai`, `lech-tinh`, `khong-kiem-duoc-tinh`, `nut-duc-khong-xa` (+ `chua-nguoi-quyet` với `--doi-nguoi-quyet`); cảnh báo `nut-xac-minh-cap-tinh` | `pipeline/scripts/soat-noi-s06.mjs` | `DA7-AC-6/*` (DB lành, bốn ca cấy, cảnh báo, cờ; chiều đỏ bỏ câu lệch tỉnh) | AC-6 / E6 |
| T5 | Thước ranh giới: dòng thêm so `origin/main` chỉ ghi bốn bảng; không đổi migration, `app/`, `sync-cloud`; không tạo/sửa view. Đối chứng dương + bản phá trên cây tạm git worktree đọc qua `docDiff` | `pipeline/scripts/noi-s06-ranh-gioi.mjs` | chạy thẳng + `--doi-chung` (thoát 1 = bốn bản phá đỏ đúng luật) | AC-8 / E8 |
| T6 | Thước kho: trên bản chép DB máy thu (`oneinvest_da7_do`, từ chối DB khác): thẻ lượt hai, áp, tờ, điền theo đề xuất đầu / `tu-choi:thu`, áp tờ, soát `--doi-nguoi-quyet`; so tập mã với probe SQL độc lập | `pipeline/scripts/do-noi-s06.mjs`, `_acceptance/noi-du-an-s06/probes/dem-noi-s06.sql` | chạy ở lượt chấm (E7) | AC-7 / E7 |
| T7 | Khoá executor `da7_*`, bảng Key Scripts, hồ sơ áp năm phần | `_acceptance/config.yaml`, `pipeline/CLAUDE.md`, `_acceptance/noi-du-an-s06/ap.md` | — | AC-9 / E9 (sau gộp) |

## Quyết định nhỏ ở S2 (không đổi tiêu chí)

- Xã người ghi cho dòng nối của tờ (`noi:…@xã`, `duc:…@xã`) lưu ở `project_links.ly_do = 'xa:<id xã>'` (dòng `noi` không có
  CHECK lý do; không migration). Lệnh soát đọc nó để kiểm tỉnh cho mã không biết tỉnh (AC-6 d).
- Nút do tờ đúc mang `meta = {nguon: 'S06', rule_id: <luật tờ>}` (giữ khuôn nút ứng viên S06 của DA32). Thẻ luật nhận ra nút do tờ
  đúc qua `can_cu` của luật trong `meta.rule_id`, nên sau `--dao` tờ thẻ xếp lại mã theo luật máy thay vì giữ nút người đúc.
- Thông điệp lỗi và đầu ra lệnh soát, thước kho không in tên dự án hay chữ tin; lệnh soát in mã nguồn chỉ ở dòng ĐỎ (AC-6 đòi nêu
  mã cấy). Thước kho chỉ in số.
- Ca DB chạy dưới `db/db-thu.sh oneinvest_suite_da7 --chay-trong` (cụm dùng một lần, DB trống từ migration): fixture tự dựng khu
  (hai tỉnh, ba xã), nút, và lược đồ `da7_fx` che hai bảng nguồn; lệnh con thấy lược đồ ấy qua `PGOPTIONS=-c search_path=…`.
  Mỗi ca dựng lược đồ mới, nhãn ca riêng trong tên nút và mã; dòng `project_links` chỉ do lệnh ghi thật sinh ra.

## Không chạy ở S3 (máy này không giữ s4)

Mọi ca DB (E2–E7) chạy ở lượt chấm. Ở S3 chỉ: `node --check`, test thuần E1 và DA32 lop, thước ranh giới E8, vocab-lint VL-AC-5.
