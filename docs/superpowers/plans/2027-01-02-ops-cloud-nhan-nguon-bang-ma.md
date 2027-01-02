# TV19 nhãn nguồn bằng mã: kế hoạch thi công

Thiết kế: `docs/superpowers/specs/2027-01-01-ops-cloud-nhan-nguon-bang-ma-design.md`. Hợp đồng: `_acceptance/ops-cloud-nhan-nguon-bang-ma/contract.md`.

**Mục tiêu:** ba trang Nguồn, Thu thập, Chất lượng của Ops trên cloud không gửi tên nguồn thật xuống trình duyệt ở HTML, dữ liệu kèm trang và tệp JS.

**Ràng buộc:** không sửa `app/src/lib/collections-queries.ts`, `queries.ts` và JSON của `/api/v1/ops/collections`. Chữ trên màn giữ nguyên trừ câu mô tả trang Nguồn
trên cloud. Trang Nguồn của máy thu vẫn hiện tên thật. Tệp mới không mang tên nguồn: phép đo lấy tên từ `sourceRegistrySeeds()`.

## Việc 1. Bộ dựng trang và bản chụp trước

- `app/tests/helpers/dung-trang-ops.mjs`: `dungBaTrang({ lop, cheDo, tin, pha })` chạy một tiến trình con, dựng ba trang bằng pool giả với giờ cố định. `lop`: `html` |
  `du-lieu`. `cheDo`: `cloud` | `may-thu`. `tin`: `moi` | `cu` | `chua-co`. Câu SQL lạ, cột thiếu so với câu SELECT, khoá thiếu so với bộ dựng bản tin đều vào `loi`.
- `_acceptance/…/rang/chu-truoc.json`: chữ nhìn thấy của ba trang trên mã main, chụp trước khi sửa; `rang/so-chu.mjs` so lại.
- `rang/so-ca-main.json`: số ca của chín bộ kiểm cũ trên main, đo trên M5; `rang/bo-kiem-cu.mjs` so lại.

## Việc 2. Test đỏ

- `app/tests/ops-ma-nguon-dom.test.tsx`: TV19-AC-1 tới AC-6. Trên mã main phải đỏ ở AC-1, AC-2, AC-4.

## Việc 3. Đổi khoá ở biên máy chủ

- `app/src/components/ops/ma-nguon-hang.ts`, hàm thuần dựng đối tượng mới: `flowRows`, `cloudFlowRows`, `coverageRows`, `comparisonRow`, `s02MarketRows`.
- Đổi id cột, tên trường, tên thành phần ở `collections-tables.tsx`, `quality-tables.tsx`, `collections/sync-activity.tsx`, `pipe-panels.tsx`, `attention-list.tsx`,
  `cloud-attention.ts`, `collections-view.tsx`, `collections-content.tsx`, `app/ops/quality/page.tsx`.

## Việc 4. Trang Nguồn và tệp JS

- `sources-content.tsx`: câu mô tả mới ở nhánh cloud; phần quản trị chuyển sang `phan-quan-tri.tsx`, nạp bằng `next/dynamic`.
- `lib/dq-labels.ts`: mẫu chữ mang tên S02 đổi thành mẫu chung.
- Dựng bản production rồi quét tệp JS của ba trang.

## Việc 5. Bên đọc khoá cũ

- Test cũ, hai script smoke, `scripts/check-portal-compliance.mjs` mục 14, `.claude/skills/onehub-ui/data-color.md`. Chỉ đổi khoá, không đổi số ca.

## Việc 6. Kiểm và giao chấm

- `npx tsc --noEmit`, `npm run lint`, `npm run build`, soát tên, commit, hợp đồng sang `implemented`, xin khe M5.

## Chỗ dễ sai, đã có ca giữ

- Hàm đổi khoá rải cả hàng cũ vào hàng mới: E2 đỏ vì tên trường cũ còn trong dữ liệu kèm trang.
- Đổi chỗ hai trường: E6b đỏ vì mỗi trường mang một số riêng.
- Khối mới thêm vào trang mà quên đo: E2 đỏ vì câu SQL lạ.
- `null` ở bảng bảy ngày trên cloud thành 0: E6b có một ngày ngoài khối, ô phải là «—».
