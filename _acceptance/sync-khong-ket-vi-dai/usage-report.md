### S4 vòng 1 — M5.chấm-1 (wf_c10b265e-b64) — wf_c10b265e-b64 (23 agent, 121,782 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 34 | 35,984 | 68 | 2,077,605 | 3185 |
| review:bugs | claude-opus-5-5 | 13 | 10,576 | 28 | 944,049 | 108 |
| review:measurement | claude-opus-5-5 | 7 | 9,322 | 18 | 461,199 | 90 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 8 | 8,649 | 16 | 326,271 | 629 |
| review:conventions | claude-opus-5-5 | 11 | 8,599 | 26 | 741,692 | 88 |
| synthesize:report | claude-sonnet-5-5 | 2 | 8,285 | 4 | 56,783 | 43 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,227 | 6 | 46,381 | 523 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 5,910 | 10 | 177,133 | 144 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 5 | 4,359 | 10 | 178,953 | 302 |
| triage | claude-sonnet-5-5 | 2 | 3,655 | 4 | 42,925 | 27 |
| machine:bash pipeline/scripts/dien-tich-suy-ra-d | claude-haiku-5-5 | 4 | 3,388 | 8 | 132,232 | 117 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,733 | 4 | 3,494 | 488 |
| machine:bash pipeline/scripts/dien-tich-suy-ra-d | claude-haiku-5-5 | 4 | 2,512 | 8 | 132,452 | 56 |
| machine:bash db/db-thu.sh oneinvest_suite_gc2 -- | claude-haiku-5-5 | 2 | 1,773 | 4 | 41,619 | 19 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,454 | 4 | 41,553 | 27 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,377 | 4 | 41,555 | 9 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,069 | 4 | 41,551 | 7 |
| machine:node --test pipeline/lib/dien-tich-suy-r | claude-haiku-5-5 | 2 | 1,020 | 4 | 41,577 | 7 |
| machine:bash db/db-thu.sh oneinvest_suite_ht64 - | claude-haiku-5-5 | 2 | 710 | 4 | 41,647 | 26 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 684 | 4 | 41,593 | 38 |
| refute:dien-tich-suy-ra.mjs | claude-sonnet-5-5 | 2 | 585 | 4 | 36,914 | 6 |
| machine:node --test pipeline/sync-cloud-dai.test | claude-haiku-5-5 | 2 | 508 | 4 | 41,584 | 6 |
| capture:provenance | claude-sonnet-5-5 | 2 | 403 | 4 | 36,780 | 4 |


wall: 4909s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 8,227 | 46,381 | 523 | 15:11:56 | 15:20:39 |
| machine | 15 | 72,130 | 3,360,819 | 4829 | 15:11:56 | 16:32:25 |
| review | 3 | 28,497 | 2,146,940 | 110 | 15:11:57 | 15:13:47 |
| triage | 1 | 3,655 | 42,925 | 27 | 16:32:25 | 16:32:52 |
| refute | 1 | 585 | 36,914 | 6 | 16:32:52 | 16:32:58 |
| capture | 1 | 403 | 36,780 | 4 | 16:32:58 | 16:33:02 |
| synthesize | 1 | 8,285 | 56,783 | 43 | 16:33:02 | 16:33:45 |

- **claude-haiku-5-5**: 15 agent · 78 calls · out 72,130 · in 156 · cache_read 3,360,819 · cache_create 700,031
- **claude-opus-5-5**: 3 agent · 31 calls · out 28,497 · in 72 · cache_read 2,146,940 · cache_create 333,711
- **claude-sonnet-5-5**: 5 agent · 11 calls · out 21,155 · in 22 · cache_read 219,783 · cache_create 315,317

### HT64 vòng 2 (M5, ccc080c6) — wf_eec3cee6-c3a (22 agent, 125,442 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 33 | 31,769 | 66 | 1,934,263 | 3045 |
| review:bugs | claude-opus-5-5 | 24 | 18,443 | 50 | 2,272,655 | 186 |
| review:measurement | claude-opus-5-5 | 11 | 10,596 | 24 | 761,122 | 103 |
| review:conventions | claude-opus-5-5 | 14 | 9,420 | 30 | 1,339,749 | 91 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 8 | 8,985 | 16 | 323,267 | 595 |
| synthesize:report | claude-sonnet-5-5 | 3 | 8,330 | 6 | 121,026 | 45 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,182 | 6 | 46,419 | 522 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 5 | 5,836 | 10 | 178,784 | 303 |
| machine:bash pipeline/scripts/dien-tich-suy-ra-d | claude-haiku-5-5 | 4 | 4,557 | 8 | 132,211 | 144 |
| machine:bash pipeline/scripts/dien-tich-suy-ra-d | claude-haiku-5-5 | 4 | 3,967 | 8 | 132,582 | 119 |
| triage | claude-sonnet-5-5 | 2 | 3,038 | 4 | 41,932 | 23 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 2,843 | 8 | 132,166 | 136 |
| machine:bash db/db-thu.sh oneinvest_suite_ht64 - | claude-haiku-5-5 | 2 | 2,309 | 4 | 41,686 | 27 |
| machine:bash db/db-thu.sh oneinvest_suite_gc2 -- | claude-haiku-5-5 | 2 | 1,795 | 4 | 41,658 | 18 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,147 | 4 | 41,630 | 18 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 841 | 4 | 41,628 | 6 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 717 | 4 | 41,670 | 38 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 649 | 4 | 41,632 | 5 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 609 | 4 | 3,494 | 477 |
| machine:node --test pipeline/sync-cloud-dai.test | claude-haiku-5-5 | 2 | 507 | 4 | 41,623 | 5 |
| machine:node --test pipeline/lib/dien-tich-suy-r | claude-haiku-5-5 | 2 | 500 | 4 | 41,616 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 402 | 4 | 36,857 | 6 |


wall: 4699s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 8,182 | 46,419 | 522 | 16:44:11 | 16:52:54 |
| machine | 15 | 67,031 | 3,169,910 | 4625 | 16:44:11 | 18:01:16 |
| review | 3 | 38,459 | 4,373,526 | 187 | 16:44:11 | 16:47:19 |
| triage | 1 | 3,038 | 41,932 | 23 | 18:01:16 | 18:01:39 |
| capture | 1 | 402 | 36,857 | 6 | 18:01:39 | 18:01:46 |
| synthesize | 1 | 8,330 | 121,026 | 45 | 18:01:46 | 18:02:30 |

- **claude-haiku-5-5**: 15 agent · 76 calls · out 67,031 · in 152 · cache_read 3,169,910 · cache_create 700,620
- **claude-opus-5-5**: 3 agent · 49 calls · out 38,459 · in 104 · cache_read 4,373,526 · cache_create 369,843
- **claude-sonnet-5-5**: 4 agent · 10 calls · out 19,952 · in 20 · cache_read 246,234 · cache_create 271,812

