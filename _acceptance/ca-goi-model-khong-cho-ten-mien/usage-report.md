### S4 round 1 — wf_6763dad3-5d4 (19 agent, 46,192 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| synthesize:report | claude-sonnet-5-6 | 5 | 8,016 | 10 | 266,075 | 49 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 11 | 5,010 | 22 | 484,601 | 1284 |
| review:bugs | claude-opus-5-6 | 5 | 4,707 | 10 | 262,223 | 61 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 4,321 | 6 | 104,278 | 38 |
| review:conventions | claude-opus-5-6 | 5 | 3,693 | 10 | 249,723 | 50 |
| review:measurement | claude-opus-5-6 | 4 | 3,002 | 8 | 167,764 | 40 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 7 | 2,854 | 14 | 256,248 | 943 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,654 | 4 | 3,536 | 514 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,601 | 6 | 99,901 | 19 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,657 | 4 | 47,000 | 31 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,175 | 4 | 46,964 | 13 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,128 | 4 | 46,968 | 10 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,104 | 4 | 47,003 | 84 |
| triage | claude-sonnet-5-6 | 2 | 935 | 4 | 44,631 | 8 |
| machine:node _acceptance/ca-goi-model-khong-cho- | claude-haiku-5-5 | 2 | 771 | 4 | 46,920 | 6 |
| machine:node _acceptance/ca-goi-model-khong-cho- | claude-haiku-5-5 | 2 | 765 | 4 | 46,920 | 8 |
| machine:node _acceptance/ca-goi-model-khong-cho- | claude-haiku-5-5 | 2 | 743 | 4 | 46,920 | 15 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 660 | 4 | 46,963 | 295 |
| capture:provenance | claude-sonnet-5-6 | 2 | 396 | 4 | 42,089 | 4 |


wall: 3270s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 12 | 21,122 | 1,219,944 | 3209 | 01:17:23 | 02:10:52 |
| review | 3 | 11,402 | 679,710 | 62 | 01:17:23 | 01:18:25 |
| baseline | 1 | 4,321 | 104,278 | 38 | 01:17:23 | 01:18:01 |
| triage | 1 | 935 | 44,631 | 8 | 02:10:52 | 02:11:00 |
| capture | 1 | 396 | 42,089 | 4 | 02:11:00 | 02:11:04 |
| synthesize | 1 | 8,016 | 266,075 | 49 | 02:11:04 | 02:11:54 |

- **claude-sonnet-5-6**: 4 agent · 12 calls · out 13,668 · in 24 · cache_read 457,073 · cache_create 238,403
- **claude-haiku-5-5**: 12 agent · 39 calls · out 21,122 · in 78 · cache_read 1,219,944 · cache_create 688,988
- **claude-opus-5-6**: 3 agent · 14 calls · out 11,402 · in 28 · cache_read 679,710 · cache_create 230,175

