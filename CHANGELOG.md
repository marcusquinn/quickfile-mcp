# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Security

- Raised `@modelcontextprotocol/sdk` to `^1.32.3`, upgraded `zod` to `^4.6.7`
  (updating `ZodError.issues` handling in `src/tools/schemas.ts`), and refreshed
  transitive dependencies (`cross-spawn`, `proxy-addr`, `body-parser`,
  `@hono/node-server`, `hono`, `fast-uri`, `ip-address`, `qs`) to resolve all 10
  production `npm audit --omit=dev` vulnerabilities (#184).

## [5.0.0] - 2026-12-23

### Added

- Added `quickfile_credit_note_create` for creating `void`, `refund`, and `hold`
  credit notes through REST v2 with read-back verification (#172).
- Added `quickfile_system_capabilities` to report supported operations,
  known QuickFile REST v2 limitations, and usage notes at runtime (118 tools in
  total: 39 curated plus 79 generated REST v2 operations) (#172).
- Added a duplicate-bank-line guard to `quickfile_rest_payments_client_post` and
  `quickfile_rest_payments_supplier_post` that refuses posting when an untagged
  bank transaction of the same amount exists within 7 days unless
  `allow_new_bank_line: true` is supplied (#172).
- Added weekly `REST Spec Drift` tracking to detect published QuickFile REST v2
  schema changes (#161).

### Changed

- **Breaking:** Regenerated `src/generated/rest-operations.json` against
  QuickFile's updated Swagger 2.0 v2 schema, which renamed `operationId`s for 35
  of 79 generated `quickfile_rest_*` tools (for example,
  `quickfile_rest_client_payment_post` is now
  `quickfile_rest_payments_client_post`, `quickfile_rest_supplier_payment_post`
  is now `quickfile_rest_payments_supplier_post`, `quickfile_rest_invoice_put`
  is now `quickfile_rest_invoices_put`, `quickfile_rest_ledger_search` is now
  `quickfile_rest_ledgers_search`, `quickfile_rest_document_upload_*` are now
  `quickfile_rest_documents_*`, and `quickfile_rest_bank_*` are now
  `quickfile_rest_banks_*`). Updated payment guards, capability metadata,
  documentation, and unit tests to match (#178).
- **Breaking:** Removed the unsupported legacy `CREDIT` invoice type from
  `quickfile_invoice_search` and `quickfile_invoice_create` (QuickFile REST v2
  returns HTTP 400); use `quickfile_credit_note_create` instead (#172).

### Fixed

- Fixed the `REST Spec Drift` check failing because QuickFile's published schema
  no longer includes `host`; the generator now rejects only a mismatched host
  (#178).
- Re-declared the multipart `formData` fields of the three document upload
  operations (`/documents/general`, `/documents/receipt`, `/documents/sales`)
  when the published schema omits them so uploads keep working (#178).

## [4.1.0] - 2026-10-09

### Added

- Exposed the newly published REST v2 operations for estimate status changes,
  estimate-to-invoice conversion, and single or batch invoice sending as
  confirmation-gated generated tools (79 REST operations, 116 tools in total).
- Added the published optional `exchange_rate` and `credit_note` fields to the
  generated invoice and purchase write schemas.

### Fixed

- Purchase and purchase-order create/update now send `supplier_reference`. The
  previous misspelled `suppplier_reference` field was silently ignored by the
  API, so supplier references were never saved. Reported in #154.
- Refreshed the generated REST snapshot to match the published v2 schema, so the
  release-time `check:rest` gate passes again.

## [4.0.3] - 2026-09-08

### Fixed

- Resolved default account aliases consistently and aligned missing-token diagnostics.
- Rejected unsupported query values before sending REST requests.
- Reported partial purchase deletion progress when a later deletion fails.

### Changed

- Corrected VAT guidance for agents and documented enabling the npm Corepack shim.

## [4.0.2] - 2026-09-04

### Changed

- Updated pinned GitHub Actions to supported runtimes.
- Clarified account aliases, VAT posture, CLI payloads, and source-client setup
  in the README.

### Fixed

- Made the setup helper reject Node.js versions that do not match the pinned
  `.nvmrc` release.
- Counted generic default-account bearer-token variables in setup status output.

## [4.0.1] - 2026-09-04

### Added

- Added public npm installation and a least-privilege GitHub Actions trusted
  publishing job with automatic package provenance.

### Changed

- Limited the npm archive to compiled runtime files, package metadata, the
  README, and license.
- Moved local Husky setup to an explicit development command so registry
  installs do not advertise a package lifecycle script.

### Security

- Updated transitive `fast-uri` and `qs` dependencies to resolve all production
  `npm audit` findings before the first registry publication.

## [4.0.0] - 2026-09-03

### Added

- Added a dependency-free `quickfile` CLI that lists accounts and tools,
  describes schemas, and invokes the same sanitized REST handlers as MCP.
- Added MCP read-only/destructive annotations and mandatory confirmation gating
  for MCP and CLI operations that create, update, send, upload, or delete data.
- Added shared fail-closed tool-input validation before QuickFile requests.
- Added a prepack build so published packages always include current CLI and MCP
  binaries.
- Added generated `quickfile_rest_*` tools for all 75 operations in QuickFile's
  published REST v2 schema, including journals, ledgers, inventory, payments,
  projects, purchase orders, contacts, recurring templates, and general uploads.
- Added a deterministic schema generator and reviewed REST operation snapshot.

### Fixed

- Read MCP and CLI version metadata from `package.json` instead of reporting the
  stale hard-coded server version.
- Rejected ambiguous `QUICKFILE_DEFAULT_*` token variables instead of silently
  routing them through the generic default-account credential path.

### Changed

- **Breaking:** Mutating MCP tool calls now require `confirmed: true`; CLI calls
  provide the same signal through `--confirm`.

### Documentation

- Documented readiness for the 1 June 2027 legacy API shutdown and clarified
  when to use QuickFile's official hosted read-only MCP server.
- Updated personal-token setup guidance to use QuickFile's Developer Dashboard.

## [3.0.0] - 2026-08-10

### Added

- Explicit multi-account routing through a required `account` argument on every
  MCP tool.
- Read-only live integration coverage for each securely injected account token.

### Changed

- Migrated all supported tools from the legacy v1.2 API to the QuickFile beta
  REST API.
- Replaced account-number, MD5, and Application ID authentication with personal
  bearer tokens injected as `QUICKFILE_<ACCOUNT>_API_KEY` variables.
- Removed legacy-only note creation and estimate lifecycle tools that are absent
  from the current REST OpenAPI specification.
- Adopted the repository's exact Node.js 24 LTS and npm 11 runtime policy while
  raising the MCP SDK dependency floor.

### Security

- Raised the MCP SDK dependency floor and refreshed its transitive dependency
  tree to resolve all production `npm audit` findings.
- Removed plaintext credential-file setup and documented least-privilege secret
  manager injection.
- Restricted debug request logging to HTTP methods, paths, and account aliases;
  authorization headers, query values, bodies, and responses remain hidden.

## [2.0.0] - 2026-05-01

### Changed

- **Breaking**: `vatPercentage` no longer silently defaults to 20% when no `businessProfile` is configured. Callers must provide an explicit per-line VAT rate, or configure `businessProfile.vatRegistered=false` to omit VAT rates and use implicit 0%.

## [1.0.3] - 2026-03-01

### Security

- **Dependency updates**: Upgraded `@typescript-eslint/eslint-plugin` and `@typescript-eslint/parser` from v6 to v8, resolving 6 high-severity `minimatch` ReDoS vulnerabilities in the transitive dependency chain
- **Previous lockfile update** (v1.0.2): Resolved 3 high-severity `@modelcontextprotocol/sdk` vulnerabilities (ReDoS, cross-client data leak, DNS rebinding) and 2 high-severity `qs` vulnerabilities (DoS via memory exhaustion)

### Fixed

- **Lint config**: Added `caughtErrorsIgnorePattern` to `@typescript-eslint/no-unused-vars` rule for proper catch clause handling
- **Unused variable**: Prefixed unused catch variable with `_` in `src/tools/report.ts`

## [1.0.2] - 2026-03-01

### Fixed

- **Version sync**: package.json version now matches README badge (1.0.2)

### Documentation

- **README tool count** (retroactive): Acknowledged correction of tool count from 40+ to 37, applied in PR #8 between v1.0.1 and v1.0.2 releases

## [1.0.1] - 2025-12-01

### Added

- **Expanded Unit Test Suite**: 201 tests (up from 118) with 95.85% code coverage
  - `tests/unit/client.test.ts` - New: QuickFileApiClient, QuickFileApiError, singleton management
  - `tests/unit/auth.test.ts` - Added: loadCredentials tests with file mocking
  - `tests/unit/schemas.test.ts` - Added: Additional schema edge cases (OptionalDateSchema, ClientUpdateSchema, InvoiceGetSchema, BankSearchSchema, BalanceSheetSchema, error message formatting)

### Fixed

- README typo: "multicurrencyaccounting" → "accounting"

## [1.0.0] - 2024-12-01

### Added

- **ESLint Configuration**: Comprehensive `.eslintrc.json` with TypeScript strict rules
- **Zod Validation Schemas**: Runtime input validation for all tool arguments (`src/tools/schemas.ts`)
- **Shared Utilities Module**: Centralized error handling, logging, and helper functions (`src/tools/utils.ts`)
- **Structured Logger**: Level-aware logging (info/warn/error/debug) that respects `QUICKFILE_DEBUG` env var
- **Unit Test Suite**: 118 tests covering utilities, schemas, and authentication
  - `tests/unit/auth.test.ts` - MD5 hash generation, credential validation
  - `tests/unit/utils.test.ts` - Error handling, response formatting
  - `tests/unit/schemas.test.ts` - All Zod validation schemas
- **Integration Test Suite**: 16 tests verifying real API connectivity
  - `tests/integration/api.test.ts` - All major API endpoints tested

### Changed

- **Refactored All Tool Handlers**: Reduced code duplication by ~35% using shared utilities
- **Improved Error Handling**: Centralized `handleToolError()` replaces duplicate try/catch blocks
- **Updated Jest Configuration**: Added ESM module mapping, relaxed TypeScript for tests

### Security

- **Debug Log Redaction**: Sensitive authentication data (account number, MD5 hash) now redacted in debug output
- **MD5 Documentation**: Added comprehensive security documentation explaining API-mandated MD5 usage

### Fixed

- **ESLint Compliance**: All if statements now use curly braces
- **Variable Shadowing**: Renamed `client` to `apiClient` in tool handlers to avoid conflicts

## [0.1.0] - 2024-11-30

### Added

- Initial release of QuickFile MCP Server
- **System Tools**: Get account details, search events, create notes
- **Client Tools**: Search, get, create, update, delete clients; manage contacts; get login URLs
- **Invoice Tools**: Search, get, create, delete invoices; send by email; get PDF; estimate operations
- **Purchase Tools**: Search, get, create, delete purchase invoices
- **Supplier Tools**: Search, get, create, delete suppliers
- **Bank Tools**: Get accounts, balances, search transactions; create accounts and transactions
- **Report Tools**: Profit & Loss, Balance Sheet, VAT obligations, Ageing, Chart of Accounts, Subscriptions
- MD5-based authentication following QuickFile API v1.2 specification
- Secure credential storage at `~/.config/.quickfile-mcp/credentials.json`
- Setup script for installation and OpenCode integration
- Comprehensive documentation (README, AGENTS.md, agent files)
- OpenCode agent configuration
- TypeScript implementation with strict type checking

### Security

- Credentials stored with 600 permissions
- API key never exposed in logs or output
- Submission numbers auto-generated to prevent replay attacks
