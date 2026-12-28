# Model choice for Disgoose

**Checked:** 2026-12-28
**Scope:** coding agent for the repository audit and subsequent implementation

## Recommendation

Use **Codex with GPT-6.3 Astra at high reasoning effort** for the initial repository audit and other work that crosses architecture, search, Supabase security, and current documentation. The repository is a Next.js 16 / TypeScript / Supabase project, and this work needs sustained codebase inspection plus evidence-based research. OpenAI's current code-generation guidance says to use GPT-6.3 Astra for complex changes spanning services, while GPT-6.2 Sol is its everyday-coding starting point ([OpenAI code generation guide](https://developers.openai.com/api/docs/guides/code-generation)).

For routine, bounded implementation work (one contained component, a focused bug, or a small test-backed change), switch to **GPT-6.2 Sol** to save time and usage. Raise reasoning effort or return to Astra when the task involves RLS/auth, schema or migration choices, cross-module changes, ambiguous requirements, or security review. Do not have a lighter model make the final call on an architecture or privacy finding.

This is a practical default, not a claim that one model wins every coding task. If the owner is already working in Claude Code and wants to retain the project's documented workflow and skills, **Claude Opus 5.6** is an equally reasonable primary choice for this audit: Anthropic positions it for complex coding and professional work, and its latest release says it is more thorough about reading sources and checking work. Use **Claude Sonnet 5.6** for well-scoped everyday changes; Anthropic describes it as the lower-cost everyday coding and agent option ([Opus 5.6 and Sonnet 5.6 announcement](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6)).

## Why not take the old recommendation literally?

The technical plan says Next.js is where “Claude Code is strongest in terms of training data and conventions.” That is not a durable or well-supported reason to choose the tool. Model releases move quickly, and repository conventions should come from the checked-in project instructions and the installed framework's documentation. Disgoose's `AGENTS.md` explicitly warns that its installed Next.js version has breaking changes and directs agents to read the local docs before code changes. The model must follow that instruction regardless of provider.

The old Claude Code workflow note is still useful as process context: it records a preference for TDD, domain-specific instructions, and careful requirements work. Those practices can be followed by Codex too. The useful distinction is therefore **workflow continuity vs. current task fit**, not which provider supposedly has the most Next.js training data.

## Model use by task

| Work | Suggested model | Why |
|---|---|---|
| Full audit, architecture decision, security/privacy review, cross-module debugging | GPT-6.3 Astra (high) in Codex; Claude Opus 5.6 is a strong alternative | Needs repository-wide reasoning, source checking, and careful synthesis |
| Focused fixes, tests, small refactors, routine UI work | GPT-6.2 Sol; or Claude Sonnet 5.6 in Claude Code | Better fit for bounded daily work and usage efficiency |
| Mechanical summaries/classification or repetitive low-risk chores | Smaller/fast model only after the task is well specified | Keep it away from final security, data-integrity, or architecture decisions |

OpenAI's current Codex model guide says to select the model and reasoning effort based on task complexity, with GPT-6.2 Sol as its everyday coding starting point ([Models in ChatGPT and Codex](https://learn.chatgpt.com/docs/models)). Anthropic documents model switching and defaults directly in [Claude Code model configuration](https://code.claude.com/docs/en/model-config). Both vendors' self-reported comparisons are vendor evaluations, not a substitute for trying representative Disgoose tasks and reviewing the actual diffs.

## Practical project setup

1. Keep one primary agent and keep `AGENTS.md`, `CONTEXT.md`, migrations, and ADRs as the project source of truth.
2. Start the audit with a high-reasoning flagship model. Ask it to cite repository paths and lines, label facts versus hypotheses, and avoid changing application code during the audit.
3. Use the everyday model for small approved roadmap tickets, with a specific acceptance criterion and the project's existing test command.
4. For security-sensitive or disputed findings, ask for a second review from the other provider if available, then verify the claim against source code, current official docs, and tests. Treat agreement between models as a lead, not proof.
5. Before any code change, require the agent to read the installed Next.js docs referenced in `AGENTS.md`; do not rely on remembered framework APIs.

### Model names change

Use the latest available equivalent in the model picker if these names are retired or unavailable in the owner's plan. The exact model shown in a product can vary by plan and rollout. This recommendation was checked against official provider pages on the date above; re-check current availability when starting a long project.
