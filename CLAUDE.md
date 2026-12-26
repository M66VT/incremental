# CLAUDE.md

@AGENTS.md

## Claude-Specific Alignment Notes
- `AGENTS.md` is the **single source of truth** shared verbatim with `GEMINI.md`. Do not duplicate or diverge from its rules here.
- Apply the **Token-Saving Protocol** strictly: jump straight to modules listed in `AGENTS.md §3`, batch parallel reads/edits, and avoid broad repo scans.
- Follow the exact same **Conventional Commits** (1 commit per feature, no AI-specific `Co-Authored-By` trailers), **SemVer**, **French UI / English code**, and **Definition of Done** (`npm test && npm run build`) as Gemini.
- If you update any architectural rule, file path, or workflow convention, edit `AGENTS.md` only so Claude and Gemini remain 100% synchronized.
