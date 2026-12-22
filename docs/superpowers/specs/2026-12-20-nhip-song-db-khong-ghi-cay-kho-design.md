# HT68 nhịp sống DB không ghi cây kho — thiết kế

Hàng `HT68` của `docs/plan/lo-trinh.json` (mốc MSD2), đợt `msd-nam-vong`, dãy LL. Hạng T2.

## Vấn đề

`scripts/nhip-song-db.test.mjs` dựng bản đối chứng của `scripts/check-freshness.mjs` ở sha cố định `2de2ce5e` (trước VH2)
bằng cách ghi `scripts/.nhip-doi-chung-<pid>.mjs` NGAY TRONG cây kho (dòng `DOI_CHUNG`, hook `before`), rồi xoá ở `after`.
Tệp nằm trong `scripts/` để các import tương đối của bản cũ (`./lib/freshness.mjs`, `./lib/sao-luu-ngoai-may.mjs`,
`../app/package.json` cho `pg`) tìm thấy đích.

Ca `BT1-AC-1 lệnh không đổi cây` của `scripts/ranh-gioi.test.mjs` chụp `git status --porcelain --untracked-files=all` trước
và sau khi chạy lệnh. `node --test scripts/*.test.mjs` chạy các tệp song song, nên khi tệp đối chứng xuất hiện hay biến mất
trong 12 giây của BT1-AC-1 thì hai lần chụp lệch một dòng `?? scripts/.nhip-doi-chung-<pid>.mjs`. Lượt ghim lại ZC29 ngày
19/12 (repin-20261219T131725Z-37056, E8f của `s03-tran-thoi-gian-luot-nap`) đỏ đúng như vậy.

## Hướng đã chọn — bản đối chứng sống trong thư mục tạm ngoài kho

`before` dựng một thư mục tạm bằng `mkdtempSync(tmpdir())` (đã có hàm `lam`, được `after` dọn):

```
<tmp>/scripts/.nhip-doi-chung.mjs   ← git show 2de2ce5e:scripts/check-freshness.mjs (tệp thật)
<tmp>/scripts/lib  → symlink tới <kho>/scripts/lib
<tmp>/app          → symlink tới <kho>/app
```

Node ESM giải module theo đường thật (không `--preserve-symlinks`), nên `./lib/freshness.mjs` của bản cũ trỏ đúng tệp trong
kho như hôm nay, và các hằng `import.meta.url` bên trong lib (vd `GOC_KHO` của `sao-luu-ngoai-may.mjs`) vẫn là gốc kho. Phép
`realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)` ở cuối bản cũ vẫn đúng vì tệp đối chứng là tệp thật, Node
tự giải đường thật cho tệp chính. `after` dọn thư mục tạm bằng `rmSync(recursive)`, hàm này gỡ liên kết chứ không đi theo
nó — `scripts/lib` và `app` của kho không bị chạm (AC-1 bắt việc ấy bằng `git status`).

Hành vi đo của bộ test không đổi: cùng sha đối chứng, cùng lib, cùng `pg`, cùng mốc `--now`. Chỉ nơi đặt tệp đổi.

## Hướng bị loại

- **Thêm mẫu tên vào `.gitignore`.** `git status --porcelain` không in tệp bị bỏ qua nên BT1-AC-1 sẽ xanh, nhưng câu giao
  của hàng là «không đặt tệp tạm nào trong cây làm việc của kho» — tệp vẫn nằm trong cây. Chết vì câu giao.
- **Cho BT1-AC-1 bỏ qua tệp tạm của bộ test khác.** Sửa thước thay vì sửa vật; thước mất khả năng bắt một lệnh thật sự ghi
  tệp tạm. Chết vì câu giao (sửa phía nhip-song-db) và vì hạ thước.
- **`git worktree add` của sha cũ vào thư mục tạm.** Worktree mang `scripts/lib` của `2de2ce5e`, không phải lib của HEAD;
  bản đối chứng hôm nay là «check-freshness cũ + lib hiện tại», nên đổi sang lib cũ là đổi phép đo đã ký của hồ sơ VH2
  (`nhip-song-tach-slo`) — việc đó cần Mạnh duyệt ở thẻ Cổng 2, ngoài phạm vi hàng. Chết vì ràng buộc ấy.
- **Chép `scripts/lib` vào thư mục tạm thay vì symlink.** Bản chép đổi `import.meta.url` của lib: `GOC_KHO` của
  `scripts/lib/sao-luu-ngoai-may.mjs` (`path.resolve(HERE, "..", "..")`) sẽ trỏ thư mục tạm thay vì gốc kho, nên lệnh dump và
  đường kho mà khối sao lưu đọc lệch khỏi hôm nay. Symlink giữ đường thật (Node ESM giải theo realpath). Chết vì ràng buộc ấy.

## Đo

Ba tiêu chí theo `bat_khi` của hàng: (1) cây kho không đổi trong và sau lượt chạy `nhip-song-db.test.mjs` — đo bằng cả
`git status` thường lẫn `git status --ignored` (trừ `.acceptance-runs/` của bộ chạy chấm), `.gitignore` không đổi so với gốc,
`app/node_modules/pg` và `app/.env` còn nguyên sau lượt, có chiều đỏ trên bản trước khi sửa — vì `git status` thường không
thấy tệp bị bỏ qua nên không phân biệt được hướng đã chọn với hướng `.gitignore`; (2) bản đối chứng vẫn chạy và vẫn đỏ đúng chỗ — sáu ca của tệp xanh, không ca nào bị bỏ qua, và bản phá
(gỡ symlink lib) làm hook `before` đỏ với thông điệp «bản đối chứng … không in gì»; (3) chạy song song với BT1-AC-1
(`_acceptance/bang-sau-so-cua-nen/probes/ca.sh 1 3`) 10 lượt liền, 10/10 xanh — mỗi lượt in mốc giờ đầu/cuối của hai lệnh và
gốc kho của cả hai, probe đỏ khi hai khoảng không giao nhau hay hai gốc khác nhau; trước 10 lượt chạy `ca.sh 1 3` riêng một
lần làm đối chứng nền (đỏ thì probe thoát 3 — hạ tầng, không gán cho HT68). Mọi eval cần DB lượt (`db/db-thu.sh --chay`)
nên khai `chay_rieng: true` (luật đợt MSD).

Không có giao diện: bỏ đặc tả UX, design-pass, ui-observed (ghi sổ).
