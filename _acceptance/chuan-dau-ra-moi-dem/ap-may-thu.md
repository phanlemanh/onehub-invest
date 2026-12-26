# Áp lên máy thu — chuan-dau-ra-moi-dem (C2)

**Gộp rồi kéo `main` chính là áp.** Không migration, không plist mới, không khởi động lại dịch vụ, không cloud. Sau khi checkout chính kéo `main`,
nhịp đầu tiên của chuỗi 15 phút từ 11:00 giờ VN tự đo và ghi mỗi nguồn đang thu một dòng `scorecard:chuan-dau-ra` vào `dq_check_results`. Dòng lên
cloud ở lượt gửi kế, qua đường có sẵn.

Thứ tự: mục 3 (sao lưu) trước, rồi mục 1, rồi mục 5.

## 1. Lệnh áp

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

Không gọi `do-lam-giau.mjs --write` chồng lên tác vụ đang chạy.

## 2. Số chạy thử

Chạy `moi-dem.mjs --thu` trên máy thu ngày 26/12, từ 19:03:22 tới 19:04:23 giờ VN, ở commit `556860c8e` (phép đo E12, chỉ đọc, dưới khoá s4). Bảy nguồn
đang thu cho bảy dòng, 28 ô trùng lệnh chuẩn đầu ra cùng giờ mốc, 28,3 giây, không thêm dòng nào vào bảng:

| Kết luận | Nguồn |
|---|---|
| `pass` | S01 · S03 · S06 · S08 · S10 |
| `fail` | S02 · S09 |

**S02 và S09 hỏng là số thật trên dữ liệu thật**, không phải lỗi của bước đo. Vòng này không sửa hai nguồn cho đạt (hợp đồng, Out of scope): S02 chờ
quay hết vòng thị trường, S09 chờ BT4. Ngày đầu chạy thật mà hai nguồn vẫn `fail` là đúng dự kiến.

Lượt ấy của E12 CHƯA đạt: 1 mục hỏng, «số có cấu trúc đọc được trong chữ của ô» (sổ quyết định, dòng cùng ngày). Số chính thức lấy từ lượt chấm.

Mỗi ngày thêm đúng một dòng cho mỗi nguồn đang thu. Kết luận từng nguồn đổi theo giờ đo; số nguồn thì không, trừ khi Mạnh hay ZCode đổi trạng thái
nguồn. Lệch số dòng thì dừng và báo giám sát.

## 3. Sao lưu trước

Bước chỉ xoá rồi ghi lại dòng của chính tên kiểm này trong chính ngày đang đo; tên kiểm chưa từng có trong bảng.

```bash
mkdir -p ~/onehub-backups/db && (umask 077; docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -t dq_check_results --data-only -Fc > ~/onehub-backups/db/dq_check_results-truoc-c2-$(date -u +%Y%m%dT%H%M%SZ).dump)
```

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT count(*) FROM dq_check_results WHERE check_name = 'scorecard:chuan-dau-ra'"
```

Mong đợi `0`. Khác 0 thì dừng và báo giám sát.

## 4. Cách lùi

Hoàn lại PR bằng một PR revert rồi kéo `main`: bước thôi chạy. Dòng đã ghi là số đo, để nguyên; `/ops/quality` thôi hiện chúng sau bảy ngày. Xoá các
dòng ấy là xoá dữ liệu, cần lời riêng của Mạnh.

## 5. Lệnh kiểm sau

Sau nhịp đầu từ 11:00:

```bash
node ~/dev/onehub-invest/scripts/chuan-dau-ra/chuoi-dat.mjs
```

Mong đợi mỗi nguồn đang thu một dòng, nguồn đạt có «1 ngày liền», dòng cuối `0/<số nguồn>`. Rồi đối chiếu số dòng với sổ nguồn:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT (SELECT count(*) FROM source_registry WHERE status = 'active'), count(*), count(DISTINCT entity) FROM dq_check_results WHERE check_name = 'scorecard:chuan-dau-ra' AND detail::jsonb ->> 'day' = to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD')"
```

Mong đợi ba số bằng nhau. Nhật ký của tác vụ không được có `JOB WARN [chuan-dau-ra]`:

```bash
grep -h "chuan-dau-ra" ~/dev/onehub-invest/pipeline/logs/cloud-sync*.log | tail -5
```

Kéo `main` sau 07:00 và trước 11:00 thì báo cáo sáng hôm sau đã đủ số. Kéo từ nửa đêm tới 07:00 thì báo cáo sáng ấy nêu mọi nguồn «không có số», đúng
sự thật, và hết ở báo cáo hôm sau.

Hai dòng «đã biết» của S02 và S09 trong `scripts/bao-cao-ngay/muc-tieu.json` hết hạn bảy ngày kể từ ngày gộp; ngày gộp khác dự kiến thì sửa `den` trước khi gộp.
