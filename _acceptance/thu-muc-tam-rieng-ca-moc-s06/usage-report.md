### S4 round 1 — wf_0951bf29-b8a (19 agent, 47,779 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| synthesize:report | claude-sonnet-5-6 | 5 | 7,957 | 10 | 265,931 | 47 |
| review:measurement | claude-opus-5-6 | 4 | 4,761 | 8 | 174,586 | 52 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 8 | 4,647 | 16 | 312,343 | 1139 |
| review:conventions | claude-opus-5-6 | 6 | 4,573 | 12 | 314,242 | 53 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 4,313 | 6 | 103,683 | 35 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 4,048 | 12 | 206,032 | 910 |
| review:bugs | claude-opus-5-6 | 5 | 3,418 | 10 | 247,163 | 44 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,606 | 6 | 99,369 | 15 |
| triage | claude-sonnet-5-6 | 2 | 2,197 | 4 | 46,475 | 14 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,530 | 4 | 46,786 | 27 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,203 | 4 | 46,823 | 82 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,141 | 4 | 46,788 | 9 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,138 | 4 | 46,784 | 10 |
| machine:node _acceptance/thu-muc-tam-rieng-ca-mo | claude-haiku-5-5 | 2 | 871 | 4 | 46,712 | 7 |
| machine:node _acceptance/thu-muc-tam-rieng-ca-mo | claude-haiku-5-5 | 2 | 842 | 4 | 46,712 | 6 |
| machine:node _acceptance/thu-muc-tam-rieng-ca-mo | claude-haiku-5-5 | 2 | 774 | 4 | 46,712 | 16 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 689 | 4 | 7,072 | 491 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 681 | 4 | 46,783 | 272 |
| capture:provenance | claude-sonnet-5-6 | 2 | 390 | 4 | 41,906 | 4 |


wall: 3037s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 12,752 | 735,991 | 54 | 22:21:35 | 22:22:29 |
| machine | 12 | 20,170 | 998,916 | 2972 | 22:21:35 | 23:11:07 |
| baseline | 1 | 4,313 | 103,683 | 35 | 22:21:35 | 22:22:10 |
| triage | 1 | 2,197 | 46,475 | 14 | 23:11:07 | 23:11:21 |
| capture | 1 | 390 | 41,906 | 4 | 23:11:21 | 23:11:25 |
| synthesize | 1 | 7,957 | 265,931 | 47 | 23:11:25 | 23:12:12 |

- **claude-sonnet-5-6**: 4 agent · 12 calls · out 14,857 · in 24 · cache_read 457,995 · cache_create 231,140
- **claude-opus-5-6**: 3 agent · 15 calls · out 12,752 · in 30 · cache_read 735,991 · cache_create 226,615
- **claude-haiku-5-5**: 12 agent · 35 calls · out 20,170 · in 70 · cache_read 998,916 · cache_create 678,265

