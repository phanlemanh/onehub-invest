### S4 round 1 — wf_e762cb98-6d8 (27 agent, 99,760 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| synthesize:report | claude-sonnet-5-6 | 5 | 14,227 | 10 | 349,670 | 79 |
| review:conventions | claude-opus-5-6 | 8 | 12,624 | 16 | 921,928 | 276 |
| review:measurement | claude-opus-5-6 | 6 | 12,107 | 12 | 446,331 | 491 |
| review:bugs | claude-opus-5-6 | 6 | 10,424 | 12 | 521,929 | 302 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 6,461 | 6 | 110,318 | 52 |
| machine:node _acceptance/nang-kit-3-12-0/rang/do | claude-haiku-5-5 | 7 | 6,367 | 14 | 313,111 | 473 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 13 | 5,537 | 26 | 572,168 | 1482 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 4,478 | 12 | 204,610 | 827 |
| triage | claude-sonnet-5-6 | 2 | 3,945 | 4 | 49,257 | 24 |
| judge:E7:domain-correctness | claude-sonnet-5-6 | 2 | 3,825 | 4 | 43,233 | 29 |
| judge:E7:spec-alignment | claude-sonnet-5-6 | 2 | 2,745 | 4 | 47,077 | 21 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,378 | 6 | 99,643 | 12 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 4 | 2,089 | 8 | 101,857 | 737 |
| machine:node _acceptance/nang-kit-3-12-0/rang/do | claude-haiku-5-5 | 2 | 1,541 | 4 | 46,919 | 78 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,432 | 4 | 46,933 | 23 |
| refute:nang-kit-3-12-0.md | claude-sonnet-5-6 | 3 | 1,409 | 6 | 94,211 | 34 |
| machine:node _acceptance/nang-kit-3-12-0/rang/do | claude-haiku-5-5 | 2 | 1,359 | 4 | 46,919 | 63 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 819 | 4 | 46,935 | 5 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 789 | 4 | 46,931 | 5 |
| machine:node _acceptance/nang-kit-3-12-0/rang/do | claude-haiku-5-5 | 2 | 765 | 4 | 43,383 | 6 |
| machine:node _acceptance/nang-kit-3-12-0/rang/do | claude-haiku-5-5 | 2 | 755 | 4 | 46,919 | 6 |
| machine:node _acceptance/nang-kit-3-12-0/rang/do | claude-haiku-5-5 | 2 | 719 | 4 | 46,919 | 72 |
| judge:E7:operational-feasibility | claude-sonnet-5-6 | 2 | 695 | 4 | 47,079 | 7 |
| machine:node _acceptance/nang-kit-3-12-0/rang/do | claude-haiku-5-5 | 2 | 690 | 4 | 46,919 | 8 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 604 | 4 | 46,973 | 83 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 585 | 4 | 46,930 | 299 |
| capture:provenance | claude-sonnet-5-6 | 2 | 391 | 4 | 42,125 | 4 |


wall: 4094s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 6,461 | 110,318 | 52 | 07:05:23 | 07:06:15 |
| machine | 16 | 30,907 | 1,804,069 | 3948 | 07:05:23 | 08:11:10 |
| judge | 3 | 7,265 | 137,389 | 29 | 07:05:23 | 07:05:52 |
| review | 3 | 35,155 | 1,890,188 | 494 | 07:05:30 | 07:13:44 |
| triage | 1 | 3,945 | 49,257 | 24 | 08:11:16 | 08:11:39 |
| refute | 1 | 1,409 | 94,211 | 34 | 08:11:39 | 08:12:13 |
| capture | 1 | 391 | 42,125 | 4 | 08:12:13 | 08:12:17 |
| synthesize | 1 | 14,227 | 349,670 | 79 | 08:12:17 | 08:13:36 |

- **claude-sonnet-5-6**: 8 agent · 21 calls · out 33,698 · in 42 · cache_read 782,970 · cache_create 574,071
- **claude-opus-5-6**: 3 agent · 20 calls · out 35,155 · in 40 · cache_read 1,890,188 · cache_create 456,891
- **claude-haiku-5-5**: 16 agent · 55 calls · out 30,907 · in 110 · cache_read 1,804,069 · cache_create 886,980

