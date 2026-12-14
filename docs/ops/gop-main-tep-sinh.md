# Gộp main vào nhánh PR khi GitHub báo xung đột ở hai tệp sinh

`PRODUCT-MAP.md` và `LO-TRINH.html` vẽ trọn từ hồ sơ. `.gitattributes` khai `merge=tep-sinh` cho hai tệp; driver chỉ có ở máy
(`git config merge.tep-sinh.driver true`, `scripts/setup.sh` làm hộ), GitHub không biết nó nên báo CONFLICTING sau mỗi lượt gộp. Số đo
28/11–05/12: 198/250 lượt gộp main vào nhánh chỉ xung đột ở hai tệp này (hàng HT60, `docs/plan/pham-vi-hang-nen-0512.md`).

Chạy trong worktree của nhánh (không trong checkout chính), thay `<nhánh>`:

```bash
git fetch -q origin main && git merge --no-edit origin/main
node scripts/product-map.mjs --root . && git add PRODUCT-MAP.md LO-TRINH.html && git commit -m "chore: vẽ lại LO-TRINH, PRODUCT-MAP sau khi gộp main"
git push origin HEAD:refs/heads/<nhánh>
```

- Dòng một dừng ở xung đột tệp khác: gỡ tay như mọi lần gộp, hai tệp sinh vẫn giữ bản của nhánh nhờ driver.
- Dòng hai báo «nothing to commit» khi bản vẽ không đổi: bỏ qua, đẩy luôn.
- Gộp main làm cây đổi sau `verified_commit`: soát chéo paths trước khi gộp như thường lệ, ghim lại chỉ khi lưới trước-merge báo stale.
- Lối đích (bước gộp của kit tự gộp và vẽ lại khi xung đột chỉ ở tệp sinh) là đề nghị gửi kit, chưa có ở bản kit hiện tại.
