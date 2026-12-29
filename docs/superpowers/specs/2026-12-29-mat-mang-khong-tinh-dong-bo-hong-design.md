# HT115 mất mạng không tính đồng bộ hỏng: thiết kế

Mã đọc ở `origin/main` 31eda2287 và nhánh PL22 (`feat/duong-theo-tung-tin`). Số đếm từ `cloud-sync.log` của máy thu, chỉ đọc, tới 20:25 ngày 29/12. Giờ ghi theo giờ VN. Chưa viết mã.

## 1. Sáng 29/12

| Mốc | Số đo |
|---|---|
| 07:21–11:24 | 14 lượt liền không tới được cloud, đều dừng ở pha đọc danh mục, chưa gửi dòng nào |
| 11:43–11:58 | lượt đầu khi có mạng lại: chép trọn, 898 giây, vì «lượt trước hỏng ở pha catalog» |
| từ 12:16 | mọi lượt đều đạt, tăng dần, 69–84 giây |
| 20:25 | thước «Đồng bộ cloud» vẫn đỏ |

Thước đỏ vì luật thứ hai của HT85: từ hai lượt tăng dần hỏng trong 24 giờ. Không có lượt hỏng mới thì nó tự hết khoảng 11:06 ngày 30/12.

**Lý do thật không nằm trong dòng hỏng.** `sync-cloud` chỉ in `fetch failed`. Bước đẩy số liệu vận hành chạy ngay sau, đi tới một máy chủ khác, in lý do của nó: 7 lần hết giờ kết nối, 7 lần chứng chỉ hết hạn. Vì vậy hàng này nói «không tới được cloud», không nói «mất mạng».

## 2. Luật hôm nay và chỗ sai

- **Đếm** (`demTangDanHong`): miễn lỗi ở pha gửi, không miễn lỗi ở pha đọc danh mục. Pha đọc danh mục đứng trước pha gửi nên càng chắc chắn là chưa ghi gì.
- **Cờ** (`hongDeLaiCo`): mọi lỗi ở pha `catalog` và `gate` để cờ, lượt kế chép trọn.
- **Cổng soát sau tráo**: `mgmtExec` thử lại 429, 502, 503, 504. Mã 500, 544 hay đứt kết nối thì lượt hỏng ngay, kèm cờ chép trọn. Lúc này cloud đã ghi xong và sổ đã khớp, nên chép trọn không sửa được gì.

Từ 23/10 có 3.462 lượt, 3 lượt tráo xong rồi hỏng ở cổng soát: một lượt mã 500 (30/11), hai lượt quá 45 giây (07/12, 18/12). Cả ba lần lượt kế đều đạt.

## 3. Phần nhận từ HT39

HT39 «cổng soát sau tráo thử lại» gộp vào đây, giám sát phán 29/12. Lý do: chỉ 3 trên 3.462 lượt hỏng ở đó, và hậu quả của chúng đúng là hai hậu quả hàng này gỡ. Bỏ vế `gate_ok`: thước của HT27 và HT85 đã đỏ khi lượt kế cũng hỏng, còn lượt kế đạt thì chính nó đã soát lại toàn cloud.

## 4. Bảng phủ ca

Số trong ô là số lượt trong nhật ký 23/10–29/12. «Để cờ» nghĩa là lượt kế chép trọn. «Đếm» là tính vào luật hai lượt trong 24 giờ; luật hai lượt liền không đổi và áp cho mọi ô.

| Pha | Cloud không trả lời gì | Cloud trả lỗi máy chủ (429, 5xx) | Cloud trả lời có lỗi thật |
|---|---|---|---|
| Đọc danh mục | 16 lượt. Hôm nay: đếm, để cờ. **Mới: không đếm, không cờ** | 1 lượt (502). Giữ: đếm, để cờ | 10 lượt (câu lệnh quá hạn, 05/12). Giữ |
| Soát trước khi gửi | 0 lượt. **Mới: không đếm, không cờ** | 3 lượt (500, 500, 544). Giữ | 0 lượt; có vi phạm thì giữ |
| Gửi, tráo | HT85 và HT113 lo. Giữ | giữ | giữ |
| Soát sau tráo | 0 lượt. **Mới: thử lại** | 1 lượt (500). **Mới: thử lại** | 0 lượt; có vi phạm hay có mã lỗi của DB thì hỏng ngay, đếm, để cờ |
| Soát sau tráo, hết ba lần thử hay quá 45 giây | 2 lượt quá 45 giây. **Mới: vẫn hỏng, vẫn đếm, không cờ** | như bên trái | cơ sở dữ liệu cắt câu soát vì quá hạn (57014): 0 lượt. **Mới: không thử lại, vẫn hỏng, vẫn đếm, không cờ** |
| Đã thấy vi phạm, rồi câu sau của cùng lần không được trả lời | 0 lượt. Hôm nay vi phạm bị mất khỏi dòng hỏng. **Mới: vi phạm thắng: hỏng ngay, nêu tên, đếm, để cờ** | như bên trái | như bên trái |

Ai đọc kết cục phía sau: lượt kế (`chonKieu`), thước «Đồng bộ cloud», kho cảnh báo (`xet-job.mjs`), lệnh đo nhịp, đuôi nhật ký của trang vận hành.

Vì sao mã 429, 5xx trước khi gửi giữ như hôm nay: hai tháng có 4 lượt, và ca đã ký `HT85-AC-4/pha` cấy đúng mã 429 ở pha danh mục rồi đòi lượt kế chép trọn. Miễn thêm nhóm này là đổi một phép đo đã ký mà lợi gần bằng không.

## 5. Thiết kế

1. **Một chỗ phân loại lỗi.** `mgmtExec` gắn vào lỗi một dấu: không nhận trọn câu trả lời (kèm mã, ví dụ `CERT_HAS_EXPIRED`), hay lỗi máy chủ (429, 5xx mà thân không mang mã lỗi của DB). Lỗi không có dấu xử như hôm nay. Máy không đoán từ chữ, trừ dòng `fetch failed` ở pha danh mục của nhật ký cũ.
2. **Trước khi gửi**, lỗi mang dấu thứ nhất không để cờ. Dòng hỏng thêm mã lý do và chữ «chưa gửi gì». Cờ do lỗi trước để lại thì còn nguyên.
3. **Thước** bỏ các lượt ấy khỏi phép đếm 24 giờ, và in số lượt ấy trên dòng của nó, cả khi đang «ổn».
4. **Cổng soát sau tráo** chạy lại trọn bộ câu soát tối đa hai lần nữa, cách 2 rồi 4 giây, khi lỗi mang một trong hai dấu. Mọi lần thử và thời gian chờ nằm chung trong trần 45 giây đã ký; hết trần thì không mở lần thử mới. Mỗi lần thử lại in một dòng cảnh báo.
   **Vi phạm đã thấy luôn thắng.** `leakGate` hôm nay gom vi phạm vào một danh sách rồi trả về ở cuối; câu sau ném lỗi thì danh sách ấy mất. Sửa đúng chỗ này: lỗi ném ra mang theo danh sách đã gom, kể cả khi trần 45 giây cắt giữa chừng. Danh sách khác rỗng thì lượt hỏng ngay, nêu vi phạm, để cờ, không thử lại. Các câu soát giữ nguyên.
5. **Không được trả lời kịp** (hết ba lần, hết trần, hay cơ sở dữ liệu cắt vì quá hạn) và chưa thấy vi phạm: lượt hỏng, mã 1, vẫn đếm; không để thêm cờ, lượt kế tăng dần và soát lại toàn cloud. Quá hạn thì không thử lại trong lượt, vì cloud đang quá tải. Trần 45 giây là hẹn giờ ở máy thu, không phải hạn của cơ sở dữ liệu, nên hai ca này khác nhau và đo riêng.
6. **Đường đẩy riêng của PL22** dùng cùng cổng soát, cùng cách phân loại: cổng soát không trả lời thì không để cờ, có vi phạm thì để cờ.

**Vì sao không che lỗi thật:**

- Hai lượt liền hỏng vẫn đỏ, dù lý do gì. Mất mạng kéo dài vẫn báo sau khoảng 40 phút.
- Lượt tăng dần chỉ chạy khi mã lượt và số dòng trên cloud khớp sổ; lệch thì tự chép trọn. Hàng này không đổi phép so ấy.
- Lượt chép trọn 03:00 vẫn chạy mỗi ngày.

**Cái giá:** mạng chập chờn, cứ một lượt hỏng lại một lượt đạt suốt cả ngày, thì thước không đỏ nữa. Khi ấy dữ liệu trên cloud trễ thêm khoảng 20 phút mỗi lần, và dòng thước nêu số lượt.

**Không cứu được:** hai lượt quá 45 giây cũ vẫn sẽ hỏng, vì thử lại nằm trong chính 45 giây ấy. Lúc đó cổng soát mất khoảng 25 giây, nay p50 7,9 giây và dài nhất 14,4 giây trên 84 lượt tăng dần.

## 6. Phát lại nhật ký thật

Chạy thước của main trên nhật ký thật, từng phút một, rồi bỏ các lượt không tới được cloud khỏi phép đếm 24 giờ:

| Khoảng | Luật hôm nay | Luật mới |
|---|---|---|
| 29/12 | đỏ từ 07:40 tới 20:25, còn tiếp | đỏ 07:40–11:58 |
| 05/12 17:00 – 07/12 01:00 (cloud quá tải thật) | đỏ tới 21:52, rồi 00:22–12:06 | y hệt |

## 7. Ranh giới

Sửa: `pipeline/sync-cloud.mjs` (`mgmtExec`, `hongDeLaiCo`, `leakGate` phần giữ vi phạm, đoạn cổng soát sau tráo, chỗ bắt lỗi của đường đẩy riêng), `scripts/check-freshness.mjs` (phép đếm 24 giờ, phần đọc dòng hỏng, dòng in). Thêm: `pipeline/sync-cloud-khong-toi-pg.test.mjs`, ca mới trong `pipeline/sync-cloud.test.mjs` và `scripts/cloud-sync-hong.test.mjs`, fixture trong `scripts/fixtures/dong-bo-tang-dan/`, máy chủ giả trong `pipeline/tests/cum-cloud.mjs`, `pipeline/test-nua.json`. Tài liệu và tệp máy sinh: thiết kế này, thư mục hồ sơ này, `docs/plan/lo-trinh.json`, `LO-TRINH.html`, `PRODUCT-MAP.md`, `_acceptance/so-gioi-han.tsv`, `docs/ops/runtime-map.md`.

**Mốc so của mọi phép đo** là commit `main` lấy vào nhánh gần nhất, ghi ở `probes/khoang.txt`. Lấy `main` lần nữa thì cập nhật mốc trong cùng commit gộp; thay đổi của hàng khác không bao giờ nằm trong khoảng so.

Không đổi: câu SQL tráo, hạn và cách chờ ở bước tráo (HT113), cách chọn kiểu lượt, sổ băm, luật hai lượt liền, trần 45 giây, các câu của cổng soát, lịch.

Viết mã sau PL22, NB2, HT107 và lượt đẩy đầu của NG5. Không làm song song với HT113.
