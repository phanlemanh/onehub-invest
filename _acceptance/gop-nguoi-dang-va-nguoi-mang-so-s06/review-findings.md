# Review findings: gop-nguoi-dang-va-nguoi-mang-so-s06 (vòng 2)

Vòng 2 (`b6644ad01`): mục cao «tệp test chưa xếp vào nửa nào» đã sửa ở `0261412de` — CN-1 xanh, suite pipeline_a 474 · 0.
Delta còn lại là `probes/do-may-thu.sh` (ANALYZE + trần 45 phút, theo phán GS) và log E8. Bốn mục thấp vòng 1 giữ nguyên
(mã không đổi); thêm một mục thấp về log E8 ở cuối mục «Trong hợp đồng».

---

## Vòng 1

Một tác tử ngữ cảnh mới soát diff mã NG0 (ở `9e5422951`, mã NG0 giống `2eb0986e2`), bỏ qua `_acceptance/`, PRODUCT-MAP,
LO-TRINH và `docs/plan`. Kết luận: không có phát hiện nào đủ để REJECT theo mã. Ba mục Vừa (hồ sơ áp bật công tắc rồi
COMMIT trước lượt thử; kiểm sau áp thiếu số trước và lượt dựng đuổi kịp; đột biến `boS06` không đột biến thước) U2 đã sửa ở
`2db4b26cd`; PB23 soát lại, đúng hướng. Vòng 1 REJECT vì suite `pipeline_a` đỏ (xem evidence-report), không vì các mục dưới.

## Do máy chấm thấy

- **Tệp test mới chưa xếp vào nửa nào của `test-nua.json`**
  file: `pipeline/test-nua.json`
  severity: high
  AC: (suite pipeline_a)
  source: suites
  detail: `chia-nua.test.mjs` CN-1 đỏ với `scripts/gop-nguoi-s06.test.mjs`. Ngoài việc đỏ, CI pipeline_a/pipeline_b không
    chạy tệp này. Sửa: thêm tệp vào một nửa.

## Trong hợp đồng

- **Thước N1 đếm khác bộ dựng chọn gộp**
  file: `pipeline/do-danh-ba-sdt.mjs`
  severity: low
  AC: AC-7
  source: measurement
  detail: `demN1` thiếu hai điều kiện mà `chonGop` (`pipeline/lib/danh-ba-nguoi.mjs:236-249`) có: người còn active và đi theo
    chuỗi gộp. Trên fixture hai bên trùng số, nhưng dữ liệu có người đã tách hay chuỗi gộp nhiều bậc thì N1 có thể lệch số
    bộ dựng báo.

- **Thẻ duyệt S06 đang chờ không đóng khi tắt công tắc**
  file: `pipeline/lib/danh-ba-nguoi.mjs:495`
  severity: low
  AC: AC-2
  source: bugs
  detail: Tắt công tắc S06 chặn thẻ mới, nhưng thẻ pending đã ghi trước đó không được đóng, và `theChoAp` vẫn áp được thẻ
    đó (`:495-498`).

- **`--lui-gop-nguon` nhận cả nguồn ngoài hợp đồng**
  file: `pipeline/dung-nguoi.mjs:42`
  severity: low
  AC: AC-9
  source: conventions
  detail: Cờ nhận S03, S05 (`:42-45`), trong khi hợp đồng chỉ nói lùi gộp S06. Lùi nhầm S03 sẽ tách những người gộp theo HD13.

- **Đo máy thu có thể chép và đo ở hai cụm khác nhau**
  file: `_acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/do-may-thu.sh:13`
  severity: low
  AC: AC-8
  source: conventions
  detail: Khi `DBV_PG_SERVER` trỏ cụm khác cụm của `NG0_NGUON`, bước chép DB và bước đo chạy trên hai cụm (`:13-15`).

- **Log E8 đã commit mang chuỗi kết nối thô** (vòng 2)
  file: `_acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/evidence/E8-may-thu-20261205T104139Z.txt:3`
  severity: low
  AC: AC-8
  source: conventions
  detail: Ba log E8 chép nguyên dòng `db-thu: … dựng xong — DATABASE_URL=<scheme>://…` (tài khoản DB local, không phải khoá
    thật). Quy ước 11 của CHUNG.md bảo ghi «localhost:5433/<db>»; hook git-secrets trên M5 sẽ chặn commit chạm lại các
    tệp này. Sửa: lọc dòng đó trong `do-may-thu.sh` trước khi ghi log, hoặc thay bằng tên DB.

## Ngoài hợp đồng — người quyết ở Gate 2

(không có)

## Kho công khai

Đã soát `_acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/`: không có chữ bài S03, tên hay SĐT người bán. Log thô của
suite không commit.
