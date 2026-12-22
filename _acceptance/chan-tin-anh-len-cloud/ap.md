# HT69 chặn tin ảnh lên cloud — hồ sơ áp

Bốn bước, đúng thứ tự. Bước 1 trước khi gộp. **Gộp chính là áp bước 2**: lượt đồng bộ chạy mỗi 15 phút từ `main` của máy thu.
Từ giờ tới khi xong bước 2, không ai chạy lệnh dựng ảnh công khai. Không có migration. Mọi lệnh chỉ in số đếm.

| Bước | Ai chạy | Lời cần |
|---|---|---|
| 1. Đo lại trên DB máy thu thật | Dãy FX, giữ khoá `s4` | Không: chỉ đọc máy thu |
| 2. Gộp, lượt đồng bộ kế loại dòng | Giám sát gộp; lượt đồng bộ tự chạy | Chữ ký Cổng Bằng chứng (Hỏi-1, 21/12) |
| 3. Một lượt đếm chỉ đọc trên cloud | Dãy FX | Đã có ở Hỏi-1, đúng một lượt |
| 4. Dọn tệp trên thùng công khai | Dãy FX | **Chờ một lời riêng của Mạnh**, kèm số thật và tệp sao lưu |

## Bước 1 — đo lại trước khi gộp

- **Lệnh**, từ worktree của nhánh (`main` chưa có tệp): `node pipeline/scripts/do-tin-anh-len-cloud.mjs --db oneinvest` (giao dịch chỉ đọc).
- **Số chạy thử** (bản chép 20/12): `media_public` 7.823 → 7.624, bớt 199; `offer_area_band` 581 → 581.
- **Đạt**: thoát 0, «còn sót 0», «tin thường mất 0» ở cả hai bảng. Số tuyệt đối đổi theo ngày; lệch hai điều kiện ấy thì không gộp.
- **Sao lưu, lùi**: không cần, lệnh không ghi.

## Bước 2 — gộp, lượt đồng bộ kế loại dòng

- **Lệnh**: không lệnh tay. Sau khi `main` về máy thu, lượt `cloud-sync` kế đọc bộ lọc mới và xoá các dòng ấy trên cloud.
- **Sao lưu trước**: không cần. Dòng trên cloud là bản chép; bản gốc còn nguyên ở máy thu.
- **Kiểm sau**: `pipeline/logs/cloud-sync.log` có dòng `sync xong … leak gate PASS`, số `media_public` bằng cột «sau» của bước 1.
- **Lùi**: đảo PR rồi gộp; lượt đồng bộ kế đưa dòng trở lại. Cách lùi này hết hiệu lực sau bước 4.
- **Người dùng thấy gì**: không gì. Tin ấy vốn không có trên cloud, nên ảnh của nó không hiện ở đâu.

## Bước 3 — một lượt đếm chỉ đọc trên cloud

- **Lệnh**: một câu, qua đường quản trị đang dùng cho cloud:

  ```sql
  SELECT 'media_public' AS bang, count(*) AS dong, count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM sale_offers o WHERE o.offer_id = p.resource_record_key)) AS khong_tin FROM media_public p
  UNION ALL
  SELECT 'offer_area_band', count(*), count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM sale_offers o WHERE o.offer_id = b.offer_id)) FROM offer_area_band b;
  ```

- **Đạt**: `khong_tin` = 0 ở cả hai bảng. Khác 0 thì dừng, báo giám sát, không tự sửa.

## Bước 4 — dọn tệp trên thùng công khai (CHỜ LỜI RIÊNG CỦA MẠNH)

Chữ ký Cổng Bằng chứng **không** phủ bước này. Xoá tệp trên thùng là không lùi được. Chạy từ `main`, dưới khoá `s4` vì ghi DB máy thu.

1. Đếm, không xoá: `node pipeline/scripts/don-anh-tin-anh.mjs`. Bản chép 20/12: 199 dòng, 193 tệp chỉ của tin ảnh, 6 tệp dùng chung với
   tin khác (giữ lại).
2. Đưa số thật cho Mạnh, xin lời riêng.
3. Có lời thì chạy, sau khi nạp ba biến của thùng (`set -a; . ~/.oneinvest/anh-cong-khai.env; set +a`; thiếu biến thì lệnh tự dừng):

   ```bash
   node pipeline/scripts/don-anh-tin-anh.mjs --loi-manh "<nguyên văn lời Mạnh>" --sao-luu "$HOME/.local/share/onehub/don-anh-tin-anh" --dich supabase
   ```

- **Lệnh tự từ chối** khi thiếu lời, khi thư mục sao lưu không ghi được hay nằm trong kho, khi sổ đồng bộ hỏng hoặc cho thấy cloud còn
  dòng của tin ảnh (tức bước 2 chưa xong).
- **Sao lưu**: tệp JSON có băm, chứa trọn các dòng `media_public` sắp xoá và dòng sổ kiểm trỏ về chúng. Không chứa bản thân ảnh; ảnh gốc
  còn ở kho thô của máy thu.
- **Lùi**: tệp trên thùng không khôi phục được; bộ dựng ảnh tự làm tệp mới khi tin hết là tin ảnh. Từ tệp sao lưu chỉ khôi phục dòng mà
  tệp còn trên thùng; khôi phục dòng của tệp đã xoá thì tin khác cùng ảnh sẽ trỏ vào tệp chết.
- **Đứt giữa chừng**: lệnh in đường tệp sao lưu trước khi xoá. Đứt sau dòng «đã xoá … dòng media_public» thì thay `--sao-luu <thư mục>`
  bằng `--tiep <tệp sao lưu>`; đứt trước đó thì chạy lại nguyên lệnh. Dùng nhầm cách thì lệnh từ chối và chỉ cách đúng.
- **Không chạy cùng lúc** với lệnh dựng ảnh công khai: hai lệnh có khoá chung, lệnh sau tự dừng.
- **Kiểm sau**: thoát 0; số tệp đã xoá bằng số «tệp chỉ của tin ảnh» ở mục 1; chạy lại lệnh đếm, được 0 dòng.
