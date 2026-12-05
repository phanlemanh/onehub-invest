# GCQ1 quy-uoc-nhom-do-theo-nhom — hồ sơ áp lên DB máy thu (Cổng Bằng chứng)

Áp SAU khi PR gộp, từ checkout chính ở `main`, theo lời ký Cổng Bằng chứng. Vòng này không ghi tin, phát biểu, nhãn hay thẻ địa chỉ;
bước áp chỉ dựng hai bảng + một view (152), rồi nạp quy ước người đã duyệt và đo. Năm thứ:

## 1. Lệnh áp

```bash
cd ~/dev/onehub-invest
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/152_group_writing_conventions.sql
cd pipeline
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
# Nháp cho mọi thẻ đã duyệt — chỉ đọc, tệp nằm ở research-local/ (gitignored). Người duyệt sửa tệp, bỏ dấu "nhap": true, rồi mới nạp.
node scripts/do-quy-uoc-nhom.mjs --nhap --out ../research-local/gcq1/quy-uoc-nhap-$(date +%Y%m%d).json
node khai-so-nhom.mjs --quy-uoc ../research-local/gcq1/quy-uoc-da-duyet.json            # chạy khô: chỉ in số đếm
node khai-so-nhom.mjs --quy-uoc ../research-local/gcq1/quy-uoc-da-duyet.json --ghi      # một giao dịch
node scripts/do-quy-uoc-nhom.mjs                                                        # đo, ghi trạng thái + một dòng dq_check_results
```

Không lượt đêm nào đọc quy ước ở vòng này (GCQ2 mới đọc `v_quy_uoc_dang_bat`). Hai lệnh nạp và đo chỉ ghi
`group_writing_conventions`, `group_writing_convention_status`, `dq_check_results`.

## 2. Số chạy thử

Điền sau lượt S4 trên M5: `bash pipeline/scripts/quy-uoc-nhom-db.sh do` trên bản chép `oneinvest_may_thu`, bản in ở
`.acceptance-runs/quy-uoc-nhom-do-theo-nhom/do-may-thu.md` của lượt chấm. Chép ở đây: số thẻ đã duyệt, số thẻ 0 dự án bỏ bí danh toà,
bảng (thẻ × trường × lớp), dòng cuối `o: dat=… duoi_nguong=… thieu_mau=…`.

Lượt S4 vòng 2 trên M5 (@7a701044d, E9, `evidence-report.md`; vòng 1 cùng số):

| Số | Giá trị |
|---|---|
| thẻ địa chỉ đã duyệt (bằng đếm độc lập) | 43 |
| thẻ 0 dự án, bỏ bí danh toà | 5 |
| ô thẻ × trường (toà, giá, tầng) | 129 = `dat` 1 · `duoi_nguong` 2 · `thieu_mau` 126 |
| hai lượt khai + đo | cùng số; năm bảng ngoài vùng không đổi |

Bảng đủ từng thẻ × trường ở bản in `do-may-thu.md` của lượt chấm (M5).

Số chạy thử là số trên NHÁP máy dựng; số thật sau bước áp là số trên tệp người đã duyệt, nên được phép khác. Lệch phải giải thích
được bằng phần người sửa trong tệp; không giải thích được thì dừng và báo.

## 3. Sao lưu trước

```bash
mkdir -p ~/backups
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -Fc -t dq_check_results > ~/backups/gcq1-truoc-152-$(date +%Y%m%dT%H%M).dump
```

Hai bảng mới chưa có dữ liệu cũ; `dq_check_results` là bảng có sẵn duy nhất bước áp ghi thêm dòng.

## 4. Cách lùi

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 <<'SQL'
DROP VIEW IF EXISTS v_quy_uoc_dang_bat;
DROP TABLE IF EXISTS group_writing_convention_status;
DROP TABLE IF EXISTS group_writing_conventions;
DROP FUNCTION IF EXISTS group_writing_conventions_chi_them();
SQL
```

Không bảng thì `khai-so-nhom --quy-uoc` in «chưa áp 152» (có `--ghi` thoát 2), `do-quy-uoc-nhom` in «chưa áp 152», không lỗi.
Dòng `dq_check_results` có `check_name = 'gcq1-quy-uoc'` để lại không hại (chỉ là nhật ký đo); xoá chúng là xoá dữ liệu — cần lời
riêng của Mạnh, khi ấy khôi phục từ bản sao lưu ở mục 3.

## 5. Lệnh kiểm sau

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT count(DISTINCT card_code), count(*) FROM group_writing_conventions"
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT truong, trang_thai, count(*) FROM group_writing_convention_status s WHERE version = (SELECT max(version) FROM group_writing_conventions g WHERE g.card_code = s.card_code) GROUP BY 1, 2 ORDER BY 1, 2"
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT truong, count(*) FROM v_quy_uoc_dang_bat GROUP BY 1 ORDER BY 1"
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT detail FROM dq_check_results WHERE check_name = 'gcq1-quy-uoc' ORDER BY id DESC LIMIT 1"
```

So số thật với số chạy thử ở mục 2 (theo lưu ý ở đó); lệch không giải thích được thì dừng và báo, không tự sửa cho khớp.
Trường tầng luôn `thieu_mau` ở vòng này (nhãn tầng là số, chưa có biên dải) — đúng thiết kế, không phải lỗi.

## Kết quả áp thật

152 áp 02/12 19:13Z từ main 640d2f66a (sao lưu `~/backups/gcq1-truoc-152-20261203T0213.dump`). Nạp và đo 03/12 05:28Z từ main 040ac57c1
(sao lưu `~/backups/gcq1-truoc-nap-20261203T1228.dump`, ba bảng). Mạnh duyệt nháp ở phiên P1: «Theo cả ba» (bỏ S1, S2 rồi nạp).

| Số | Thử (nháp) | Thật (đã duyệt) |
|---|---:|---:|
| thẻ | 43 | 43 |
| bí danh toà | 1.454 | 1.411 |
| ô dat · duoi_nguong · thieu_mau | 1 · 2 · 126 | 1 · 1 · 127 |

- Bỏ 43 dòng ở 21 thẻ: 41 cặp (thẻ, toà) viết «s1», «s2» và 2 dòng viết cách «s 1», «s 2» mà lần đếm báo Mạnh bỏ sót. TN-005 hết bí danh.
- Một ô lệch do chính phần bỏ: TN-022 toà, nháp đổi 3, đúng 2, sai chữ nêu 1 → duyệt đổi 2, đúng 2, sai 0. Đo nháp trên cùng dữ liệu
  hôm nay vẫn ra 1 · 2 · 126.
- Đang bật: TN-012, trường toà (18/18 đúng).
- Lùi lượt nạp: bảng chỉ-thêm không xoá dòng; tắt bằng nạp phiên bản mới, hoặc lùi trọn theo mục 4.
