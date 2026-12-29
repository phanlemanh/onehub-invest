# Review findings: quyen-dung-cua-nguon-mot-cho (vòng 3)

## Trong hợp đồng

Không có phát hiện nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E8, E4 và E6 không khai trong `paths` các tệp quyết định kết quả của chính chúng**
  Người dùng thấy gì: Người dùng chưa gặp gì. Sau này nếu nhãn quyền, trang Thu thập hoặc cách API kiểm quyền bị sửa, vài bằng chứng cũ có thể vẫn được giữ mà không đo lại.
  Căn cứ: Không lộ hay mất dữ liệu người dùng, một số phép đo khác đỡ được một phần, và bổ sung sau rẻ.
  file: `_acceptance/quyen-dung-cua-nguon-mot-cho/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Phép đo chiều đỏ E9 của hồ sơ đã ký data-api-lien-he-nguoi-ban-trong-tin không cấy lỗi được nữa vì listings.ts đổi chữ**
  Người dùng thấy gì: Hành vi API chưa đổi theo phát hiện này, nhưng phép thử chứng minh hệ thống bắt được việc lộ liên hệ người bán của nguồn bị chặn, hoặc vượt hạn mức xem liên hệ, hiện không chạy được.
  Căn cứ: Bài kiểm chính vẫn chạy nên chưa lộ dữ liệu, sửa rẻ; sổ quyết định của vòng này đã hẹn sửa trước khi gộp nên người ký cần xác nhận lời hẹn đó được giữ.
  file: `data-api/src/routes/listings.ts`
  severity: medium
  Đề xuất: known-limits

- **man.sh xoa xoá mất tệp tài khoản thử của phiên khi dung dừng sớm vì cổng 3467 bận**
  Người dùng thấy gì: Người dùng sản phẩm không bị ảnh hưởng. Người chạy bước chụp màn khi cổng đang bận có thể mất mật khẩu tài khoản vận hành thử trên máy và phải tạo lại.
  Căn cứ: Chỉ là tài khoản thử ở máy nội bộ, tạo lại được bằng một lệnh, không lộ dữ liệu.
  file: `_acceptance/quyen-dung-cua-nguon-mot-cho/rang/man.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP, số đếm không bằng số phần tử): sàn đếm ca của E10 và E7 thấp hơn số ca thật**
  Người dùng thấy gì: Người dùng chưa gặp gì. Sau này nếu một vài bài kiểm bị xoá hoặc bỏ qua, lượt đo vẫn báo đạt mà không ai hay.
  Căn cứ: Hiện đủ số ca và đều đạt, không lộ hay mất dữ liệu, nâng mức sàn sau rất rẻ.
  file: `_acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo bản khai thay vì đầu ra): vế «đúng nguồn từng view» của E10 so hai bảng chép tay với nhau, không đọc điều kiện nguồn trong view**
  Người dùng thấy gì: Hôm nay chưa thấy sai. Nếu sau này một thay đổi dữ liệu cho thêm nguồn góp vào số đếm tin công khai, việc tắt nguồn đó có thể không được cảnh báo là còn một đường phải sửa.
  Căn cứ: Chỉ xảy ra khi có thay đổi cơ sở dữ liệu mới, ảnh hưởng ở mức số đếm gộp, và muốn đo từ chính dữ liệu thì tốn công hơn hẳn.
  file: `pipeline/scripts/quyen-nguon.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP, chỉ có điểm-case): ca «view gộp số … mà mặt công khai đọc đều khai» chỉ quét ba tệp chọn tay ở phía cổng Invest**
  Người dùng thấy gì: Hôm nay không sót trang công khai nào. Sau này một trang công khai mới đọc số gộp từ tin rao có thể không được kiểm, nên tắt một nguồn mà số của nó vẫn hiện.
  Căn cứ: Rủi ro chỉ có khi thêm mã mới, hiện chưa lộ dữ liệu, và mở rộng phạm vi quét sau này không đắt.
  file: `pipeline/scripts/quyen-nguon.test.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật của các mục ngoài hợp đồng

### 1. `paths` của E8, E4, E6

Vị trí: `_acceptance/quyen-dung-cua-nguon-mot-cho/evals.yaml:85` · mức low · nguồn soát: conventions

`_acceptance/config.yaml` đặt `repin_scope: diff` và `stale_scope: paths`, nên làn ghim lại chỉ chạy eval có `paths` giao với phần đổi. Ba eval sau thiếu tệp mà kết quả của chúng phụ thuộc vào.

- E8 (dòng 85) soi nhãn «Chỉ hiệu chuẩn», «Cổng và API», «Chưa khai». Các nhãn này nằm ở `app/src/lib/source-rights.ts`, còn dữ liệu của bảng đến từ `app/src/lib/vocab.generated.ts` (sinh từ `pipeline/mappings.yaml`). E8 còn soi trang `/ops/collections` (không có 777, hàng S02 trỏ sang Chất lượng, S06 có 555), tức mã ở `app/src/components/ops/collections/**`. `paths` của E8 chỉ có `ops/sources/**`, `insight-grid.tsx` và `man.sh`.
- E4 (dòng 41) đo việc nguồn chưa khai bị chặn theo sổ, nhưng không khai `pipeline/mappings.yaml`, `app/src/lib/vocab.generated.ts` và `data-api/src/contract/vocab.generated.ts`.
- E6 (dòng 60) so tập tin trước và sau của API, nhưng không khai `data-api/src/lib/nguon-an.ts`, là chỗ tính danh sách nguồn được phép.

Hệ quả: sửa nhãn quyền, trang Thu thập hay bộ kiểm quyền của API thì làn ghim lại bỏ qua các eval này và giữ bằng chứng cũ. E7, E13 và E3 đỡ được một phần vì có khai các tệp ấy. Đây là cùng loại lỗi với `quyen-dung-cua-nguon-mot-cho#may-1` trong `so-gioi-han.tsv` (khi đó nêu E1 và E10), nhưng ở ba eval khác. Xác định bằng cách đọc `evals.yaml` và mã, chưa chạy làn ghim lại để tái hiện.

### 2. Phép đo chiều đỏ của hồ sơ đã ký data-api-lien-he-nguoi-ban-trong-tin

Vị trí: `data-api/src/routes/listings.ts:51` · mức medium · nguồn soát: bugs

`_acceptance/data-api-lien-he-nguoi-ban-trong-tin/probes/pha.mjs` cấy lỗi bằng cách thay nguyên văn mã route. Nhánh này đổi `dieuKienNguon` (từ `o.source <> ALL(...)` sang `= ANY(...)`, thêm tham số `cot`), và đổi `dungTrang(rows)` + `ganLienHe(..., NGUON_HIEN)` thành `dungTrang(rows, quyen.media)` + `ganLienHe(..., NGUON_HIEN.ban)`. Đếm chuỗi trên HEAD: cả hai mẫu cấy của ô `s02-lot` (dòng 42) và `bo-tran-chi-tiet` (dòng 47) đều khớp 0 chỗ, trong khi `thayMot` đòi đúng 1. Vì vậy pha.mjs in «không cấy được ô s02-lot» và dừng với lỗi. Hậu quả: phép chứng minh rằng test bắt được liên hệ người bán của nguồn bị chặn lọt ra, và bắt được đường chi tiết không so hạn mức, không chạy được nữa. Test PB18 gốc không bị ảnh hưởng. Sổ quyết định của BT11 (d-…-48, -50, -56) đã biết việc này và hẹn sửa trước khi gộp, nhưng tại HEAD hồ sơ kia chưa có tệp nào đổi.

### 3. `man.sh xoa` xoá tệp tài khoản thử

Vị trí: `_acceptance/quyen-dung-cua-nguon-mot-cho/rang/man.sh:58` · mức low · nguồn soát: bugs

Ở nhánh `dung`, bước kiểm cổng (dòng 28) đứng trước bước cất `.claude/ops-test-account.json` sang `$RA/tk.giu` (dòng 29). Đầu tệp lại dặn gọi `xoa` cả khi `dung` hỏng, chỉ trừ một mã thoát riêng. Kịch bản hỏng: cổng 3467 đang có tiến trình khác nghe, `dung` dừng mà chưa cất gì, người chạy gọi `xoa` theo hướng dẫn, dòng 58 `rm -f` xoá tệp thật của phiên, dòng 59 không thấy `tk.giu` nên không trả lại. Gọi `xoa` khi chưa từng `dung` cũng mất tệp như vậy. Tệp này gitignored và chứa mật khẩu tài khoản ops thử nên không lấy lại được từ git, phải chạy lại dev-ops-account.mjs để xoay mật khẩu. Điều này trái lời hứa ở dòng 9 «tệp có sẵn của phiên được cất rồi trả lại ở xoa». Cách sửa: cất tệp trước bước kiểm cổng, hoặc chỉ xoá khi có dấu cho biết `dung` đã đi qua bước cất.

### 4. Sàn đếm ca của E10 và E7

Vị trí: `_acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh:13` · mức low · nguồn soát: measurement

Hàm `ca` (dòng 7–10) có mặt vì bộ lọc `--test-name-pattern` không khớp ca nào thì node vẫn báo đạt. Vì vậy sàn phải bằng số ca viết trước. E1 đặt sàn 19 và E9 đặt sàn 9, đúng bằng số ca thật. Hai ô còn lại thì không:

- `chua-loc) ca 5 …` (dòng 13, E10): pipeline/scripts/quyen-nguon.test.mjs có 7 ca «BT11-AC-9 » (dòng 151, 164, 192, 217, 235, 254, 276). Đã chạy thật, cả 7 ca đều đạt.
- `trang) ca 6 …` (dòng 24, E7): app/tests/quyen-nguon.test.tsx có 7 ca «BT11-AC-7 ».

Nếu hai ca AC-9 bị xoá, đổi tiền tố tên hay bị skip thì số ca đếm được (5) vẫn chạm sàn và E10 vẫn đạt, ví dụ hai ca «view gộp số từ tin rao» và «tên toà» mà evals.yaml hứa từng vế. E7 cũng mất được một ca mà vẫn xanh, ví dụ ca «chỉ quản trị viên mở được trang».

### 5. Vế «đúng nguồn từng view» của E10

Vị trí: `pipeline/scripts/quyen-nguon.test.mjs:225` · mức low · nguồn soát: measurement

evals.yaml E10 hứa các view gộp số từ tin «phải trùng danh sách khai, đúng nguồn từng view». Phần tên view × mặt được rút từ migration và mã đọc (`viewCongKhai`). Phần nguồn thì không:

- `con` lấy từ `DUONG_SUY.filter(...).map((s) => s.code)`, tức bảng khai tay ở pipeline/lib/quyen-nguon.mjs.
- `assert.deepEqual(con, {...})` so nó với một hằng chép tay khác trong test.

Không vế nào đến từ SQL của view. Nếu một migration mới đổi điều kiện nguồn mà giữ nguyên tên view và GROUP BY, assert này vẫn xanh. Ví dụ: view số tin theo toà nhận thêm S05, S06, hoặc `project_public_profiles` đổi danh sách `s.source <> ALL (...)`. Khi đó DUONG_SUY khai sai nguồn và `--check` không nêu đường này lúc tắt nguồn ấy. Chú thích ngay trên assert tự nhận test không đọc được điều kiện lọc trong view, còn `expected` của E10 vẫn tuyên là có đo.

### 6. Phạm vi quét phía cổng Invest

Vị trí: `pipeline/scripts/quyen-nguon.test.mjs:219` · mức low · nguồn soát: measurement

Tên ca tuyên «view gộp số từ tin rao mà mặt công khai đọc ĐỀU khai trong DUONG_SUY». Phía API được liệt kê từ đĩa (`routes`, `lib`). Phía cổng là ba tên viết tay: `app/src/lib/offers-public.ts`, `app/src/lib/projects-public.ts`, `app/src/lib/queries.ts`.

Không assert nào chứng ba tệp ấy là toàn bộ mã cổng công khai có đọc DB. Một tệp khác trong app/src của trang công khai mà đọc `v_ruler_p2` hay `project_public_profiles` sẽ không vào `that`, nên ca vẫn xanh dù DUONG_SUY thiếu cặp «· portal».

Đã quét cả app/src bằng cùng biểu thức: `app/src/lib/deals.ts` đọc `v_ruler_p2` mà phép đo không thấy. Hôm nay tệp này chỉ phục vụ /ops và route chế độ ops nên chưa sót đường công khai nào. Tuy vậy test không phân biệt được điều đó, vì tập phần tử là danh sách chép tay chứ không suy từ cây.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

