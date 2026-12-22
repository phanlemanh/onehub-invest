# HT72 bộ test dài chia phần song song — thiết kế

Trạng thái: nháp trước Cổng Phạm vi, đã có số đo một lượt ba phần trên M5.

## Vì sao

Bộ test `pipeline_that` (34 ca cần dữ liệu thật) mất trung vị 96 phút mỗi lượt trên M5 (13 lượt, 81–106 phút). Chín ca chiếm 99,7%
giờ, chạy nối tiếp. Dựng DB lượt chỉ 18–36 giây. Chia ba phần chạy cùng lúc thì lượt còn 38,3 phút (đo một lượt, mục «Số đo trên M5»). Giờ máy tổng không
giảm, chỉ giảm giờ chờ. HT71 (không chạy lại khi không cần) đã đo và chỉ cứu 4 lượt trong 26 ngày.

## Ca có tách được không

Đọc ba tệp test giữ chín ca nặng: mỗi ca mở giao dịch riêng, tự chèn dữ liệu mồi, hoàn lại ở cuối; không ca nào đọc kết quả ca khác.
Chúng nối tiếp vì `--test-concurrency=1` và cùng xin khoá `pg_advisory_xact_lock(33033)`. Khoá ấy sống trong từng DB, nên chạy song
song trên một DB vẫn xếp hàng. Mỗi phần phải có DB lượt riêng.

## Lối đã chọn: hàng đợi ca, nhiều DB lượt

Sửa `pipeline/chay-that.mjs`; `db/db-thu.sh` chỉ thêm một biến đưa ra cho lệnh. Lệnh trong `config.yaml` và `pipeline/package.json` nguyên byte.

1. `db-thu.sh --chay` dựng DB lượt thứ nhất như hôm nay rồi gọi `node chay-that.mjs`.
2. `chay-that` chia danh sách thành **đơn vị**: mỗi ca nặng khai tên là một đơn vị; các ca còn lại của cùng một tệp là một đơn vị. Tên ca
   nặng không còn trong danh sách thì thoát 2, gọi tên. Đơn vị xếp nặng trước.
3. Thợ 1 dùng DB lượt sẵn có và bắt đầu ngay. Thợ 2, 3 được mở **lần lượt**: mỗi thợ là một lời gọi `db-thu.sh
   oneinvest_suite_pipeline_that_p<i> --chay node chay-that.mjs --giu-db`, tiến trình ấy in URL của DB rồi đứng giữ DB. Mở lần lượt để
   phép soát đĩa của `db-thu.sh` thấy các bản trước.
4. Thợ rảnh thì lấy đơn vị kế: `node --test --test-concurrency=1` với đúng mẫu tên và tệp của đơn vị, `DATABASE_URL` của thợ.
5. Hết hàng đợi: tắt các tiến trình giữ DB (SIGTERM, `db-thu.sh` tự xoá DB), in tổng.

**Đủ ca.** Mỗi mục của danh sách thuộc đúng một đơn vị. Sau mỗi đơn vị, mọi tên ca của nó phải có dòng kết quả trong đầu ra; thiếu thì
lượt đỏ và gọi tên. Hôm nay mẫu tên không khớp ca nào thì `node --test` vẫn thoát 0. Ca của danh sách mà tự bỏ qua (dòng `﹣`) cũng là đỏ: ca
`DO1-AC-*` tự bỏ qua khi thiếu `DATABASE_URL`, nên thợ phụ mất biến ấy sẽ cho lượt xanh mà không kiểm gì. Lượt lành hôm nay có 37 dòng đạt (33 ca
và 4 ca con), 0 bỏ qua.

**Đầu ra.** Mỗi đơn vị in trọn khối khi xong, có tiêu đề thợ và giây. Dòng tổng `ℹ tests`, `ℹ pass`, `ℹ fail`… của từng đơn vị được đổi tiền
tố; chỉ một bộ dòng tổng mang khuôn cũ ở cuối. Lý do: bên đọc cũ tìm đúng dòng `ℹ fail 0`, một đơn vị xanh sẽ che đơn vị đỏ. Ca đỏ được liệt
lại sau cùng theo khuôn `✖ <tên> (<ms>)` mà `scripts/pipeline-that-hang-ngay.mjs` đang bóc.

**Số thợ.**

| Điều kiện | Số thợ |
|---|---|
| `DATABASE_URL` không phải DB lượt `oneinvest_suite_pipeline_that_<pid>` ở cụm :5433 | 1 |
| Vai `may-thu` (Mac mini, hoặc không đọc được vai) | 1: một lời gọi `node --test` y như hôm nay, rồi vẫn đối chiếu tên ca |
| Vai `may-phat-trien` (M5) | tối đa 3 |
| Sau khi thêm một bản, đĩa máy ảo còn dưới 25 GB; hoặc cụm đã có 4 DB `pipeline_that` đang sống | bớt thợ, in lý do |
| Dựng DB thợ phụ hỏng | bớt thợ, in lý do; ca vẫn nằm trong hàng đợi |

**Mỗi lúc một lượt chia ba phần.** Trần 4 DB đúng bằng mức đã đo: một lượt ba phần cạnh một lượt một phần. Hai khe cùng khởi thì chia nhau 4 DB
(vd hai phần và hai phần); lượt đến sau khi đã đủ 4 DB vẫn chạy, một phần như hôm nay. Nâng trần lên 6 (hai lượt ba phần cùng lúc) chỉ sau khi
đo đúng cảnh ấy, vì SLT-DC-7/9 đã chậm 21% ở mức hiện tại.

Sàn 25 GB là để khe khác còn chỗ; sàn 10 GB sẵn có của `db-thu.sh` giữ nguyên cho bản thứ nhất.

**Dừng giữa chừng.** SIGTERM/SIGINT được chuyển tới mọi con. Tiến trình giữ DB nhận số tiến trình của `chay-that` mẹ và tự thoát khi mẹ không còn,
nên SIGKILL mẹ cũng không để lại DB: `db-thu.sh` xoá bằng `dropdb --force`, ngắt cả phiên của ca đang chạy. Mẹ chết đúng lúc DB phụ đang dựng thì
`db-thu.sh` dựng xong rồi mới xoá, nên ca ấy có hạn riêng 90 giây (dựng 18–36 giây).

## Lối đã loại

- **Chia cứng ba danh sách theo số phút ghi sẵn:** cân bằng phụ thuộc số phút, dữ liệu lớn lên là lệch; một phần không dựng được DB là mất ca hay
  đỏ cả lượt. Hàng đợi chỉ cần thứ tự.
- **Ba khoá bộ test trong `config.yaml`:** đổi `config.yaml` làm mọi nhánh mất quyền mang sang, và kit chạy các bộ test nối tiếp trong một khe.
- **Song song trên một DB:** khoá 33033 làm ca xếp hàng, không nhanh hơn.

## Trần giờ của hai ca

| Ca | Trần nay | Cao nhất đo được | Đề xuất |
|---|---|---|---|
| SLT-DC-7, SLT-DC-9 | 1.800 giây | 1.782 (Mac mini), 1.511 (M5 lượt ba phần), khoảng 1.506 (M5 một phần, NG5 vòng 5) | 2.700 giây (1,5 lần số cao nhất) |
| AC-8 thước dư lượng | 900 giây | 842 (Mac mini), 787 (M5) | 1.350 giây (1,6 lần) |

Lượt ba phần trên M5 để lại 289 giây tới trần cũ của SLT-DC-7/9; trần mới để lại 1.189 giây, tức ca chậm thêm 78% mới chạm. Không nới trần thì
HT72 không nên bật ba phần: hai khe cùng tải nặng là ca có thể đỏ vì hết giờ dù kết quả đúng.

Đổi trần là đổi phép đo của hồ sơ đã ký, nên là câu hỏi cho Mạnh ở Cổng Phạm vi. Trần chỉ quyết khi nào ca bị cắt, không đổi điều ca kiểm.

## Trần của cả làn chấm

Trần giờ của từng ca và trần của cả làn (`--tran-phut` của lệnh ghim lại) là hai thứ khác nhau. Làn nào có bộ test này thì trần làn phải ít nhất
bằng số đo cả làn cộng 25%.

Số đo trên Mac mini, nơi vẫn chạy một phần (lượt ghim BT9, 21/12, commit `b7c4d3370`): riêng bộ này 7.051,2 giây (117,5 phút), xanh. Tám bộ
test đầu cộng lại 9.334 giây (155,6 phút), chưa kể bộ thứ chín và 11 phép kiểm. Trần cho một làn chạy trọn như vậy vì thế phải từ 195 phút trở
lên; trần 170 phút của lượt ấy đặt thấp.

Chạm trần làn là dừng vì hết giờ, không phải ca đỏ: không sửa mã, không tự chạy lại.

## Số đo trên M5

Trước lượt đo (giám sát đo 21/12 14:09Z, hai khe đang chấm): đĩa máy ảo còn 146 trên 295 GB, RAM còn dùng được 77 trên 94 GB, tải 3,7 trên
18 nhân.

**Lượt ba phần** (khe M5-4, 21/12 15:02:52–15:41:16Z, chia cứng ba danh sách bằng `probes/do-chia-phan.mjs`, chưa phải mã sản phẩm; một lượt
`pipeline_that` của khe khác chạy suốt cùng lúc). Số thô: `_acceptance/pipeline-that-chia-phan/evidence/do-3-phan/`.

- Xanh, 37 dòng đạt, 0 đỏ, 0 bỏ qua, đúng bằng lượt một phần. Cả lượt **38,3 phút**, so với trung vị 96 phút.
- Ba phần chạy 34,1, 38,0 và 33,5 phút. Ca dài nhất 31,8 phút là sàn: thêm phần thứ tư không xuống dưới mức ấy.
- Mỗi DB lượt 7,6 GB, dựng khoảng 20 giây. Đĩa máy ảo từ 154 GB xuống thấp nhất khoảng 120 GB, về 153 GB sau lượt.
- RAM container 35 GB lúc đầu, cao nhất đo được khoảng 47 trên 94 GB. Tải máy 4,0–8,4 trên 18 nhân.

| Ca | Trung vị một phần (phút) | Lượt ba phần (phút) |
|---|---|---|
| DO1-AC-6 | 29,2 | 31,8 |
| SLT-DC-7, SLT-DC-9 | 20,8 | 25,2 |
| AC-8 | 11,7 | 12,1 |
| AC-5 | 7,7 | 8,5 |
| AC-6 | 7,6 | 8,0 |
| AC-4 | 7,5 | 8,3 |
| DO1-AC-9 | 4,3 | 4,6 |
| AC-9 | 3,8 | 4,2 |
| SLT-DC-10 | 1,6 | 1,8 |
| Cộng | 94,2 | 104,4 |

Từng ca chậm đi khoảng 11%, riêng SLT-DC-7/9 chậm 21% (1.511 giây, vẫn dưới trần 1.800). Một lượt nên chưa biết dao động.

**Lượt của khe khác** (giám sát gửi 21/12: NG5 trên M5-2, cùng khe, cùng 37 ca, đều xanh). Vòng 5 chạy 14:44–16:21Z, chồng lên lượt ba phần ở quãng
15:03–15:41Z: 96,3 phút, so với 80,5 phút của vòng 4, tức chậm 20%.

| Ca | Vòng 5 (phút) | Vòng 4 (phút) |
|---|---|---|
| DO1-AC-6 | 28,6 | 27,2 |
| DO1-AC-9 | 4,6 | 4,3 |
| AC-4 | 7,8 | 6,8 |
| AC-5 | 7,9 | 6,3 |
| AC-9 | 4,1 | 3,1 |
| AC-6 | 7,1 | 6,1 |
| AC-8 | 10,7 | 9,3 |
| SLT-DC-7, SLT-DC-9 | 25,1 | 17,2 |

Chưa kết luận được là do chia phần: ca chậm nhất (SLT-DC, +46%) chạy 15:55–16:20Z, sau khi lượt ba phần đã xong; bản chép DB của vòng 5 mới hơn; không
ai ghi tải máy ở khe ấy. Điều chắc chắn: SLT-DC một phần cũng đã khoảng 1.506 giây trên trần 1.800, nên lý do nới trần không phụ thuộc việc chia phần.
Lượt đo của AC-6 phải ghi tải máy và giờ từng ca ở cả hai khe.

**Chưa đo:** lượt hai phần (48 phút chỉ là ước); hai lượt ba phần cùng lúc; phần chậm đi của khe khác thật sự do chia phần. Lượt thật của AC-6 đo lại trên mã
sản phẩm.

## Thấy mà không sửa

SLT-DC-7/9 dài nhanh hơn dữ liệu. Từ 247 nghìn lên 508 nghìn bài, ca từ khoảng 350 lên khoảng 1.250 giây. Trong đó câu `demChiGom` của chính ca
test (`post_ids <@ $1` với mảng mọi bài mới nhận loại) tăng từ 10 lên 50 giây, đúng dáng số dòng nhân số bài, nhưng chỉ là 4% giờ của ca.
Phần còn lại ở ba lượt transform nối nhau trong một giao dịch; nhật ký không tách được từng lượt nên **chưa rõ câu nào**. AC-8 cũng ba lượt
transform mà chỉ khoảng 740 giây, nên nghi vào lượt bật và lượt tắt lại, nơi rất nhiều tin đổi loại.
