# HT106 phép đo nguồn ẩn chạy lại được — thiết kế

## Vấn đề

Bốn hồ sơ data-api đã ký canh hai điều: API không trả tin của nguồn không được phép, và liên hệ người bán chỉ ra đúng khoá. Chúng có 35 phép đo
máy. Sau BT11 (quyền dùng của nguồn một chỗ), 18 phép không còn đúng: 13 phép không đạt được nữa, 5 phép vẫn đạt nhưng tả sai điều đang đo.

| Nguyên nhân | Phép | Số | Căn cứ, đo 27/12 ở nhánh BT11 |
|---|---|---|---|
| BT11 thay danh sách cấm bằng danh sách cho phép, chữ mà phép đo tìm trong mã không còn | tin hiển thị được: E1, E2, E6, E7, E10 · sổ rỗng thì đóng: E3 · liên hệ người bán: E9 | 7 | E1, E2, E10 chạy thật, thoát 1; bốn phép còn lại đọc mã |
| Phép so tệp đổi của đúng một PR cũ với nhánh chính, nên đỏ ở mọi nhánh sau | tin hiển thị được: E11 · sổ rỗng thì đóng: E6 · lược đồ mẫu: E5 | 3 | chạy thật: 87, 93 và 108 vi phạm |
| Thước cũ: thiếu khoá mẫu của danh bạ, ba đường API mới, tiền tố mã toà đổi 14/12 | liên hệ người bán: E8b · lược đồ mẫu: E1, E2 (cùng một lệnh) | 3 | chạy thật trên main và BT11; sửa thước trên bản chép thì 23 lời gọi, 0 sai |
| Vẫn thoát 0 nhưng chữ đã ký tả mã trước BT11 | tin hiển thị được: E8, E9 · sổ rỗng thì đóng: E1, E2, E4 | 5 | đối chiếu chữ với ca kiểm hiện hành, bảng ở mục dưới |

17 phép còn lại: đối chiếu chữ với mã chưa thấy chỗ nào lệch, nhưng chưa chạy lại theo hồ sơ của chúng sau BT11.

Hệ quả hôm nay: sản phẩm vẫn được canh bằng các ca kiểm chạy ở mỗi PR, nhưng không ghim lại được bốn hồ sơ, và nếu ca kiểm nào mất tác dụng thì
phép thử phá không còn báo.

## Cách làm

### Giữ và sửa thước: 6 phép, 4 lệnh

- **Gọi mọi đường API** (`moi-route.mjs`; E8b, và E1, E2 của lược đồ mẫu). Khoá mẫu đọc từ `data-api/README.md`, đúng chỗ người dùng đọc. Thêm lời
  gọi cho `/v1/projects`, `/v1/projects/{projectId}`, `/v1/me`. Tiền tố mã toà theo dữ liệu mẫu hiện hành.
- **Phá phần liên hệ người bán** (E9). Hai mẫu cấy viết lại theo mã mới, mẫu đã thử tay đủ tám ô ở BT11.
- **Phá câu lọc nguồn** (E6 của tin hiển thị được). Ô bỏ lọc cấy vào câu lọc mới. Ô «theo sổ» rút quyền API của S06 trong bản chép tệp sinh từ sổ
  quyền, thay cho việc thêm S06 vào danh sách cấm. 29 thông điệp lọt và 22 ô đối chứng viết trước giữ nguyên. Ô này đòi thêm tin S01 vẫn có mặt:
  nếu API đóng hẳn thì S06 cũng vắng đủ 22 chỗ và phép cũ vẫn báo đạt. Thêm một ô rút quyền của S01, vì phép cũ không phá nhánh thuê ngắn hạn.
- **So trên dữ liệu thật** (E7 của tin hiển thị được). Phép cũ so bản hôm nay với bản ở điểm rẽ nhánh, và đòi bản ấy chưa có câu lọc. Câu lọc đã ở
  main từ tháng 11 nên vế ấy không đạt được nữa. Phép mới so hai bản cùng ngày: có lọc và bỏ lọc. Nguồn không được phép lấy từ sổ
  `pipeline/mappings.yaml`: nguồn nào không có quyền tin rao ở API, kể cả nguồn ngoài sổ, là không được phép. Không viết tay S02, S08.

Chữ `expected` của sáu phép này viết lại theo thước mới trong `evals.yaml` của hồ sơ cũ. Hợp đồng và báo cáo đã ký giữ nguyên chữ.

### Sửa chữ, giữ lệnh: 5 phép

| Phép | Chữ đã ký | Đúng sau BT11 |
|---|---|---|
| data-api-nguon-an-dong-khi-so-rong, E1 | chín trạng thái sổ; danh sách mã `S02, S08` là sổ lành | 14 trạng thái, 2 lành và 12 hỏng; danh sách mã trần là sổ hỏng |
| data-api-nguon-an-dong-khi-so-rong, E2 | 216 ô, 8 kiểu sổ hỏng × 27 đường | 324 ô, 12 × 27 |
| data-api-nguon-an-dong-khi-so-rong, E4 | có vế «ma trận và probe của PB7 không đổi» | bỏ vế ấy; bốn đường không lọc giữ nguyên |
| data-api-tin-hien-thi, E8 | có ca sinh `SOURCE_HIDDEN` | hằng ấy không còn; tệp sinh mang `SOURCE_RIGHTS`, canh ở AC-5 |
| data-api-tin-hien-thi, E9 | điều kiện hiện tin của cổng không đổi chữ | cổng chỉ hiện nguồn có quyền trong sổ; bộ test app đạt |

### Nghỉ, có phép thay: 7 phép

Mỗi phép giữ nguyên chữ và lệnh cũ, thêm `status: not-run` và `superseded_by`.

| Phép cũ | Tiêu chí thay | Phép chạy thay |
|---|---|---|
| data-api-tin-hien-thi/E1 | AC-5 | BT11 `chay.sh so`: sổ quyền, căn cứ, sửa tay thì đỏ; thêm `vocab.mjs --check` trên cây thật |
| data-api-tin-hien-thi/E2 | AC-5 | BT11 `chay.sh quet`: không danh sách nguồn viết tay ở cổng và API; thêm phép quét `scripts/` và mọi thư mục con của `pipeline/` |
| data-api-tin-hien-thi/E10 | AC-5 | BT11 `chay.sh quet`: lệnh đo tin S03 lấy nguồn từ sổ |
| data-api-nguon-an-dong-khi-so-rong/E3 | AC-5 | BT11 `chay.sh pha-api`: bỏ chốt đóng, bộ kiểm nhận sổ hỏng, bỏ câu lọc |
| data-api-tin-hien-thi/E11 | AC-6 | quét tên nguồn thật ở data-api |
| data-api-nguon-an-dong-khi-so-rong/E6 | AC-6 | tài liệu ghi mã 503, kiểm kiểu; phần không viết tay danh sách do AC-5 giữ |
| data-api-schema-mau-du-bang-property/E5 | AC-6 | không còn phần nào ngoài danh sách tệp của PR cũ |

Một vế không có phép thay vì không còn nghĩa: E3 cũ đếm sáu ô có tin lọt khi sổ rỗng. Sổ nay là danh sách cho phép, sổ rỗng nghĩa là không nguồn nào
được trả. Vế tương ứng là 12 kiểu sổ hỏng đều trả 503, đã có trong `pha-api`. Vế «cây nguồn không đổi» của E3 cũ cũng không chuyển sang, vì
`pha-api` chỉ ghi vào bản sao.

Hai phần thêm ở bảng trên bù đúng chỗ phép của BT11 hẹp hơn phép cũ. `so` chỉ so tệp sinh với bảng kỳ vọng, nên sửa sổ mà quên sinh lại thì không
thấy. `quet` chỉ xét tầng ngoài của `pipeline/` và không xét `scripts/`. Đo 27/12: kiểm sổ trên cây thật đạt 5/5 đích; quét 2.160 tệp theo thước cũ,
chỉ bốn tệp test có cặp S02, S08.

Trỏ về HT106, không trỏ thẳng BT11: kit đòi hồ sơ thay tự nêu thẻ của phép cũ, mà BT11 đã ký và không nêu.

### Không lặp lỗi cũ

- HT106 không có phép nào so tệp đổi với điểm rẽ nhánh.
- Phép kiểm khai báo đọc danh sách 35 phép từ chính bốn tệp `evals.yaml`, không chép tay.
- Mã thoát 0 chưa đủ: phép kiểm khai báo so các con số trong chữ `expected` đã sửa với con số trong ca kiểm hiện hành.

## Thứ tự

1. BT11 vào main. HT106 lấy main rồi mới viết mã.
2. Chấm trên M5, trình Cổng Bằng chứng.
3. Có chữ ký, ghim cả năm hồ sơ trong một làn với trần đặt theo số đo, không theo trần mặc định 80 phút.
4. Đẩy nhánh, CI xanh thì gộp. Làn đỏ thì không gộp.

Kit chỉ nhận chữ ký người ở hồ sơ thay, nên HT106 không đi đường máy tự thông dù là hạng T2. Từ lúc khai bảy phép nghỉ tới khi có chữ ký, lưới trước
gộp báo «hồ sơ thay chưa ký» và lưới trước khi đẩy sẽ chặn. Vì vậy phần khai nghỉ chỉ đẩy lên sau bước 3; mã sang M5 bằng đường chép của khe chấm,
không qua GitHub.
