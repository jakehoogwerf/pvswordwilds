# Technical Preferences

<!-- project.yaml at the repo root is the machine-readable source of truth for
     engine, specialists, naming, performance, platform, and testing.framework.
     This file is the human-readable LEGACY FALLBACK: agents and skills resolve
     each key from project.yaml first and fall back here only when the
     project.yaml key is absent. /setup-engine dual-writes both.
     Forbidden patterns and allowed libraries are NOT migrated — they live only
     in this file. Populated by /setup-engine; updated as decisions are made. -->

## Engine & Language

- **Engine**: Web (no bundler: the files as they are — one `index.html` at the repo root, served by GitHub Pages)
- **Language**: JavaScript (inline in `index.html`), HTML, CSS
- **Rendering**: Canvas 2D (world map) and inline SVG (creatures, characters, UI)
- **Physics**: none (tile-grid movement)

## Input & Platform

<!-- Written by /setup-engine. Read by /ux-design, /ux-review, /test-setup, /team-ui, and /dev-story -->
<!-- to scope interaction specs, test helpers, and implementation to the correct input methods. -->

- **Target Platforms**: Web — school laptops, Chromebooks, iPads and phones
- **Input Methods**: Mixed — touch, mouse, keyboard
- **Primary Input**: Touch / tap (on-screen d-pad and buttons)
- **Gamepad Support**: None
- **Touch Support**: Full
- **Platform Notes**: Primary-school students (Pre-primary to Year 6): large tap targets (48px min), readable font (Atkinson Hyperlegible), read-aloud, reduced-motion support. Must keep working as a single static file on GitHub Pages; `online-config.js` sits beside it.

## Naming Conventions

- **Classes**: PascalCase (few classes; the code is mostly functions)
- **Variables**: camelCase (`curZone`, `lastSavePing`); short global state objects in caps (`S`, `E`, `BT`, `W`)
- **Signals/Events**: `data-act` attributes on buttons, handled by one delegated click handler
- **Files**: kebab-case (`online-config.js`)
- **Scenes/Prefabs**: screens are `show<Name>()` functions setting `app.dataset.screen`
- **Constants**: SCREAMING_SNAKE (`EGG_NEED`, `EXP_PER_LV`, `AREA_LIST`)

## Performance Budgets

- **Target Framerate**: [TO BE CONFIGURED]
- **Frame Budget**: [TO BE CONFIGURED]
- **Draw Calls**: [TO BE CONFIGURED]
- **Memory Ceiling**: [TO BE CONFIGURED]

## Testing

- **Framework**: [TO BE CONFIGURED]
- **Minimum Coverage**: [TO BE CONFIGURED]
- **Required Tests**: Balance formulas, gameplay systems, networking (if applicable)

## Forbidden Patterns

<!-- Add patterns that should never appear in this project's codebase -->
- [None configured yet — add as architectural decisions are made]

## Allowed Libraries / Addons

<!-- Add approved third-party dependencies here -->
- [None configured yet — add as dependencies are approved]

## Architecture Decisions Log

<!-- Quick reference linking to full ADRs in docs/architecture/ -->
- [No ADRs yet — use /architecture-decision to create one]

## Engine Specialists

<!-- Written by /setup-engine when engine is configured. -->
<!-- Read by /code-review, /architecture-decision, /architecture-review, and team skills -->
<!-- to know which specialist to spawn for engine-specific validation. -->

- **Primary**: [TO BE CONFIGURED — run /setup-engine]
- **Language/Code Specialist**: [TO BE CONFIGURED]
- **Shader Specialist**: [TO BE CONFIGURED]
- **UI Specialist**: [TO BE CONFIGURED]
- **Additional Specialists**: [TO BE CONFIGURED]
- **Routing Notes**: [TO BE CONFIGURED]

### File Extension Routing

<!-- Skills use this table to select the right specialist per file type. -->
<!-- If a row says [TO BE CONFIGURED], fall back to Primary for that file type. -->

| File Extension / Type | Specialist to Spawn |
|-----------------------|---------------------|
| Game code (primary language) | [TO BE CONFIGURED] |
| Shader / material files | [TO BE CONFIGURED] |
| UI / screen files | [TO BE CONFIGURED] |
| Scene / prefab / level files | [TO BE CONFIGURED] |
| Native extension / plugin files | [TO BE CONFIGURED] |
| General architecture review | Primary |
