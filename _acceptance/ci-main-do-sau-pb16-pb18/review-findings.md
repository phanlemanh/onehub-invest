# Review findings: ci-main-do-sau-pb16-pb18 (round 1)

Diff đọc: 7180644e28da2d524bb8b61abb79c94da76e5e4f..8c4908635e41b378b6ffa439ede4b9a03ecfe61e (gồm 3946e924 và hai commit sau nó).

## Trong hợp đồng

- **Probe phá PB18 không chạy được trên test PB18 đã sửa (AC-2, E7)**
  Người dùng thấy gì: Không ai ngoài đội thấy gì. Nhưng phép thử chứng rằng data-api không lộ ngày sinh, giới tính và mã tài khoản nhắn tin nay hỏng ngay từ ô đầu, nên lỗ rò kiểu `to_jsonb` hay bỏ điều kiện nguồn hiển thị sẽ không còn bị bắt.
  Căn cứ: `data-api/test/lien-he-nguoi-ban.test.ts` dòng 28–29 nạp `scripts/lib/tier-a-source-names.mjs` theo `GOC` (gốc cây). Tệp này kéo `pipeline/lib/mask-source-names.mjs` và đọc `db/migrations`. Mảng `VUNG` của `_acceptance/data-api-lien-he-nguoi-ban-trong-tin/probes/pha.mjs` chỉ chép `data-api/{src,test,scripts,package.json,tsconfig.json,README.md}` và `pipeline/mappings.yaml`. E7 trên M5 cho `{"o":"goc","dat":false}` với ERR_MODULE_NOT_FOUND, rồi «pha: ô goc sai».
  file: `data-api/test/lien-he-nguoi-ban.test.ts`, `_acceptance/data-api-lien-he-nguoi-ban-trong-tin/probes/pha.mjs`
  severity: high
  Đề xuất: thêm `scripts/lib/tier-a-source-names.mjs`, `pipeline/lib/mask-source-names.mjs`, `db/migrations` vào `VUNG` của pha.mjs (cùng nếp chú thích đã có cho README và mappings.yaml), rồi chạy lại E6, E7.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa.

- **Test PB18 không nạp được ở bản data-api tách ra kho công khai**
  Người dùng thấy gì: Người dùng kho công khai onehub-data-api chạy `test/lien-he-nguoi-ban.test.ts` sẽ đỏ ngay khi nạp tệp, vì kho đó không có `scripts/lib`, `pipeline/lib`, `db/migrations` của kho mẹ.
  Căn cứ: dòng 28–29 nạp tệp ngoài `data-api/` lúc chạy. Trước bản sửa, tệp đã đọc `pipeline/mappings.yaml` theo `GOC` ở ca AC-7, nên phụ thuộc kho mẹ có từ trước; bản sửa làm nó thành lỗi ở mức tệp (mọi ca), không còn chỉ một ca.
  file: `data-api/test/lien-he-nguoi-ban.test.ts`
  severity: low
  Đề xuất: người quyết cùng việc `sync-public` (ngoài phạm vi theo contract); có thể cho overlay công khai thay tệp test hay bỏ qua có lý do khi thiếu `scripts/lib`.

- **Kiểu data-api khai tay trong test PB16 có thể trôi mà tsc không bắt**
  Người dùng thấy gì: Không có gì trên màn. Nếu data-api đổi chữ ký `traKhoa`, `bamKhoa`, `tienToKhoa` hay `KHUON_KHOA`, tsc của app vẫn xanh; lỗi chỉ lộ khi chạy PB16 trên DB thử (E3), mà CI thì bỏ qua cả tệp vì thiếu DATABASE_URL.
  Căn cứ: `app/tests/khach-api-ops.test.tsx` khai `type DaKhoa`, `type DaAuth` bằng tay và nạp mã data-api qua `ngoai(...)`. Đây là đánh đổi có chủ ý để sửa bản build Vercel (AC-3). Kiểu hiện khớp chữ ký thật (`traKhoa(db: Querier, keyHash: string): Promise<ApiKeyContext | null>`).
  file: `app/tests/khach-api-ops.test.tsx`
  severity: low
  Đề xuất: wont-fix, hoặc thêm một ca thuần (không DB) so `typeof` các hàm data-api với kiểu khai tay.
