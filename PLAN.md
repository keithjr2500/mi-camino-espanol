# Mi Camino Español

## Week 3 – Software Engineering Lifecycle and Implementation Plan

**Author:** Ryan Taylor

**Course:** Code Platoon – AI, Cloud & DevOps

**Date:** December 1, 2026

**Application baseline commit:** 84821f1

**Current verified commit (Week 3 Day 4 AM, December 7, 2026):** ac30b3d. Sections 1 to 21 are the original plan and are kept as written; where the implementation differs, a dated "Day 4 AM update" note points to Section 22, which describes the application as built.

## 1. Current System

Mi Camino Español is a beginner A1–A2 Spanish learning application designed to help students learn Spanish vocabulary, practice grammar, complete daily tests and track their learning progress.

### Existing Technology Stack

- Python 3.14.4
- Flask
- Flask-SQLAlchemy
- Psycopg 3
- PostgreSQL
- HTML
- CSS
- Vanilla JavaScript
- Jinja2 templates
- Git
- Python unittest

### Verified Application Baseline

| Component | Result |
|---|---|
| Lessons | 12 |
| Vocabulary records | 96 |
| Practice questions | 89 in starter dataset |
| PostgreSQL tables | 4 |
| API method-route combinations | 20 |
| HTML page routes | 7 |
| Automated tests | 24 passed |
| Failed tests | 0 |
| Dependency issues | None reported |
| Application baseline | 84821f1 |
| Flask server | Operational |
| Existing HTML page routes | 7/7 returned HTTP 200 |
| Node.js | 22.22.1 |
| npm | 9.2.0 |
| Flask | 3.1.3 |
| Flask-SQLAlchemy | 3.1.1 |

### Existing Database Tables

| Table | Purpose |
|---|---|
| lessons | Stores Spanish curriculum |
| vocabulary | Stores Spanish vocabulary and translations |
| questions | Stores practice questions and accepted answers |
| attempts | Stores user answers and learning results |

### Existing Application Functionality

- Lesson management
- Vocabulary management
- Interactive flashcards
- Daily practice tests
- Spanish answer grading
- Incorrect-answer review
- Learning progress tracking
- JSON REST API
- Server-side input validation

### Running the Application

Activate the virtual environment:

`source .venv/bin/activate`

Start Flask:

`python run.py`

Application URL:

`http://127.0.0.1:5000`

### Verified Live API Routes

- GET /api/lessons – HTTP 200
- GET /api/vocabulary – HTTP 200
- GET /api/progress – HTTP 200

### Current Limitations

The application does not currently include React or Amazon Polly pronunciation.

Users can retrieve and manage Spanish vocabulary through the existing frontend, but cannot listen to AWS-generated Spanish pronunciation.

## 2. Week 3 Project Objective

Extend the existing application by introducing React and Amazon Polly while preserving the working Flask API, PostgreSQL database, learning content and automated tests.

## 3. Five Must-Have Requirements

1. Preserve the existing Flask backend, PostgreSQL database and automated tests.
2. Introduce a React frontend using Vite.
3. Retrieve and display Spanish vocabulary through React.
4. Create vocabulary records through React and persist them in PostgreSQL.
5. Provide on-demand Spanish vocabulary pronunciation using Amazon Polly.

## 4. Three Nice-to-Have Features

1. Interactive React flashcards with pronunciation.
2. Spanish sentence pronunciation.
3. React learning progress dashboard.

These features will be considered only after the minimum vertical slice is complete.

## 5. Non-Goals

- Rewriting the existing Flask backend.
- Replacing PostgreSQL.
- Migrating every existing page to React immediately.
- Adding authentication and multiple user accounts.
- Adding advanced AI grading or speech recognition.
- Adding persistent audio caching or S3 storage.
- Deploying the main application to the cloud during the Week 3 planning phase.

The assigned Docker and AWS RDS challenges are separate learning exercises and will be completed independently.

## 6. Proposed Architecture

The existing Flask backend will support two frontend interfaces:

- Existing HTML, CSS, JavaScript and Jinja frontend.
- New React frontend using Vite.

Both frontends will communicate with the same Flask REST API.

Flask will communicate with PostgreSQL using SQLAlchemy and Psycopg.

Flask will communicate with Amazon Polly using Boto3.

AWS credentials will remain on the backend and outside the Git repository.

## 7. Decision A – API Contract

### Selected Approach

Reuse existing Flask API routes wherever possible.

| Method | Endpoint | Status |
|---|---|---|
| GET | /api/lessons | Existing |
| GET | /api/options | Existing |
| GET | /api/vocabulary | Existing |
| GET | /api/vocabulary?lesson_id=ID | Existing |
| POST | /api/vocabulary | Existing |
| GET | /api/vocabulary/ID/audio | Proposed |

> **Day 4 AM update:** the proposed `GET /api/vocabulary/ID/audio` route was not built. Pronunciation uses `POST /api/generate`, which returns Base64 MP3 inside JSON, plus `GET /api/history`, `GET /api/stats` and `GET /api/health`. The existing routes above are unchanged. See Section 22.2.

### Vocabulary Creation

Required JSON fields:

- lesson_id: Valid integer referencing an existing lesson.
- spanish: Required string, maximum 120 characters.
- english: Required string, maximum 120 characters.

Optional fields:

- gender
- example

Successful creation returns HTTP 201 and the newly created vocabulary record.

### Rejected Alternative

Rewrite the API specifically for React.

### Reason

The existing API already supports vocabulary retrieval, creation, validation and persistence.

Rewriting it would increase complexity and regression risks without providing significant benefits.

## 8. Decision B – Amazon Polly Placement

### Selected Approach

React communicates with Flask, and Flask communicates with Amazon Polly using Boto3.

### Request and Response Flow

1. User selects a Spanish vocabulary item.
2. User clicks the pronunciation button.
3. React sends the vocabulary ID to Flask.
4. Flask retrieves the Spanish word from PostgreSQL.
5. Flask validates the stored text.
6. Boto3 requests speech synthesis from Amazon Polly.
7. Polly returns an MP3 audio stream.
8. Flask reads and closes the audio stream.
9. Flask returns MP3 audio to React.
10. The browser plays the pronunciation.

### AWS Credential Management

Use an approved AWS CLI profile or temporary AWS credentials in WSL.

Boto3 will retrieve credentials through its standard credential provider chain.

Never hardcode AWS credentials or place them in React environment variables.

Use least-privilege IAM permissions.

Required permissions for the application and practice may include:

- polly:SynthesizeSpeech
- polly:DescribeVoices

Lexicon-related permissions will be evaluated separately during Day 2 practice.

### Rejected Alternative

React communicates directly with Polly using the AWS JavaScript SDK.

### Reason

Browser-side AWS integration introduces additional temporary credential management and security complexity.

Flask provides centralized validation, credential management, error handling and testing.

### Tradeoffs

The Flask approach introduces an additional network hop, backend bandwidth consumption and potential worker contention.

A browser-side AWS SDK may be appropriate in a future authenticated, high-concurrency application.

### Day 2 Research Questions

- Which Spanish voice sounds most appropriate?
- Which voices support Standard and Neural engines?
- Which voice is suitable for Latin American Spanish?
- Which AWS region supports the selected voice?
- What are the applicable pricing and usage limits?
- How can lexicons and SSML improve pronunciation?

Voice, engine and region selections remain pending Day 2 verification.

## 9. Pronunciation Endpoint

Proposed endpoint:

`GET /api/vocabulary/<int:word_id>/audio`

> **Day 4 AM update:** superseded on Day 3. The Day 3 "Full-Stack Voice Generator" challenge required `POST /api/generate` with a JSON response containing Base64 `audioData`, so the app implements that contract instead. The responsibilities below still apply. The 200 response is `application/json` (not `audio/mpeg`); React checks its `contentType` field, Base64 and size before playback. See Section 22.2.

### Responsibilities

- Retrieve an existing vocabulary record.
- Validate the stored Spanish text.
- Call an isolated Polly service module.
- Return MP3 audio with Content-Type: audio/mpeg.
- Handle AWS errors safely.
- Prevent unnecessary repeated requests.

### Expected Responses

### Expected Responses

| HTTP Status | Content Type | Purpose |
|---|---|---|
| 200 | audio/mpeg | Successful pronunciation |
| 400 | application/json | Invalid stored pronunciation text |
| 404 | application/json | Vocabulary record not found |
| 502 | application/json | Unexpected upstream Polly failure |
| 503 | application/json | Missing or expired credentials, throttling, timeout or temporary service unavailability |

React must verify the HTTP response status and content type before attempting audio playback.

All error responses must follow the existing JSON error-response pattern without exposing sensitive AWS information.

Refer to Section 21, H1, for the complete pronunciation safeguards.

### Rejected Alternative

POST /api/pronounce accepting arbitrary text.

### Reason

The vocabulary-specific endpoint is sufficient for the initial MVP and limits pronunciation to stored vocabulary.

> **Day 4 AM update:** this decision was partly reversed. `POST /api/generate` accepts bounded free text (`text`, 1 to 120 characters) because the Day 3 challenge contract requires it, and also `vocabularyId`, which keeps this section's intent: Flask reads the stored word from PostgreSQL. The React app sends only `vocabularyId`. See Section 22.2.

Repeated requests can still create AWS charges and require safeguards.

## 10. Decision C – CORS Strategy

### Selected Approach

Use Flask-CORS with explicitly approved local React origins.

Approved origins:

- http://localhost:5173
- http://127.0.0.1:5173

### Security Requirements

- Restrict CORS to necessary API routes.
- Allow only required HTTP methods and headers.
- Do not use wildcard origins.
- Disable credentialed cookies.
- Keep the application bound to the local loopback interface.

CORS is not authentication or authorization.

### Rejected Alternative

Vite development proxy.

### Reason

A Vite development proxy is technically valid and avoids cross-origin browser requests.

Flask-CORS is preferred for this learning milestone because it demonstrates same-origin restrictions, CORS headers and OPTIONS preflight requests.

### Verification

Use curl and browser Developer Tools to verify:

- Successful requests from approved origins.
- Correct Access-Control-Allow-Origin headers.
- Successful JSON POST preflight.
- Absence of permission headers for unapproved origins.
- Continued functionality of the original frontend.

## 11. Decision D – Development Order

### Week 3 Day 1 – Software Engineering Lifecycle

- Complete requirements and application inventory.
- Compare architecture alternatives.
- Create and review PLAN.md.
- Complete supervisor critique.
- Define the first Day 3 coding task.
- Perform a two-minute oral explanation.
- Complete the planning lab.

After completing the lessons and planning lab:

1. Complete the PostgreSQL and Python containerization challenge.
2. Complete the AWS RDS MySQL challenge.
3. Create and restore an RDS snapshot.
4. Document verification evidence.
5. Submit coursework in the official aico repository.

These challenges will remain separate from the working Spanish application.

### Week 3 Day 2 – Backend and Amazon Polly

- Complete the AWS Polly overview lesson.
- Complete the Polly Console and CLI lab.
- Verify AWS identity and permissions.
- Explore Spanish voices and speech engines.
- Generate and listen to sample audio.
- Practice lexicons and SSML.
- Record findings in NOTES.md.
- Update Decision B using verified findings.

After completing the lessons and lab:

1. Select Spanish text for the Generating XMLs challenge.
2. Write pseudocode for speech optimization.
3. Use an AI agent to draft lexicon and SSML XML files.
4. Review and refine the XML.
5. Generate speech through the AWS CLI.
6. Listen to and verify the audio.
7. Document and submit the challenge.

Do not implement Flask pronunciation routes or React components on Day 2.

### Week 3 Day 3 – Backend Preparation and React

Implement changes in the following priority order:

1. Implement and verify the automated database isolation safeguard.
2. Configure and test restricted Flask-CORS.
3. Build the React vocabulary list.
4. Build the lesson selector and vocabulary creation form.
5. Verify PostgreSQL persistence.
6. Implement the isolated Amazon Polly service with mocked tests.
7. Implement the pronunciation endpoint.
8. Integrate the React Listen button.

The database safety and vocabulary functionality take priority over speech integration.

If necessary, defer unfinished pronunciation work to Day 4 review and completion.

Refer to Section 21, M2, for the approved implementation priorities.

### Week 3 Day 4 – Review and Explain

- Run regression tests.
- Review application security.
- Verify existing application pages.
- Verify React functionality.
- Review AI-generated code.
- Remove unnecessary complexity.
- Update documentation.
- Prepare the application demonstration.
- Explain the complete architecture independently.

## 12. First Day 3 Coding Task – Database Isolation Safeguard

### Objective

Prevent automated tests from initializing or modifying the existing spanish_learning PostgreSQL database.

### Existing Risk

The current database configuration guard bypasses database validation when TESTING=True.

An incorrectly configured test could inherit the application's PostgreSQL connection and execute destructive database setup or teardown operations.

### Files to Modify

- app/config.py
- tests/test_database_safety.py (new)

### Implementation Approach

Update check_database_url() to fail closed during testing.

Use SQLAlchemy URL parsing to validate the effective database configuration without connecting to the database.

Permit only explicitly approved in-memory SQLite configurations.

Reject PostgreSQL connections, file-based SQLite databases, missing URLs and other unsupported database configurations during testing.

The validation must occur before db.init_app().

Preserve existing non-testing database configuration behavior.

Error messages must not expose database credentials.

### Automated Tests

Add isolated tests covering:

1. Reject the existing spanish_learning PostgreSQL database during testing.
2. Reject dedicated PostgreSQL test databases during the current MVP.
3. Reject file-based SQLite databases.
4. Accept sqlite:///:memory:.
5. Accept sqlite://.
6. Preserve existing non-testing database validation.
7. Reject application initialization when testing is enabled without an approved database override.
8. Verify that unsafe database configuration is rejected before db.init_app() executes.

Use mocked initialization where necessary to ensure negative tests cannot connect to the real database.

### Verification

Record PostgreSQL row counts before and after the task.

Run the isolated database safety tests and the complete regression suite.

Verify that the existing Flask vocabulary endpoint returns HTTP 200.

Review Git changes to confirm that only approved files were modified.

### Definition of Done

- All 24 original tests pass without modification.
- All new database safety tests pass.
- Unsafe testing configurations are rejected before database initialization.
- No automated test modifies the existing PostgreSQL database.
- Existing database counts remain unchanged.
- Existing API behavior remains functional.
- No dependencies are added.
- No credentials are exposed.

### Rollback

Commit this task independently.

If rollback is required, revert the specific implementation commit after reviewing its changes.

No database schema or data changes are intended.

### Next Coding Task – Restricted Flask-CORS

After the database safety safeguard has passed verification:

- Add a verified and pinned Flask-CORS dependency.
- Define CORS_ORIGINS in app/config.py.
- Configure restricted CORS in app/__init__.py.
- Add tests/test_cors.py.
- Verify approved and unapproved origins.
- Verify JSON POST preflight behavior.
- Verify that existing HTML routes remain unaffected.

Refer to Section 21, L1, for the CORS configuration requirements.

## 13. Proposed File Changes

### New Files

- app/speech.py
- tests/test_cors.py
- tests/test_pronunciation.py
- frontend/package.json
- frontend/vite.config.js
- frontend/src/App.jsx
- frontend/src/main.jsx
- React vocabulary components
- React API helper

> **Day 4 AM update:** the frontend uses TypeScript, so the actual files are `frontend/vite.config.ts`, `frontend/src/App.tsx`, `frontend/src/main.tsx`, `frontend/src/components/*.tsx` and the API helper `frontend/src/api/client.ts`. Pronunciation tests are in `tests/test_speech.py` (not `tests/test_pronunciation.py`). Files added later are listed in Section 22.5.

### Existing Files Requiring Minimal Changes

- requirements.txt
- app/__init__.py
- app/api.py
- app/config.py, if required
- .gitignore
- .env.example, non-secret configuration only
- README.md
- NOTES.md
- PLAN.md

### Existing Files to Preserve

- app/models.py
- app/validation.py
- app/grading.py
- app/pages.py
- app/templates/
- app/static/
- seed.py
- seed_data.py
- Existing automated tests

## 14. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| AWS credential exposure | Keep credentials outside Git and React |
| Database credential exposure | Continue environment-based configuration |
| Polly service failure | Isolate pronunciation from core functionality |
| Excessive AWS requests | Generate audio on demand and limit repeated requests |
| AWS request delays | Configure bounded timeouts and retries |
| CORS configuration errors | Use explicit approved origins and fixed ports |
| Invalid lesson ID | Convert frontend form values to integers |
| Database corruption during testing | Use isolated test databases |
| Unexpected AWS costs during tests | Mock external AWS requests |
| Existing frontend regression | Preserve and test existing features |
| AI scope drift | Review agent proposals before implementation |
| Incorrect pronunciation | Evaluate Spanish voices during Day 2 |
| Cloud infrastructure charges | Verify pricing and clean up challenge resources |

## 15. Testing Strategy

### Automated Testing

Preserve the existing baseline of 24 passing tests.

> **Day 4 AM update:** the 24-test baseline was preserved and has since grown. Milestones are in Section 22.6; the current result is 95 backend + 173 frontend = 268 tests.

Add tests for:

- Approved and unapproved CORS origins.
- Successful pronunciation responses.
- Missing vocabulary records.
- Invalid pronunciation text.
- Missing AWS credentials.
- Polly service failures.

Automated tests must not depend on live AWS services or modify the existing learning database.

### Manual Testing

- Verify Flask API responses.
- Verify React vocabulary retrieval.
- Create a vocabulary record.
- Refresh the browser and confirm persistence.
- Play Spanish pronunciation.
- Verify graceful handling of Polly failures.
- Verify existing HTML pages remain functional.
- Review browser Developer Tools.

### Database Safety Requirements

- Automated application tests must explicitly use approved in-memory SQLite databases.
- TESTING=True must not permit connections to the existing PostgreSQL database.
- Database isolation guard tests must verify rejection before database initialization.
- Negative configuration tests must not connect to a real PostgreSQL server.
- Existing automated tests must remain unchanged and continue passing.
- PostgreSQL behavior and persistence will be verified separately through controlled manual integration testing.

The database isolation safeguard must be completed before introducing Flask-CORS or other application features.

## 16. Minimum Vertical Slice

1. Open the React vocabulary page.
2. Retrieve Spanish vocabulary from Flask and PostgreSQL.
3. Select an existing lesson.
4. Create a new vocabulary record.
5. Refresh the browser to verify persistence.
6. Click Listen to generate and play Spanish pronunciation.

If Amazon Polly fails, the user must still be able to retrieve and create vocabulary.

## 17. Week 3 Definition of Done

- Existing Flask backend remains operational.
- Existing automated tests pass.
- Existing frontend remains functional.
- React displays Spanish vocabulary.
- React creates records in PostgreSQL.
- Restricted CORS configuration works.
- Amazon Polly generates Spanish pronunciation.
- Polly errors do not break core features.
- AWS and database credentials remain protected.
- Architecture decisions are documented.
- The complete application request lifecycle can be explained independently.

## 18. Coursework Organization

Maintain the main Mi Camino Español application in:

`~/codeplatoon/projects/mi-camino-espanol`

Maintain official coursework in:

`~/codeplatoon/projects/aico`

Save lesson notes, lab deliverables and challenge solutions under the appropriate Module01-Systems, Week03-SWE_Lifecycle and daily assignment directories.

Do not overwrite instructor-provided instructions or solution examples.

## 19. Supervisor Review

Status: Supervisor review and Prompt D completed.

All 17 supervisor findings have documented engineering decisions. The implementation safeguards are recorded in Section 21.

The first Day 3 coding task is the database isolation safeguard, followed by restricted Flask-CORS.

Implementation remains pending until Day 3. No application source code has been changed during planning.

Review this plan for:

- Unclear requirements.
- Missing acceptance criteria.
- Unsupported assumptions.
- Security risks.
- Missing alternatives.
- Unnecessary complexity.
- AI scope drift.
- Incorrect development order.

Record findings in NOTES.md and make approved corrections to PLAN.md.

## 20. Engineering Principles

### Five-Step Software Engineering Lifecycle

Requirements → Plan → Build → Review → Explain

### Seven-Step AI Orchestration Loop

Orient → Constrain → Propose → Interrogate → Decide → Verify → Commit or Discard

AI assists with engineering tasks, but the developer remains responsible for requirements, architecture, implementation approval, testing and explaining the finished application.

## 21. Supervisor Review – Implementation Safeguards

**Date:** December 1, 2026

**Review tool:** Claude Code

**Review findings:** 1 Critical, 5 High, 6 Medium and 5 Low.

The following requirements supplement the existing implementation plan. Where earlier requirements conflict with these safeguards, this section takes precedence.

### C1 – Automated Database Isolation

Every automated application test must explicitly configure an isolated database.

The default test database will be:

`sqlite:///:memory:`

All new tests must use an explicit database URI or a shared test fixture that provides the same isolation.

TESTING=True alone does not guarantee database isolation.

No automated test may create, modify or delete tables in the existing spanish_learning PostgreSQL database.

Verify the effective database configuration before executing destructive test setup or teardown operations.

Add a fail-closed database safety guard as the first approved Day 3 backend preparation task.

The guard must reject unsafe testing configurations before database initialization or destructive operations occur.

Test the safety guard using isolated configuration tests.

### H1 – Pronunciation Response Contract

| HTTP Status | Content Type | Purpose |
|---|---|---|
| 200 | audio/mpeg | Successful audio generation |
| 400 | application/json | Invalid stored pronunciation text |
| 404 | application/json | Vocabulary record not found |
| 502 | application/json | Unexpected upstream Polly failure |
| 503 | application/json | Credentials unavailable, expired credentials, throttling, timeout or temporary service failure |

Error responses will follow the existing JSON error-response pattern.

Never expose AWS credentials, raw AWS exception messages or sensitive account details to the frontend.

React must verify the HTTP response status and content type before attempting audio playback.

### H2 – Repeated Request Controls

Generate audio only after an explicit user action.

Disable the pronunciation button while its request is running.

Prevent duplicate concurrent requests for the same vocabulary item within the React interface.

Persistent audio caching, session audio caching and S3 storage are deferred.

Repeated direct requests remain a residual cost risk in the local MVP.

Do not represent frontend button controls as server-side rate limiting.

### H3 – CORS and Cost Protection

CORS controls browser access to cross-origin responses. It does not prevent every cross-origin request.

Cross-site GET requests may still trigger speech synthesis.

The pronunciation endpoint remains unauthenticated during local MVP development.

Mitigations include:

- Bind Flask to the local loopback interface.
- Restrict permitted browser origins.
- Validate stored pronunciation text.
- Use bounded AWS timeouts and retries.
- Review AWS usage and configure an appropriate budget alert before AWS practice.

AWS Budgets alerts provide spending notifications and are not hard spending limits.

Do not expose the development application publicly.

### H4 – AWS Mocking Strategy

Create the Boto3 Polly client lazily when speech synthesis is requested.

Do not initialize AWS clients during application module imports.

Keep speech synthesis isolated in app/speech.py.

Automated tests must patch the Polly service dependency at the location where it is used or use an appropriate Botocore stub.

Automated tests must cover successful synthesis and controlled service failures.

The complete automated test suite must pass without live AWS requests, usable AWS credentials or access to instance metadata services.

### H5 – AWS Credential Security

Use an approved AWS CLI profile or temporary credential provider in WSL.

Do not store AWS access keys, secret access keys or session tokens in project .env files, .env.example, frontend code or Git.

Non-secret AWS profile, region, voice and engine settings may be stored in application configuration.

The application identity should have only the required polly:SynthesizeSpeech permission.

Day 2 voice exploration and lexicon management permissions belong to the practice identity.

Verify supported IAM restrictions before defining additional policy conditions.

Do not enable AWS SDK debug logging that could expose sensitive request information.

Expired temporary credentials must result in a controlled HTTP 503 response.

### M1 – Measurable Requirements

| Requirement | Acceptance Criteria |
|---|---|
| R1 – Preserve existing functionality | All 24 original tests pass, all seven HTML page routes return 200 and existing API contracts remain unchanged |
| R2 – React frontend | Vite starts successfully on fixed port 5173 using strict port configuration |
| R3 – Vocabulary retrieval | GET /api/vocabulary returns 200 and React displays existing vocabulary with correct Spanish characters |
| R4 – Vocabulary creation | POST /api/vocabulary returns 201 and the new record remains available after browser refresh |
| R5 – Pronunciation | Seeded and newly created vocabulary records produce playable audio; simulated Polly failures do not interrupt vocabulary functionality |

### M2 – Revised Day 3 Build Priority

Complete implementation in the following order:

1. Add and verify the automated database isolation safeguard.
2. Configure and test restricted Flask-CORS.
3. Build the React vocabulary list.
4. Build the lesson selector and vocabulary creation form.
5. Verify PostgreSQL persistence.
6. Implement the isolated Polly service with mocked tests.
7. Implement the pronunciation endpoint.
8. Integrate the React Listen button.

The first five items take priority over speech integration.

If time is limited, finish and verify the vocabulary vertical slice before continuing pronunciation work during Day 4.

No incomplete or unverified feature will be represented as finished.

### M3 – AWS Request Timeouts

Proposed initial Boto3 client settings:

- Connection timeout: 2 seconds.
- Read timeout: 5 seconds.
- Retry mode: standard.
- Total maximum attempts: 2, including the initial request.

These are initial engineering limits and must be evaluated during implementation.

Timeouts are per operation or attempt, not a guaranteed total endpoint duration.

Mock a read timeout and verify that Flask returns HTTP 503 without breaking vocabulary functionality.

### M4 – Speech Input Validation

Retrieve the Spanish text from the stored vocabulary record.

Require a non-empty string after trimming whitespace.

Maximum permitted text length: 120 characters.

Use the following Polly request settings:

- TextType: text
- OutputFormat: mp3
- VoiceId: selected application configuration
- Engine: selected application configuration
- Region: selected application configuration

SSML and lexicons will be practiced during Day 2 but are excluded from the initial application pronunciation endpoint.

### M5 – Database Testing Limitations

The existing automated test suite uses isolated in-memory SQLite databases.

These tests verify application logic but do not guarantee identical PostgreSQL-specific behavior.

Verify PostgreSQL separately through manual integration checks.

Confirm vocabulary creation, database persistence and browser refresh behavior using a controlled test vocabulary record.

Remove only the identified test record when verification is complete.

### M6 – Development Readiness

Verified environment:

- Python 3.14.4
- Node.js 22.22.1
- npm 9.2.0
- Flask 3.1.3
- Flask-SQLAlchemy 3.1.1

Before Day 3:

- Verify Node.js compatibility with the selected Vite version.
- Evaluate compatible Flask-CORS and Boto3 versions.
- Use pip install --dry-run to check dependency resolution.
- Record exact compatible dependency versions.
- Verify Polly voice, engine and region availability.
- Verify relevant IAM permissions and AWS pricing.

Do not install application dependencies during the Day 2 practice phase.

### L1 – Explicit CORS Contract

Use application configuration for CORS_ORIGINS.

Approved origins:

- http://localhost:5173
- http://127.0.0.1:5173

Restrict cross-origin access to API resources using a correctly anchored route pattern.

Allow GET, POST and OPTIONS for the initial React MVP.

Allow the Content-Type request header.

Set supports_credentials=False.

Verify that an unapproved origin does not receive an Access-Control-Allow-Origin header.

Verify all seven existing HTML page routes return HTTP 200.

### L2 – Vocabulary API Contract

- lesson_id: JSON integer referencing an existing lesson.
- spanish: Required string, maximum 120 characters.
- english: Required string, maximum 120 characters.
- gender: masculine, feminine or null.
- example: Optional string, maximum 500 characters.

Invalid input returns HTTP 400.

React must preserve entered values and display field-level validation errors when available.

### L3 – Verified Baseline

- 12 live PostgreSQL lessons.
- 96 live PostgreSQL vocabulary records.
- 89 live PostgreSQL practice questions.
- Four PostgreSQL tables.
- Seven existing HTML page routes returning HTTP 200.
- 24 passing automated tests.
- No broken Python requirements.

> **Day 4 AM update:** these are the Day 1 baseline figures, kept as history. Current figures are in Section 22.6.

Historical test execution times remain recorded in NOTES.md.

### L4 – Documentation Refinement

Retain architectural alternatives and reasons for rejecting them.

Describe latency, bandwidth and request-processing overhead as potential architecture tradeoffs rather than measured performance issues.

Coursework organization and engineering lifecycle documentation may remain in the plan where useful for the course, but implementation requirements take priority.

### L5 – Deferred Flask Configuration Cleanup

The existing JSON_AS_ASCII setting is obsolete in Flask 3.x.

If modernization is later approved, configure app.json.ensure_ascii within create_app().

Escaped Unicode remains valid JSON.

This cleanup is deferred because it is not required for the MVP.

> **Day 4 AM update: resolved** in commit 35757d0. Flask 3.1.3 contains no reference to `JSON_AS_ASCII`, and its JSON provider defaulted to `ensure_ascii = True`, so `ñ` was sent as `\u00f1`. The setting was removed and `app.json.ensure_ascii = False` is set in `create_app()`. Verified by `test_json_responses_keep_spanish_characters_as_utf8`, which failed against the original configuration.

### Review Exit Criteria

- Every supervisor finding has a documented engineering decision.
- Critical and High findings have measurable safeguards.
- Day 2 remains limited to Polly practice and its assigned challenge.
- Day 3 implementation begins with database safety verification.
- Existing application source code remains unchanged during Day 1 planning.
- The developer understands and approves the revised implementation plan.

## 22. Implementation Alignment – Week 3 Day 4 AM (As Built)

Date: December 7, 2026. Verified at commit ac30b3d.

This section records how the application was actually built and why it differs from Sections 1 to 21. Those sections are kept as the original plan.

### 22.1 Justified Deviations from the Plan

| Plan | As built | Reason |
|---|---|---|
| `GET /api/vocabulary/<id>/audio` returning `audio/mpeg` (Sections 7, 9, H1) | `POST /api/generate` returning JSON with Base64 `audioData` | Required by the Day 3 "Full-Stack Voice Generator" challenge contract |
| Reject a POST endpoint that accepts arbitrary text (Section 9) | `text` (bounded) or `vocabularyId`; React sends only `vocabularyId` | The challenge contract sends `text`; `vocabularyId` keeps the original stored-word intent |
| No generation history | `audio_generations` table, `GET /api/history`, `GET /api/stats` | Required by the Day 3 challenge |
| No Docker for the main application (Section 5 lists cloud deployment as a non-goal) | Local, loopback-only Docker Compose stack | Day 3 containerization challenge; still not a cloud deployment |
| `.jsx` / `.js` frontend files (Section 13) | TypeScript (`.tsx` / `.ts`) | Type checking with `tsc -b` in the build |
| `JSON_AS_ASCII = False` (L5, deferred) | `app.json.ensure_ascii = False` | Resolved on Day 4 AM (Refactor 2) |

### 22.2 Pronunciation API as Built

`POST /api/generate` (`app/api.py`, `generate_speech()`):

- Body: exactly one of `text` (1 to 120 characters after trimming) or `vocabularyId` (whole number from 1 to 2147483647). `voiceId` is optional and only `Lupe` is allowed; `engine` is optional and only `neural` is allowed. Unknown fields are rejected. Validation is in `validate_generate_request()` (`app/validation.py`).
- Request bodies over 4096 bytes return 413 (this route only).
- With `vocabularyId`, Flask reads the word from PostgreSQL (read only). A missing word returns 404 and Polly is not called.
- Success (200, JSON): `{"id", "audioData" (Base64 MP3), "size", "contentType": "audio/mpeg", "voiceId"}`. React checks the Base64 text, the decoded size, the content type and the voice before playback (`parseGeneratedAudio()` in `frontend/src/api/validation.ts`).
- Errors: 400 validation, 404 missing word, 413 body too large, 502 Polly could not create audio, 503 pronunciation temporarily unavailable (credentials, throttling, timeouts, or synthesis disabled by `POLLY_SYNTHESIS_ENABLED=false`).
- Free text stays bounded (120 characters, one voice, neural engine). Residual risk: there is no authentication, so any local client that can reach Flask can request paid synthesis.

Other endpoints added during implementation:

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/history` | The 20 most recent generations, newest first (text shortened to 50 characters) |
| GET | `/api/stats` | `{"totalGenerations", "mostUsedVoice"}` |
| GET | `/api/health` | `{"status": "ok"}` after `SELECT 1`; used by the Docker health check; 503 when the database is down |

### 22.3 AudioGeneration Model

`AudioGeneration` (`app/models.py`), table `audio_generations`:

| Column | Type | Notes |
|---|---|---|
| `id` | Integer, primary key | |
| `text_content` | Text | The text that was synthesized |
| `voice_id` | String(50) | `Lupe` |
| `audio_size` | Integer | Bytes of MP3 returned by Polly |
| `created_at` | DateTime with time zone | UTC |

- Standalone table with no foreign keys. Deleting a word does not delete its history.
- Only metadata is stored; MP3 bytes are never saved.
- A row is inserted only after Polly succeeds. If that insert fails, the request fails, but Polly may already have charged for the synthesis.
- Created by `python seed.py` (missing tables only) or `python create_audio_table.py --apply`.

### 22.4 Docker Compose Architecture (Local Only)

Documented in README.md ("Docker Compose"). Summary:

- `web`: Nginx serves the built React app and proxies `/api/` to `api:5000`. It is published only on `127.0.0.1:8080`.
- `api`: Gunicorn with 2 workers and Flask. It runs as a non-root user with a read-only filesystem and has no published port.
- `seed`: runs `python seed.py` once before `api` starts.
- `db`: PostgreSQL 18, data in the named volume `pgdata`, no published port.
- The `backend` network is internal (no internet route). Polly is disabled in Docker (`POLLY_SYNTHESIS_ENABLED=false`).
- The Docker database is separate from the WSL `spanish_learning` database.
- No Docker images or resources were rebuilt or changed during Day 4 AM, so the images still contain the pre-Day-4 code. Rebuilding (`docker compose build`) only creates new images: the running `api` and `web` containers keep the old code until they are recreated, for example with `docker compose up -d --force-recreate --wait` (data in `pgdata` is kept).

### 22.5 Actual File Inventory (Changes from Section 13)

- Backend: `app/speech.py`, `create_audio_table.py`, `tests/test_cors.py`, `tests/test_speech.py`, `tests/test_database_safety.py`, `tests/test_docker_support.py`.
- Frontend: `frontend/vite.config.ts`, `frontend/vitest.config.ts`, `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/api/` (`client.ts`, `config.ts`, `errors.ts`, `types.ts`, `validation.ts`), `frontend/src/hooks/` (`useApiRequest.ts`, `usePronunciation.ts`), `frontend/src/components/*.tsx`, `frontend/src/forms/vocabularyForm.ts`, `frontend/src/audio/pronunciation.ts`.
- Docker: `Dockerfile`, `.dockerignore`, `frontend/Dockerfile`, `frontend/.dockerignore`, `frontend/nginx.conf`, `compose.yaml`, `.env.docker.example`.

### 22.6 Test Milestones

| Milestone | Commit | Backend | Frontend | Total |
|---|---|---|---|---|
| Week 3 Day 1 baseline | 84821f1 | 24 | – | 24 |
| Day 3 complete (Docker packaging) | 21beca4 | 86 | 161 | 247 |
| Day 4 AM Refactor 1 | f59913e | 94 | 161 | 255 |
| Day 4 AM Refactor 2 | 35757d0 | 95 | 161 | 256 |
| Day 4 AM Refactor 3 (current) | ac30b3d | 95 | 173 | **268** |

At ac30b3d, `npm run build` (`tsc -b` and `vite build`), `npm run lint` (oxlint) and `pip check` also pass.

### 22.7 Day 4 AM Refactors

Each refactor was approved, implemented, verified and committed on its own.

**Refactor 1 – JSON body for unexpected API errors (f59913e).**

- Problem: an unexpected exception in an `/api` route returned Flask's HTML 500 page.
- Change: `handle_unexpected_error()`, a handler on the API blueprint only, in `app/api.py`. It:
  - leaves the existing validation, integrity, operational, database and request-size handlers in charge;
  - keeps the status of any HTTP error;
  - rolls back the session, and logs only the class name if the rollback itself fails;
  - returns HTTP 500 with the fixed body `{"error": "An unexpected server error occurred."}`.
- Logging: one line with the method, route name and exception class name. It never logs the exception message or a traceback, because they could contain SQL parameters or a database URL.
- Scope: URLs that match no route never reach it; their JSON 404/405 come from the app-level handlers in `app/__init__.py`. HTML pages are unchanged.
- Evidence: 8 new tests; the 5 that cover the new behaviour failed without the handler.

**Refactor 2 – UTF-8 JSON (35757d0).**

- Removed the ineffective `JSON_AS_ASCII` setting and set `app.json.ensure_ascii = False` in `create_app()`.
- Response structures and parsed values are unchanged; raw bytes now contain `año` instead of `a\u00f1o`.
- Evidence: 1 new test, which failed against the original configuration.

**Refactor 3 – 30-second frontend request timeout (ac30b3d).**

- Change: `requestJson()` in `frontend/src/api/client.ts` wraps the original request steps, which moved unchanged into `sendRequest()`.
- It uses one internal `AbortController`:
  - the caller's signal is forwarded to it;
  - a timer aborts it after `REQUEST_TIMEOUT_MS` (30 000 ms);
  - the same signal covers both `fetch()` and reading the response body.
- An already-aborted caller signal sends nothing.
- A caller cancellation (lesson changed, page closed) is passed through silently.
- A timeout becomes a `network` `ApiError` ("did not respond within 30 seconds, so the browser stopped waiting"). That keeps the existing warnings that a timed-out POST "may already have been saved" or "may still have been created" on the server.
- The timer and the abort listener are removed after every outcome. There are no automatic retries.
- The 30 seconds is a browser waiting policy, not a limit on Flask, Polly, Gunicorn or Nginx. A timeout does not stop work on the server.
- Evidence: 12 new tests; 11 of the new and updated tests failed against the original `client.ts`. The existing lesson-switching tests pass unchanged.

### 22.8 Request-Response Traces (Verified at ac30b3d)

Line numbers refer to commit ac30b3d.

**Shared request path (`frontend/src/api/client.ts`):**

1. `requestJson()` (line 86): `signal?.throwIfAborted()` (87); start the 30-second timer (91); forward a caller abort (96); call `sendRequest()` (99).
2. `sendRequest()` (116): `fetch` (131); for an error status, use fixed messages (a 400 reads only field names, 143); `response.text()` (150); `JSON.parse` (158).
3. Back in `requestJson()`: convert a timeout to an `ApiError` (101); in `finally`, clear the timer and remove the listener (111–112).

**WSL compared with Docker:**

- WSL: the page at `127.0.0.1:5173` calls Flask at `http://127.0.0.1:5000`, cross-origin. Flask-CORS allows only the two Vite origins (`app/config.py:34`, `init_cors()` in `app/__init__.py:55`). JSON POST requests are preceded by an OPTIONS preflight.
- Docker: the page calls same-origin `/api/...` at `127.0.0.1:8080`. Nginx `location /api/` (`frontend/nginx.conf:23`) proxies to Gunicorn (line 30: `proxy_read_timeout 30s` is a read inactivity timeout: Nginx gives up when Gunicorn sends nothing for 30 seconds between two reads. It is not an absolute deadline for the whole request.) There is no CORS and no preflight.

**A. Selecting a lesson**

1. Start: the `<select>` `onChange` in `LessonSelector.tsx:37` calls `setLessonId` (`App.tsx:84`).
2. Helper: the new `lessonId` gives `loadVocabulary` (`App.tsx:24`) a new identity. The effect in `useApiRequest()` (`hooks/useApiRequest.ts:29`) aborts the previous request in its cleanup (52) and calls `getVocabulary()` (`client.ts:169`), which builds `/api/vocabulary?lesson_id=N` (173) and calls `requestJson()` with a GET.
3. Flask: `list_vocabulary()` (`app/api.py:221`); `optional_int_arg()` (129) reads `lesson_id`.
4. PostgreSQL: read only. One `SELECT` filtered by lesson (227), then `Vocabulary.to_dict()` (`app/models.py:71`) lazily loads the lesson title.
5. Polly: not involved.
6. Back to React:
   - 200 JSON goes through `parseList`/`parseVocabularyItem` (`client.ts:175`), then `setResult` (`useApiRequest.ts:45`, only if the request was not aborted, 44).
   - `App` renders `VocabularyList` (`App.tsx:123`), or the empty message.
   - The section shows "Loading vocabulary..." until then, because the `load` function changed.
   - Failures:
     - an aborted earlier request is ignored silently, so a stale response can never replace newer data;
     - network, HTTP 503 (database down) and timeout errors show an error message with **Try again** (`retry`, `useApiRequest.ts:56`);
     - in Docker, a stopped `api` gives a 502 from Nginx (generic server message).

**B. Adding vocabulary**

1. Start: the form submit calls `handleSubmit()` (`components/VocabularyForm.tsx:33`). A ref blocks a second submit (35), and `validateVocabularyForm()` runs (39); invalid fields show messages and send nothing.
2. Helper: `createVocabulary()` (`client.ts:181`) calls `requestJson()` with a POST and a JSON body. There is no caller signal, so only the timeout can end it early.
3. Flask: `create_vocabulary()` (`app/api.py:231`) runs `validate_vocabulary()` (`app/validation.py:102`) and `ensure_lesson_exists()` (`api.py:216`).
4. PostgreSQL: `SELECT` the lesson (217); `INSERT` the word and `COMMIT` (236–237); reload the row for `to_dict()`. In Docker the row is written to the `pgdata` volume, not the WSL database.
5. Polly: not involved.
6. Back to React:
   - 201 JSON goes through `parseVocabularyItem` (`client.ts:183`).
   - The form clears the word fields but keeps the lesson (`VocabularyForm.tsx:53`), then calls `onCreated` (54).
   - `handleCreated()` (`App.tsx:42`) sets the confirmation notice (51) and refreshes the list and lesson counts while keeping the current data on screen (46–47).
   - `finally` unlocks the form (61).
   - Failures (`describeSubmitError()` in `forms/vocabularyForm.ts`), all keeping the user's entries:
     - a 400 marks the rejected fields with the app's own messages (121);
     - a network error or a timeout adds "may already have been saved, so check the list before trying again" (136);
     - there is no retry.

**C. Clicking Listen**

1. Start: `VocabularyCard.tsx:41` calls `onListen` (`App.tsx:127`), which calls `listen()` in `hooks/usePronunciation.ts:34`.
   - Only one request may run at a time (36).
   - The loading state (45) disables every Listen button (`VocabularyCard.tsx:39`).
2. Helper: `generateSpeech()` (`usePronunciation.ts:47`, `client.ts:189`) calls `requestJson()` with a POST of `{"vocabularyId": id, "voiceId": "Lupe"}` and the hook's AbortController signal.
3. Flask: `generate_speech()` (`app/api.py:498`). Body limit (501); `validate_generate_request()` (502).
4. PostgreSQL:
   - Before Polly: a read-only `SELECT` of the word (508); 404 if it is missing.
   - After Polly succeeds: `INSERT` into `audio_generations` and `COMMIT` (524–526).
   - After success, React also reads `GET /api/history` (539) and `GET /api/stats` (550).
5. Polly: `speech.synthesize_speech()` (`app/speech.py:112`, called at `api.py:517`).
   - WSL: `synthesis_enabled()` is true. A lazily created boto3 client (`get_polly_client()`, 102) calls `SynthesizeSpeech` (129) with bounded timeouts and retries. `_read_audio()` (156) reads at most 1 MB and closes the stream. This is a live, billable AWS call.
   - Docker: `POLLY_SYNTHESIS_ENABLED=false`, so line 123 raises a 503 before any AWS client exists.
6. Back to React:
   - 200 JSON goes through `parseGeneratedAudio` (`client.ts:194`).
   - The hook sets the `ready` state (52) and calls `onGenerated` (53), which refreshes history and stats (`App.tsx:36`).
   - `PronunciationPanel` renders `AudioPlayer` (`PronunciationPanel.tsx:41`), which creates a Blob URL (`AudioPlayer.tsx:35`). The user presses **Play** (98); audio does not play automatically.
   - Failures (`describePronunciationError()` in `audio/pronunciation.ts`), all ending with the Listen buttons enabled again and no retry:
     - 404 (20), 503 (23) and 502 (26) show fixed messages;
     - a network error or a timeout adds "The audio may still have been created on the server." (12).

### 22.9 Verification Status

**Automated (verified at ac30b3d):** 268 tests, `npm run build`, `npm run lint` and `pip check` pass. All tests use in-memory SQLite or fake `fetch` responses. No test reaches PostgreSQL, the network or AWS: real `fetch` calls and real Polly clients are blocked while testing.

**Manual (recorded earlier):** live Polly pronunciation in WSL (8 Lupe generations saved) and the Docker stack checks are recorded in README.md (Phase 5).

**Manual Day 4 AM checks: pending.** No manual result has been recorded for these yet:

- the curl checks of a 400 validation response and a 404 missing word;
- curl showing UTF-8 Spanish characters;
- the browser timeout check using DevTools network throttling.

They are not claimed as passed.

**Addendum (December 7, 2026, Day 4 PM): manual API results recorded at 22:56:55 UTC.** The statement above is kept as the record at the time it was written.

- Who and where: the student ran the checks with `curl` against the local Flask development server (`127.0.0.1:5000`) and the WSL `spanish_learning` PostgreSQL database.
- Source: the application source was unchanged since `ac30b3d`; commit `b19f6c9` changed documentation only.
- No request changed data.

| Check | Result | Status |
|---|---|---|
| `GET /api/health` | HTTP 200, `application/json`, `{"status":"ok"}` | Confirmed |
| `GET /api/vocabulary/999999` | HTTP 404, `application/json`, `Vocabulary 999999 was not found.` | Confirmed |
| `POST /api/vocabulary` with `{}` | HTTP 400, `application/json`, required-field errors for `english`, `lesson_id` and `spanish`; nothing saved | Confirmed |
| `GET /api/vocabulary?lesson_id=1` | 9 records; `¡Hola! ¿Qué tal?`, `Buenos días, señora López.`, `mañana`, `Adiós` and `Sofía` displayed as readable characters | Confirmed as displayed; the stricter `\u00` escape count was not reported |

Observation: the lesson 1 response included vocabulary record 98 (`barato` / `inexpensive`, gender `masculine`), which is not in the seed data. That shows the record exists. It does not show how or when it was created, and it is not attributed to a React demonstration.

**Still pending** (not claimed as passed):

- the browser timeout check with DevTools network throttling;
- the React UI demonstration: read, one write, optional Listen;
- the unknown-URL check, the escape count and the optional CORS preflight check.

### 22.10 Deferred Work

| Item | Reason deferred |
|---|---|
| Rebuild Docker images and recreate the `api` and `web` containers with the Day 4 AM changes | Day 4 AM scope excluded Docker work |
| HTTP 504 from Nginx (after 30 seconds without data from Gunicorn; `proxy_read_timeout` is an inactivity timeout, not a request deadline) shows the generic server message without the "may already have been saved / created" warning | Small UI change; not part of the approved timeout refactor |
| History panel not refreshed after a timed-out pronunciation | A timed-out request has no result; reload shows the latest history |
| HTTP errors raised inside routes without their own handler (for example 403) keep their status but return Werkzeug's HTML body; HTML page errors and, in Docker, Nginx-generated errors (502, 504, 413) are also not JSON | No route raises such errors today; HTML pages are outside the API; Nginx error pages are Docker configuration |
| `SQLAlchemyError` handler does not log and its message always suggests running `seed.py` | Pre-existing; outside the approved refactors |
| `run.py` starts Flask with `debug=True` | Loopback-only development server; the `FLASK_DEBUG` alternative was not chosen |
| N+1 queries in `Lesson.to_dict()` (25 SQL statements for 12 lessons) | Negligible at this data size |
| Unused `SECRET_KEY` default | The app uses no sessions |
| Authentication, rate limiting and live Polly in Docker | Outside Week 3 scope; enabling Polly in Docker needs a least-privilege credential plan |
| ECS, Docker Hub, EC2, Auto Scaling Groups and load balancers | Excluded from Day 4 AM by the instructor; Week 4 topics |
