#!/usr/bin/env bash
# moc-lai.sh — AC-2: mốc nền lặp lại được.
# 1) worktree tạm ở sha ghi trong moc-nen.json, đo bằng lệnh của HEAD → trùng moc-nen.json từng mục («ĐẠT mốc lặp lại»);
# 2) hai lượt --json trên HEAD so bằng cmp («ĐẠT cùng byte»);
# 3) đối chứng đỏ: bản sao mốc đổi một mục số 4 → bộ so phải in «LỆCH số 4» và thoát khác 0.
set -euo pipefail
goc="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
cd "$goc"
moc=scripts/ranh-gioi/moc-nen.json
lenh=scripts/ranh-gioi/sau-so.mjs
so=_acceptance/bang-sau-so-cua-nen/probes/so-hai-moc.mjs
tam="$(mktemp -d "${TMPDIR:-/tmp}/bt1-moc-XXXXXX")"
wt="$tam/wt"
don() { git worktree remove --force "$wt" >/dev/null 2>&1 || true; rm -rf "$tam"; }
trap don EXIT
sha="$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).sha)' "$moc")"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || { echo "LỆCH mốc nền không mang sha: $sha" >&2; exit 1; }
git worktree add --detach "$wt" "$sha" >/dev/null 2>&1
node "$lenh" --goc "$wt" --json > "$tam/lai.json"
node "$so" "$moc" "$tam/lai.json" >/dev/null || { node "$so" "$moc" "$tam/lai.json" >&2 || true; echo "LỆCH mốc không lặp lại ở ${sha:0:9}" >&2; exit 1; }
echo "ĐẠT mốc lặp lại: đo lại ở ${sha:0:9} trùng moc-nen.json ($(node -e 'const k=JSON.parse(require("fs").readFileSync(process.argv[1]));console.log(k.so.map(h=>`số ${h.so}=${h.gia_tri}`).join(" · "))' "$tam/lai.json"))"
node "$lenh" --json > "$tam/h1.json"
node "$lenh" --json > "$tam/h2.json"
cmp -s "$tam/h1.json" "$tam/h2.json" || { echo "LỆCH hai lượt --json trên HEAD khác byte" >&2; exit 1; }
echo "ĐẠT cùng byte: hai lượt --json trên HEAD"
node -e 'const fs=require("fs");const k=JSON.parse(fs.readFileSync(process.argv[1]));k.chi_tiet.so_4[0].dich="app/khac.ts";fs.writeFileSync(process.argv[2],JSON.stringify(k))' "$moc" "$tam/hong.json"
set +e; ra="$(node "$so" "$moc" "$tam/hong.json")"; ma=$?; set -e
if [[ $ma -ne 0 && "$ra" == *"LỆCH số 4"* ]]; then echo "ĐẠT đối chứng: mốc bị đổi một mục thì bộ so in «LỆCH số 4» (mã $ma)"; else echo "LỆCH đối chứng: bộ so không bắt mốc bị đổi (mã $ma: $ra)" >&2; exit 1; fi
