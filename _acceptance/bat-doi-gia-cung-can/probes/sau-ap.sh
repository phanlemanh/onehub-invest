#!/usr/bin/env bash
# GT17, chạy trong buổi áp sau chặng hai: sau-ap.sh <giờ bật đổi giá, ISO>. Chép DB vừa áp ra một DB thử, đếm độc lập trên bản chép, rồi xoá nó.
# Ba phép đếm: tin S03 hiện trên cổng Invest · cặp tin chỉ khác giá còn sót (mong 0) · lịch sử giá khớp số lần đổi đếm từ chữ bài (mong lệch 0).
# Trên máy thu phải đang giữ khoá máy thu: bước chép đọc trọn DB thật.
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
TU="${1:-}"; [[ "$TU" =~ ^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9:]{8}Z$ ]] || { echo "sau-ap: thiếu giờ bật đổi giá dạng 2026-12-23T15:20:00Z"; exit 2; }
. _acceptance/bat-doi-gia-cung-can/probes/khung.sh
A=oneinvest_gt6_g17a_$$; t0=$SECONDS; db_moi $A; echo "  chép DB: $((SECONDS - t0))s"
t0=$SECONDS; dem_sau_ap $A "$TU"; echo "  đếm: $((SECONDS - t0))s"
ket sau-ap
