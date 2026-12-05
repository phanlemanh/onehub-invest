### S4 vòng 6 (M5) — wf_9a74ac9b-af7 (22 agent, 100,155 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 28 | 26,637 | 56 | 1,492,512 | 2514 |
| review:bugs | claude-opus-5-5 | 20 | 20,869 | 42 | 1,793,383 | 211 |
| review:measurement | claude-opus-5-5 | 13 | 8,554 | 28 | 1,114,996 | 89 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 7,593 | 6 | 96,869 | 57 |
| synthesize:report | claude-sonnet-5-5 | 2 | 7,418 | 4 | 52,239 | 40 |
| review:conventions | claude-opus-5-5 | 10 | 6,266 | 22 | 587,163 | 72 |
| machine:bash db/db-thu.sh oneinvest_suite_ht10 - | claude-haiku-5-5 | 5 | 5,563 | 10 | 170,327 | 233 |
| triage | claude-sonnet-5-5 | 2 | 2,937 | 4 | 39,717 | 21 |
| machine:node --test scripts/thuoc-dang-den-inves | claude-haiku-5-5 | 2 | 2,457 | 4 | 39,240 | 11 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,034 | 4 | 39,243 | 9 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,654 | 4 | 39,247 | 8 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,109 | 4 | 39,245 | 25 |
| machine:export DATABASE_URL=postgres://oneinvest | claude-haiku-5-5 | 2 | 1,078 | 4 | 6,988 | 339 |
| machine:node --test scripts/do-nhip-cloud-sync.t | claude-haiku-5-5 | 2 | 929 | 4 | 39,225 | 6 |
| machine:DATABASE_URL=postgres://oneinvest:oneinv | claude-haiku-5-5 | 2 | 899 | 4 | 39,268 | 135 |
| machine:node --test pipeline/sync-cloud.test.mjs | claude-haiku-5-5 | 2 | 808 | 4 | 39,354 | 53 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 645 | 4 | 39,233 | 283 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 613 | 4 | 6,988 | 533 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 604 | 4 | 39,242 | 132 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 591 | 4 | 39,242 | 279 |
| machine:node --test scripts/cloud-sync-nhip.test | claude-haiku-5-5 | 2 | 575 | 4 | 39,253 | 21 |
| capture:provenance | claude-sonnet-5-5 | 2 | 322 | 4 | 34,472 | 4 |


wall: 3847s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 7,593 | 96,869 | 57 | 06:10:48 | 06:11:45 |
| machine | 15 | 46,196 | 2,108,607 | 3782 | 06:10:48 | 07:13:51 |
| review | 3 | 35,689 | 3,495,542 | 212 | 06:10:48 | 06:14:21 |
| triage | 1 | 2,937 | 39,717 | 21 | 07:13:51 | 07:14:12 |
| capture | 1 | 322 | 34,472 | 4 | 07:14:12 | 07:14:15 |
| synthesize | 1 | 7,418 | 52,239 | 40 | 07:14:15 | 07:14:55 |

- **claude-haiku-5-5**: 15 agent · 59 calls · out 46,196 · in 118 · cache_read 2,108,607 · cache_create 662,098
- **claude-opus-5-5**: 3 agent · 43 calls · out 35,689 · in 92 · cache_read 3,495,542 · cache_create 351,042
- **claude-sonnet-5-5**: 4 agent · 9 calls · out 18,270 · in 18 · cache_read 223,297 · cache_create 204,310

