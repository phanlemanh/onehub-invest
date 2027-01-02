# NB16 thứ tự nhãn khi đối chiếu: kết quả chứng nguyên nhân (N1, 01/01 21:53–22:02, M5, mức bộ nhớ 1, tải 7,0–8,8, commit 09b2d25ae)
Ca: `app/tests/xuat-xu-nhan.test.tsx`, NB2-AC-2 «lô chờ không đổi chỗ đọc nhãn nào trong 16 tệp». Mọi lượt trên DB riêng, bản sao tệp test tạm.
| Lượt | Cách ép | Mã nguyên bản | Thêm ORDER BY ở cả hai chỗ |
|---|---|---|---|
| Trọn tệp | không ép | xanh 13/13 | xanh 13/13 |
| Trọn tệp | ANALYZE giữa hai lần đọc | xanh 13/13 | xanh 13/13 |
| Trọn tệp | VACUUM ANALYZE giữa hai lần đọc | xanh 13/13 | xanh 13/13 |
| Trọn tệp | ANALYZE ngay trước lần đọc đầu + CLUSTER giữa | xanh 13/13 | xanh 13/13 |
| Trọn tệp | ANALYZE lúc bảng 240 dòng, không ép giữa | xanh 13/13 | không chạy |
| Trọn tệp | ANALYZE lúc 240 dòng, rồi ANALYZE giữa (291 dòng) | ĐỎ, chỉ `labels-luot-hai.ts`, chỉ khác thứ tự | xanh 13/13 |
| Trọn tệp | như trên, lần giữa là VACUUM ANALYZE | ĐỎ, như trên | không chạy |
| Trọn tệp | tắt dùng chỉ mục giữa hai lần đọc | ĐỎ, như trên | xanh 13/13 |
| Lẻ một ca | ANALYZE giữa | ĐỎ, `labels-queries.ts`, chỉ khác thứ tự | (chỉ sửa luot-hai: vẫn đỏ ở queries) |
| Lẻ một ca | CLUSTER giữa | ĐỎ, cả hai tệp, chỉ khác thứ tự | (chỉ sửa luot-hai: luot-hai hết, queries còn) |
Cơ chế: kế hoạch đọc `eval_labels` đổi từ `eval_labels_labeler_idx` sang `eval_labels_item_id_labeler_id_field_key` khi thống kê đổi, nên thứ tự dòng đổi.
Hai chỗ cần thứ tự: `app/src/lib/labels-luot-hai.ts:49` (bản thử: ORDER BY id) và `dongThuan` ở `app/src/lib/labels-queries.ts:267` (bản thử: ORDER BY field).
Chưa chứng: ngày 30/12 autovacuum có cập nhật thống kê đúng hai lúc ấy hay không. Không còn nhật ký. DB thử bật autovacuum, nhịp 1 phút; bộ chạy lúc ấy hơn 17 phút.

# Lượt chứng của dãy LT4, 01/01 23:52 và 02/01/2027 00:25–00:34, M5, commit c911bc1c3
Mọi lượt trên DB riêng, chạy trọn tệp ca đã ký của NB2; chỗ sửa chỉ ở bản chép tạm.
| Bản | Cập nhật thống kê | Tắt chỉ mục | Tắt quét cả bảng |
|---|---|---|---|
| Mã cũ, 00:25 | đỏ 3/3 (`labels-luot-hai.ts`) | đỏ 1/3 (`labels-luot-hai.ts`) | đỏ 0/3 |
| Bản thử thêm thứ tự, 00:25 | xanh 3/3 | xanh 3/3 | xanh 3/3 |
| Chỉ sửa hai câu đầu, 23:52 | xanh 2/2 | **đỏ 1/1, `pipeline/do-hang-ngay.mjs`**, chỉ khác thứ tự thẻ | không chạy |
Tắt quét cả bảng không ra đỏ vì ở dữ liệu thử Postgres vốn đã đọc bằng chỉ mục, tắt đi không đổi gì.
Quét mười một kiểu đọc trong cùng lượt 00:25: mã cũ lệch ở `labels-luot-hai.ts` và `labels-queries.ts`, chỉ khác thứ tự; sửa hai câu thì 0 tệp lệch. Lượt quét này không dựng lại được chỗ lệch ở `do-hang-ngay.mjs`.
Bản thử 00:25 có thêm thứ tự ở năm câu; câu thứ năm (`pipeline/lib/do-lam-giau-db.mjs`) đã rút khỏi phạm vi vì phần trong của nó vốn đã xếp.
Nhật ký: `~/.local/share/onehub/cham/nb16-chung-0101.log`, `nb16-gop-0201.log` trên Mac mini.

# Lượt chứng bằng bản bốn câu đọc, 02/01/2027 06:32–06:37, M5, commit acf17673d
Kịch bản `rang/chung-thu-tu.sh`, trọn tệp ca đã ký của NB2, mỗi cách ép ba lượt, 13 ca mỗi lượt, không ca nào bị bỏ qua.
| Bản | Cập nhật thống kê | Tắt chỉ mục | Tắt quét cả bảng | Cộng |
|---|---|---|---|---|
| Có thứ tự (bản đang có) | xanh 3/3 | xanh 3/3 | xanh 3/3 | đỏ 0/9 |
| Bỏ bốn thứ tự | đỏ 3/3 (`labels-queries.ts`) | đỏ 3/3 (`labels-luot-hai.ts`) | **đỏ 0/3** | đỏ 6/9 |
**Cách không làm đỏ là tắt quét cả bảng:** kế hoạch đọc in ra trước và sau khi tắt giống hệt nhau, vì Postgres vốn đã đọc bằng chỉ mục. Ba lượt ấy chỉ
nói bản đang có vẫn xanh, không chứng được gì ở chiều đỏ.

## Chiều đỏ không được dựa vào may rủi
- Cách tắt chỉ mục đỏ 3/3 ở lượt này nhưng chỉ 1/3 ở lượt 00:25. `eval_labels` có hai chỉ mục dùng được. Chỉ mục theo người trả nhãn trùng thứ tự trên
  đĩa; Postgres chọn nó ở lần so đầu thì tắt chỉ mục đi cũng ra cùng dãy. Nhật ký 06:32 thấy đúng việc ấy ở hai trong ba lượt của bản đang có.
- Cập nhật thống kê đỏ 3/3 ở cả hai lượt, nhưng ở hai tệp khác nhau, nên cũng tuỳ kế hoạch đọc.
- Sửa: cách tắt chỉ mục khoá cả hai đầu. Lần so đầu bỏ chỉ mục theo người và tắt quét bảng, nên chỉ còn chỉ mục duy nhất, xếp theo tên trường. Lần sau
  tắt mọi chỉ mục, nên chỉ còn quét bảng, xếp theo chỗ nằm. Kịch bản đòi bản bỏ thứ tự đỏ **đủ 3/3** ở cách này, chặt hơn mức «ít nhất một trên chín»
  của tiêu chí. Hai cách kia vẫn chạy để chứng bản đang có xanh, và chỉ in số ở chiều đỏ.

## Ba ca mới đỏ trên mã đã sửa ở lượt 06:32: lỗi của phép đo
Cùng lượt ấy, mã cũ đỏ cả năm ca mới. Trên mã đã sửa: AC-2, AC-5 xanh; ba ca dưới đỏ.
| Ca | Chữ báo lỗi | Chỗ sai trong phép đo | Đã sửa |
|---|---|---|---|
| AC-1 nhãn trả theo thứ tự đã lưu | đỏ ở bước thử bản bỏ thứ tự (dòng 185); hai phép so bản thật đứng trước đã qua. Chữ báo lỗi bị cắt khỏi nhật ký | Phép thử chiều đỏ đòi hai cách đọc ra hai dãy khác nhau, mà Postgres được chọn chỉ mục trùng thứ tự trên đĩa. Nguyên nhân này suy từ kế hoạch đọc của kịch bản chứng; khoá cách đọc lại thì ca xanh (lượt 06:53) | Bỏ hai chỉ mục trùng thứ tự đĩa ở DB của lượt và tắt đọc gộp theo trang, nên hai cách đọc luôn khác nhau |
| AC-4 chữ trên hai bảng | «chiều đỏ không đỏ: bảng so» | Đổi một giá trị nhãn thì phép so **đã đỏ** với «NB16-AC-4 chữ trên màn lệch». Node nối phần so lệch vào sau thông điệp, còn phép đo đòi thông điệp bằng nhau từng chữ | So phần đầu thông điệp |
| AC-4 số đo đêm | «chiều đỏ không đỏ: số của DO1» | Như trên, thông điệp thật là «NB16-AC-4 số đo đêm lệch» kèm phần so lệch | So phần đầu thông điệp |

**Không câu kiểm nào bị nới.** Phép so trên mã sản phẩm giữ nguyên từng chữ: dãy khoá bằng dãy mong đợi ở cả hai cách đọc, HTML bằng nhau từng ký tự, số
đo bằng nhau trọn đối tượng. Chỉ đổi cách nhận thông điệp của phép thử chiều đỏ, và cách ép Postgres, theo chiều chặt hơn. Xem lại bằng
`git diff acf17673d -- app/tests/thu-tu-nhan.test.tsx`.

**Ca thứ hai của NB2 cũng chập chờn vì lỗi này.** «NB2-AC-3 chấp thuận qua route» so dãy đồng thuận trước và sau khi duyệt, nên đỏ cùng NB2-AC-2 ở ba lượt
cập nhật thống kê. Kịch bản đầu xếp nhầm ba lượt ấy là hỏng; nay nhận ca này khi nó tự in ra là chỉ khác thứ tự dòng.
Nhật ký: `~/.local/share/onehub/cham/nb16-s3-0201.log` trên Mac mini.

# Lượt chạy lại sau khi sửa phép đo, 02/01/2027 06:53–06:58, M5, commit ad3bce2ac
| Phép đo | Mã cũ (bốn câu ở b394efe3b) | Mã đã sửa |
|---|---|---|
| Ca mới, trọn tệp | đỏ 5/5 | xanh 5/5, ba lượt liền |
| Ca mới, chạy riêng AC-1, AC-2, AC-4, AC-5 | không chạy | xanh cả bốn |

AC-4 ở mã cũ đỏ vì câu đọc chưa có ORDER BY để dựng bản bỏ thứ tự, không phải vì chữ hay số lệch: thứ tự không đổi chữ trên màn, đúng như tiêu chí nói.
| Kịch bản chứng | Cập nhật thống kê | Tắt chỉ mục | Tắt quét cả bảng | Cộng |
|---|---|---|---|---|
| Có thứ tự | xanh 3/3 | xanh 3/3 | xanh 3/3 | đỏ 0/9 |
| Bỏ bốn thứ tự | đỏ 3/3 (`labels-queries.ts`, `do-hang-ngay.mjs`) | **đỏ 3/3** (`labels-luot-hai.ts`, `do-hang-ngay.mjs`) | đỏ 0/3 | đỏ 6/9 |

Mọi chỗ lệch chỉ khác thứ tự dòng; 0 lượt hỏng. Câu thứ tư (`do-mot-can-nha.mjs`) không lệch ở tệp ca của NB2; ca NB16-AC-5 thấy nó lệch khi ép gộp bằng băm.
Nhật ký: `~/.local/share/onehub/cham/nb16-s3b-0201.log` trên Mac mini.

# Vòng chấm 1 dừng ở phút thứ tám, 02/01/2027: năm chỗ phép đo sai hay yếu
Vòng 1 khởi khoảng 08:30 ở commit 1f70598d7. Ba tác tử soát chạy cùng vòng nêu các chỗ dưới, nên dãy tự dừng khoảng 08:38, trước khi phép đo nào của hồ sơ
chạy. Theo luật đợt vòng ấy vẫn tính: lượt chấm kế là vòng 2 trên trần 3.
| Chỗ | Sai hay yếu thế nào | Đã sửa | Câu kiểm có nới không |
|---|---|---|---|
| Cụm DB | Ca thử lấy máy chủ từ `DBV_PG_SERVER`, mà không lệnh nào đặt biến ấy. DB tạm vì thế dựng ở cụm chung cổng 5433 của M5, còn cụm dùng một lần dựng lên rồi bỏ không | `rang/canh-cum.sh` trỏ ca về cụm của lượt, thấy cụm chung hay cụm khác thì thoát 4 và không chạy; ca thử so cổng đang nối thật. `rang/canh-cum-do.sh` (E6) là chiều đỏ của nó | Không, thêm một câu kiểm |
| Lát số đo đêm | Câu kiểm «lát khác 0» luôn đúng, và dữ liệu thử không có khu vực hay dự án nên mọi thẻ dồn vào ô «chưa gắn» | Dữ liệu có một tỉnh, hai phường, hai dự án; so đúng số thẻ từng ô ở cả năm chiều; đổi một dự án thì riêng lát phải đỏ | Không, chặt hơn |
| Thứ tự đã lưu | Mã nhãn do ca thử gán tay | Thêm một thẻ lưu bằng chính hàm Lưu của màn rồi đọc lại bằng hai cách | Không, thêm một câu kiểm |
| Tệp ca đã ký | So với nhánh chính, sau khi gộp thành so với chính nó | Ghim mã băm của bản đã ghim lần cuối, commit b0d44ab52 | Không, chặt hơn |
| Mẫu tên ca | Mẫu tên không khớp ca nào vẫn thoát 0 | `rang/ca.sh` đòi đủ số ca đạt, thiếu thì thoát 3 | Không, chặt hơn |

Cách tắt quét cả bảng vẫn không chứng được chiều đỏ; kịch bản nay in câu ấy ở dòng cuối.

**DB tạm ở cụm chung:** đọc danh sách DB của cụm ấy lúc 08:42, không còn DB tạm nào tạo trong các khung giờ dãy chạy (01/01 23:52, 02/01 00:25, 06:32, 06:53); ca
thử tự xoá khi xong. Không phải xoá gì.

# Đo lại ở cụm dùng một lần, 02/01/2027 08:40–08:46, M5, commit 59eda798a
**Đây là số dùng trên hợp đồng và thẻ.** Các bảng phía trên đo ở cụm chung, giữ làm lịch sử.
| Kịch bản chứng | Cập nhật thống kê | Tắt chỉ mục | Tắt quét cả bảng | Cộng |
|---|---|---|---|---|
| Có thứ tự | xanh 3/3 | xanh 3/3 | xanh 3/3 | đỏ 0/9 |
| Bỏ bốn thứ tự | đỏ 3/3 (`labels-queries.ts`, `do-hang-ngay.mjs`) | **đỏ 3/3** (`labels-luot-hai.ts`, `do-hang-ngay.mjs`) | đỏ 0/3 | đỏ 6/9 |

Mỗi lượt 13 ca, không ca nào bị bỏ qua, mọi chỗ lệch chỉ khác thứ tự dòng, 0 lượt hỏng. Ca mới qua `rang/ca.sh`: mã cũ đỏ cả bốn tiêu chí, mã đang có xanh cả bốn ở hai
lượt liền. Nhật ký: `~/.local/share/onehub/cham/nb16-s3c-0201.log` trên Mac mini.
