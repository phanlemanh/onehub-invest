# Thẻ lời riêng: PB41 đường tìm dự án cho Inventory, phần cloud

**Trạng thái: soạn lại 23/12 sau khi Mạnh ký Cổng Bằng chứng. Giám sát đã đọc. B1 đã xong 23/12 16:43. Việc 1 và 2 đã có lời Mạnh và đã xong 23/12 17:14, hai phía khớp (`ap.md` «Đã làm»). Việc 3 đã có lời Mạnh («Cho đẩy») và đã xong: đẩy 23/12 21:22, kiểm bằng khoá thật đạt 24/12 11:08 (`ap.md` «Đã làm»).** Chữ ký Cổng Bằng chứng chỉ phủ bước B1 trên máy
thu; ba việc dưới đây cần hai lời riêng: một lời cho việc 1 và 2, một lời cho việc 3. Lệnh chép từ `ap.md`; hai chỗ lệch nhau về lệnh thì dừng lại báo. Riêng dòng gõ thì theo thẻ này: `ap.md` còn
ghi dòng cũ và được giữ nguyên vì là tờ Mạnh đã chấm ở E14.

## Xin gì

| Việc | Tác động khi xong | Dòng gõ |
|---|---|---|
| 1. Tạo bảng sổ dự án trên cloud và cấp quyền cho role đồng bộ | Có một bảng rỗng. Khách và người dùng đăng nhập không đọc được | Chung một lời với việc 2 |
| 2. Lượt đồng bộ đầu chép sổ dự án lên | Khoảng 706 dòng: tên, tên khác, tỉnh, chủ đầu tư, số toà, số căn. Đối tác chưa thấy gì, vì bản API đang chạy không đọc bảng này | `Cho tạo bảng sổ dự án trên cloud, chép sổ lên, và xoá bảng ấy nếu phải lùi` |
| 3. Bật đường tìm dự án: đẩy data-api 0.3.0 lên `vnre.io`, nâng DB bản mẫu | Đối tác thấy tên khác, trạng thái, giờ đổi và lấy được phần đổi | `Cho đẩy data-api 0.3.0 lên vnre.io và nâng DB bản mẫu` |

- **Việc 1 và 2 chung một lời**, vì bảng vừa có là lượt đồng bộ kế tự chép, thường trong khoảng 40 phút, không có công tắc giữ lại.
- **Lời ấy phủ cả đường lùi:** xoá đúng bảng `registry_projects` trên cloud, chỉ khi phải lùi. Không phủ xoá hay đổi bảng nào khác.
- **Giới hạn đã biết: số phân khu đang đếm dư.** `subzoneCount` đếm mọi nút loại phân khu ở mọi cấp dưới dự án, gồm cả cụm, nút đã nghỉ và nút loại hàng, nên cao hơn số phân khu thật (thấy ở Ocean
  Park 1, Grand Park). Bản 0.2.0 đang chạy cũng trả số này, nên không phải lỗi mới. DA83 sửa xong thì dòng tự nhận giờ đổi mới, bên lấy bằng `updatedSince` nhận được số đúng.
  Số thật lúc làm B1: đúng hai dự án lệch. Grand Park trả 24, trong đó 11 là nút nằm sâu hơn một cấp hoặc đã nghỉ; Ocean Park 1 trả 25, trong đó 8. Chưa tách nút loại hàng.
- **Việc 3 xin sau**, khi việc 2 đã kiểm khớp số. Đẩy mã trước khi bảng đủ dòng thì `/v1/projects` báo lỗi 503 cho đối tác.
- Phiên Claude chạy các lệnh. Mạnh chỉ làm một việc ở bước kiểm của việc 3: dán khoá thật khi được hỏi, vì khoá ấy chỉ Mạnh giữ.

## Chỉ trình khi đủ các điều này

- [x] PB41 đã vào `main` (23/12 15:21, `e61f93a5d`) và checkout chính trên máy thu đã kéo về.
- [x] Mạnh đã chạy lần chụp mã thứ hai (706 mã, 0 mất, 0 thêm) (`ap.md` B1, một lệnh, dán khoá thật). Việc này phải xong **trước** B1.
- [x] B1 đã áp trên máy thu 23/12 16:43 và kiểm khớp: 706 dự án, 865 toà, 287.207 căn.
- [x] Lượt chạy khô `node pipeline/sync-cloud.mjs --kho` trên máy thu (cần khoá máy): dòng `registry_projects:` 706 bằng số ở B1, tên nguồn trong phần sắp gửi 0.
- [x] Nếu lượt lấy main có đổi `pipeline/sync-cloud.mjs`, `data-api/` hay hai tệp SQL thì chạy lại phép thử tương ứng. Tới `3bcf07bf3` thì chưa đổi.

## Việc 1: tạo bảng và quyền

- **Lệnh.** `cloud` và `hoi` là hai hàm ở đầu `ap.md`. Trước khi gõ, `pgrep -fl 'pipeline/sync-cloud.mjs'` phải không in gì. Hai lệnh gõ liền nhau:

  ```bash
  cloud docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql
  ```

  ```bash
  cloud docs/ops/cloud-grant-2026-12-21-so-du-an-sync-swap.sql
  ```

- **Số chạy thử.** E7 đạt 4/4 ca ở vòng chấm 3 (M5, `e65d4da`, 23/12): áp hai lần liền không lỗi, cột khớp view của máy thu, khách và người dùng đăng nhập không đọc được,
  role đồng bộ có đúng ba quyền. Thử trên DB dựng lại lược đồ, chưa thử trên cloud thật.
- **Sao lưu.** Bảng chưa có nên không có gì để sao lưu. Câu dưới phải ra `null`; khác thì dừng:

  ```bash
  hoi "SELECT to_regclass('public.registry_projects')::text AS co"
  ```

- **Cách lùi.** Chỉ khi việc 3 chưa chạy, hay đã lùi xong việc 3. Không bảng nào tham chiếu bảng này:

  ```bash
  hoi "DROP TABLE IF EXISTS registry_projects"
  ```

- **Lệnh kiểm.** Câu đầu ra đúng `DELETE`, `INSERT`, `SELECT`; lệnh sau in `sạch`:

  ```bash
  hoi "SELECT privilege_type FROM information_schema.role_table_grants WHERE grantee = 'sync_swap' AND table_name = 'registry_projects' ORDER BY 1"
  ```

  ```bash
  node pipeline/sync-cloud.mjs --kiem-anon
  ```

## Việc 2: lượt đồng bộ đầu

- **Lệnh.** Không gõ gì, lượt đồng bộ kế tự chép. Cần ngay thì chạy khi không lượt nào đang chạy:

  ```bash
  node pipeline/sync-cloud.mjs
  ```

- **Số chạy thử.** E6 đạt 29/29 ca ở vòng chấm 1 (M5, `0559e43`, 22/12, đã có thay đổi của NG5 và HT69); mã đồng bộ không đổi từ đó. E5 ở vòng 2 (`6e7858f`, bản chép DB máy thu):
  706 dự án, 865 toà, 287.207 căn, 0 dự án thiếu tỉnh, 0 tên mang tên nguồn. Số dòng thật phải bằng số ở B1.
- **Sao lưu.** Bảng cloud đang rỗng. Các bảng khác đi như mọi lượt đồng bộ hằng ngày.
- **Cách lùi.** Xoá bảng như việc 1; máy thu còn nguyên sổ. Tạo lại bảng sau khi xoá thì chạy `node pipeline/sync-cloud.mjs --tron` để chép đầy lại.
- **Lệnh kiểm.** Hai câu ra cùng tổng, cùng số đang hoạt động, cùng giờ. `q` cũng ở đầu `ap.md`:

  ```bash
  hoi "SELECT count(*)::int AS tong, count(*) FILTER (WHERE status = 'active')::int AS active, max(modified_at) AS gio FROM registry_projects"
  ```

  ```bash
  q "SELECT count(*), count(*) FILTER (WHERE status = 'active'), max(modified_at) FROM registry_projects"
  ```

- **Giới hạn đã nhận khi ký (Ngoài-8).** Tên một dự án đã gộp hay đã ngừng trùng đúng một mã của nguồn thì riêng sổ dự án ngừng cập nhật trên cloud, chỉ có một dòng nhật ký báo.

## Việc 3: bật đường tìm dự án

- **Lệnh**, đúng thứ tự:
  1. Nâng DB bản mẫu. Lệnh đầu chỉ đọc, lệnh sau mới ghi:

     ```bash
     (set -a; . ~/.config/onehub/neon-ban-mau.env; set +a; node _acceptance/data-api-du-an-cho-inventory/chang-a/nang-db-ban-mau.mjs)
     ```

     ```bash
     (set -a; . ~/.config/onehub/neon-ban-mau.env; set +a; node _acceptance/data-api-du-an-cho-inventory/chang-a/nang-db-ban-mau.mjs --ghi)
     ```

  2. Dựng ảnh chụp bằng khối lệnh ở `ap.md` B4 mục 2, rồi soát danh sách tệp. Chưa đẩy gì. Có tệp của việc khác thì dừng.
  3. Đẩy riêng phần data-api. Kho này công khai, và lần đẩy làm cả bản thật lẫn bản mẫu dựng lại:

     ```bash
     git push https://github.com/phanlemanh/vnre-data-api.git refs/sync-public/day-pb41b:refs/heads/main
     ```

- **Số chạy thử.** Vòng chấm 3 (M5, `e65d4da`, 23/12): API 18/18, diễn lại bản sao của đối tác 8/8, bản mẫu 5/5 và 18/18 kèm nâng, chạy lại, lùi, lệnh kiểm sau 8/8.
- **Sao lưu.** Ghi mã bản đang chạy của hai project trên Vercel trước khi đẩy. DB bản mẫu chỉ có dữ liệu bịa và khoá thử; lệnh nâng chạy trong một giao dịch, số khoá lệch thì tự lùi.
- **Cách lùi.** Vercel, mở bản đã ghi, «Promote to Production», mỗi project một lần. Bản 0.2.0 không đọc bảng mới nên bảng cứ để nguyên.
- **Lệnh kiểm.** Phiên bản phải ra `0.3.0` hai lần:

  ```bash
  for h in vnre.io sandbox.vnre.io; do curl -s "https://$h/health" | node -pe 'JSON.parse(require("fs").readFileSync(0)).version'; done
  ```

  Mạnh chạy lệnh dưới và dán khoá thật. Đạt khi API và sổ ra cùng số, `ma-mat 0`, dòng cuối `XONG`:

  ```bash
  bash ~/dev/onehub-invest/_acceptance/data-api-du-an-cho-inventory/chang-a/kiem-sau.sh --chang-b
  ```

- **Giới hạn đã nhận khi ký (Ngoài-3).** Lệnh kiểm này mới được thử với máy chủ giả, nên phải đọc từng dòng kết quả thật, không chỉ dòng cuối.

## Không nằm trong thẻ này

- **Khoá thật cho Inventory:** Mạnh tự bấm trên Ops (`ap.md` A4), làm lúc nào cũng được. Chỉ giữ lớp L0, tin có liên hệ 0.
- **Trả lời issue 822** sau khi bản 0.3.0 chạy: xin lời riêng. Bản nháp phải có câu: chưa dùng `subzoneCount`, vì số ấy còn đếm dư tới khi DA83 vào.

## Câu trình (điền số rồi mới gửi)

> PB41 đường tìm dự án cho Inventory đã chạy trên máy thu, sổ có 706 dự án. Xin anh một lời cho phần đầu trên cloud: tạo bảng sổ dự án kèm quyền cho role đồng bộ, để lượt đồng bộ
> đầu chép 706 dự án lên, và nếu phải lùi thì xoá đúng bảng vừa tạo. Máy thu còn nguyên sổ nên xoá không mất dữ liệu. Đối tác chưa thấy gì đổi. Một giới hạn: số phân khu còn
> đếm dư ở Ocean Park 1 và Grand Park tới khi việc DA83 vào; sửa xong thì đối tác tự nhận số đúng. Việc đẩy bản 0.3.0 em xin riêng khi hai
> phía khớp số.
>
> Dòng gõ: `Cho tạo bảng sổ dự án trên cloud, chép sổ lên, và xoá bảng ấy nếu phải lùi`
