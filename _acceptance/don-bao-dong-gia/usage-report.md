### S4 round 3 — wf_e647a93d-e80 (27 agent, 170,584 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 63 | 68,298 | 126 | 5,558,734 | 6322 |
| review:bugs | claude-opus-5-6 | 13 | 20,333 | 26 | 1,837,999 | 411 |
| review:conventions | claude-opus-5-6 | 10 | 15,087 | 20 | 1,303,310 | 128 |
| review:measurement | claude-opus-5-6 | 7 | 13,325 | 14 | 838,478 | 406 |
| synthesize:report | claude-sonnet-5-6 | 5 | 11,964 | 10 | 338,156 | 67 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 8,741 | 6 | 116,498 | 246 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 8 | 4,499 | 16 | 315,681 | 979 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 4,272 | 8 | 106,010 | 701 |
| refute:job.mjs | claude-sonnet-5-6 | 4 | 3,252 | 8 | 156,122 | 25 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 3,157 | 4 | 46,786 | 256 |
| triage | claude-sonnet-5-6 | 2 | 2,836 | 4 | 47,634 | 18 |
| machine:node --test --test-name-pattern '^VH5-AC | claude-haiku-5-5 | 2 | 1,694 | 4 | 46,709 | 230 |
| machine:node --test --test-name-pattern '^VH5-AC | claude-haiku-5-5 | 2 | 1,228 | 4 | 46,709 | 9 |
| machine:node --test --test-name-pattern '^VH5-AC | claude-haiku-5-5 | 2 | 1,155 | 4 | 46,709 | 7 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,128 | 4 | 46,787 | 11 |
| machine:node --test --test-name-pattern '^VH5-AC | claude-haiku-5-5 | 2 | 1,087 | 4 | 46,709 | 18 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,085 | 4 | 46,791 | 11 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,044 | 4 | 46,826 | 74 |
| machine:node --test --test-name-pattern '^VH5-AC | claude-haiku-5-5 | 2 | 934 | 4 | 46,709 | 8 |
| machine:node --test --test-name-pattern '^VH5-AC | claude-haiku-5-5 | 2 | 910 | 4 | 46,709 | 7 |
| machine:node --test --test-name-pattern '^VH5-AC | claude-haiku-5-5 | 2 | 791 | 4 | 46,709 | 6 |
| machine:node _acceptance/don-bao-dong-gia/rang/c | claude-haiku-5-5 | 2 | 718 | 4 | 46,722 | 20 |
| machine:node --test --test-name-pattern '^VH5-AC | claude-haiku-5-5 | 2 | 661 | 4 | 46,709 | 20 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 640 | 4 | 7,072 | 407 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 638 | 4 | 46,789 | 37 |
| machine:node --test --test-name-pattern '^VH5-AC | claude-haiku-5-5 | 2 | 591 | 4 | 46,709 | 10 |
| capture:provenance | claude-sonnet-5-6 | 2 | 516 | 4 | 41,907 | 5 |


wall: 9148s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 19 | 94,530 | 6,688,579 | 9032 | 09:23:44 | 11:54:17 |
| baseline | 1 | 8,741 | 116,498 | 246 | 09:23:44 | 09:27:50 |
| review | 3 | 48,745 | 3,979,787 | 412 | 09:23:52 | 09:30:44 |
| triage | 1 | 2,836 | 47,634 | 18 | 11:54:17 | 11:54:35 |
| refute | 1 | 3,252 | 156,122 | 25 | 11:54:35 | 11:55:00 |
| capture | 1 | 516 | 41,907 | 5 | 11:55:00 | 11:55:05 |
| synthesize | 1 | 11,964 | 338,156 | 67 | 11:55:05 | 11:56:12 |

- **claude-haiku-5-5**: 19 agent · 107 calls · out 94,530 · in 214 · cache_read 6,688,579 · cache_create 1,075,058
- **claude-opus-5-6**: 3 agent · 30 calls · out 48,745 · in 60 · cache_read 3,979,787 · cache_create 639,263
- **claude-sonnet-5-6**: 5 agent · 16 calls · out 27,309 · in 32 · cache_read 700,317 · cache_create 371,281

