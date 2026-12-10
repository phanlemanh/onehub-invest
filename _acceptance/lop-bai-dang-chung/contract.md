---
schema_version: 1
feature: "Một lớp lần đăng S03 duy nhất (pipeline/lib/lan-dang.mjs) quyết định bài ảnh nào thuộc lần đăng nào: dùng mã album khi nguồn có, không có thì ghép theo luật hiện có và ghi rõ là suy ra; transform-media, đọc ảnh bằng model và màn gắn nhãn cùng đọc từ đó; một lệnh đo báo ba nơi có khớp nhau và số trước, sau"
slug: lop-bai-dang-chung
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-05
design_doc: docs/superpowers/specs/2026-12-05-lop-bai-dang-chung-design.md
---

# Acceptance Contract: lop-bai-dang-chung

## Context

Hàng GT2 (T3) của mốc MS4 «Một căn là một dòng», hạn 10/12. Cổng Đáng: Mạnh «Làm GT2» (05/12 10:59:50Z, phiên U1), giám sát mở ô
(U1-162). Đọc mã 05/12: transform-media (`baiAnhCuaTin`), đọc ảnh bằng model (`chonTapDoc`) và màn gắn nhãn (`ghepChoMau`) đã gọi chung
`ganBaiAnh`, nên kết quả ghép hôm nay KHÔNG lệch: 0/369 thẻ có bài chữ lệch giữa ghép đóng băng và ghép tính lại (DB máy thu, chỉ SELECT).
Cái thiếu là một đơn vị lần đăng có tên, dùng mã album của nguồn, và dấu «suy ra» ở cả ba nơi. Mã album đến từ GT0 (`ma-album-s03`, cột
`stg_zalo_posts.album_meta`, chưa gộp, chưa áp): mã S3 chạm album viết sau khi GT0 gộp; fixture album rút từ bộ nạp của GT0.

Số đếm nền (05/12): 131.071 bài ảnh, 96.022 ghép được, 35.049 không có bài chữ trong 2 phút, 23.481 ghép được mà có từ 2 bài chữ trong cửa
sổ; 17 thẻ gắn nhãn có ảnh ghép, 0 nhãn «Ghép sai».

## Acceptance Criteria

- **AC-1** (lớp không album) Given bài S03 không có `album_meta`, When gọi `lanDang`, Then mỗi cặp ảnh → chữ trùng với `ganBaiAnh` trên ma
  trận: cùng/khác nhóm · cùng/khác người · trong/ngoài 120 giây · hai phía · hoà khoảng cách · thiếu nhóm hay người · không bài chữ; một
  assert mỗi ô; và trên bản chép DB máy thu số cặp lệch là 0 (in số cặp so, 96.022 ngày 05/12 là đối chứng dương). Chiều đỏ: bản đột biến
  đổi hoà thành «bài chữ đứng trước thắng» thì ô hoà đỏ, thông điệp ghim tên ô.
- **AC-2** (album) Given bài ảnh có khoá album rút từ bộ nạp của GT0, When gọi `lanDang`, Then mọi ảnh cùng khoá (hội thoại, người gửi,
  `group_layout_id`) vào cùng một lần đăng; bài chữ của album là bài chữ gần nhất với bất kỳ ảnh nào của album; album không có bài chữ thành
  lần đăng không chữ; khoá trùng `group_layout_id` mà khác hội thoại hay người là hai album. Ma trận một assert mỗi ô. Chiều đỏ: bản đột
  biến gán từng ảnh album theo luật thời gian thì ô «album vắt hai bài chữ» đỏ, thông điệp ghim khoá album.
- **AC-3** (ghi rõ suy ra) Given đầu ra của `lanDang`, When đọc `cach` của từng nối, Then nối chữ ↔ ảnh luôn là `suy-ra`, nối ảnh ↔ ảnh
  cùng album là `album`, ảnh của chính bài chữ là `rieng`; không bài nào mang `album` khi không có `album_meta`. Chiều đỏ: bản đột biến ghi
  `album` cho nối chữ ↔ ảnh thì ca đỏ, thông điệp ghim `post_id`.
- **AC-4** (cross-layer) (transform-media đọc lớp) Given bản chép DB máy thu chưa có album, When chạy `baiAnhCuaTin` trước và sau (worktree tạm ở sha
  `main`, ghi sha), Then tập ảnh mỗi tin S03 giống hệt (in số tin so, số tin lệch 0); `transform-media.mjs` không còn gọi `ganBaiAnh`
  trực tiếp. Chiều đỏ: bản đột biến bỏ lọc `sale_offers` thì số tin lệch khác 0, thông điệp ghim `offer_id`.
- **AC-5** (cross-layer) (đọc ảnh bằng model đọc lớp) Given cùng dữ liệu, When gọi `chonTapDoc` trước và sau, Then tập bài chữ và tập `sha256` mỗi bài
  giống hệt; mỗi ảnh trong `anh[]` có `cach` đúng nguồn (`rieng`/`suy-ra`/`album`), kể cả sau khi
  tác tử `vlm-anh-s03` ghi xuống `silver_labels.probabilities.anh[]`. Chiều đỏ: bản đột biến bỏ ảnh ghép thì ca đỏ, thông
  điệp ghim `post_id`.
- **AC-6** (cross-layer) (màn gắn nhãn đọc lớp) Given lát mẫu mới, When `label-ghep` ghép lát, Then cụm mỗi thẻ bằng cụm của lớp, cột `ghep` mang `cach`
  và `luat: "lan-dang@1"`; lát đã có ghép không bị ghi lại khi không có `--lam-lai` (đếm 0 dòng `UPDATE`). Chiều đỏ: bản đột biến ghi lại
  lát cũ thì ca đỏ, thông điệp ghim `item_id`.
- **AC-7** (cross-layer) (thẻ hiện nguồn ghép) Given thẻ gắn nhãn có lần đăng cùng album, thẻ suy ra, thẻ không chữ và thẻ của lát cũ không có `cach`, sinh qua đường thật
  (bài nạp bằng bộ nạp GT0, lát ghép bằng `label-ghep`), When mở `/ops/labels`, Then thẻ album hiện thêm «M ảnh cùng album» cạnh «Ghép suy ra · N ảnh»; thẻ suy ra và thẻ lát cũ hiện như hôm
  nay; không hiện mã bài. Chiều đỏ: thẻ lát cũ mà hiện nhãn album thì test đỏ, thông điệp ghim trạng thái.
- **AC-8** (cross-layer) (ba nơi đồng nhất — đường đo) Given bản chép DB máy thu, When chạy `node pipeline/do-lan-dang.mjs`, Then in số lệch của từng nơi so với
  lớp trên cùng dữ liệu, đo trên đầu ra ĐÃ GHI: tập ảnh mỗi tin trong bảng `media` (transform), tập bài và ảnh của `chonTapDoc` (đọc ảnh), cột
  `ghep` của các lát mang `luat: "lan-dang@1"` (gắn nhãn); đều 0, thoát 0. Lát đóng băng không có `luat` in riêng (số thẻ, số khác lớp) và
  không tính vào số lệch, kể cả khi lát cũ có ảnh album. Chiều đỏ: chạy với một nơi đột biến cửa sổ 60 giây thì
  số lệch của nơi đó khác 0, thoát 1, thông điệp ghim tên nơi và `post_id` đầu tiên.
- **AC-9** (cross-layer) (số trước, sau — đường đo) Given bản chép, When chạy lệnh đo, Then in: bài ảnh ghép theo album, ghép suy ra, không có lần đăng,
  có từ 2 bài chữ trong cửa sổ, số ca album thắng luật thời gian; tách hai nhóm thẻ — trước (lát không có `luat`) và sau (lát `luat: "lan-dang@1"`) —
  mỗi nhóm in số thẻ có ảnh ghép đã gắn nhãn, số nhãn «Ghép sai», tỉ lệ kèm cận Wilson 95%, hoặc «chưa đủ mẫu» khi dưới 30 thẻ (Hỏi-2). Không in chữ bài, tên nhóm, tên người, chuỗi kết nối. Chiều đỏ: bớt một nhãn «Ghép sai» trên
  bản sao thì số in đổi đúng 1; cấy chữ bài vào đầu ra thì bộ soát của phép đo đỏ.
- **AC-10** (không hồi quy) Given nhánh, When chạy các suite của kho, Then xanh; không migration mới; `docAlbum` chạy được khi DB chưa có cột
  `album_meta` (trả rỗng, không lỗi).

## Coverage

Trục và ô từ số đếm DB máy thu ngày 05/12 (bảng ở design doc mục «Số đếm»). Quét hình thái bằng tay, xem dòng sổ bỏ coverage-scan.

- **Trục nguồn ghép**: album (0 hôm nay; GT0) · suy ra (96.022) · không có lần đăng (35.049) · mơ hồ từ 2 bài chữ (23.481) — AC-1, AC-2, AC-3, AC-9.
- **Trục nơi đọc**: transform-media · đọc ảnh bằng model · màn gắn nhãn · lệnh đo — AC-4, AC-5, AC-6, AC-8.
- **Trục DB**: chưa có cột `album_meta` · có cột mà NULL · có giá trị — AC-2, AC-10.
- **Trục lát gắn nhãn**: lát mới · lát đã đóng băng (369 thẻ có chữ) · lát cũ không `cach` — AC-6, AC-7.
- **Trục bài chữ của ảnh**: trong tin S03 (76.834) · ngoài tin (19.188) — AC-4, AC-5.
- **Ô bỏ**: chú thích của album do nguồn đánh dấu (nguồn không cho, nối chữ luôn suy ra); bài S05 (lớp chỉ cho S03).

## Đường đo

- Ba nơi đọc ra cùng một kết quả ghép: `do-lan-dang.mjs`, số lệch từng nơi trên đầu ra đã ghi · AC-8.
- Tỉ lệ nhãn «Ghép sai» trước và sau: `do-lan-dang.mjs`, hai nhóm thẻ (lát không `luat` / lát `lan-dang@1`), n, cận Wilson · AC-9 (Hỏi-2).
- Số bài ảnh không có lần đăng trước và sau: `do-lan-dang.mjs`, nền 35.049 ngày 05/12 · AC-9.

## Out of scope

- Thu mã album ở nguồn (làn ZCode, GT0) và áp migration của GT0 lên DB máy thu.
- Bảng `s03_lan_dang` lưu sẵn (chờ Hỏi-1; khuyên không làm ở vòng này).
- Thêm cột dấu nguồn ghép vào bảng `media`.
- Đổi luật ghép thời gian (cửa sổ 120 giây, hoà) và thước độc lập `pipeline/scripts/do-gop-anh.mjs`.
- Ghép lại các lát gắn nhãn đã đóng băng.

## Notes

- Lệnh đo của hồ sơ nằm ở `_acceptance/lop-bai-dang-chung/probes/*.sh`: `_acceptance/config.yaml` là tệp bảo vệ, không sửa.
- Mã chạm `album_meta` (AC-2, phần album của AC-3, AC-5, AC-7) viết sau khi GT0 gộp; AC-1, AC-4, AC-6 phần không album, AC-8, AC-9 viết
  được trước.
- Thuật ngữ «lần đăng» (code `lan_dang`) thêm vào `CONTEXT.md` cùng commit với nhãn mới.
- Lệnh chạm DB chạy trên bản chép ở M5 (soát), không trên DB máy thu ở Mac mini.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-10:
  - Ngoài-1: Ca kiểm tin dựng từ bài chỉ có ảnh dùng lần đăng viết tay, không lấy từ bước ghép thật, nên bước ghép đổi cách đặt khoá thì ca vẫn xanh.
  - Ngoài-2: Tài liệu `pipeline/CLAUDE.md` còn mô tả cách ghép ảnh cũ và chưa nhắc lệnh đo `do-lan-dang`.
  - Ngoài-3: Phép thử đếm ảnh cùng album dùng `album_meta` viết tay, không đi qua bộ nạp GT0, nên nguồn đổi cách ghi mã album thì phép thử vẫn xanh.
  - Ngoài-4: Lệnh kiểm báo cáo số trước và sau (E11) chỉ xem có in một trong hai dạng, chưa kiểm dạng in khớp với số thẻ.
  - Ngoài-5: Phép kiểm «0 lần gọi ganBaiAnh» chỉ đếm chữ trong mã, không có đối chứng dương.
  - Ngoài-6: Bộ dựng dữ liệu thử của màn gắn nhãn (E9) có thể lặng lẽ dùng bộ ghi của checkout chính thay vì bản đang kiểm.
