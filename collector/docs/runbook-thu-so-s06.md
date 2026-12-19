# Runbook — bộ thu số S06

> Một trang cho người vận hành bộ thu số (`pipeline/thu-so-s06.mjs`). Nguồn gọi bằng mã S06 (SPL, ADR-0007);
> luật làn: `collector/AGENTS.md`. Mọi số đếm dưới đây kèm thời điểm đếm — đó là mốc, không phải chân lý.

## 1. Chạy

- Lượt thật CHỈ qua wrapper `scripts/thu-so-s06-run.sh`; lịch launchd `com.oneinvest.thu-so-s06` (08:00, 11:30,
  21:00) gọi wrapper cài ở `~/.config/onehub/thu-so-s06-run.sh`, chạy trong checkout chính.
- Đo số việc, không mở trình duyệt: `node pipeline/thu-so-s06.mjs --minutes 0`.
- Log của lượt: `pipeline/logs/thu-so-s06.log` trong checkout chạy lịch. Đầu mỗi lượt in
  `[thu-so-s06] state: … · bản thu: …` — lượt ấy đọc state và ghi bản thu ở đâu.

## 2. State và bản thu ở đâu

- **Gốc cố định** (từ 05/12/2026, claudedp-0512-10): `~/.oneinvest/thu-so-s06/` — `state.json`, `chrome-profile/`,
  `chrome-pid`; kho bản thu `seller-v5/<thành phố>/<id bản>/`. Đổi bằng `S06_GOC` (cả gốc) hoặc `S06_STATE_DIR`,
  `S06_SNAP_ROOT` (từng đường) — mọi đường phải tuyệt đối. Không phụ thuộc checkout nào gọi.
- **Trước đó** hai đường này suy theo checkout gọi, nên dữ liệu cũ nằm ở hai chỗ (mục 3). Lượt mới ghi vào gốc mới.

## 3. Dữ liệu cũ — ĐỂ NGUYÊN chỗ: không chép, không dời, không đổi tên, không xoá (phán GS 05/12/2026)

| Chỗ | Nội dung (đếm 05/12/2026 13:20) | Bậc |
|---|---|---|
| worktree ZV `~/dev/onehub-invest-zcode/state/thu-so-s06/state.json` | 15.194 mục, 13.797 có số; sửa lần cuối 01/12 10:18 | chỉ đọc |
| worktree ZV `~/dev/onehub-invest-zcode/state/seller-v5/` | `vn/`: 96 bản (94 bản ghi tên 02–06/11, 2 bản 01/12); `vn-hcmc/`: 1 bản (02/11) | raw bất biến |
| checkout chính `~/dev/onehub-invest/state/thu-so-s06/state.json` | TĂNG MỖI LƯỢT LỊCH tới khi chuyển gốc (94 mục lúc đếm) | chỉ đọc |
| checkout chính `~/dev/onehub-invest/state/seller-v5/vn/` | mỗi lượt lịch một bản (4 bản lúc đếm: 03/12 08:34, 03/12 11:30, 05/12 08:00, 05/12 11:30) | raw bất biến |

- Bản thu thô cũ không được chép đi đâu, kể cả sang gốc mới: chúng đã được nạp vào bảng stg của S06 ngay trong lượt.
- Không «dọn» hai chỗ này khi gom state.

## 4. Gom state — công cụ `pipeline/gom-state-thu-so-s06.mjs` (claudedp-0512-11)

Công cụ chỉ ghép HAI TỆP STATE thành một tệp ở gốc mới. Luật của công cụ:

- **Mặc định là chạy thử** — chỉ in số, không ghi gì (kể cả thư mục đích):
  `node pipeline/gom-state-thu-so-s06.mjs --cu <tệp state cũ> --moi <tệp state mới>`
- **Nguồn chỉ đọc**: in sha256 hai tệp nguồn trước và sau; lệch thì dừng (mã 4), không ghi.
- **Ghép**: khoá chỉ ở một bên → lấy bên đó; ở cả hai → mục có giờ `at` mới hơn; hoà → mục có số, rồi bên mới.
  In trước khi ghi: số mục mỗi bên, số khoá trùng, số mục sau ghép theo trạng thái.
- **Ghi thật** cần `--ghi`: ghi tệp tạm trong thư mục đích rồi công bố; đích `~/.oneinvest/thu-so-s06/state.json`
  **đã có thì DỪNG** (mã 3), không ghi đè.

**Lượt ghi thật chỉ làm khi có GIAO riêng của điều phối** — sau khi PR gốc cố định vào `main`, sau lượt 08:00 VN,
trong cùng quãng yên với lượt kéo `main`. Trình tự:

1. Kéo `main` về checkout chính (từ đây bộ thu đọc và ghi ở gốc mới).
2. Chạy thử, đọc bảng số: mỗi bên, khoá trùng, sau ghép theo trạng thái, sha256 trước và sau khớp.
3. Chạy thật: cùng lệnh đó với `--ghi`. Nếu đích đã có → dừng, báo điều phối; KHÔNG tự xoá đích.
4. Kiểm sau: lượt kế (11:30) in `[thu-so-s06] state:` đúng gốc mới và dòng `[đối chiếu] … lệch 0`.
5. Lùi: đích mới là một tệp RIÊNG, hai nguồn cũ còn nguyên — báo điều phối trước khi làm gì với đích.

## 5. Chưa theo gốc mới (đã biết, chờ quyết)

- Khoá lượt của wrapper (`khoa-luot`) vẫn nằm ở `state/thu-so-s06/` của checkout chạy wrapper.
- Bước bù số `pipeline/bu-seller-v5.mjs` vẫn đọc state theo checkout chạy nó.
- Gốc mới nằm ngoài gốc nguồn của bản sao lưu ngoài máy (mặc định là gốc kho).
