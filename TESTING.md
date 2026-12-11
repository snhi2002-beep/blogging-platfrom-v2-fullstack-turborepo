# Application testing guide

This repository uses Vitest for backend unit, integration, and API-level tests. The frontend and shared UI workspace have server-rendered component smoke tests.

## Run the test suites

From the monorepo root:

- \`npm test\` runs all workspace test scripts.
- \`npm run test:unit\` runs backend, frontend, and shared UI unit tests.
- \`npm run test:integration\` runs the backend Prisma repository adapter tests.
- \`npm run test:e2e\` runs the HTTP authentication flow against the Express application with isolated in-memory persistence.
- \`npm run test:coverage --workspace=backend\` creates the backend V8 coverage report.
- \`npm run test --workspace=frontend\` runs frontend page smoke tests.
- \`npm run test --workspace=@repo/ui\` runs shared UI component smoke tests.

Backend coverage output is written to \`apps/backend/coverage\`.

## What is covered

### Backend unit tests

- Registration, login, refresh-token rotation, and forgot-password service use cases.
- Controller request metadata, status codes, JSON envelopes, and refresh-cookie handling.
- Joi validation, request IDs, not-found handling, global error responses, and refresh-cookie validation.
- Password hashing, reset-token hashing, JWT signing/verification, and cookie attributes.
- Kafka event serialization, message keys, headers, and producer error propagation.

### Backend integration tests

The Prisma repository adapter is checked against a mocked Prisma client. These tests verify query shapes, field mapping, transaction composition, refresh-token expiry, and reset-token persistence without requiring a live PostgreSQL service.

### API-level tests

The actual Express application, routing, validation middleware, controller, authentication service, error handler, cookies, and request middleware are exercised through Supertest. A small in-memory repository is used to keep test data isolated and prevent tests from mutating a developer database.

### Frontend and shared UI tests

The login, registration, forgot-password, reset-password, profile, and home welcome views are rendered under React Router. The shared Button, Card, and Code components are rendered to HTML to catch markup and rendering regressions. These are smoke tests; they do not simulate browser input, fetch requests, or navigation after a form submission.

## Current gaps found during test design

These are existing application gaps, not test failures:

1. The frontend reset-password page sends \`POST /auth/reset-password\`, but the backend router does not currently register that endpoint or implement a reset-password use case.
2. The forgot-password frontend page currently changes its local success state and does not call \`POST /auth/forgot-password\`.
3. The backend forgot-password use case currently logs the reset URL; it does not send an email. An outbox event is created during registration, but no outbox worker is present in the repository.
4. Google sign-in/sign-up handlers are placeholders, and the profile page is a placeholder.
5. API tests use an in-memory repository. The Prisma adapter is tested with a mocked client; there is not yet a PostgreSQL-backed migration/transaction test or a live Kafka broker test.
6. The current refresh middleware throws a generic \`Error\` when the cookie is missing or invalid. The global handler maps unexpected errors to HTTP 500, so that path should be changed to a typed 401 application error in a separate behavior-fix change.
7. The backend package build/typecheck scripts reference \`apps/backend/tsconfig.json\`, which is not present in the current repository tree. Prisma's generated client is also not committed and must be generated for a full TypeScript build.

The tests intentionally document the current behavior and avoid silently changing production application logic in a testing-only branch.
