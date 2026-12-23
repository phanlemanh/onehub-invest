### S4 round 1 — wf_809859f4-7bf (35 agent, 308,682 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 40 | 43,470 | 80 | 2,918,640 | 3913 |
| machine:bash _acceptance/bat-doi-gia-cung-can/pr | claude-haiku-5-5 | 33 | 34,611 | 66 | 2,210,313 | 3192 |
| machine:bash _acceptance/bat-doi-gia-cung-can/pr | claude-haiku-5-5 | 28 | 27,996 | 56 | 1,745,252 | 2732 |
| synthesize:report | claude-sonnet-5-6 | 8 | 19,890 | 16 | 756,137 | 110 |
| machine:bash _acceptance/bat-doi-gia-cung-can/pr | claude-haiku-5-5 | 20 | 19,852 | 40 | 1,149,333 | 1811 |
| machine:bash _acceptance/bat-doi-gia-cung-can/pr | claude-haiku-5-5 | 18 | 19,260 | 36 | 1,023,902 | 1631 |
| machine:bash _acceptance/bat-doi-gia-cung-can/pr | claude-haiku-5-5 | 17 | 18,908 | 34 | 944,658 | 1382 |
| review:measurement | claude-opus-5-6 | 8 | 16,277 | 16 | 856,305 | 138 |
| review:conventions | claude-opus-5-6 | 10 | 15,419 | 20 | 1,435,495 | 139 |
| review:bugs | claude-opus-5-6 | 8 | 14,588 | 16 | 966,573 | 129 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 10,358 | 6 | 120,118 | 112 |
| machine:bash _acceptance/bat-doi-gia-cung-can/pr | claude-haiku-5-5 | 9 | 9,878 | 18 | 430,452 | 560 |
| triage | claude-sonnet-5-6 | 2 | 7,204 | 4 | 50,860 | 43 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 10 | 5,223 | 20 | 418,362 | 1163 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 7 | 4,487 | 14 | 252,630 | 866 |
| refute:evals.yaml | claude-sonnet-5-6 | 6 | 3,650 | 12 | 331,507 | 27 |
| refute:evals.yaml | claude-sonnet-5-6 | 5 | 3,451 | 10 | 225,864 | 26 |
| refute:viec.mjs | claude-sonnet-5-6 | 6 | 3,302 | 12 | 291,491 | 27 |
| refute:cong-tac-gom-tin.test.mjs | claude-sonnet-5-6 | 6 | 3,091 | 12 | 286,531 | 30 |
| refute:gom-tin-doi-gia.test.mjs | claude-sonnet-5-6 | 5 | 2,992 | 10 | 221,727 | 28 |
| refute:gom-tin-doi-gia.test.mjs | claude-sonnet-5-6 | 6 | 2,982 | 12 | 283,521 | 33 |
| machine:bash _acceptance/bat-doi-gia-cung-can/pr | claude-haiku-5-5 | 3 | 2,858 | 6 | 99,187 | 97 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,651 | 4 | 3,536 | 456 |
| machine:cd pipeline && node --test scripts/lich- | claude-haiku-5-5 | 2 | 2,437 | 4 | 46,637 | 11 |
| refute:cong-tac-gom-tin.test.mjs | claude-sonnet-5-6 | 4 | 2,337 | 8 | 157,621 | 18 |
| machine:cd pipeline && node --test scripts/gom-t | claude-haiku-5-5 | 2 | 2,125 | 4 | 46,642 | 10 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,579 | 4 | 46,731 | 37 |
| machine:bash _acceptance/khoa-gom-hai-tang/probe | claude-haiku-5-5 | 2 | 1,462 | 4 | 46,648 | 13 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,214 | 4 | 46,729 | 11 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,130 | 4 | 46,733 | 13 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,100 | 4 | 46,768 | 92 |
| machine:cd pipeline && node --test scripts/gom-b | claude-haiku-5-5 | 2 | 1,070 | 4 | 46,639 | 6 |
| machine:cd pipeline && node --test scripts/cong- | claude-haiku-5-5 | 2 | 709 | 4 | 46,641 | 7 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 617 | 4 | 3,536 | 595 |
| capture:provenance | claude-sonnet-5-6 | 2 | 504 | 4 | 41,849 | 5 |


wall: 18760s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 21 | 202,637 | 11,619,969 | 18567 | 15:14:01 | 20:23:28 |
| review | 3 | 46,284 | 3,258,373 | 140 | 15:14:01 | 15:16:21 |
| baseline | 1 | 10,358 | 120,118 | 112 | 15:14:01 | 15:15:53 |
| triage | 1 | 7,204 | 50,860 | 43 | 20:23:28 | 20:24:11 |
| refute | 7 | 21,805 | 1,798,262 | 35 | 20:24:11 | 20:24:46 |
| capture | 1 | 504 | 41,849 | 5 | 20:24:46 | 20:24:51 |
| synthesize | 1 | 19,890 | 756,137 | 110 | 20:24:51 | 20:26:41 |

- **claude-haiku-5-5**: 21 agent · 207 calls · out 202,637 · in 414 · cache_read 11,619,969 · cache_create 1,362,103
- **claude-sonnet-5-6**: 11 agent · 53 calls · out 59,761 · in 106 · cache_read 2,767,226 · cache_create 830,328
- **claude-opus-5-6**: 3 agent · 26 calls · out 46,284 · in 52 · cache_read 3,258,373 · cache_create 631,264

