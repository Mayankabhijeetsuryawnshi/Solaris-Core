# Changelog

All notable changes to the Solaris AI Ecosystem project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

- Added an independent dark theme for Monochrome.
- Removed Astra voice code and its local API routes.
- Replaced legacy export instructions with Solaris setup and verification steps.

## [1.9.0]

- Fixed the utility panel on narrow landscape screens. It opens as a bounded drawer without squeezing the workspace.
- Removed Astra voice mode from the workspace interface.

- Galaxy and Monochrome share the full workspace and retain conversations when switching. The selector stays visible during scrolling.
- Viewport-fixed trails follow the pointer while scrolling. Monochrome adds liquid ink, drifting shapes, droplets, and ripples with reduced-motion support.
- Consensus, Code, and Simulation use distinct trail colors, glowing borders, and workspace gradients. The utility panel uses a black background.
- Model cards show connection and reply progress with per-card retry. The utility panel reports chat health.
- Cloudflare Pages Functions route chat server-side and enforce request quotas. The web bundle contains no provider credentials.

## [1.8.4] - 2026-07-11

### Added
- **Core Operations Dashboard**: Integrated a brand-new operations console featuring real-time telemetry, database explorers, performance benchmarks, and interactive API documentation.
- **Durable Database Layer**: Developed an Express-backed server-side database for user state, session backups, performance logs, and custom telemetry data.
- **Email & Passcode Authentication**: Full registration and authentication system with token state and profile visualization.
- **Docker Support**: Container configurations via fully multi-staged `Dockerfile` and `docker-compose.yml` orchestrators.
- **Continuous Integration**: Added GitHub Actions workspace workflows under `.github/workflows/ci.yml`.
- **API Documentation**: Formulated full OpenAPI 3.0 specs and built an interactive REST client browser inside the UI.
- **Unit & End-to-End Tests**: Installed automated assertions and diagnostic mock runner systems.
- **Analytics Module**: Dynamic data-visualizer graphs detailing chat volumes, model distribution ratios, latencies, and service integrity.
- **Theme Persistence**: Enabled robust sync and local storage caching for system UI dark and light themes.

## [1.8.0] - 2026-07-11

### Added
- **Solaris Core Brand Banner**: Added responsive glowing plasma vector-art banners with live indicators indicating swarm debate statuses.

## [1.5.0] - 2026-07-10

### Added
- **Swarm Debate Logic**: Developed simultaneous query engines targeting six distinct model personalities (Gemini, Claude, GPT, Llama, Qwen, DeepSeek).
- **Physical Vector Physics**: Interactive gravity and node orbit mapping inside debates.
