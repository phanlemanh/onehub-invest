---
schema_version: 1
feature: Người vận hành chạy tools/sync-public.sh từ bất kỳ nhánh hay worktree nào thì kho công khai vnre-data-api và onehub-invest-app chỉ nhận cây của origin/main vừa fetch, kèm sha main in rõ trước khi đẩy — không bao giờ nhận mã chưa gộp
slug: data-api-day-cong-khai-tu-main
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-14T09:31:27Z
design_doc: docs/superpowers/specs/2026-12-14-data-api-day-cong-khai-tu-main-design.md
---

# Acceptance Contract: data-api-day-cong-khai-tu-main

## Context

Hàng PB39 «đẩy công khai chỉ từ main», đợt `cong-nha-phat-trien-1212`. Hội đồng chấm của PB37 tìm ra: `tools/sync-public.sh` bản
PB36 dựng ảnh chụp data-api từ `HEAD:data-api`, đọc `API_VERSION` từ cây làm việc, và mảnh app `rsync app/` từ cây làm việc. Chạy
script từ một nhánh chưa gộp thì mã chưa ký lên kho công khai `phanlemanh/vnre-data-api` và `phanlemanh/onehub-invest-app`. PB36
xếp lỗi này vào Known limits. Việc phải xong trước lần đẩy ép đầu tiên sang `vnre-data-api` (cần lời riêng của Mạnh, không thuộc
vòng này).

Hạng T3 vì chạm `tools/**` (t3_paths). Nhánh cắt từ `feat/pb36-doi-ten-vnre-data-api` (lời Mạnh qua giám sát 14/12); PR nhắm
`main` chỉ mở sau khi PR #768 (PB36) gộp. Phạm vi giám sát chốt 14/12, Mạnh duyệt cuối ở cổng này.

Source input: lời giao của giám sát 14/12 (phiên «Dieu phoi tiep tuc») + hàng PB39 trong `docs/plan/lo-trinh.json`.

## Criteria

- AC-1: Given một kho git giả có `origin` là kho bare cục bộ, nhánh đang đứng `feat/chua-gop` mang commit chưa gộp sửa `data-api/`
  và `API_VERSION`, cây làm việc có thêm tệp chưa commit trong `data-api/`, và `origin/main` cục bộ cũ hơn `main` trên `origin` một
  commit, When chạy `bash tools/sync-public.sh --chay-kho`, Then ref `refs/sync-public/chay-kho` trỏ một commit có cây đúng bằng
  `<main trên origin>:data-api` (so bằng `git rev-parse`, không so chữ), lời commit mang `API_VERSION` đọc từ main đó, stdout in sha40
  của main ấy và một dòng cảnh báo nêu nhánh đang đứng cùng sha HEAD; và khi `origin` không tới được thì script thoát khác 0, không
  ghi ref nào, và stderr mang lời lỗi của bước fetch.
- AC-2: Given cùng kho giả — nhánh còn sửa `app/x.txt` và một tệp trong `tools/public-overlay/app/`, cây làm việc có thêm tệp chưa
  commit trong `app/` và overlay (mọi chỗ đều mang chuỗi `CHUA_GOP`), main có `app/.env.example` và một tệp `*.env*` trong overlay đã
  commit —, hai kho bare cục bộ đứng thay cho hai kho công khai (mỗi kho có sẵn một commit trên `main`), hai địa chỉ kho thật được
  đổi hướng sang chúng bằng `url.<kho bare>.insteadOf` trong môi trường của lượt, `GIT_ALLOW_PROTOCOL=file`, mọi biến `GIT_*` thừa
  kế bị xoá, và `PATH` có shim `gh`, `curl`, `ssh` ghi nhật ký rồi thoát 1, When chạy `bash tools/sync-public.sh` không cờ và không
  biến `SYNC_PUBLIC_*`, Then kho data-api giả nhận đúng một commit mới có cây bằng `<main>:data-api` và cha là đầu cũ của nó (không
  đẩy ép); danh sách tệp và nội dung kho app giả bằng cây kỳ vọng dựng từ `git ls-tree` của `<main>:app` phủ bởi
  `<main>:tools/public-overlay/app` rồi bỏ tệp khớp `*.env*`, không chứa `CHUA_GOP`; lời commit app mang sha ngắn của main; nhật ký
  shim rỗng; refs và cấu hình cục bộ của kho thật (kho chứa tệp test) giống hệt trước và sau lượt.
- AC-3: Given bộ test của AC-1 và AC-2, When chạy nó trên bản sao script bị đột biến về từng đường lọt (cây data-api từ `HEAD`;
  `API_VERSION` từ cây làm việc; app chép từ cây làm việc; overlay chép từ cây làm việc; bỏ bước lọc `*.env*`; fetch lỗi thì rơi về
  HEAD; sha main lấy từ `origin/main` cục bộ thay cho main vừa fetch) và trên bản `tools/sync-public.sh` của PB36 (đỉnh nhánh
  `feat/pb36-doi-ten-vnre-data-api` lúc cắt, `eb330d4cc`), Then mỗi đột biến làm đúng ca của nó đỏ với thông điệp ghim riêng mở đầu
  «PB39» nêu đường lọt; bản PB36 đỏ với chính thông điệp «PB39 cây data-api khác main» của ca chạy khô (không phải lỗi môi trường); bản
  sửa xanh trọn; đột biến nào không áp được vào bản sao thì ca đỏ «PB39 đột biến không áp: <tên>».

## Coverage

Bỏ quét bằng skill (entry `descope` «bỏ coverage-scan …» trong `decisions.jsonl`); ba trục kê tay đủ ô:

- Trục điểm vào: `--chay-kho` (AC-1) | đẩy thường (AC-2) | `--lan-dau` (Later — cùng biến cây với đẩy thường, không chạy trong vòng)
- Trục trạng thái máy: đứng main mới (AC-1 đối chứng: không cảnh báo) | nhánh chưa gộp (AC-1, AC-2) | `origin/main` cục bộ cũ (AC-1,
  AC-2) | cây làm việc bẩn (AC-1, AC-2) | `origin` không tới được (AC-1)
- Trục mảnh đẩy: data-api — cây và `API_VERSION` (AC-1, AC-2) | app — cây, lời commit (AC-2) | overlay — cây, lọc `*.env*` (AC-2)
- Trục rào lượt test: không ra mạng (shim `gh`/`curl`/`ssh`, `GIT_ALLOW_PROTOCOL=file`) | không ghi kho thật (so refs, cấu hình) (AC-2, cả lượt PB36 của AC-3)
- Thước có chiều đỏ cho từng đường lọt: AC-3

## Đường đo

- Thước: test node trong scripts/ xanh trên bản sửa, đỏ trên bản PB36 · số từ: mã thoát và tên ca của `node --test
  scripts/sync-public-nguon-main.test.mjs` · bảo đảm bởi: AC-1, AC-2, AC-3

## Out of scope

- Chạy `--lan-dau` hay bất kỳ lần đẩy thật nào tới GitHub; lần đẩy ép đầu tiên cần lời riêng của Mạnh.
- Đổi tên kho công khai, đổi tên `onehub-invest-app`, đổi luật lọc overlay hay danh sách tệp overlay.
- Rào từ chối chạy khi HEAD khác main (Hỏi-1 khuyến nghị chỉ cảnh báo).
- Biến URL mới cho kho app (Hỏi-2 khuyến nghị dùng `insteadOf` trong test).

> Out of scope = scope-truth (Gate 1 duyệt mục này). Rationale/trade-off từng mục → 1 entry `descope` trong `decisions.jsonl`.

## Notes

- Lượt test chỉ dùng kho bare trong thư mục tạm, `HOME` tạm, `GIT_CONFIG_GLOBAL=/dev/null`, `GIT_CONFIG_NOSYSTEM=1`,
  `GIT_ALLOW_PROTOCOL=file`; không DB, không s4.
- Cập nhật `.claude/skills/sync-public/SKILL.md` cho khớp: nguồn là origin/main, tên kho mới, bỏ ghi chú force push subtree đã cũ.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-14:
  - Ngoài-1: phép kiểm lịch sử kho công khai của hồ sơ đổi tên (PB36) báo đỏ giả nếu chạy trên nhánh này trước khi bản đổi tên gộp; khách dùng API không bị ảnh hưởng.
  - Ngoài-2: chấm lại hồ sơ đổi tên (PB36) sau khi gộp thì phép kiểm lịch sử chỉ đo bản main, không đo thay đổi đang xét.
  - Ngoài-3: kết quả phép kiểm lịch sử kho công khai không nói gì về nhánh đang chấm cho tới khi nhánh ấy gộp vào main.
  - Ngoài-4: phép kiểm xác nhận bản cũ bị bắt có thể qua nhầm nếu một ca khác in cùng dòng báo lỗi.
  - Ngoài-5: rào bảo đảm lượt thử không ghi vào kho thật chỉ soi các ghi chép dưới refs/sync-public/, chưa có đối chứng dương.
