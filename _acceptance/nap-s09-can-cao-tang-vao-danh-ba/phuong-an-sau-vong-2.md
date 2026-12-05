# DA43 — phương án sau S4 vòng 2 (REJECT @a2a207eca)

Chưa sửa mã, chưa đổi hợp đồng. Viết theo lời GS 03/12. Căn cứ: `review-findings.md`, mã ở f8cd66cdd, `oneinvest_s09canui` (DB thử) và
DB máy thu, chỉ đọc 03/12. Mã t1…t21 là mã phát hiện trong sổ chạy vòng 2.

## Tóm tắt cho người quyết

1. **E12:** khuyên lối B, thẻ căn lệch đổi sang loại `data_quality`. Không đổi luật V7 của Mạnh, không migration, hiện đúng 104 thẻ.
2. **Mười một mục trong hợp đồng:** 3 lỗi mã (t1, t6, t8), 8 lỗi thước. Lỗi mã đáng lo nhất là t6, dựng lại đúc căn trùng.
3. **Hai mục nặng ngoài hợp đồng** (t2 đường lùi, t5 tắt bước đêm): sửa luôn trong vòng này, vì chữ ký Cổng Bằng chứng phủ việc áp.
4. **Không cắt E12.** Cắt được nhưng AC-6 mất vế «người thấy thẻ»; lối B rẻ hơn.

## 1. E12 — thẻ căn lệch không hiện

Thẻ là `entity_match` đang chờ. V7 (Mạnh chốt 08/11) ẩn mọi thẻ như vậy ở hàng duyệt và ở mọi số «chờ duyệt». AC-6 đòi thẻ hiện.

| | Lối A: thu hẹp V7 | Lối B: đổi loại thẻ (khuyên) |
|---|---|---|
| Cách làm | Vị từ đóng băng chỉ ẩn thẻ mã `pair:` | Thẻ `s09-can-lech:` ghi loại `data_quality`, như thẻ Người (HD17, mã `nguoi:`) |
| Tệp đổi | Vị từ chép ở 4 nơi (app, bao-cao-ngay, ops-local, do-the-duyet) và test khoá chuỗi | `theMuc` của S09, `review-hang-muc.ts`, phần vẽ thẻ ở `/ops/review` |
| Màn đổi | `/ops/review`, số chờ duyệt, báo cáo ngày, màn đo thẻ; màn chi tiết đang giả định Tin A/Tin B | `/ops/review` và số chờ duyệt, thêm một nhóm thẻ |
| Số thẻ lộ ra | DB thử: 104 + 58 (s16) + 36 (s09-du-an) + 3 (s09-toa-db) = 201. Máy thu hôm nay: 97, sau khi áp thêm 104 | 104; thẻ S16 và S09 khác vẫn ẩn như nay |
| Luật phải sửa lời | V7 của Mạnh 08/11: cần lời Mạnh | Không. AC-6 không nêu loại thẻ; chỉ câu E6 và E12 nêu `entity_match`, sửa hai chữ |
| Migration | Không | Không: CHECK của `review_queue` đã có `data_quality` |
| Rủi ro | Mở 97 thẻ cũ không ai xin; màn chi tiết vỡ với thẻ không phải cặp tin | Nhãn nút phải riêng: thẻ này «Duyệt không đổi dữ liệu» (lời AC-6) |

Chưa kiểm: thẻ `data_quality` đi qua đồng bộ cloud và `ops-apply` thế nào; kiểm trước khi viết mã. Phép đỏ của lối B: đổi lại
`entity_match` thì E12 và một ca test đọc `KHONG_DONG_BANG_SQL` phải đỏ, nêu «thẻ căn lệch bị ẩn».

## 2. Mười một mục trong hợp đồng

### Lỗi mã (3)

| Mã | AC | Lỗi | Cách sửa | Phép đỏ |
|---|---|---|---|---|
| t1 | AC-6 | Thẻ bị ẩn | Lối B ở trên | Như trên |
| t6 | AC-8, AC-5 | Dựng lại đúc căn trùng | `docCoSan` nạp cả căn chỉ có S09 không trục vào `khongTruc`, bằng mã căn S09 chuẩn hoá (`khoaMa`) | Đột biến bỏ phần nạp ấy: ca tái hiện đỏ «đúc căn trùng ở lượt hai» |
| t8 | AC-10 | Số trên thẻ không cập nhật, `--dem` lại cộng số ấy | Thẻ đang chờ thì cập nhật số; thẻ đã quyết giữ nguyên. `--dem` đếm từ stg và danh bạ, không đọc thẻ | Đổi số căn lệch rồi dựng lại: bỏ cập nhật thì ca đỏ «thẻ giữ số cũ» |

**Ca tái hiện t6:** một toà chỉ có S09, mang hai mã toà T1 và T2. Mỗi mã có một căn «A.1+2.05» (tầng ngoài khuôn, không trục).
Lượt 1: đúc căn của T1, căn của T2 là `trung_khoa`. Lượt 2: `docCoSan` chỉ nạp `khongTruc` từ `ma_khac` (bí danh nguồn khác), căn của
T1 có `ma_khac` rỗng nên không có trong bảng khoá; căn của T2 thành `duc_moi`. Mong: lượt 2 đúc 0 căn. Người chấm đã chạy
`docCoSan` rồi `xepCan` và ra `duc_moi`; P1 đối chiếu bằng đọc mã, chưa chạy lại. Trên dữ liệu thật: chạy lại ở DB thử ra 0 khoá mới,
nên hôm nay chưa có toà nào rơi vào ca này; ca vẫn có thể xảy ra khi có bản thu mới.

### Thước yếu (8)

| Mã | AC | Thước không bắt được gì | Cách sửa | Phép đỏ |
|---|---|---|---|---|
| t11 | AC-8 | Test chỉ gọi `buocS09Can`; bước đêm thật (`dung()`) vẫn đọc view căn ở bước S16 | Đo qua `dung()`, đếm mọi câu chạm view (FROM và JOIN) | Bản hiện tại phải đỏ trước khi sửa |
| t15 | AC-8 | Không có ca S08 đến sau | Thêm fixture S08 cho cả hai thứ tự | S08 đúc căn thứ hai thì đỏ «thứ tự» |
| t16 | AC-8 | Dựng lại chỉ so số dòng | So băm tập căn, bí danh, thẻ | Đổi bí danh sang căn khác, số dòng giữ nguyên: đỏ |
| t12 | AC-10 | So số căn bằng chính `tachMa` đã dùng để khớp | Lấy số căn từ trường thô của S16 không qua `tachMa` | Đột biến `tachMa` sai số: đỏ «sai khớp» |
| t13 | AC-10 | 0 cặp vẫn đạt; tầng S16 trống tính là đúng | Đòi ít nhất một khuôn có từ 20 cặp; cặp thiếu tầng đếm riêng, không tính đúng | Cho mẫu rỗng: đỏ «không có gì để so» |
| t17 | AC-4 | Toà «chưa nối» là toà không gì nối tới | Đếm tổng toà, trục, căn trước và sau; tìm bí danh căn của toà ấy | Đúc nhầm một toà: đỏ |
| t20 | AC-9 | Danh sách tệp soát viết tay, tệp không đọc được tính là sạch | Lấy danh sách từ diff; không đọc được thì đỏ | Cấy tên giả vào một tệp của diff: đỏ |
| t21 | AC-3 | Ca «code khác name» không chạm chỗ chọn giữa hai trường | Đưa dữ liệu lệch vào `gomDauVaoCan`, kiểm bộ đếm `code_khac_name` | Đổi `r.ma` thành `r.ten`: đỏ |

t11 cần Mạnh hoặc GS chọn nghĩa: AC-8 nói bước đêm không đọc bảng căn S09, nhưng bước S16 cần đọc để khớp căn S16 đến sau. Sửa thước
cho đúng nghĩa sẽ làm ca đỏ ở mã hiện tại; khi ấy phải thêm rào ở bước S16, hoặc nói lại AC-8. P1 không tự chọn.

## 3. Hai mục nặng ngoài hợp đồng, và các mục còn lại

Khuyên **sửa t2 và t5 trong vòng này**: chúng thuộc hồ sơ áp, mà chữ ký Cổng Bằng chứng phủ việc áp. Không sửa thì hồ sơ áp sai.

| Mã | Lỗi | Cách sửa | Phép đỏ |
|---|---|---|---|
| t2 | Lùi xong còn bí danh S16 trỏ vào căn đã xoá; hồ sơ nói khoá ngoại chặn, nhưng không có khoá ngoại | `lui-dung.sh` đếm bí danh ngoài tệp khoá trỏ vào khoá sắp xoá; có thì dừng, không xoá | `dien-tap.sh` cấy một bí danh S16 lên căn S09: phải dừng |
| t5 | Đẩy mốc 2999 không tắt được bước đêm sau 150, vì mã chỉ so `dau` | Thêm cờ tắt riêng, hoặc mã xét `moc` xa trước; sửa mục 3a | `dien-tap.sh` tắt, thêm bản thu: bước phải bỏ qua |
| t7 | Đổi danh sách tầng gói 1 không đổi dấu vân tay | Đưa dòng `kind = 'tang'` vào dấu | Thêm dòng tầng: dấu phải đổi |
| t9 | Lùi bỏ `project_links`; có thể bị khoá ngoại chặn | Theo bản gốc DA42, khôi phục `project_links` | `dien-tap.sh` băm thêm bảng này |
| t10 | Một căn S09 nhận hai bí danh S16 | Xoá cả hai mục tra của căn vừa khớp | Hai căn S16 cùng mã: phải ra hai căn |

Thêm ba mục nên làm cùng vì rẻ: t14 (hai đột biến chết), t18, t19 (thiếu đối chứng đỏ đã hứa ở E4, E6). Để sang hàng sau: t3 (bàn đo
áp 150 trước khi đo; tự hết khi `--giu-db` áp 150), t4 (tên bảng tiếng Việt: đổi trước khi áp thì rẻ, nhưng là quyết định đặt tên).

## 4. Nếu cắt E12 sang hàng riêng

- **Bỏ khỏi DA43:** vế «thẻ hiện trên `/ops/review`» của AC-6 và eval E12. Phải sửa lời AC-6, cần lời Mạnh.
- **Còn đo được:** bảng bảy phần (E2, E10), căn trùng (E5), căn mới (E7), chạy lại và thứ tự (E8), số trên `/ops/registry` (E11), thẻ
  được ghi đủ và không nhân (E6). Con số của DA43 trên màn, «Căn» từ 111.695 lên 325.574 (DB thử), không phụ thuộc E12.
- **Mất:** 104 toà có căn lệch không ai thấy cho tới khi hàng sau xong. Dữ liệu không sai, chỉ chưa ai duyệt.

## 5. Việc khác đã thấy ở vòng 2

- Ảnh E11, E12 của vòng 2 mất định dạng (không CSS), E11 vẫn được chấm đạt. Nguyên nhân P1 đoán, chưa kiểm: `app/node_modules` của
  worktree là liên kết tắt. Ảnh mới chưa vào kho công khai. Vòng sau phải chụp lại có định dạng và che email đăng nhập.
- Bốn trong năm khuôn mã ở E10 có 0 cặp, chỉ `ba_doan` được xét (0/40 sai).
- Đã dùng 2 trong 3 vòng. Vòng 1 và 2 cùng lớp lỗi «thước không bắt được cái nó hứa»: vá từng ca nữa khó hết. Khuyên viết lại các thước
  ở bảng mục 2 một lượt, mỗi thước chạy đỏ trên bản hiện tại trước, rồi mới gọi vòng 3.
