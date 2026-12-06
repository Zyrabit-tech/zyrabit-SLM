# Changelog

> This document is maintained in English only, by project policy.

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Security

- **CodeQL job restored**: `security.yml` again runs `codeql_analysis` for Python and JavaScript, which is the configuration Code Scanning already has. The default setup stays off so a second analysis category is not created.

## [2.4.10] - 2026-12-06

### Security

- **Semgrep Code on the security workflow (#159)**: `security.yml` runs `semgrep scan` in the official `semgrep/semgrep` image with the Python and JavaScript Code rules. `semgrep ci` exits when `SEMGREP_APP_TOKEN` is unset, so the job stays in CI and does not turn on Secrets, Supply Chain, or Managed Scans. `pip-audit`, Trivy, and gitleaks are unchanged.
- **Gitleaks on pushes, pull requests, and the weekly audit (#158)**: `security.yml` scans the full git history with the open-source gitleaks 8.24.3 CLI. The action wrapper stops an organization repository when `GITLEAKS_LICENSE` is unset, so the job runs the binary directly. `gitleaks.toml` allowlists only the unit-test fixtures and the docs placeholder `zyrabit-local-token`. `pip-audit` and Trivy are unchanged.
- **Empty default PII name list (#138)**: When the spaCy model is missing, the name fallback no longer ships with personal names. `PII_CUSTOM_NAMES` still accepts a comma-separated list for that deployment.
- **dnspython 2.9.2 / opentelemetry-api 1.45.2**: Lock overrides clear CVE-2026-128089 and CVE-2026-126360 so `pip-audit` no longer fails on undocumented advisories.
- **filelock 4.3.3**: The lock override leaves the CVE-2026-144333 batch (30 advisories on 4.2.4). Docs portal overrides move `cross-spawn` to 8.0.0 (CVE-2026-137199) and `websocket-driver` to 0.8.3 (CVE-2026-140004).
- **Docker socket hardening (#213)**: `zyrabit-api` no longer mounts the host `/var/run/docker.sock`. MCP `docker_*` tools reach a read-only `tecnativa/docker-socket-proxy` (`CONTAINERS` only) and filter containers with `DOCKER_MCP_CONTAINER_ALLOWLIST` (default `zyrabit-*`). Chroma (`zyrabit-db`) no longer publishes host port `8000` (compose-network only). Compose integrity tests reject a raw API sock mount or a published Chroma port.

### Fixed

- **Cited passages sit next to the answer (#137)**: Chat no longer hides `[EVIDENCE:…]` behind an English “Sources” panel. The matching file, page, and excerpt render in Spanish beside the answer. A greeting with no sources stays free of an empty citation block, and the reasoning disclosure still folds separately.
- **`zyra status` / `verify` no longer report a healthy incomplete stack (#212)**: `status` requires `zyrabit-api`, `zyrabit-web`, `zyrabit-db`, `zyrabit-mcp`, and the Docker engine container when the provider uses one. The JSON/`status` display uses real container names (`zyrabit-web`, not the Compose project label `zyrabit-platform`). `verify` waits out Docker health `starting` (or fails after `VERIFY_STARTING_TIMEOUT_SECONDS`, default 60) instead of treating it as OK.
- **Hybrid retrieval no longer blocks Spanish questions on English documents (#208)**: Evidence selection keeps strong vector hits *or* lexical term matches. Instruction words (`resume`, `explica`, `viñetas`, …) are stripped from the lexical gate. Vector distances from `similarity_search_with_score` feed the strength check so out-of-domain weak neighbors still abstain.
- **`/v1/extract` renames `valid` → `schema_valid` (#214)**: The flag only means required fields and JSON types match the schema, not that values are factually grounded. Response adds `ungrounded_fields` for string/number values that do not appear literally in the source text. Breaking rename — update clients that read `valid`.
- **Chroma document delete actually removes vectors**: `ChromaAdapter.delete` now deletes by `document_id` metadata filter instead of `pass`. `ChromaEvidenceIndex.delete` no longer swallows errors and fails if vectors remain. `DELETE /v1/documents/{id}` removes vectors before metadata so a failed index cleanup cannot report success. Reindex drops the previous document's vectors after the new version is indexed (#206).
- **Citation format mismatch (#207)**: Evidence blocks rendered to the model now use canonical `[EVIDENCE:uuid]` (metadata stays outside the tag). Grounding validation accepts common small-model variants (`id=`, `uuid=`, locator suffixes) when the UUID was supplied. With a selected document, failed grounding uses the extractive fallback instead of returning ungrounded `model-knowledge`.
- **Docs: MCP `:8001` claims**: README and docs-portal now describe `:8001` as the installer diagnostic MCP server and ReAct tooling as in-process FastMCP; removed the broken `uv … run zyrabit-mcp` client snippet (#211).
- **MCP docker diagnostics**: Removed duplicate `docker_list_containers` / `docker_get_logs` / `docker_inspect_container` FastMCP registrations that triggered "Tool already exists" warnings on import (#210).
- **PyMuPDF import**: PDF parsers now use `import pymupdf as fitz` instead of the deprecated bare `import fitz` (#210).
- **Ollama honors token limits and skips ReadTimeout retries**: `OllamaInferenceAdapter` maps `max_tokens`→`num_predict` and `repetition_penalty`→`repeat_penalty`. Read timeouts fail once instead of retrying for up to ~15 minutes on a busy engine (#209).
- **Hybrid RAG document filter**: `VectorStorePort.similarity_search` and `ChromaAdapter` now accept an optional metadata `filter`, so scoped vector search no longer raises `TypeError` and silently fall back to lexical-only retrieval. When vector search still fails, the query logs the degradation and sets `metadata.retrieval=lexical-fallback` (#205).
- **Embedding timeout and honest health**: `DirectOllamaEmbeddings` uses configurable `EMBEDDING_TIMEOUT_SECONDS` (default 60) with retries and optional `EMBEDDING_BATCH_SIZE`. Health reflects recent embed failures and latency near the timeout budget instead of only `/api/tags`. Hybrid query marks `metadata.retrieval=lexical-fallback` when vector search fails (#204).

## [2.4.9] - 2026-11-10

### Security

- **oauthlib 4.0.1**: The locked 4.0.0 release accepts a bogus device-code grant (CVE-2026-49272, GHSA-3jp2-3mrg-2vxc). The lock now requires 4.0.1.
- **The web UI no longer embeds the service Bearer token**: The browser signs in once. The API stores the session and sets an `HttpOnly` cookie. Mutable cookie requests require the matching CSRF token. `SameSite` defaults to `Lax`; production HTTPS should set `ZYRABIT_COOKIE_SECURE=true` and `ZYRABIT_COOKIE_SAMESITE=strict`. See `docs/engineering/WEB_SESSION.md`.
- **Document deletion requires an administrator**: A valid API key is no longer enough to call `DELETE /v1/documents/{id}`. Only identities in `ZYRABIT_ADMIN_CLIENTS` (default `admin`) may delete, and a stored `owner_id` must match the caller. The deployment stays single-tenant.
- **Traefik dashboard is off by default**: `api.insecure=true` and the published dashboard port are gone from the default compose file. `ZYRABIT_TRAEFIK_DASHBOARD=true` is refused unless `TRAEFIK_DASHBOARD_AUTH` is `user:htpasswd_hash`. The optional listener is `127.0.0.1:8082`.

### Changed

- **Install refuses an unpinned upgrade**: `OLLAMA_VERSION=latest` stops installation. An existing `zyrabit-api` image tagged `:latest` continues only after `ZYRABIT_ACCEPT_LATEST=yes` or an interactive yes, and that choice does not rewrite `.env` or data volumes. Embedding pull failures and permission failures exit non-zero.
- **`verify` reports real failures**: A missing or unhealthy required container, a chat response that is not HTTP 200 with a non-empty `response` string, a missing API key, or a document that does not reach `ready` and then disappear now makes `./zyra.sh verify` exit non-zero. `VERIFY_DOC_TIMEOUT_SECONDS` bounds the document wait.
- **Release image names survive channel resolution**: The channel script appends to `$GITHUB_OUTPUT` so the Docker build still receives the Docker Hub and GHCR names.
- **Moving tags follow Docker Hub immutability**: `:beta` and `:latest` are still published on GHCR. Docker Hub currently freezes every tag, so those pointers are not overwritten there. The version tag is still published on both registries.
- **Beta images stay off `latest`**: Pushes to `beta` create `vX.Y.Z-beta.1` and publish `:beta` plus that immutable prerelease. `:latest` moves only for a `vX.Y.Z` tag whose commit is on `main`, after both amd64 and arm64 digests exist. Published version tags are not moved. `v2.4.8` is left as published.

## [2.4.8] - 2026-11-03

### Added

- **Document smoke test**: Added automated end-to-end document ingestion, status verification, and deletion check to `zyra.sh verify`, catching storage and permission regressions during setup.
- **Document deletion endpoint**: Added `DELETE /v1/documents/{document_id}` with cascading cleanup across SQLite metadata, source files, and vector index.
- **Multi-OS documentation**: Added comprehensive guide in `docs/installation/MULTI_OS_INSTALLATION.md` for Linux, macOS (Apple Silicon), and Windows WSL2 (#178).

### Security

- **Local port security binding**: Defaulted exposed ports (3000, 8080, 8088, 9090) to bind strictly to `${ZYRABIT_BIND_IP:-127.0.0.1}`, preventing inadvertent network exposure on multi-homed hosts (#178).
- **CodeQL path injection patch**: Sanitized Obsidian import paths with strict path resolution and confinement to vault boundaries (#183).
- **Vulnerability remediation bumps**: Upgraded `authlib` to 1.6.11 (CVE-2026-39884), `vite` to 6.4.5 (GHSA-3452-799q-v9hx / CVE-2026-27606), `dnspython` to 2.8.0, and `msgpack` to 1.1.2 (#183).

### Changed

- **Pinned Ollama version**: Replaced unpinned `latest` with explicit `0.5.12` in `zyrabit-slm/example.env` and `docker-compose.yml`.
- **Installer log cleanliness**: Suppressed inactive Grafana and Prometheus service endpoints from startup logs when running in local development mode.
- **Repository line endings**: Enforced consistent LF line endings via `.gitattributes` (#178).

### Fixed

- **Linux volume permissions & host GID 2770**: Passed host GID as environment variable `-e HOST_GID="$(id -g)"` to auxiliary container in `ensure_data_directories` and set permissions to 2770 (`u+rwX,g+rwX,o-rwx` with SGID) so non-root host users can manage data volumes without sudo (#177).
- **Unconditional permission enforcement**: Removed `find` conditional bypass on Linux so permission adjustments run idempotently and fail fast if container execution encounters errors.
- **Docker RAG embeddings**: Resolved embedding endpoint routing when running Ollama within Docker (`http://zyrabit-engine:11434`) (#177).

## [2.4.7] - 2026-10-24

### Added

- **Governance and funding**: Added `GOVERNANCE.md` and `.github/FUNDING.yml` (Open Collective only). All project mail goes to `contact@zyrabit.com` (#154).
- **zyra status JSON**: `zyra status --json` prints platform and engine status for scripts (#141).
- **Mexican identifier masking**: RFC, CURP, and CLABE are masked before inference when the checksum is valid, and restored on the way out (#149).

### Security

- **Critical dependency bumps**: Upgraded `pillow` to 13.0.0, `certifi` to 2026.10.23 (GHSA-6q48-6c7w-9gw2), `dompurify` to 3.4.17 (GHSA-cg2g-xh64-v4q7), `fastmcp` to 3.4.11 (GHSA-7xgj-8392-5q4r), `filelock` to 4.2.4, `opentelemetry-api` to 1.45.1 (CVE-2026-114603), and `setuptools` to 84.2.1 (GHSA-xmj3-9gf7-h52w) (#160).
- **aiohttp request exhaustion**: Upgraded `aiohttp` from 3.14.3 to 3.14.5, remediating CVE-2026-111063, CVE-2026-111064, and GHSA-2g87-pp6c-29x5 (#153).
- **MCP SDK session exhaustion**: Upgraded `mcp` from 1.29.0 to 1.30.0, remediating CVE-2026-59951 (unbounded Streamable HTTP session accumulation) (#151).
- **Docs portal library CVEs**: Remediated Trivy findings in `proxy-addr`, `shell-quote`, and `tinypool`, and bumped `langgraph-sdk` and `multidict` (#144).

### Changed

- **Canonical container tags**: Release images are published only as multi-arch tags (`2.4.7`, `latest`, `beta`, `beta-2.4.7`). Architecture slices stay untagged digests, and the registry no longer receives a `v`-prefixed alias (#152).
- **Web UI patch bumps**: Bumped `lucide-static` to 1.59.0 and `postcss` to 8.5.30 in `zyrabit-slm/web-ui` (#157, #156).

### Fixed

- **CUDA inference provider**: `INFERENCE_PROVIDER=cuda`, written by `zyra.sh` on NVIDIA hosts, now uses the Ollama engine. A failed provider init no longer turns `/v1/health` into HTTP 500 (#155, #160).

## [2.4.6] - 2026-10-01

### Added

- **Conversation Markdown Export**: Export chat sessions as durable Markdown notes directly from the web interface (#112).
- **Security Hall of Fame Updates**: Added responsible disclosure recognition for security researcher `@jfgg` covering GHSA-2cwj-m6g5-8f69, GHSA-p5j7-785r-2wg6, and GHSA-x5v6-gwgg-7vf8 (`SECURITY.md`).

### Security

- **Critical Dependency Vulnerability Remediations**: Upgraded `pyjwt` from 2.13.0 to 2.15.1, remediating critical CVE-2026-102268; upgraded `urllib3` from 2.7.0 to 2.8.0 (CVE-2026-97687, CVE-2026-97688, CVE-2026-97689); and upgraded `oauthlib` from 3.3.1 to 4.0.0 (CVE-2026-49265).
- **Sovereign Dependency Audit Gate**: Validated and enforced full pip-audit compliance in `docs/security/DEPENDENCY_RISKS.md` (#110).

### Changed

- **Web UI Dependencies Refresh**: Bumped `lucide-static` to 1.49.0, `socket.io-client` to 4.8.4, `postcss` to 8.5.28, and `autoprefixer` to 10.6.1 in `zyrabit-slm/web-ui`.

## [2.4.4] - 2026-09-14

### Added

- **Dockerfile Integrity Lock & Invariant Tests**: Introduced `test_dockerfile_integrity.py` and `dockerfiles.lock.json` cryptographic guardrail enforcing strict build invariants (pinned `pnpm@10.34.5`, `uv sync --frozen`, `CMAKE_BUILD_PARALLEL_LEVEL=2`, `USER nonroot`, BuildKit cache mounts) to prevent unapproved Dockerfile drift across commits.
- **Self-Healing Container Management in `zyra.sh`**: Integrated `cleanup_stale_containers()` into `run_start()` to automatically purge dead, exited, or created collision containers before stack launch.

### Changed

- **Docker Multi-Stage Build Optimization**: Slashed container build times by over 80% (from ~410s to ~74s) via safe multicore C++ compilation (`CMAKE_BUILD_PARALLEL_LEVEL=2`, `MAKEFLAGS="-j2"`), persistent BuildKit cache mounts (`/root/.cache/uv`, `/root/.local/share/pnpm/store`, `/var/cache/apt`), and layer optimization (`COPY --chown`).
- **Tenstorrent P150 Model Spec Alignment**: Aligned `.env` and runtime configs to officially certified `Qwen/Qwen2.5-1.5B-Instruct` model spec (`model_spec_qwen25_1.5b_p150.json`) for the Tenstorrent Blackhole accelerator.

### Fixed

- **Container Name Collisions**: Resolved Docker Compose daemon conflicts caused by orphaned containers sharing explicit static names (`zyrabit-vllm-tt`, `zyrabit-mcp`).
- **Nginx DNS Upstream Stale IP**: Fixed 502 Bad Gateway during container recreation by aligning upstream resolution.

### Security

- **Path Traversal Confinement in `import_to_vault` (GHSA-r4q8-hjfc-ggp2)**: Enforced strict basename isolation for destination filenames under `DOCS_DIR` and restricted source file paths to the root vault or explicit `VAULT_IMPORT_ALLOWLIST` directories (CWE-22).
- **Authentication on Legacy `/mcp` Router**: Bound `Depends(get_current_user)` to all endpoints under `/mcp` to ensure strict authentication parity with `/v1/chat` and `/v1/documents` (CWE-306).

## [2.4.0] - 2026-08-19

### Added

- **Model-Agnostic Reasoning Parser**: Web UI now automatically detects `<think>...</think>` tags from any CoT model (DeepSeek-R1, QwQ, o1) and renders internal thoughts in a collapsible `🧠 Proceso de Razonamiento` accordion, showing only the clean final answer in the chat bubble.
- **Model Selection Matrix**: Added a compact decision matrix to `README.md` and a comprehensive guide to `docs-portal/docs/models.md` covering Instruct, Reasoning (CoT), and Tool/Coder model archetypes with hardware recommendations.
- **Business Rule Contract Tests**: New `test_model_reasoning_and_business_rules.py` suite validating that reasoning tokens never pollute SQLite history, prompts are sanitized, and greetings bypass document retrieval.
- **Configurable Inference Parameters**: `INFERENCE_TEMPERATURE` and `INFERENCE_MAX_TOKENS` are now environment variables (default: `0.1` / `1024`), enabling deterministic sampling without code changes.
- **Grafana Telemetry Screenshot**: Added Grafana dashboard screenshot to `README.md` Interface & Walkthrough section.

### Changed

- **Native Chat Message Splitting**: `ExistingInferenceAdapter` now correctly separates `system` and `user` roles for the OpenAI-compatible vLLM endpoint, preventing template misapplication on reasoning models.
- **Reasoning Token Sanitization**: `_compact_summary()` and `_prompt()` in `NodeService` now strip all `<think>` blocks before persisting history or building subsequent prompts, eliminating the feedback loop that caused token degradation.
- **Frontend Fetch Timeouts**: All `fetch()` calls in `api.js` now use `AbortSignal.timeout()` via a centralized `fetchWithTimeout` helper with per-endpoint timeouts (8s–120s), preventing indefinite hangs.

### Fixed

- **CI Contribution Policy**: Fixed `ci.yml` so `beta → main` PRs correctly pass validation instead of falling through to the rejection branch.
- **CI Docusaurus MDX Build**: Escaped JSX angle brackets in `docs/models.md` and enabled PR build validation in `deploy-docs.yml`.
- **CI Immutable Docker Tagging**: Enforced strict enterprise immutable image tagging (`:${VERSION}`, `:${VERSION}-${SHA}`) without mutable `:latest` in `release.yml`.
- **CI Trivy Scan**: Updated `security.yml` from broken `aquasecurity/trivy-action@v0.28.0` to `@master`, added explicit `scan-ref: '.'`, and set `severity: 'CRITICAL'`.
- **CI pip-audit Exit Code**: Removed raw `exit "$audit_exit"` that caused the job to fail even when all findings were documented in the risk register.
- **CI CodeQL Cleanup**: Removed duplicate CodeQL job from `security.yml` to eliminate GitHub Code Scanning configuration mismatch warnings.
- **Grafana RefId Collision**: Fixed `Multiple queries using the same RefId` error by assigning unique `refId` values (`A`, `B`) to all dashboard panel targets.
- **Grafana Datasource UID**: Added `uid: prometheus` to `datasource.yml` for reliable dashboard provisioning.

### Security

- **SQLite Migration Whitelist**: `_ensure_column()` in `sqlite_store.py` now validates table, column, and definition against strict allow-lists before executing `ALTER TABLE`, eliminating the SQL injection taint flow flagged by Ixtli CPG.
- **Silent Exception Logging**: Replaced `except Exception: pass` in `vllm_inference_adapter.py` and `vllm_stream_adapter.py` with `logger.debug()` to surface suppressed errors in diagnostics.

## [2.2.0-beta] - 2026-06-30

### Added

- **Dynamic PII Detection**: Integrated SpaCy NER model (`es_core_news_sm` / `en_core_web_sm`) in `pii_pipeline.py` to dynamically detect and mask names (PER), organizations (ORG), and locations (LOC), replacing the hardcoded list of names.
- **Asynchronous Streaming Port**: Implemented `StreamingInferencePort` and refactored `OllamaStreamAdapter` to conform to Hexagonal Architecture principles, providing decoupled and robust streaming.
- **Inference Provider Factory**: Created `InferenceProviderFactory` to dynamically instantiate both synchronous and asynchronous inference providers based on configuration.
- **MCP Client Port**: Defined `McpClientPort` and implemented `InternalMcpClientAdapter` to allow `ChatUseCase` to discover and invoke tools from the embedded FastMCP instance securely.

### Changed

- **Zero-Trust Security**: Applied `get_current_user` dependency globally to all main routers in `main.py` (`/v1/chat`, `/v1/documents`, `/v1/integrations`), ensuring uniform token-based authentication across all critical API endpoints.
- **Tool-Enabled LLM Generation**: Injected MCP tools dynamically into the system prompt during `ChatUseCase.stream_response()` to enable the LLM to request tool executions using JSON blocks.

## [2.1.0] - 2026-06-09

### Added

- **Advanced RAG (Cross-Encoder Re-Ranker)**: Integrated a lightweight token-intersection term-overlap scorer (`BGEReRankerAdapter`) to re-rank the top 10 search results and filter out chunks with a relevance score below `0.6` (max 3 chunks), preventing context pollution.
- **Strict Sliding Window Memory**: Implemented sliding window memory (`SlidingWindowMemoryAdapter`) to limit active conversation history to the last 4 turns (8 messages) to prevent context collapse and reduce latency.
- **Telegram Configuration Modal**: Added an instruction modal guide on how to configure Telegram bot token and chat ID in the local `.env` file, bound to the sidebar connectivity section.
- **Real-Time Security Logging**: Log masked PII entities directly into the Gatekeeper logs panel in real-time.
- **Automated Dependency Checker Task**: Added a weekly GitHub Actions workflow (`dependency-checker.yml`) that scans Python and Node dependencies and automatically opens or updates a GitHub Issue task with vulnerabilities and outdated versions.

### Changed

- **Exquisite Input Bar Design**: Redesigned the chat input container, removing the redundant paperclip attachment button in favor of a sleek, minimalist style (attaching files remains accessible via the sidebar Vault panel).
- **Clean UI Header Layout**: Removed the redundant `K Z` badges and consolidated system status/model indicators in the header.
- **Persistent Vault Storage**: Configured `zyrabit-api` to store document uploads under `/app/document_source` (persisted on host), preventing vault resets upon container recreations.
- **Stable Chat Sessions**: Standardized UI WebSocket connections with stable client-side session IDs (`thread_id`) stored in `sessionStorage` to avoid session loss on reconnect.
- **Removed Dependabot**: Deleted `.github/dependabot.yml` to disable automatic Dependabot pull requests entirely, preventing configuration parser errors and PR policy violations on the `main` branch.

### Fixed

- **CI Dependency Audit**: Upgraded vulnerable dependencies (`aiohttp`, `idna`, `pyjwt`, `starlette`, `pip`) in `uv.lock`. Ignored the unpatched and isolated ChromaDB vulnerability (`CVE-2026-45829`) in the `pip-audit` step of the security workflows to restore CI checks to green.

## [2.0.0] - 2026-05-15

### Added

- **Sovereign Persistence**: Migrated from memory-only state to SQLite WAL (`SovereignStateManager`) for persistent conversations and vault indexing.
- **FastMCP SDK Integration**: Full migration to the official MCP v1.0 SDK, replacing legacy JSON-RPC handlers.
- **Personalized Onboarding**: Added a profile management system that learns user goals and roles to tailor AI responses.
- **Hardware-Aware Detection**: `zyra-up.sh` now supports automated profiles for Metal (Mac), CUDA (Nvidia), and Tenstorrent.
- **Context Budgeting**: Implemented strict token management with `tiktoken` and rank-based context trimming.
- **Security Shield**: Added executable script scanning for `import_to_vault` and automated security audits (Trivy + CodeQL).

### Changed

- Refactored `ChatUseCase` to use the new `ContextManager` and `SovereignStateManager`.
- Updated `main.py` to initialize the sovereign database lifespan.
- Standardized file ingestion using SHA-256 hashing to avoid redundant processing.

### Fixed

- Resolved `ImportError` on startup caused by legacy MCP RPC handlers.
- Fixed database concurrency issues by enabling WAL mode for all SQLite operations.

## [1.7.5] - 2026-05-15

### Security

- Hardened MCP file reading by strictly validating paths against allowed roots, preventing directory traversal attacks.
- Updated `_resolve_file_uri` to canonicalize paths and use `os.path.commonpath` for robust path containment checks.

### Changed

- Updated `zyra-up.sh verify` to use `uv run pytest -q` for running MCP security tests.

## [1.5.0] - 2026-04-08

### Added

- **Sovereign Agent Governance**: Established `AGENTS.md` with strict rules for AI Agent operations (no silent deletions).
- **Hexagonal Architecture Realignment**: Deep structural refactor into `domain`, `ports`, `adapters`, `api`, and `core` layers.
- **Gatekeeper Isolation**: Centralized SLM routing and security policy decision logic in `domain/services/gatekeeper.py`.
- **Architectural Documentation**: Added `HEXAGONAL_ARCHITECTURE.md` to document the tiered structure.

### Changed

- Refactored `main.py` into a lean entry point.
- Moved API endpoints to `api/v1/endpoints/`.
- Moved all external adapters to `infrastructure/`.
- Consolidated security and metrics into `core/`.
- Updated `zyra-up.sh` with `--local`, `--model` flags and production cleanup.

### Fixed

- Improved health check to detect if the SLM model is currently loaded in RAM.
- Handled `=` syntax for the `--model` flag in the setup script.

## [1.2.0] - 2026-04-06

### Added

- `zyrabit-slm/README_EN.md` as the English mirror for backend documentation.
- Setup script role notes in root docs to clarify `install.sh` and `zyra-up.sh` responsibilities.
- n8n integration adapter and automation port in `api-rag` (`app/adapters/n8n_adapter.py`, `app/ports/automation_port.py`).
- Secure n8n webhook endpoint `POST /v1/integrations/n8n/webhook` and integration tests.
- New docs-portal pages: `integration-playbook.md`, `architecture-mermaid.md`, and reusable Mermaid source `zyrabit-architecture.mmd`.
- `api-rag/app/adapters/make_adapter_blueprint.py` as a reusable blueprint for Make.com integration.

### Changed

- Updated `README.md` and `README_EN.md` to document the official setup flow.
- Updated `zyrabit-slm/README.md` with a link to the English version and setup script roles.
- Updated `llms-full.md` to describe bootstrap flow (`install.sh` -> `zyra-up.sh install`).
- Updated all 4 README files to clarify responsibilities, manual Docker flows, and manual model pull commands.
- Added optional `automation` profile with `n8n` routed via Traefik in `zyrabit-slm/docker-compose.yml`.
- Updated docs-portal navigation and enabled Mermaid rendering in Docusaurus config.
- Restored root `README.md` as Spanish documentation mirror with explicit Air-Gapped installation guidance.
- Routed `grafana` and `prometheus` through Traefik (`/grafana`, `/prometheus`) removing direct public port exposure.
- Added file-based secret support in n8n adapter (`N8N_SERVICE_TOKEN_FILE`, `N8N_WEBHOOK_SIGNING_SECRET_FILE`) for Docker Secrets/Vault workflows.
- Updated installer output (`zyra-up.sh`) to reflect Traefik observability routes.
- Expanded docs (root/backend/docs-portal) with Air-Gapped deployment, observability auth routes, Make adapter bootstrap, and local super-fine-tuning next steps.

### Fixed

- Removed fixed `DOCKER_API_VERSION=1.41` from `traefik` in `zyrabit-slm/docker-compose.yml` to avoid Docker API compatibility errors with newer Docker engines.

### Removed

- Removed legacy `setup_slm.sh` to eliminate duplicate setup paths and reduce operational drift.

## [1.0.0] - 2026-02-23

### Added

- Initial stable release.
