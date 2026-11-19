# Thiết kế GT9: bài chỉ có ảnh thành tin S03

Ngày 19/11/2026. Hàng GT9 `bai-anh-thanh-tin-s03`, hạng T3. Bảng phủ ca: `_acceptance/bai-anh-thanh-tin-s03/phu-ca.md`.

## Vấn đề

Môi giới S03 hay đăng tin bằng ảnh chụp, không có chữ. Lượt đọc gộp hằng đêm đã đọc các ảnh này và lưu loại tin, giá, số phòng vào `silver_labels`,
nhưng chưa có bước nào đưa kết quả thành tin. Mạnh chốt «Tự vào kho» ngày 18/11 sau khi được báo phải sửa luật 7 và chấp nhận khoảng 4% tin sai.

## Luồng

```mermaid
flowchart LR
  A[Bài chỉ có ảnh chưa ghép] --> B{Công tắc bật?}
  B -- Tắt --> Z[Không làm gì]
  B -- Bật --> C[Tìm nhãn: của bài, hoặc qua băm tệp]
  C --> D{Đủ điều kiện?}
  D -- Không --> E[Ghi lý do vào sổ dấu vết]
  D -- Có --> F{Trùng tin chữ?}
  F -- Có --> E
  F -- Không --> G[Nối vào danh sách trước bước gom]
  G --> H[Bước gom, đối soát, ghi tin như mọi bài]
```

## Quyết định thiết kế

1. **Móc vào `transform-zalo.mjs` (lối A, giám sát chốt 19/11).** Lượt nạp 15 phút cho nghỉ mọi tin S03 không có trong lượt, nên một bên ghi riêng không sống được.
   Mô-đun `pipeline/lib/bai-anh-thanh-tin.mjs` làm toàn bộ việc. Tệp transform chỉ thêm một khối liền có chú thích mở và đóng, đặt ngay trước bước gom.
2. **Công tắc trong DB, mặc định tắt.** Bảng một dòng `s03_image_read_switch` (migration 119) giữ `enabled` và `from_date`. Bật là một bước áp riêng trong
   `ap-may-thu.md`, chỉ chạy sau khi hàng PL20 của P4 đo xong độ phủ gắn toà. Thiếu bảng thì coi như tắt.
3. **Sổ dấu vết.** Bảng `s03_image_post_reads` (migration 119) có một dòng cho mỗi bài đã xét: nhãn, model, phiên bản lời nhắc, băm tệp, phiên bản luật, kết quả, lý do.
4. **Đường rút hàng loạt là tắt công tắc.** Lượt nạp kế không còn bài ảnh trong danh sách, hàm đối soát có sẵn tự cho nghỉ tin chỉ gồm bài ảnh. Bật lại thì khoá dính trả đúng mã tin cũ.
5. **Không dựng khoá gom riêng.** Bài ảnh đi qua `repostKey` như mọi bài. Tên toà trong nhãn được chuyển vào `pr.ma` để hàng GT10 dùng tiếp.
6. **Chống trùng tin chữ là phép so trước bước gom.** Cùng người đăng hoặc cùng SĐT, cùng loại tin, giá lệch trong 2%, số phòng không mâu thuẫn thì bài ảnh không vào danh sách. Bài ảnh có cùng `repostKey` với một bài chữ cũng bị loại, nên không có tin trộn và nhãn model không bao giờ đổi giá trị của tin chữ.
7. **Một tệp một người đăng.** Các bài cùng nhãn dùng người đăng của bài sớm nhất để gom, nên đăng lại cùng tệp không sinh tin mới.
8. **Không gọi model, không tiền mới.** Mô-đun chỉ đọc nhãn đã có của `dg3-s03-v3`.
9. **Lỗi giữa lượt thì dừng cả lượt.** Đọc nhãn, đọc băm hay ghi sổ lỗi thì móc ném lỗi, giao dịch của transform hoàn lại, lượt 15 phút kế chạy lại. Không nuốt lỗi, vì danh sách rỗng sẽ làm đối soát cho nghỉ hàng loạt tin đọc từ ảnh.

## Điều kiện nhận

Bài được nhận khi nhãn `json_ok`, `listing_intent = offer`, có loại tin, có giá, `multi_unit` khác `yes`, và không rơi vào lý do chặn:

| Lý do | Luật xác định |
|---|---|
| `gia-phi-ly` | Thuê từ 1 tỷ hoặc dưới 1 triệu; bán trên 100 tỷ hoặc dưới 200 triệu |
| `khoang-gia-rong` | Giá cao hơn giá thấp quá 10% |
| `nghi-bang-tinh` | Giá không chia hết cho 10.000 đồng (bảng tính của chủ đầu tư ghi tới từng đồng) |
| `nghi-tien-giam` | Trích dẫn giá có «cắt» (trừ «cắt lỗ»), tiền giảm, hoàn lại, hỗ trợ |
| `nhan-xung-dot` | Các tệp của bài mang nhãn khác nhau |

## Người đọc đầu ra phía sau

Tin đọc từ ảnh đi qua đúng đường của tin chữ: gom GT5 và GT6, đóng dấu địa chỉ TG2, gán dự án, định vị, xếp hạng giá tốt, số mốc SM1. `sale_offers` là view mà các bước số giá và ô trên `/ops/data-flow` cùng đọc, nên không thể giấu tin khỏi số giá mà vẫn đếm được trên màn. Mạnh chọn lối 2 ngày 19/11: dòng tin ở máy thu, vẫn tính vào số giá, mức lệch của số giá công khai được đo ở AC-10.

## Sửa luật 7

`AGENTS.md`, ADR-0018 và ROADMAP §3 mục 57 mở đúng một ngoại lệ: nhãn đọc gộp của bài chỉ có ảnh S03 được thành tin qua bộ luật xác định, không qua duyệt tay. Mọi đường khác của luật 7 giữ nguyên.

## Đặc tả UX

Bỏ đặc tả UX và bước xem màn: hàng không thêm hay đổi màn nào, ô tin mới trên `/ops/data-flow` tự tăng theo dữ liệu.
