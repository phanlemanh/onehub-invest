---
slug: trang-du-an-invest
at: 2026-12-04T20:08:54Z
route: http://localhost:3465/vn/hanoi/projects/vinhomes-smart-city
material: real-components
context: host-embedded
context_scenes: []
reaction: nac-1 (ghim)
options:
divergence: skipped — trang theo khuôn một-cột-cuộn của Trang tin, chỉ một hướng hợp lý trong danh mục onehub-ui
ds_skill: reui
states: [day-du, khong-toa-co-huy-hieu, trong-cho-thue, dang-tai, loi, 404]
breakpoints: [mobile-390, desktop-1280]
themes: [light, dark]
patched: 0
deferred: 3
---
# design-pass — trang-du-an-invest

Bản bấm được chạy trong vỏ thật của Invest (route thật, PortalShell, thẻ tin `OfferCard` thật), ruột là dữ liệu proto: hồ sơ
dự án theo số đếm DB máy thu 04/12, tin rao là tin GIẢ dựng bố cục (không người bán thật). S3 thay bằng loader rồi xoá tệp proto.

## Ma trận capture

| state | breakpoint | theme | file |
|---|---|---|---|
| day-du (có toà, không huy hiệu) | desktop-1280 | light | evidence/design-pass/01-day-du-sang-1280.jpg |
| khong-toa-co-huy-hieu («Đang mở bán») | desktop-1280 | light | evidence/design-pass/02-khong-toa-co-huy-hieu-1280.jpg |
| trong-cho-thue (nút sang tin bán) | desktop-1280 | light | evidence/design-pass/03-trong-cho-thue-1280.jpg |
| day-du, đầu trang | mobile-390 | dark | evidence/design-pass/04-toi-390-dau.jpg |
| day-du, khối Toà và tin | mobile-390 | dark | evidence/design-pass/05-toi-390-toa-tin.jpg |
| dang-tai (Skeleton đúng lưới) | desktop-1280 | light | evidence/design-pass/06-dang-tai.jpg |
| loi | desktop-1280 | light | evidence/design-pass/07-loi.jpg |
| 404 (slug không có hồ sơ) | desktop-1280 | light | evidence/design-pass/08-404.jpg |

Đã bấm thử: Bán | Cho thuê đổi sang `?kind=rent#tin`, dòng đếm thành «377 tin cho thuê · trang 1/16»; slug đúng mà sai thị
trường (`/vn/hcmc/projects/vinhomes-smart-city`) về `/vn/hanoi/projects/vinhomes-smart-city`.

## Cảnh ngữ-cảnh

- Không cần: `context: host-embedded` — trang render trong vỏ Invest thật.

## Findings

### Nhóm 1 — vá-được-trong-từ-vựng-token (đã vá tại chỗ)

- Không có.

### Nhóm 2 — đòi-đổi-DS/component (chờ Gate 1)

- Điện thoại: bốn ô số xếp một cột, chiếm trọn màn đầu; `StatTiles` dùng chung nên đổi lưới hai cột là việc ngoài hàng.
- Khối Toà trống chưa có nút (ReUI muốn mỗi vùng trống một hành động); chưa có đích hợp lý, giữ chữ giải thích.
- Ô lỗi ở ảnh 07 là Alert minh hoạ; bản thật dùng `RegionError` có nút «Thử lại».
