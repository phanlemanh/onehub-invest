---
slug: tin-s03-ngung-rao
at: 2027-01-02T15:07:14.000Z
sha: e8638e9bf927c52e4249ff9ba0baeef6933671a0
nen: xanh
cong_cu: khong-do
suite: xanh
luoi: khong-do
engine: khong-do
doc_lai: khong
nguon: CI của GitHub trên e8638e9bf, chép tay ngày 02/01/2027, không phải script duong-nen.mjs
---

Giám sát phán tối 02/01/2027: không chạy đủ bộ trước dòng mã đầu, lấy CI của commit GT21 mà nhánh này tách ra làm nền.

## Dòng đỏ

- không có ở các bộ kiểm

## Nguồn từng bộ

- app, pipeline, scripts, agent, collector, data-api: xanh, https://github.com/phanlemanh/onehub-invest/actions/runs/53296657777
- ui-lint: xanh, https://github.com/phanlemanh/onehub-invest/actions/runs/53296657755
- gate: đỏ, https://github.com/phanlemanh/onehub-invest/actions/runs/53296657882. Đây là cổng hồ sơ của GT21, không phải bộ kiểm.

## Chưa đo

- CI chạy trên DB trống, nên các ca cần DB máy thu chưa có số nền ở đây.
- Công cụ, lưới nợ và bản chép bộ máy chưa đo riêng cho vòng này.
