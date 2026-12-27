# Ca đỏ sẵn trên main, không do HT85 (việc HT107)

Đo ở M5 đêm 26/12 rạng sáng 27/12/2026, mỗi ca chạy trên mã HT85 và trên clone sạch của main. Ca nào cũng đỏ ở cả hai bản.
Main sạch: `546045032` cho mọi ca, `e34b0e507` thêm cho nhóm `mgd`. Chưa đo trên main mới hơn.

| Ca | Tệp | Câu lỗi đầu |
|---|---|---|
| check-cloud-sync stage | pipeline/scripts/check-cloud-sync.mjs | TRIGGER LA trên bảng FILL: parties.parties_chi_them_dong |
| check-cloud-sync atomic | như trên | cùng câu |
| check-cloud-sync fail | như trên | cùng câu |
| check-cloud-sync fidelity | như trên | cùng câu |
| check-cloud-sync keep | như trên | cùng câu |
| check-cloud-sync pii | như trên | cùng câu |
| check-cloud-sync overlap | như trên | cùng câu |
| check-cloud-sync allow | như trên | cùng câu |
| check-cloud-sync anon | như trên | cùng câu |
| check-cloud-sync pii-cot | như trên | cùng câu |
| check-cloud-sync so-ghep | như trên | cùng câu |
| check-cloud-sync sellers-view | như trên | cùng câu |
| sync-pii-mutation | pipeline/scripts/sync-pii-mutation.mjs | ERR_MODULE_NOT_FOUND import-s08-row.mjs; bản thử có thêm tệp ấy thì đạt cả ba lượt, bộ soát bắt đúng dòng cấy |
| SN-AC-1 | pipeline/scripts/so-nhom.itest.mjs | không rút được câu đọc của script thu S06 |
| SN-AC-2 | như trên | Expected values to be strictly deep-equal |
| SN-AC-10 | như trên | câu kiểm tên nguồn trên một migration cũ không đạt |
| SG-AC-6 | pipeline/scripts/so-ghep-s06-cloud.itest.mjs | check-cloud-sync so-ghep đỏ |
| ht47 E12 (AC-11) | pipeline/sync-cloud-swap-pg.test.mjs | Expected values to be strictly deep-equal |
| DA13-E14/fill-so-voi-main | pipeline/sync-cloud-trang-du-an.test.mjs | hàng chỉ được thêm project_public_profiles vào FILL, đang thêm sáu bảng về người |
| mgd AC-3 (b) | pipeline/tests/so-du-an-ddl.itest.mjs, pipeline/scripts/source-name-entries.itest.mjs (chạy chung) | fixture: DB thử phải ở trạng thái trước 112 |
| mgd AC-1 | như trên | Expected values to be strictly equal |
| mgd AC-3 (a) | như trên | bản pipeline: dòng khác phải cờ false |
| mgd AC-7 | như trên | Command failed: sao-luu.sh |

12 ca `check-cloud-sync` dừng ở bước dựng nên chưa chứng được gì cho mã HT85, theo cả hai chiều.
