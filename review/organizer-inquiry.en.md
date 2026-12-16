# Kaggle Organizer Compliance Inquiry Drafts (LEG1)

> **使用说明（仅限参赛者本人）：** 本文件为针对 [review/rules.md](rules.md) 中“外部 AI 编程/审稿助手适用边界”准备的英文问询草稿。**AI 助手不代为发帖、不绑定参赛者身份，也不替代主办方或法律意见。** 发帖前请先自行核对本人年龄资格（满 18 周岁及所在地成年年龄中较高者）、唯一 Kaggle 参赛账号与队伍状态。

---

## Option A · Public Kaggle Discussion Post (Concise & Non-Spoiler)

**Suggested Title:** Clarification on AI Coding Assistant Usage & Disclosure for Solo Entrants

**Body:**

Hi Organizers,

Thank you for hosting AI Fur Good. I am competing as a solo participant and would like to confirm a quick compliance question regarding AI coding and review assistants under the *No Private Sharing Outside Teams* and *External Data & Tools* rules:

1. **Zero competition data shared externally:** All data cleaning, grouped cross-validation, model training, and held-out evaluation are executed locally / inside a self-contained Kaggle Notebook on the official competition dataset. No competition data rows, identifiers, or credentials were sent to any external AI service.
2. **Application code & static review assistance:** Commercial AI coding assistants were used to help draft and review prototype web application code, tests, copy, and local open-weight text-to-speech narration (`Kokoro-82M`, Apache-2.0), with all assistance and third-party asset licenses (`MIT` code, `Pexels` sample photos, `OFL-1.1` fonts) disclosed in the Writeup.

Could you please confirm whether using commercial AI coding/review assistants on prototype application code in this manner is permitted for a solo entrant, and whether any specific disclosure format beyond the Writeup is expected?

Thank you!

---

## Option B · Follow-Up Factual Summary (If Organizers Request Detailed Tool Provenance)

If the competition hosts ask for concrete tool details via an official compliance channel, use the factual record below (do not attach private logs, cookies, or local paths):

- **Team structure:** Solo entrant; single Kaggle account; no collaboration with other human participants or teams.
- **Competition dataset handling:** The official `Adoption Prediction` table supplied for AI Fur Good (`14,993` labeled rows; `11,565` single-pet cat/dog listings) was processed exclusively in the local Python environment and reproducible public Kaggle Notebook (`LightGBM` + grouped 5-fold sigmoid calibration). Zero raw records, `PetID`s, or `RescuerID`s were transmitted to external AI tools or included in the web repository.
- **AI tool usage scope:**
  - General-purpose AI coding/review assistants (`OpenAI Codex / GPT` and `Google Antigravity` dispatching `Claude` / `Gemini`) assisted with full-stack TypeScript/React/SQLite prototype engineering, static code/ledger audits, usability test design, and copy editing. During early development before full rule-page archiving, excerpted prototype application source files (containing no competition data or secrets) were reviewed via those assistants; once flagged during internal compliance review, external prompts were restricted to public rules and redacted summaries.
  - Visual & audio assets: One hero illustration was AI-generated for fictional demo framing; eight pet card sample portraits come from Pexels under the Pexels License (IDs logged); English demo narration was synthesized locally offline using `Kokoro-82M` (`Apache-2.0`).
- **Financial & live-site boundary:** All shelters, profiles, and MYR amounts are fictional (`Demo only — no real money moves.`). No live PetFinder.my pages were scraped or queried.

---

## Participant Pre-Submission Self-Check

- [ ] **Eligibility:** Verified age meets the higher of 18 years old or age of majority in jurisdiction of residence, and competition rules accepted under a single personal Kaggle account.
- [ ] **Organizer confirmation:** Checked official Discussion board announcements (and reply to Option A, if posted) prior to making the GitHub repository public.
- [ ] **License attribution:** Decided whether to keep `"PawRelay Contributors"` or substitute personal/team legal name in root [LICENSE](../LICENSE) upon public release.
- [ ] **Availability window:** Confirmed ability to keep the hosted demo URL, public GitHub repository, public Kaggle Notebook, and YouTube video reachable through the end of judging (currently listed around April 30, 2027).
