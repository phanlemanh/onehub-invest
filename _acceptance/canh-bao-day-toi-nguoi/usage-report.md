### S4 round 1 — wf_84b4a8fe-1cd (33 agent, 139,158 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 35 | 37,028 | 70 | 2,116,794 | 3281 |
| review:measurement | claude-opus-5-5 | 11 | 17,874 | 22 | 800,095 | 176 |
| review:conventions | claude-opus-5-5 | 19 | 14,160 | 38 | 1,442,939 | 155 |
| review:bugs | claude-opus-5-5 | 11 | 13,674 | 22 | 680,920 | 145 |
| synthesize:report | claude-sonnet-5-5 | 2 | 12,135 | 4 | 57,953 | 66 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,896 | 6 | 98,521 | 61 |
| triage | claude-sonnet-5-5 | 2 | 7,394 | 4 | 43,065 | 48 |
| refute:canh-bao-day.mjs | claude-sonnet-5-5 | 5 | 2,121 | 10 | 155,140 | 20 |
| refute:dieu-kien.mjs | claude-sonnet-5-5 | 5 | 1,961 | 10 | 160,344 | 19 |
| refute:so-viec.mjs | claude-sonnet-5-5 | 5 | 1,859 | 10 | 160,279 | 17 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,812 | 4 | 37,477 | 202 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 3 | 1,650 | 6 | 42,675 | 629 |
| machine:node scripts/canh-bao-day/acceptance.mjs | claude-haiku-5-5 | 2 | 1,524 | 4 | 37,463 | 39 |
| refute:canh-bao-day.mjs | claude-sonnet-5-5 | 5 | 1,248 | 10 | 159,423 | 13 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,244 | 4 | 37,480 | 27 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,199 | 4 | 37,482 | 6 |
| refute:canh-bao-day.test.mjs | claude-sonnet-5-5 | 4 | 1,166 | 8 | 117,520 | 12 |
| machine:node scripts/canh-bao-day/acceptance.mjs | claude-haiku-5-5 | 2 | 987 | 4 | 37,462 | 13 |
| refute:acceptance.mjs | claude-sonnet-5-5 | 3 | 981 | 6 | 77,321 | 10 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 904 | 4 | 37,475 | 6 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 903 | 4 | 37,477 | 131 |
| refute:acceptance.mjs | claude-sonnet-5-5 | 2 | 850 | 4 | 36,183 | 9 |
| refute:canh-bao-day.test.mjs | claude-sonnet-5-5 | 3 | 848 | 6 | 79,426 | 10 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 837 | 4 | 37,475 | 7 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 807 | 4 | 37,478 | 5 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 712 | 4 | 37,475 | 5 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 680 | 4 | 37,475 | 6 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 680 | 4 | 37,475 | 4 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 677 | 4 | 37,475 | 5 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 675 | 4 | 37,475 | 6 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 625 | 4 | 37,475 | 6 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 616 | 4 | 37,468 | 300 |
| capture:provenance | claude-sonnet-5-5 | 2 | 431 | 4 | 32,827 | 4 |


wall: 4722s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 18 | 53,560 | 2,759,056 | 4582 | 20:29:47 | 21:46:09 |
| baseline | 1 | 8,896 | 98,521 | 61 | 20:29:47 | 20:30:48 |
| review | 3 | 45,708 | 2,923,954 | 178 | 20:29:54 | 20:32:51 |
| triage | 1 | 7,394 | 43,065 | 48 | 21:46:09 | 21:46:57 |
| refute | 8 | 11,034 | 945,636 | 21 | 21:46:57 | 21:47:18 |
| capture | 1 | 431 | 32,827 | 4 | 21:47:18 | 21:47:23 |
| synthesize | 1 | 12,135 | 57,953 | 66 | 21:47:23 | 21:48:28 |

- **claude-haiku-5-5**: 18 agent · 70 calls · out 53,560 · in 140 · cache_read 2,759,056 · cache_create 740,120
- **claude-opus-5-5**: 3 agent · 41 calls · out 45,708 · in 82 · cache_read 2,923,954 · cache_create 289,753
- **claude-sonnet-5-5**: 12 agent · 41 calls · out 39,890 · in 82 · cache_read 1,178,002 · cache_create 543,790

