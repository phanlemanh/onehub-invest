# Đường nền S1 trên M5 — cloud-sync-tang-dan-va-tran

Soát nền M5 do GS xếp, trên `cd48230f9f65962013bbec1f6a9f881aa6c0351e` (main 2ec3d4db9 cộng ô cơ hội), GS chuyển số 01/12.

| Suite | Kết quả |
|---|---|
| pipeline | xanh 1240/1333 |
| agent | xanh 421/432 |
| data-api | xanh |
| scripts | đỏ một ca nền: `chep-db-sang-m5` |
| app | 1324/1366, đỏ 3 ca |

Ba ca đỏ của app:

- CS-AC-2: chập chờn đã biết, CG7b đang sửa.
- SM1-AC-8: Alert có nút Thử lại khi số dòng chảy lỗi trên cloud.
- ON26-AC-5: trên màn, hai ô mới ghi «Chưa có số hôm trước», không NaN.

Hai ca sau chập chờn khi M5 tải nặng: lúc soát tải 13–14, và SM1-AC-8 từng đỏ trên nền GT7.

Phán: đỏ sẵn trên nền, nghi do tải, không do HT10. Vùng của HT10 (`pipeline/sync-cloud*`, `scripts/cloud-sync.sh`) không chạm app, và
ca nền `chep-db-sang-m5` không thuộc vùng.
