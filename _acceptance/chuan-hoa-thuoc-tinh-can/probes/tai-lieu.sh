#!/usr/bin/env bash
# tai-lieu.sh — E10 (AC-9): từ vựng khớp mappings.yaml, rồi tai-lieu.mjs.
set -euo pipefail
cd "$(dirname "$0")/../../.."
node pipeline/vocab.mjs --check
node _acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.mjs
