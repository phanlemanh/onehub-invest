#!/usr/bin/env bash
# E7: cấu hình «data-api-local» của .claude/launch.json khởi động được data-api trên DB local (/health 200);
# đối chứng: cấu hình «data-api» cũ (không truyền DATABASE_URL) phải chết với «DATABASE_URL environment variable is required».
set -u
ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; cd "$ROOT" || exit 9
TAM="$(mktemp -d)"; PIDS=()
don() { for p in "${PIDS[@]:-}"; do [ -n "$p" ] && pkill -P "$p" 2>/dev/null; kill "$p" 2>/dev/null; done; rm -rf "$TAM"; }
trap don EXIT
lenh() { jq -r --arg n "$1" '.configurations[]|select(.name==$n)|[.runtimeExecutable]+.runtimeArgs|@sh' .claude/launch.json; }
cong() { node -e 'const s=require("net").createServer();s.listen(0,()=>{console.log(s.address().port);s.close()})'; }
L="$(lenh data-api-local)"; [ -n "$L" ] || { echo "FAIL không có cấu hình data-api-local trong .claude/launch.json"; exit 1; }
L0="$(lenh data-api)"; [ -n "$L0" ] || { echo "FAIL không có cấu hình data-api để đối chứng"; exit 2; }
# Đối chứng: cấu hình cũ, môi trường không có DATABASE_URL.
P0="$(cong)"; (eval "env -u DATABASE_URL PORT=$P0 $L0" >"$TAM/cu.log" 2>&1 & echo $! >"$TAM/cu.pid"); PIDS+=("$(cat "$TAM/cu.pid")")
for _ in $(seq 1 40); do grep -q "DATABASE_URL environment variable is required" "$TAM/cu.log" && break; sleep 0.5; done
grep -q "DATABASE_URL environment variable is required" "$TAM/cu.log" || { echo "FAIL đối chứng: cấu hình data-api không báo thiếu DATABASE_URL, phép đo không phân biệt được"; tail -5 "$TAM/cu.log"; exit 2; }
echo "ok   đối chứng: cấu hình data-api thiếu DATABASE_URL"
P="$(cong)"; (eval "env -u DATABASE_URL PORT=$P $L" >"$TAM/moi.log" 2>&1 & echo $! >"$TAM/moi.pid"); PIDS+=("$(cat "$TAM/moi.pid")")
for _ in $(seq 1 60); do curl -fsS "http://localhost:$P/health" >"$TAM/h.json" 2>/dev/null && break; sleep 0.5; done
if jq -e '.status=="ok"' "$TAM/h.json" >/dev/null 2>&1; then echo "ok   data-api-local: /health 200 trên cổng $P"; exit 0; fi
echo "FAIL data-api-local không lên /health"; tail -5 "$TAM/moi.log"; exit 1
