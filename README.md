<div align="center">

# AI Notes

**An AI-powered web notebook for personal knowledge and small teams.**

English · [简体中文](README.zh-CN.md)

[![Vue 3.5](https://img.shields.io/badge/Vue-3.5-42b883)](https://vuejs.org/)
[![Spring Boot 3.2](https://img.shields.io/badge/Spring%20Boot-3.2-6db33f)](https://spring.io/projects/spring-boot)
[![Java 17](https://img.shields.io/badge/Java-17-orange)](https://openjdk.org/)
[![MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

[Feature handbook (中文)](docs/FEATURES.md) · [Setup and configuration](docs/SETUP.md)

</div>

![AI Notes workspace with contextual AI assistant](docs/screenshots/workspace.png)

*Actual browser capture of the updated interface, using fictional notes and simulated API responses.*

## Overview

AI Notes brings personal notes, team spaces, document editing and knowledge organization into one workspace. Markdown and rich text editors sit alongside contextual AI tools, a separate conversation workspace and responsive light/dark browser interfaces.

## Highlights

- **Write and organize:** nested folders, tags, custom properties, favorites, grid/table/kanban views, templates and full-text search.
- **AI assistance:** provider/model selection, summaries, polishing, task extraction, knowledge questions and related-note suggestions (requires a configured provider).
- **Knowledge workspace:** note links, graph visualization and canvases.
- **Collaboration and control:** team space roles, sharing with optional password/expiration, comment and version-history interfaces, attachments, notifications, trash and operation logs.
- **Export:** Markdown, PDF and Word backend endpoints; availability depends on configuration and permissions.

These are current source capabilities, not a claim that every external integration has been independently validated.

## Screenshots and documentation

| Workspace | Preview |
| --- | --- |
| Home and recent notes | ![Home](docs/screenshots/home.png) |
| Note collection | ![Table](docs/screenshots/notes-table.png) |
| Knowledge graph | ![Graph](docs/screenshots/knowledge-graph.png) |

- [Illustrated feature handbook (Chinese)](docs/FEATURES.md)
- [Installation, configuration and verification (Chinese)](docs/SETUP.md)
- [Frontend developer notes](frontend/README.md) · [Backend developer notes](backend/README.md) (older documentation may contain outdated paths)

## Project layout

| Directory | Purpose |
| --- | --- |
| frontend/ | Vue 3.5, TypeScript, Vite 8, Element Plus, Vditor, Tiptap and Pinia |
| backend/ | Java 17, Spring Boot 3.2, MyBatis Plus, MySQL, Redis and FTP file storage |
| docs/sql/ | Available incremental SQL; not a full initial schema |
| .github/workflows/ | Existing main-branch Jpom trigger |

## Run from source

Use Node.js 22.x, npm, JDK 17 and Maven. Prepare an isolated local database, Redis and FTP first; this repository does not contain a complete fresh-database initialization script. See [SETUP](docs/SETUP.md).

~~~bash
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
~~~

Frontend: http://127.0.0.1:3001. After configuring a separate backend database, run mvn spring-boot:run from backend/. Backend API defaults to 8093 with /api context path. Do not point demonstrations at production data.

## License

[MIT License](LICENSE). Third-party software and services retain their respective licenses and terms.
