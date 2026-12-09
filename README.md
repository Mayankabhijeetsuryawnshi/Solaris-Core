# Solaris Core

Solaris is a workspace for comparing AI model responses side by side. Use Galaxy for a colorful interface or Monochrome for a neutral workspace with a light or dark theme. The visual switch keeps your current conversation in view.

[Open Solaris](https://solaris-core.pages.dev/) · [Version history](CHANGELOG.md)

| Galaxy on desktop | Monochrome utility drawer |
| --- | --- |
| ![Galaxy workspace on desktop](docs/demo/galaxy.png) | ![Monochrome utility drawer](docs/demo/monochrome-drawer.png) |

Solaris is a multi-model AI workspace. You can send the same prompt to several chatbots, watch their replies stream in, and compare what they say.

Chat and work modes
Feature	What it does
Multi-model chat	Choose which models receive your prompt. The hosted interface lists nine model cards, including GLM 5.2, Kimi K2.7 Code, and DeepSeek V4 Pro.
Individual chats	Open a conversation with one model for follow-up questions.
Response controls	See each card’s progress, copy replies, retry a failed card, or regenerate its answer. Arrange cards in a grid or side-by-side lanes.
Consensus Mode	Compare model answers, run a debate, and synthesize a combined response.
Code Mode	Ask selected models for code or analysis and use the Logic Orchestrator to combine their drafts.
Simulation Mode	Explore interactive physics visualizations and adjust simulation settings.
Sessions and logs	Review prior replies and organize chat sessions. Cross-device sync requires the backend.


Appearance and navigation
- Galaxy uses a colorful space theme. Monochrome uses a mostly black-and-white interface and has its own saved light or dark theme in the latest GitHub code.
- Both looks share the same workspace. Mode accents change the cursor trail, selected card border, and background gradient.
- The black utility panel opens as a drawer on narrow screens. The workspace also has a command palette, workflow presets, and a chat connection indicator.
Extra tools included in the project

The utility panel includes prompt enhancement, image generation and analysis, OCR, document summaries, simulated audio transcription, model mapping, and operations dashboards for benchmarks, analytics, and session storage. There’s also a response checker that flags possible issues for review. Several of these tools require the local Express server or configured providers. The public Cloudflare deployment exposes chat and a health check, so a tool appearing in the menu doesn’t guarantee it works there.
