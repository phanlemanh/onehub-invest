# Đường lên cloud của phát biểu căn (AC-7)

Dò ngày 22/12 trên cụm dựng từ mọi migration của kho: đọc danh sách `FILL` của `pipeline/sync-cloud.mjs` (37 mục), lần ngược phụ thuộc của view tới bảng
`field_assertions`, rồi đọc từng câu và các hàm dựng bảng chiếu.

| Mục trong danh sách đẩy | Đọc phát biểu qua | Có nhận số bù `ttc-*`? |
|---|---|---|
| `registry_units` | `v_chieu_units`, bốn trường của căn | **Có trước 181**, sau 181 không |
| `registry_buildings`, và `registry_building_names`, `registry_code_hashes`, `registry_building_listing_counts` dựng trên nó | `v_toa_l4`, loại nhà của căn | **Có trước 181** (cả toà rời bản chiếu), sau 181 không |
| `offer_area_band` | phát biểu của tin | Không: chỉ ba luật `dtsr-*` |
| `offer_registry_link`, `project_public_profiles` | `offer_project`, `offer_building`, `offer_unit` | Không: chỉ phát biểu của bài S03, S05, S06 |
| 29 mục còn lại | không đọc phát biểu của căn | Không |

Ngoài danh sách đẩy: `v_node_attributes` chỉ đọc phát biểu của dự án, phân khu; `push-ops-facts.mjs` không đọc phát biểu của căn. `v_unit_thuoc_tinh` có hai bên
đọc, trang Danh bạ ở máy thu và lệnh `dien-tich-suy-ra.mjs --doi-chieu-danh-muc`. Lệnh sau chỉ chạy tay, không nằm trong lịch nào; nó so trung vị diện tích của toà
với dải suy ra và có thể mở một thẻ duyệt ở máy thu, không ghi giá trị của căn.

## Lượt đồng bộ nhầm 17:08 ngày 22/12 (giờ VN)

Kết luận từ nhật ký đồng bộ của máy thu và chữ trong `pipeline/sync-cloud.mjs`, không đọc cloud: lượt nhầm **không đổi dòng nào ở các bảng cổng đang đọc**.

| Câu hỏi | Trả lời | Căn cứ |
|---|---|---|
| Lượt nhầm có tới bước thay dữ liệu không? | Không | Nó sống 144 giây (10:08:24.758Z đến 10:10:49Z). Bước thay chỉ bắt đầu sau khi nạp xong mọi dòng. Trong 763 lượt trọn có nhật ký từ 05/12, lượt nhanh nhất cần 354 giây để tới đó; 116 lượt từ 20/12 cần ít nhất 548 giây |
| Có để lại dòng nạp dở ở vùng nạp riêng không? | Không rõ đã nạp chưa; nếu có thì đã bị dọn | Vùng nạp tách theo mã lượt nên không lượt nào khác dùng nhầm, và cổng không đọc được vùng này. Mỗi lượt xoá dòng nạp quá 2 giờ ở bước đầu; lượt 12:26:07Z là lượt đầu sau mốc đó và chạy trọn |
| Lượt theo lịch chồng giờ với nó có hỏng không? | Không | Lượt 10:09:05Z chạy trọn, xong 10:24:46Z, 2.252.488 dòng ở 31 bảng, bộ soát rò đạt |
| Lượt kế sau đó? | Chạy trọn | Lượt 10:49:37Z xong 11:04:08Z, 2.252.612 dòng ở 31 bảng, bộ soát rò đạt. Mười một lượt trọn tiếp theo tới 17:40Z đều đạt, không lượt nào hỏng |
| Số dòng trên cloud có khớp máy thu không? | Khớp lúc thay | Trước khi thay, giao dịch so số dòng đã nạp của từng bảng với số đọc ở máy thu, lệch một bảng là huỷ cả lượt; rồi thay trọn từng bảng bằng đúng các dòng ấy |

Giới hạn: đây là suy ra từ nhật ký và mã, chưa ai đếm trực tiếp trên cloud.
