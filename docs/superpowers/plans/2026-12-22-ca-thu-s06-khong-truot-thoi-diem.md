# HT75 ca thử S06 không trượt thời điểm — kế hoạch thi công

**Mục tiêu:** ca thử W5 chạy chồng và W8 chỉ gửi TERM khi bộ thu giả và bản chép script đều đã gắn bẫy.

**Thiết kế:** `_acceptance/ca-thu-s06-khong-truot-thoi-diem/design.md` (Cổng Phạm vi đã duyệt 22/12). Chỉ đổi
`scripts/thu-so-s06-run.test.mjs` và thêm bốn probe dưới `_acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/`.

## Ràng buộc chung

- `scripts/thu-so-s06-run.sh`, `pipeline/thu-so-s06.mjs`, `_acceptance/s06-dung-som/` không đổi một byte.
- Tệp ca thử có đúng một `kill("SIGTERM")`, trong `guiTERM`, sau bước chờ.
- Không chạm DB; chạy trên Mac mini được; 20 lượt nối tiếp, không song song.

## Việc 1 — ca thử (một tệp)

1. Bộ thu giả: ba nhánh `SHIM_TREO` gắn bẫy rồi mới ghi `.pid`. Thêm `SHIM_TRE`: `0.5` → chậm 0,5 s sau dấu «đã được gọi»
   rồi ghi `.cham-thu`; `giu` → đứng yên trong khe tới khi bị giết (trần 20 s).
2. `moiTruong(doi, { gnuStat, envThem, treScript })`: áp `doi`, rồi chèn `: > "$LOG_GOI.bay"` sau đúng một cặp hai dòng
   `trap … TERM` / `trap … INT`; không đúng một chỗ → `Error` có chữ «mốc gắn bẫy». `treScript` chèn trước cặp ấy: `0.5`
   → chậm rồi ghi `.cham-script`; `giu` → đứng yên tới khi bị giết.
3. `mt.guiTERM(p, { doiSanSang = true })`: chờ `.pid` và `.bay` tối đa 30 s (quá hạn → `Error` thường), rồi `p.kill("SIGTERM")`.
4. `mt.doi`: lời quá hạn thêm «· đã nhận tín hiệu» / «· chưa nhận tín hiệu» theo nhật ký script.
5. `chungMinhDoi(..., { chu })`: so `chuLoi(e)` (lời + `actual !== expected`) với mẫu; ghim năm ca W5, W8 bằng hằng.
6. `kiemW5ChayChong(moi, gui)` và `kiemW8(moi, gui)` nhận bước gửi; ca mới W17 ép trễ bộ thu giả, W17-đỏ, W18 ép trễ script,
   W18-đỏ, W18 mất mốc.

Kiểm: `HOME=$(mktemp -d) node --test scripts/thu-so-s06-run.test.mjs` → 56 pass, 0 fail, 0 skipped.

## Việc 2 — bốn probe

`ca.sh <mẫu> <n>` · `ghim-chu.sh` · `lap-20.sh` · `khong-doi.sh`, đúng `expected` trong `evals.yaml` E1–E7.
