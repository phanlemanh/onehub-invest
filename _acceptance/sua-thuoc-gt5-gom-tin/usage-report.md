### S4 round 1 — wf_9caf039a-505 (22 agent, 188,513 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:bash _acceptance/sua-thuoc-gt5-gom-tin/r | claude-haiku-5-5 | 64 | 65,638 | 128 | 5,628,753 | 6449 |
| machine:bash _acceptance/sua-thuoc-gt5-gom-tin/r | claude-haiku-5-5 | 57 | 57,484 | 114 | 4,720,774 | 5679 |
| review:bugs | claude-opus-5-6 | 7 | 12,448 | 14 | 615,084 | 117 |
| synthesize:report | claude-sonnet-5-6 | 4 | 9,993 | 8 | 216,426 | 56 |
| review:measurement | claude-opus-5-6 | 5 | 7,571 | 10 | 316,486 | 66 |
| review:conventions | claude-opus-5-6 | 6 | 7,250 | 12 | 447,649 | 72 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 6,146 | 6 | 108,681 | 49 |
| triage | claude-sonnet-5-6 | 2 | 4,842 | 4 | 50,216 | 29 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,594 | 6 | 99,353 | 15 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 2,594 | 10 | 155,455 | 755 |
| machine:bash _acceptance/sua-thuoc-gt5-gom-tin/r | claude-haiku-5-5 | 2 | 1,449 | 4 | 46,708 | 8 |
| machine:node _acceptance/sua-thuoc-gt5-gom-tin/r | claude-haiku-5-5 | 2 | 1,282 | 4 | 46,704 | 9 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,243 | 4 | 46,784 | 11 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,202 | 4 | 46,780 | 10 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,179 | 4 | 46,819 | 72 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 1,084 | 4 | 46,770 | 15 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,015 | 4 | 46,782 | 10 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 1,010 | 4 | 46,771 | 13 |
| machine:node --test _acceptance/khoa-gom-hai-tan | claude-haiku-5-5 | 2 | 716 | 4 | 46,708 | 5 |
| machine:node --test _acceptance/khoa-gom-hai-tan | claude-haiku-5-5 | 2 | 716 | 4 | 46,705 | 6 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 665 | 4 | 46,779 | 259 |
| capture:provenance | claude-sonnet-5-6 | 2 | 392 | 4 | 41,903 | 4 |


wall: 13385s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 15 | 139,871 | 11,118,645 | 13296 | 04:29:32 | 08:11:08 |
| review | 3 | 27,269 | 1,379,219 | 119 | 04:29:32 | 04:31:31 |
| baseline | 1 | 6,146 | 108,681 | 49 | 04:29:32 | 04:30:21 |
| triage | 1 | 4,842 | 50,216 | 29 | 08:11:08 | 08:11:37 |
| capture | 1 | 392 | 41,903 | 4 | 08:11:37 | 08:11:42 |
| synthesize | 1 | 9,993 | 216,426 | 56 | 08:11:42 | 08:12:37 |

- **claude-haiku-5-5**: 15 agent · 151 calls · out 139,871 · in 302 · cache_read 11,118,645 · cache_create 887,695
- **claude-opus-5-6**: 3 agent · 18 calls · out 27,269 · in 36 · cache_read 1,379,219 · cache_create 385,669
- **claude-sonnet-5-6**: 4 agent · 11 calls · out 21,373 · in 22 · cache_read 417,226 · cache_create 245,647

