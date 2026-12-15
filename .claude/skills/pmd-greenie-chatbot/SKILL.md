---
name: pmd-greenie-chatbot
description: Greenie, the AI assistant for EPS QAQC inside the Project Control platform. Covers the floating Ask Greenie UI, the current rule-based answer engine, and the plan to move it to the Claude API with tool use over the metrics selectors, including a proxy backend, guardrails, Thai tone and source citation. Use when changing chatbot behaviour, adding question intents, or wiring a real LLM.
---

# Greenie chatbot

## Today (prototype)
- UI: `src/features/greenie/greenie.tsx`. A fixed "Ask Greenie" button at the bottom right opens a 400px panel with a
  green border, the avatar, suggestion chips and a pill input. The welcome text is Thai: "สวัสดีครับ! ผม Greenie…".
- Brain: `src/features/greenie/answer.ts`, a keyword router (project code → brief; overdue; NCR/CAR; cost; delay;
  focus; definitions of the document types). **It answers only from `metrics.ts` selectors**, so the chatbot and the
  charts never disagree.
- The panel footer states that the answers come from sample data and that no AI is connected yet. Keep that note
  until it is no longer true.

## Upgrade path: Claude API with tools
1. Add a small backend proxy (the API key must never reach the browser), for example a serverless function
   `POST /api/greenie`.
2. Model: the latest Claude Sonnet for chat latency and cost, or Opus for deep analysis. Load the `claude-api`
   skill for the current model IDs and SDK usage before you write code.
3. Expose read-only **tools** that wrap the selectors: `get_portfolio_summary`, `get_project_health(code)`,
   `list_issues(filters)`, `get_doc_status(project?, bucket?)`, `get_cost_breakdown(project?)`,
   `explain_document_type(type)`. Return JSON, not prose.
4. System prompt: answer in the user's language (Thai by default, polite male particle "ครับ"), cite the project code
   or document number for every claim, state the as-of date, never invent numbers, and offer the page to open
   (for example "ดูต่อที่หน้า Document Status").
5. Stream responses into the existing panel. Keep the suggestion chips. Log questions with no good answer to grow
   the tools.
6. Guardrails: the tools are read-only. Refuse to change data. When OCR confidence is below 0.8, say that the value
   still needs review.
