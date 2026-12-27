# BT4 test hợp đồng thu hai phía — thiết kế

Hàng `BT4` của `docs/plan/lo-trinh.json`, hạng T2, đứng trên BT3 (`hop-dong-thu-ban-may-kiem`). Căn cứ kiến trúc: ADR-0020 điều 3 và 4.
Hồ sơ: `_acceptance/test-hop-dong-hai-phia/`. Số đo dưới đây đếm chỉ đọc ngày 25/12/2026 trên kho bản thu của máy thu, không chạm DB.

## 1. Vấn đề

Khối thu ghi bản thu, đường ống đọc. BT3 đã có bảng khuôn và lệnh kiểm một bản thu. Còn thiếu ba thứ:

- Không test nào chứng rằng mỗi bộ thu ghi đúng bảng khuôn. S01 là ngoại lệ duy nhất.
- Không test nào chứng rằng bước nạp đọc được mọi phiên bản mà bảng còn nhận. Đổi bước nạp có thể làm hỏng việc nạp lại bản cũ mà không ai thấy.
- Không gì chặn việc sửa khuôn của một phiên bản đã phát hành.

Vì thế 19 trên 33 lượt thu vào main trong 30 ngày tới 15/12 kéo theo đường ống.

Bảng khuôn còn báo hỏng oan. Bản thu quỹ căn S09 ngày 23/12 bị báo hỏng vì hai trường mà bước nạp không đọc. BT3 đã ghi bốn chỗ cùng loại và hẹn sửa trước khi gắn
lệnh. Muốn khoá bảng khuôn thì phải sửa những chỗ ấy trước, nếu không sẽ khoá luôn chỗ sai.

## 2. Cách làm

```mermaid
graph LR
  M[Bộ mẫu dùng chung<br/>một mẫu mỗi nguồn × phiên bản] --> N[Test bên nạp<br/>bộ nạp thật, DB thử]
  T[Bộ thu chạy thật<br/>nguồn giả] --> K[Lệnh kiểm BT3]
  T --> S[So trường và giá trị<br/>với mẫu]
  M --> S
  M --> K
  B[Bảng khuôn] --> K
  B --> L[Luật chỉ thêm<br/>so với nhánh gốc]
```

### 2.1 Bộ mẫu dùng chung

`collector/contract/mau/<khoá nguồn>/v<phiên bản>.json`, mỗi cặp nguồn × phiên bản một tệp. Tệp giữ bản ghi dạng thường, chưa nén, để người đọc được khác biệt trên PR.
Lệnh `collector/contract/mau/dung.mjs` nén, băm và viết `manifest.json` ra thư mục tạm lúc test chạy.

- Nguồn gốc: rút từ bản thu thật bằng một script chạy ở máy thu, giữ mọi khoá và kiểu, danh sách cắt còn tối đa hai phần tử.
- Mọi chữ và số được thay bằng giá trị giả theo một bộ dạng cố định: `mau-…`, số `+8490000…`, `https://example.invalid/…`, số nguyên dựng tuần tự. Mọi độ dài đều xét, không có
  ngưỡng ký tự. Đường nào phải mang chữ có nghĩa để bước nạp chạy (trạng thái S08, khung bảng S10, nhãn «cho N đêm» S01) thì khai trong `mau/tap-dong.json` kèm tập giá trị đóng; giá trị
  ngoài tập là đỏ. Tập đóng do người viết, không chép từ bản ghi.
- Tên nguồn thật không nằm trong tệp; chỗ cần tên ghi `{TEN}`. Phía gọi truyền tên vào lúc dựng: phía thu lấy từ mã của bộ thu, phía nạp lấy từ sổ nguồn của DB thử.
- Hai cặp chưa có bản ghi thật dưới đúng tên: S01 v17 (chưa có lượt nào) và S16 v14 (thư mục mới chỉ có bản 0 mục). Mẫu lấy từ chính bộ thu chạy với nguồn giả.

Đặt trong `collector/` vì khối thu phải đứng riêng được (BT13b). Phía nạp gọi `dung.mjs` như một tiến trình, không nhập mã của khối thu, nên không thêm lượt trái bảng luật ranh giới.
Tệp `.mjs` mới nằm trong thư mục con `mau/` và `luat/`: phép đo AC-7 của BT3 đòi đúng bốn tệp `.mjs` ở ngay `collector/contract/`.

### 2.2 Test phía thu

Mười hai bộ ghi còn trong kho chạy thật với nguồn giả, ghi ra thư mục tạm, rồi:

1. lệnh kiểm của BT3 phải ĐẠT;
2. tập trường ở `meta`, ở tầng một của `payload` và ở `seller` phải bằng tập trường của mẫu cùng phiên bản. Thêm trường mà chưa ra phiên bản mới thì đỏ;
3. trường do bộ thu tự tính (vd số trang, số dòng, cờ có lịch) so với giá trị vàng.

| Bộ ghi | Nguồn × phiên bản | Khuôn test đã có |
|---|---|---|
| danh sách S01 | S01 v4 | `s01-ghim-danh-sach.test.ts` |
| chi tiết S01 | S01 v17 | `s01-hop-dong-thu.test.ts` |
| cửa API S02 | S02 v4 | `s02-bo-thu-cua-api.test.ts` |
| tin nhóm S03 | S03 v6 | `api.test.ts` |
| danh mục S08 | s08-danh-muc v4 | `s08-danh-muc.test.ts` |
| quỹ căn S09 | s09-danh-ba v16 | `s09-quy-can.test.ts`, `lich-nguon-kho-scheduler.test.ts` |
| bảng hàng S10 | s10-bang-hang v4 | `s10-bang-hang.test.ts` |
| thuộc tính S16 (đang tạm dừng) | s16-thuoc-tinh v14 | `s16-thuoc-tinh.test.ts` |
| quét tin S06 | S06 v1 | chưa có, ở bộ quét ở `pipeline/` |
| đuôi tin S06 | S06 v1 | hàm ghi đã xuất, `pipeline/collect-s06-duoi.mjs` |
| số người bán S06 | S06 v5 | chưa có, `pipeline/thu-so-s06.mjs` |
| bù số người bán S06 | S06 v5 | chưa có, `pipeline/bu-seller-v5.mjs` |

Bốn bộ ghi S06 còn nằm ở `pipeline/` tới khi BT13 dời. Test của chúng nằm cạnh chúng. Chỉ xuất hàm dựng bản ghi và hàm ghi, không đổi hành vi.

### 2.3 Test phía nạp

`pipeline/tests/hop-dong-thu-nap.test.mjs` dựng từng mẫu thành bản thu, chạy bộ nạp thật như tiến trình con trên DB thử, rồi so số dòng và vài ô với giá trị vàng. Phần dùng chung ở
`pipeline/lib/hop-dong-thu/`, giá trị vàng ở `pipeline/lib/hop-dong-thu/vang/`, mỗi cặp một tệp. Mỗi cặp ghim ít nhất một ô mang nghĩa: giá, diện tích, trạng thái hay chữ bài. Mã, giờ và số
phiên bản không tính, vì chúng không đổi khi bộ nạp đọc sai.

| Nguồn | Bộ nạp thật | Bảng đọc lại |
|---|---|---|
| S01 | bộ nạp chung | ba bảng chờ của S01: chi tiết, đêm, danh sách |
| S02 | bộ biến đổi S02, đọc thẳng bản thu | các bảng hiệu chuẩn S02 |
| S03 | bộ nạp chung | bảng chờ bài S03 |
| S06 | bộ nạp S06 | bảng chờ tin S06 |
| S08 | bộ nạp chung | `stg_s08_inventory`, `stg_s08_project` |
| S09 | `import-s09-danh-ba.mjs` | `stg_s09_danh_ba` |
| S10 | bộ nạp chung | `stg_s10_stock`, `stg_s10_project` |
| S16 | `import-s16-chi-tiet.mjs` | `stg_s16_can_chi_tiet` |

Hai bộ nạp S09 và S16 chỉ nhận DB tên `oneinvest_suite_*`. Trên CI, job pipeline dựng thêm một DB tên ấy từ migration, như phép quét lược đồ của HT69 đang làm. Thiếu DB trên CI thì
test đỏ, không bỏ qua.

### 2.4 Luật chỉ thêm

Khuôn của một cặp nguồn × phiên bản đã có trên nhánh gốc là bất biến. Muốn đổi thì ra phiên bản mới. `collector/contract/luat/chi-them.mjs --goc <ref>` đọc bảng khuôn ở nhánh gốc bằng
`git show`, trải hai bảng thành danh sách phẳng (cặp × loại × trường × kiểu, cộng thành phố, trạng thái, khối người bán, khuôn manifest) rồi so.

- Đỏ: bỏ phiên bản, bỏ loại bản ghi, thêm hay bỏ trường bắt buộc ở phiên bản cũ, đổi kiểu, nới kiểu, đổi tập giá trị.
- Đỏ nữa: đổi hay bỏ một ô của mẫu, của giá trị vàng phía thu (`collector/contract/mau/`) hoặc phía nạp (`pipeline/lib/hop-dong-thu/vang/`) ở phiên bản cũ.
- Xanh: thêm nguồn, thêm phiên bản, ghim thêm ô.
- Lối thoát: khai sai thì sửa được khi có một dòng trong `collector/contract/luat/sua-khai-sai.json` ghi đúng khoá, giá trị cũ, giá trị mới, lý do và bằng chứng. Dòng phủ đúng một khoá.

So với nhánh gốc nên không cần sổ chép tay thứ hai, và không sửa được cả bảng lẫn mốc trong cùng một PR.

| Lúc chạy | So với |
|---|---|
| PR | đầu nhánh gốc của PR |
| đẩy vào main | đầu main ngay trước lần đẩy |
| đẩy `ci-probe/**`, chạy tay | `origin/main` |

Lệnh luôn in sha gốc, số cặp khuôn và số mẫu đã so. Gốc có bảng mà chưa có mẫu (chính PR này) thì in «0 cặp mẫu ở gốc» và chỉ so bảng. Gốc có mẫu mà nhánh dời hay xoá thì đỏ. Không đọc được
gốc, hay đọc ra 0 cặp khuôn, thì thoát 2: không bao giờ xanh khi chưa so.

Bảng khuôn không thấy được việc đổi nghĩa mà giữ kiểu, vd đồng thành triệu đồng. Việc đó do giá trị vàng ở hai phía bắt: phía thu so ô tự tính, phía nạp so ô đã nạp. Ai sửa bộ nạp
rồi sửa luôn giá trị vàng trong cùng PR thì luật chỉ thêm đỏ.

### 2.5 Sửa chỗ khai sai trước khi khoá

| Chỗ | Đang thế nào | Sửa | Nơi |
|---|---|---|---|
| S03 người gửi, tên, hội thoại | bộ thu ghi `null` khi thiếu, bảng đòi chữ; 30 ngày qua 0 bản gặp | cho phép `null` | bảng |
| S09 quỹ căn `duong`, `status` | bản 23/12 thiếu ở cả 42 trang; bộ nạp không đọc | thành không bắt buộc | bảng |
| S09 quỹ căn lời gọi hỏng | bộ thu ghi `payload: null` kèm `loi`, bảng đòi khối; chưa gặp | cho phép `null` chỉ khi `loi` có chữ | bảng, lệnh kiểm |
| S06 bù số | ghi mã tin dạng số, bảng đòi chữ; chưa có bản nào trong kho | bộ ghi viết chữ | bộ thu |
| S16 | bản ghi mang `source` khác tên thư mục; chưa có bản nào có mục | bộ thu ghi đúng tên thư mục | bộ thu |
| S09 ba loại, S06 `region` | văn bản và ghi chú nói khác bảng | sửa chữ | `DATA-CONTRACT.md`, ghi chú |

Bản thu S09 ngày 23/12 là raw bất biến và đã mang số 16, nên không thể chữa bằng cách sửa bộ thu: chỉ còn nới bảng.

### 2.6 Lỗi còn lại của BT3 ở AC-10

`cheTen` miễn che mọi tên có dạng `sNN-…`, kể cả tên không nằm trong bảng. Vì thế tên thư mục thật của S16 đời trước còn hiện khi tệp mô tả của bản ấy không đọc được. Lúc đo 22/12, 0 trên 72.312
tệp mô tả như vậy. Sửa: chỉ miễn khi tên là khoá của bảng nguồn hay của danh sách không thu. Với tên lạ dạng ấy chỉ thay trọn tên, không thay phần `s16` đứng đầu, để không che lây khoá hợp lệ.

### 2.7 CI

- Job mới `collector`: cài, kiểm kiểu, trọn `npm test`, rồi luật chỉ thêm so với nhánh gốc của PR (push vào main thì so với commit cha). Kho hôm nay chưa có job nào chạy test của khối thu.
- Job `pipeline` có sẵn chạy thêm test phía nạp và test bốn bộ ghi S06.
- Thử trước trên nhánh `ci-probe/**`. Ca chỉ chạy được trên máy Mac thì khai trong `scripts/ci-bo-qua.json`, kèm lý do.
- `scripts/suite-neu-doi.mjs`: vùng pipeline thêm `collector/contract/**`.
- `scripts/ranh-gioi/luat.json`, khoá `hop_dong_thu`: điền ba danh sách. Số 5 của bảng sáu số chuyển từ «chưa có» sang «có».

## 3. Bảng phủ ca

Cột «bản» là số bản thu, cột «loại có bản ghi thật» đếm trọn kho với nguồn dưới 60 bản, còn lại lấy mẫu 60 bản rải đều.

| Nguồn × phiên bản | Bản trong kho | Loại có bản ghi thật | Ai đọc phía sau | Trong vòng |
|---|---|---|---|---|
| S01 v1 | 15 danh sách, 43 chi tiết | `listing`, `listing-ref` | bộ nạp chung → listing, giá đêm trên cổng | mẫu, nạp |
| S01 v2 | 4 · 20 | cả hai | như trên | mẫu, nạp |
| S01 v3 | 3 · 0 | chỉ `listing-ref` | như trên | mẫu, nạp |
| S01 v4 | 67 · 184 | cả hai | như trên | mẫu, nạp, ghi (danh sách) |
| S01 v17 | 0 | chưa có | như trên, đọc thêm khối đặt phòng | mẫu từ bộ thu, nạp, ghi (chi tiết) |
| S02 v1 | 12 (hai bản ngoài khuôn) | bảng nhận mọi loại `v2-` | bộ biến đổi S02 → chỉ hiệu chuẩn | mẫu, nạp |
| S02 v2 · v3 | 3 · 3 | như trên | như trên | mẫu, nạp |
| S02 v4 | 51 | như trên | như trên | mẫu, nạp, ghi |
| S03 v1 | 3.025 | `post` | bộ nạp chung → bộ biến đổi S03 → tin rao | mẫu, nạp |
| S03 v3 · v4 | 2.825 · 24.278 | `post` | như trên | mẫu, nạp |
| S03 v6 | 34.047 | `post`, tải bù ảnh (35 bản, không có loại) | như trên, thêm ảnh | mẫu cả hai dạng, nạp, ghi (`post`) |
| S06 v1 | 761 (5.001.478 mục) | `ad` | bộ nạp S06 → bộ biến đổi S06 → tin rao | mẫu, nạp, ghi (hai bộ) |
| S06 v5 | 32 ở kho riêng | `ad` kèm người bán | bộ nạp S06, chỉ cập nhật người bán | mẫu, nạp, ghi (hai bộ) |
| s08-danh-muc v4 | 8 (170.817 mục) | `inventory_unit`, `inventory_unit` chi tiết, `project_catalog` | bộ nạp chung → danh bạ | mẫu cả ba, nạp, ghi |
| s09-danh-ba v15 | 6 | `danh-muc`, `toa`, `tang`, `khu-thap-tang`, `can-thap-tang` (hai dạng meta) | `import-s09-danh-ba` → danh bạ | mẫu cả năm, nạp |
| s09-danh-ba v16 | 11 | `quy-can` (hai dạng meta), `can-cao-tang` | như trên | mẫu cả hai, nạp, ghi (`quy-can`) |
| s10-bang-hang v4 | 486 | `stock_table`, `project_tree` | bộ nạp chung → danh bạ | mẫu, nạp, ghi |
| s10-bang-hang v8 | 1 | `stock_table` | như trên | mẫu, nạp |
| s16-thuoc-tinh v14 | 2 bản, 0 mục | chưa có dưới tên này; 107.047 mục cùng loại ở thư mục đời trước | `import-s16-chi-tiet` → danh bạ | mẫu từ bộ thu, nạp, ghi |

Đủ 21 cặp. 31 bộ nguồn × phiên bản × loại có bản ghi thật đều có mẫu.

| Chiều đổi | Giá trị | Phía bắt |
|---|---|---|
| Cấu trúc | bỏ phiên bản · bỏ loại · bỏ trường · thêm trường bắt buộc · đổi kiểu · nới kiểu · đổi tập giá trị | luật chỉ thêm |
| Bộ thu lệch | bỏ trường bắt buộc · thêm trường chưa ra phiên bản mới · đổi cách tính | test phía thu |
| Bộ nạp lệch | thôi nhận một phiên bản · đọc sai trường · đổi đơn vị | test phía nạp |
| Mẫu lệch | sửa mẫu hay giá trị vàng của phiên bản cũ · thiếu mẫu cho phiên bản mới | luật chỉ thêm, test bộ mẫu |

Ô bỏ:

- S04, tư liệu S03 trên Drive: ngoài phạm vi, vì không nằm trong bảng khuôn.
- S05 (tạm dừng), S07 (ngừng hẳn), `s09-du-an`, `s11-nn1-du-an`, `s17-thua-dinh-gia`, S16 đời trước: ngoài phạm vi, vì nằm ở danh sách không thu của BT3.
- `s03-ho-so` v7: ngoài phạm vi, vì chưa có bản thu nào và chưa có trong bảng.
- Bộ ghi của danh bạ S09 v15 và căn cao tầng v16: ngoài phạm vi phía thu, vì mã thu không nằm trong kho; phía nạp vẫn phủ.
- Bộ tải bù ảnh S03: ngoài phạm vi phía thu, vì là lượt một lần đã chạy xong; phía nạp vẫn phủ.
- `manifest.error`, tệp hỏng băm, mục lạ: ngoài phạm vi, vì test của BT3 và của từng bộ nạp đã có.

## 4. Chồng nhau với BT21 (PR 871, chưa gộp)

| Việc | BT21 | BT4 |
|---|---|---|
| Kiểm bản thu thật mới về | có: bản mới nhất và mọi bản trong 24 giờ | không |
| Kiểm mã bộ thu trước khi gộp | không | có, trên CI |
| Kiểm bước nạp đọc mọi phiên bản | không | có |
| Sửa bảng khuôn đang báo hỏng oan | không, ghi rõ «thuộc BT4» | có |
| Gắn vào lượt thu hay một lịch | không | không |

BT21 không sửa tệp nào trong `collector/`, chỉ gọi lệnh kiểm. Tệp cùng chạm: `PRODUCT-MAP.md`, `LO-TRINH.html` (máy sinh). Thứ tự gộp tuỳ ý. BT4 vào main thì ô «đúng khuôn» của S09 ở BT21 hết
lệch vì hai trường kia; test giả của BT21 bỏ trường `sourceId`, không đụng chỗ BT4 nới.

PR 827 (`tin-hieu-lan-thu`) cũng sửa `DATA-CONTRACT.md` và `api/server.ts`. BT4 chỉ sửa chữ ở mục S09, S03 của văn bản ấy; ai gộp sau thì lấy main.

## 5. Ai làm phần nào

| Phần | Làn | Đường giao |
|---|---|---|
| `collector/contract/**` (bảng, lệnh kiểm, bộ mẫu, luật chỉ thêm) | thu | qua LL |
| `collector/src/test/hop-dong-*.test.ts`, sửa `source` của S16 | thu | qua LL |
| Xuất hàm ghi ở bốn tệp S06, sửa mã tin của bộ bù số, test của chúng | thu | qua LL |
| `collector/docs/DATA-CONTRACT.md` | thu | qua LL |
| `pipeline/lib/hop-dong-thu/**`, `pipeline/tests/hop-dong-thu-nap.test.mjs` | sản phẩm | phiên này |
| `.github/workflows/ci-test.yml`, `scripts/suite-neu-doi.mjs`, `scripts/ranh-gioi/luat.json`, `scripts/ci-bo-qua.json` | sản phẩm | phiên này |
| Hồ sơ, phép đo | sản phẩm | phiên này |

Bộ nạp là tệp làn thu (`import-*`). Test phía nạp lộ ra bộ nạp không đọc được một phiên bản thì phần sửa cũng đi qua LL. Riêng bộ biến đổi S02 thuộc làn sản phẩm.
Hai làn làm song song được sau khi khuôn tệp mẫu ở §2.1 chốt; phía nạp cần bộ mẫu thật trước khi chấm.

## 6. Rủi ro

- Kho này công khai. Bộ mẫu dựng từ cấu trúc bản thật nên một chữ thật sót lại là lộ ra ngoài và không thu lại được. Ba lớp chặn: test bộ mẫu chỉ nhận
  giá trị thuộc bộ dạng giả hay tập đóng, chạy được ở mọi máy; một phép đo ở máy thu so mẫu với bản thật; và làn thu nộp bộ mẫu bằng commit trên máy, chưa đẩy, phiên này soát xanh rồi mới đẩy.
  Phép đo ấy soát lại mọi bản của bộ mẫu từng lên các nhánh công khai.
- Test của khối thu chưa từng chạy trên Linux. Nếu nhiều ca chỉ chạy được trên Mac thì số ca bỏ qua sẽ lớn; danh sách bỏ qua hiện trên PR để người xem.
- Bộ mẫu là một hai bản ghi mỗi loại, không thay được bản thu thật. BT21 giữ phần ấy.

## 7. Đặc tả UX

Bỏ: vòng không chạm giao diện.
