# GT21 gom tin thuê cùng căn — kế hoạch thi công

> Làm tuần tự trong phiên thợ (superpowers:executing-plans). Mỗi bước: test đỏ trước, mã sau, commit.

**Mục tiêu:** màn Căn giá tốt của Ops gom tin thuê S03 cùng căn khi có bằng chứng gọi tên được; tin bán gom thêm nhờ ảnh chung và mã trục.

**Cách làm:** giữ hàm gom của GT19, thêm trường vào `TinGom` và hai dấu nhận. Bộ đọc nhận loại tin. Bước xếp hạng gọi phần gom hai lần, mỗi lần một điểm lưu. Không đổi schema.

**Thiết kế:** `docs/superpowers/specs/2026-12-30-gom-tin-thue-cung-can-design.md` · **Hợp đồng:** `_acceptance/gom-tin-thue-cung-can/contract.md`

## Ràng buộc chung

- Giá 5%, m² 3%, chữ 0,8 và bảy dấu loại của GT19 giữ nguyên. Tỉ lệ nhóm sai tối đa 10%, không nới.
- Không sửa `transform-zalo.mjs`, `dvhc.mjs`, `sync-cloud.mjs`, `db/migrations/**`. Test GT19 `nhom-cung-can.test.mjs` không sửa một chữ.
- Không chữ bài, tên, SĐT, mã thật trong test, probe, hồ sơ. Lệnh chạm DB chỉ chạy trên M5.

## Chỗ dễ sai cần người soát để ý

1. Mốc thời gian (`LS2026`) chuyển từ mã căn sang mã môi giới mà quên lọc thì gom nhầm mọi bài cùng ghi một mốc.
2. Ảnh dùng tràn phải đếm trên mọi tin S03, kể cả tin không nhãn.
3. Một bên thiếu m² phải chặn ở mọi cặp trong nhóm, không chỉ ở cặp nối.
4. Một bảng đọc hỏng (cột ảnh vắng) không được làm mất nhóm theo mã và chữ.
5. Cột `media_files` có thể là null, không phải mảng, hay thiếu `sha256`.

## Việc 1: luật gom (`pipeline/lib/nhom-cung-can.mjs`) — AC-1, AC-2

Trường mới của `TinGom`, vắng thì coi như trống: `loaiTin` ("sale" | "rent_lt", mặc định "sale"), `nguoi` (string | null), `hien` (string | null — khoá mọi trường màn hiện ra), `anh` (Set mã băm).

- `chuanMaThue(tin) -> TinGom`: chỉ tin thuê; `S503` → `S5.03`, mã hai tới bốn chữ và bốn tới sáu số chuyển sang `maHang` (bỏ mốc thời gian).
- `anhDungTran(moiTin: Iterable<{pn, anh}>) -> Set<string>`: ảnh ở hơn `ANH_TOI_DA = 6` tin, hoặc ở hai tin khác số phòng (trống không tính).
- `gomCungCan(tin, { moiTin = tin } = {})`: chuẩn mã, tính `anhChung` rồi gom.
- `cungCan` thêm "anh" và "truc"; thứ tự cặp: mã, rồi ảnh và trục, rồi chữ.

Test: `pipeline/scripts/nhom-cung-can-thue.test.mjs`, tên ca `GT21-AC-1 …`, `GT21-AC-2 …`, kèm bản sao bị phá cho từng luật.

## Việc 2: bộ đọc và bước xếp hạng — AC-5

- `docTinCungCan(c, { loaiTin = "sale", anh } = {})`; `docAnhS03(c) -> Map<offerId, {pn, anh}> | null` (null khi thiếu cột).
- `xepHangGia`: `gomNhom(c, loaiTin, layAnh) -> {tin, nhom}` gọi cho "sale" rồi "rent_lt", mỗi lần một điểm lưu; kết quả `nhomCungCan` (bán) và `nhomCungCanThue`. Dòng nhật ký bán giữ nguyên chữ của GT19, thêm một dòng cho thuê.

Test: thêm ca vào `pipeline/scripts/xep-hang-nhom-cung-can.test.mjs`.

## Việc 3: màn — AC-6

- `deal-cung-can.tsx`: «Máy gom theo mã, ảnh hoặc chữ bài giống nhau, chưa ai gọi xác minh.» `CONTEXT.md` mục «Tin cùng căn», `mappings.yaml` mục `same_home_group`.
- `app/tests/deals-nhom-thue.test.tsx`; `deals-tin-cung-can.test.tsx` nhận câu mới.

## Việc 4: phép đo và đọc tay — AC-3, AC-4, AC-7

- `_acceptance/gom-tin-thue-cung-can/probes/`: `dem-that.sh`, `ghi-hai-lan.sh`, `doc-tay.mjs`, `gt19-va-lui.sh`, `man.sh`; phép đếm riêng `kiem-lap.mjs` không nhập `nhom-cung-can.mjs`.
- Probe GT19 `viec.mjs`, `kiem-nhom.mjs` thu về tin bán.
- Chạy trên M5, hai trợ lý đọc tay kèm ảnh, `ho-so-ap.md`.
