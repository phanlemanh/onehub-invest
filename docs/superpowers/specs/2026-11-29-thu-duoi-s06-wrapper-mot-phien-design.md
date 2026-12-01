# ZC27 — một vòng thu đuôi S06 = một phiên bộ thu (design)

Hồ sơ: `_acceptance/thu-duoi-s06-wrapper-mot-phien/` (T2). Nguồn: sự cố 28/11 sau khi cài lịch ZC18; GS giao 16:55Z.

## Vấn đề

`scripts/thu-duoi-s06.sh` bước 6 gọi `pipeline/collect-s06-duoi.mjs --vung --muc --goc` mà không kèm cờ một phiên; bộ thu chạy
mặc định `thoiGianPhut = 1440` (một phiên mỗi 5 phút suốt 24 giờ). Wrapper chờ nó ở tiền cảnh, nên không tới bước 7 chọn-nạp; các
vòng launchd sau gặp khoá của pid còn sống và thoát 0 im lặng. Test shim của ZC18 dùng bộ thu giả thoát ngay nên không bắt.
Đo chỉ-đọc 28/11 16:53Z: bộ thu pid 11309 sống 29 phút, 6 phiên (6,0–10,3 giây mỗi phiên), 6 snapshot, 63 tin mới, 0 trong sổ nạp.

## Thiết kế

1. **Một phiên.** Lời gọi bộ thu nối thêm `--mot-lan --thoi-gian 5` sau `--goc` (vị trí đối số cũ giữ nguyên). `--mot-lan` là
   cờ có sẵn của bộ thu (dừng vòng lặp sau một phiên); `--thoi-gian 5` là chặn thứ hai. Bộ thu không đổi.
2. **Hạn chờ cứng.** Bộ thu chạy nền (`node … &`), wrapper đợi tới khi nó thoát hoặc quá `THU_DUOI_S06_HAN_THU_GIAY` (mặc định
   240, dưới nhịp 300 giây của plist). Quá hạn: `kill -TERM` đúng pid con, chờ tối đa 5 giây rồi `kill -KILL`, in một dòng
   «quá hạn chờ bộ thu vùng <vùng> sau <n> giây — đã dừng tiến trình <pid>», thoát 7. Mã thoát của bộ thu khi nó tự thoát giữ
   nguyên ngữ nghĩa ZC18 (3 bị chặn, 4, 5, 6…). Trap TERM/INT của wrapper dừng cả con trước khi thoát.
3. **Lượt cũ treo.** Ở bước khoá, pid trong khoá còn sống: tuổi tệp `pid` ≥ `THU_DUOI_S06_CU_TREO_PHUT` (mặc định 10) → in «lượt
   trước (pid <pid>) còn sống <n> phút — quá <N> phút», thoát 8; dưới ngưỡng → thoát 0 im lặng như cũ.
4. **Bảng mã thoát** đầu tệp thêm 7 và 8.

## Phép đo

- `scripts/thu-duoi-s06.test.mjs` (shim node, không DB) thêm bốn ca ZC27: một phiên (đối số), treo, chết giữa chừng, lượt cũ quá
  hạn. Đo S1 trên b0280fdd9: ba ca đỏ (thiếu `--mot-lan`; wrapper không thoát sau 20 giây; thoát 0 thay vì 8), ca chết giữa chừng
  xanh (đối chứng hành vi ZC18).
- `probes/hop-dong-co.mjs`: hai cờ có thật trong bộ đọc đối số của bộ thu; mặc định 1440 không đổi.
- Ca e2e trong `pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs` trên DB của riêng lượt: bộ thu stub theo luật vòng lặp của bộ thu
  thật (có `--mot-lan` → một phiên; vắng → chạy tiếp), vòng phải tới chọn-nạp và nạp snapshot vừa thu.
- `probes/dot-bien.mjs`: ba bản phá trên bản chép, mỗi bản làm đúng ca của nó đỏ.
- `probes/ap.mjs`, `probes/pham-vi.mjs`; các phép đo ZC18, ZC26, HT46.
- Test không dùng `pgrep` máy thật (tinh thần HT46): ca e2e dùng shim pgrep của HT46.

## Nạp bù

`ap-nap-bu.md`: năm thứ của hồ sơ áp. Không chạy trước chữ ký.

## Bỏ đặc tả UX

Hàng không chạm giao diện (surfaces: cli).
