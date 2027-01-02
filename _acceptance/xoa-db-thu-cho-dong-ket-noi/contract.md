---
schema_version: 1
feature: "Bài kiểm đã đạt không còn bị tính là hỏng vì DB thử bị xoá khi kết nối chưa đóng xong"
slug: xoa-db-thu-cho-dong-ket-noi
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2027-01-02T04:05:51Z
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2027-01-02-xoa-db-thu-cho-dong-ket-noi-design.md
---

# Acceptance Contract: xoa-db-thu-cho-dong-ket-noi

## Context

Hàng nền HT134, chỉ mã kiểm thử. Lượt CI 53237411368 (02/01/2027) đỏ ở `thuoc-tinh-can-giu-cho.test.tsx` dù cả hai ca trong tệp đều đạt: máy chủ cắt một
phiên còn đóng dở (57P01), lỗi rơi ra sau khi ca đã xong và node:test tính cả tệp là hỏng.

Cách hỏng, đã chứng trên máy chủ giả (`discovery/thu-vien.mjs`): `pool.end()` của thư viện báo xong ngay khi gửi lời đóng, lúc ấy phiên phía máy chủ còn mở;
`xoaDbThu` chạy `DROP DATABASE … WITH (FORCE)` ngay sau đó nên cắt đúng các phiên ấy. `client.end()` thì chờ đóng xong, không hở.

Tái hiện trên Postgres thật ở M5 (`discovery/SO-DO-M5.md`): lời đóng trễ 300 ms thì 10/10 vòng đỏ 57P01, client cùng độ trễ 0/10. Cách sửa: câu xoá đầu bỏ FORCE để
Postgres tự chờ phiên đóng (tối đa 5 giây, có sẵn trong máy chủ); hết hạn mới cắt phiên. Nối thẳng đỏ 0/200 nên tỉ lệ đỏ thật không đo được; hàng này chứng cách hỏng đã hết, không chứng CI sẽ hết mọi ca đỏ may rủi.

## Criteria

- **AC-1** Given một pool vừa `end()` mà máy chủ nhận lời đóng trễ 300 ms, When xoá DB thử, Then không lỗi nào rơi ra ngoài; bản trước khi sửa phải đỏ 57P01 ở
  đúng ca ấy.
- **AC-2** Given một hay nhiều DB còn kết nối không ai đóng, When xoá DB thử, Then DB nào cũng được xoá, mỗi DB trong 7 giây, và mỗi DB có một dòng nêu tên cùng số
  phiên còn mở lúc hết hạn. Lỗi khác thì ném ra, không cắt phiên.
- **AC-3** Given mọi phiên đã đóng, When xoá DB thử, Then không chậm hơn cách cũ quá 100 ms (trung vị 15 lần).
- **AC-4** Given bốn tệp test của app vừa dùng pool vừa xoá DB thử, When chạy trên cụm dùng một lần, Then bốn tệp xanh, đủ số ca như trên main, không sót DB thử.
- **AC-5** Given bộ kiểm của hồ sơ `db-thu-khong-treo`, When chạy lại mà không sửa dòng nào của nó, Then vẫn đạt: mở lần lượt, xoá hết rồi mới báo lỗi, hết giờ thì tự thoát.

## Coverage

- Trục phiên lúc xoá: đã đóng hết (AC-3) · đang đóng dở (AC-1) · không ai đóng (AC-2). Trục loại kết nối: pool (AC-1, AC-4) · client, chỉ đo ở bước dò vì thư
  viện đã chờ. Trục nơi gọi: `xoaDbThu` trực tiếp (AC-1, AC-4) · qua `khoDbThu().dong()` (AC-2 ba DB, AC-5).

## Out of scope

- Các lệnh `DROP … WITH (FORCE)` tự viết ngoài `xoaDbThu`, gồm ba tệp test của data-api có dùng pool. Chưa thấy chúng đỏ vì lỗi này.
- Câu xoá ở đầu `taoDbThu`: lúc ấy chưa có kết nối nào của lượt.
- Ca `VH6-AC-9g` đỏ cùng lượt CI: lỗi khác, của hàng VH6 (giám sát báo đã có phiên sửa).
- Phép đo E3 của HT119: hàng HT135 «danh sách tệp của E3», lý do ở sổ quyết định.

## Notes

- Hàng nền, miễn số trên màn. Không chạm mã sản phẩm, migration hay cloud.
- 25 hồ sơ có `paths` phủ `pipeline/scripts/db-thu-dbv.mjs` (đếm 02/01, gồm cả phủ bằng `pipeline/**`) sẽ thành cũ tới đợt ghim lại.
- Ngoài-2 (máy định tuyến 2027-01-02, đề xuất S4 known-limits): Nếu chạy lại bước lấy số mốc trên sai máy hoặc lúc máy thử đang hỏng, số mốc đã lưu bị xoá trắng và lần kiểm sau báo hỏng dù mã vẫn đúng. — `_acceptance/xoa-db-thu-cho-dong-ket-noi/discovery/luot-thu.sh`
- Known limits — chọn ở Cổng Bằng chứng 2027-01-02:
  - Ngoài-2: chạy lại bước lấy số mốc trên sai máy, hoặc lúc máy thử đang hỏng, thì số mốc đã lưu bị xoá trắng và lần kiểm sau báo hỏng nhầm; lấy lại bản mốc đã lưu là xong.
- Ngoài-1 và Ngoài-3 tách thành hàng HT136 «bài đo DB thử báo thật» (Mạnh chọn ở Cổng Bằng chứng 2027-01-02, giám sát cấp mã).
