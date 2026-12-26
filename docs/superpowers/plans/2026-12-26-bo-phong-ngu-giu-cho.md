# DA84 bỏ phòng ngủ giữ chỗ S16 — kế hoạch thi công

**Goal:** Phòng ngủ S16 chỉ còn ở nhà cao tầng có mã kiểu nhà nêu số phòng; số giữ chỗ đã ghi được rút, không nguồn nào điền thay.

**Architecture:** Luật nằm ở lõi `phatBieuTuDong` (lý do bỏ `giu-cho`). Lệnh S16 rút riêng các dòng giữ chỗ trước khi ghi, vì bước rút sẵn có chỉ đụng dòng cũ hơn lần thu mới nhất. Lệnh bù đọc cùng lý do để giữ trống ô và rút số bù cũ.

**Spec:** `docs/superpowers/specs/2026-12-26-bo-phong-ngu-giu-cho-design.md` · hợp đồng và phép đo: `_acceptance/bo-phong-ngu-giu-cho/`

## Ràng buộc

- Không migration, không sửa `sync-cloud.mjs`, view hay API.
- Mức ghi của DA80 giữ nguyên: rút 19.454 ô thì phải khai `--du-kien-mat`.
- Đầu ra không có mã căn, tên lần thu, tên nguồn.
- Test chạm DB chỉ chạy trên cụm dùng một lần hay bản chép ở M5.

## Việc

1. **Luật** — `pipeline/lib/thuoc-tinh-can-s16.mjs`: `kieuNeuSoPhong(r)`; dòng thiếu cột `house_style` thì ném lỗi. Đo: `probes/luat.sh`.
2. **Lệnh S16** — `pipeline/scripts/thuoc-tinh-can-s16.mjs`: `tinh()` trả `giu_cho`; `rutGiuCho`, `gopGiuCho`, `inGiuCho`; `ghiGiuKhu` rút trước khi ghi, lý do `so-giu-cho:<run_id>`. Đo: `DA84-AC-3`, `DA84-AC-6`.
3. **Lệnh bù** — `pipeline/lib/thuoc-tinh-can-chuan.mjs`, `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`: phần `giu-cho`, lý do rút `so-giu-cho`. Đo: `DA84-AC-4`.
4. **Bên đọc** — không sửa mã; đo đồng bộ (`DA84-AC-9`), lưới căn (`DA84-AC-10`), API (`probes/api.sh`) trên bộ cấy chung `pipeline/tests/giu-cho-cay.mjs`.
5. **Bản chép máy thu** — `probes/may-thu.sh`: số rút so SQL viết riêng, bản chiếu, thẻ soát diện tích, câu lùi của `ap.md`.
6. **Tài liệu** — quy ước mục 1 và 7, `mappings.yaml`, `pipeline/CLAUDE.md`, `ap.md`. Đo: `probes/tai-lieu.sh ap|quy-uoc`.
