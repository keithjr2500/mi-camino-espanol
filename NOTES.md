# Mi Camino Español

## Week 2 Day 4 – From Generated to Engineered

### Product Idea

Mi Camino Español is a beginner A1–A2 Spanish learning application with a Flask JSON API, PostgreSQL database and simple interactive frontend that helps students practice Spanish and track learning progress.

### Five Must-Have MVP Features

1. **Lesson management:** Create, retrieve, update and delete Spanish lessons covering my current A1–A2 curriculum.
2. **Vocabulary management:** Store Spanish words, English translations and optional gender. Display vocabulary through interactive flashcards.
3. **Question bank:** Manage translation, grammar, conjugation and sentence construction questions with accepted answers and bilingual explanations.
4. **Daily practice:** Display 10 practice questions, accept answers through the frontend, perform simple answer matching and save each attempt.
5. **Progress and reinforcement:** Display lesson accuracy against an 80% target and retrieve incorrect answers for additional practice.

### Three Non-Goals

1. No React, advanced frontend frameworks, authentication or multiple user accounts.
2. No AI grammar grading, speech recognition or advanced adaptive learning.
3. No Docker or cloud deployment during the initial local development phase.

### Main API Routes

| Method | Route | Purpose |
|---|---|---|
| GET, POST | /api/lessons | List or create lessons |
| GET, PUT, DELETE | /api/lessons/{id} | Manage individual lessons |
| GET, POST | /api/vocabulary | List or create vocabulary |
| GET, PUT, DELETE | /api/vocabulary/{id} | Manage individual words |
| GET, POST | /api/questions | List or create questions |
| GET, PUT, DELETE | /api/questions/{id} | Manage individual questions |
| GET | /api/tests/daily | Retrieve 10 practice questions without answers |
| POST | /api/attempts | Grade and save a submitted answer |
| GET | /api/attempts | Retrieve practice history and missed answers |
| GET | /api/progress | Calculate lesson accuracy |
| GET | /api/options | Retrieve supported input options |

The Flask application registers its API blueprint using the /api URL prefix. HTML page routes are maintained separately from JSON API routes.

### Frontend

Use HTML, CSS, vanilla JavaScript and Flask templates. Include a dashboard, lessons page, vocabulary flashcards, practice test interface, incorrect-answer review and progress display.

Use JavaScript Fetch API to communicate with Flask JSON endpoints. Serve HTML pages through separate routes so frontend page routes do not conflict with API routes.

### Technical Design

Use Python, Flask, Flask-SQLAlchemy, Psycopg3 and PostgreSQL. Use four related tables: lessons, vocabulary, questions and attempts.

Use environment variables for database configuration. Include a README, requirements.txt, .gitignore, .env.example and an original A1–A2 seed data script.

### Major Technical Risk

Simple string matching can incorrectly reject valid Spanish answers. Centralize answer checking, support accepted alternatives, normalize capitalization and whitespace, and handle accents and punctuation carefully while preserving meaningful distinctions such as ñ.

### Engineering Decisions

Store each attempt separately and calculate progress from recorded results. Keep answers hidden during practice question retrieval. Use balanced topic coverage where possible.

Keep the frontend lightweight so the application can transition to React in Week 3 without replacing the backend API.

## Week 3 – Project Requirements

### Project objective

Expand Mi Camino Español into a full-stack Spanish learning application while preserving the existing Flask backend, PostgreSQL database and learning content.

### Must-have requirements

1. Preserve the existing Flask REST API and PostgreSQL database.
2. Introduce a React frontend using Vite.
3. Allow users to view vocabulary through the React interface.
4. Allow users to create vocabulary records through the existing API.
5. Add Spanish pronunciation using Amazon Polly.

### Nice-to-have features

- Interactive flashcards with pronunciation.
- Audio playback for Spanish sentences.
- Improved learning progress dashboard.

### Non-goals

- Replacing the Flask backend.
- Replacing or deleting the existing database.
- Removing the existing frontend before verifying React.
- Cloud deployment during the Week 3 planning lab.
- Exposing AWS or database credentials.

### Engineering approach

Follow the five-step software engineering lifecycle:

Requirements, Plan, Build, Review and Explain.

Follow the seven-step AI orchestration loop:

Orient, Constrain, Propose, Interrogate, Decide, Verify, Commit or Discard.

## Week 3 – Pre-Development Application Baseline

**Date:** November 30, 2026

**Application:** Mi Camino Español

### Environment

- Operating system: WSL Ubuntu
- Python: 3.14.4
- Backend: Flask
- Database: PostgreSQL
- Frontend: HTML, CSS and JavaScript
- Git branch: main
- Baseline commit: Pending verification

### Automated Testing

- Total tests: 24
- Passed: 24
- Failed: 0
- Success rate: 100%
- Execution time: 0.292 seconds

### Application Inventory

- REST API endpoints: 20
- HTML page routes: 7
- Static file routes: 1
- Database tables: 4

### Security

- .env excluded from Git.
- .venv excluded from Git.
- .env is not currently tracked.

### Remaining Verification

- Confirm clean Git working tree.
- Confirm dependency compatibility.
- Review available Git history for sensitive files.
- Confirm live Flask API returns HTTP 200.
- Confirm PostgreSQL connectivity.

### Purpose

This baseline establishes the application's existing condition before introducing React and Amazon Polly. Future changes will be compared against these results to identify regressions and unintended modifications.

## Week 3 – Requirements and Scope Expansion

### Product Objective

Expand Mi Camino Español into a full-stack Spanish learning application using React, Flask, PostgreSQL and Amazon Polly while preserving the existing functionality developed during Week 2.

### Five Must-Have Requirements

1. Preserve the existing Flask JSON API, PostgreSQL database, learning content and automated tests.
2. Build a React frontend using Vite that communicates with the existing Flask API.
3. Allow users to retrieve and display Spanish vocabulary through the React interface.
4. Allow users to create new vocabulary records through the React interface and save them to PostgreSQL.
5. Integrate Amazon Polly to provide Spanish pronunciation through audio playback.

### Three Nice-to-Have Features

1. Interactive vocabulary flashcards with pronunciation.
2. Spanish sentence pronunciation during daily practice.
3. An improved learning progress dashboard using React components.

### Three Non-Goals

1. No authentication, multiple user accounts or advanced AI grading.
2. No replacement of the existing Flask backend or PostgreSQL database.
3. No Docker, Terraform or cloud deployment as part of the Week 3 full-stack planning scope.

### Scope Changes from Week 2

React was intentionally excluded from Week 2 to keep the original application lightweight.

Week 3 introduces React and Amazon Polly as approved new requirements.

The existing HTML, CSS and JavaScript frontend will remain available until the new React implementation has been verified.

### Proposed Minimum Vertical Slice

A user opens the React vocabulary page, retrieves existing vocabulary records, creates a new vocabulary record and listens to its Spanish pronunciation.

The new record is stored in PostgreSQL and remains available after refreshing the application.

### Engineering Constraints

- Preserve existing functionality.
- Reuse existing API endpoints where possible.
- Do not expose AWS or database credentials.
- Keep application development local during Week 3.
- Verify all AI-generated code before committing.
- Preserve the existing automated test baseline.
- Do not introduce unnecessary dependencies or architectural complexity.

### Week 3 Development Schedule

**Day 1 – Software Engineering Lifecycle and Planning**

- Define requirements.
- Inventory the existing application.
- Compare architecture alternatives.
- Create PLAN.md.
- Review and approve the implementation plan.

**Day 2 – Backend and Amazon Polly**

- Practice Amazon Polly using the console and CLI.
- Evaluate Spanish voices and speech engines.
- Understand AWS credential handling and permissions.
- Document the chosen voice integration approach.

**Day 3 – React Frontend**

- Prepare Flask for React integration.
- Implement the approved local CORS or proxy strategy.
- Build the React vocabulary interface.
- Connect React to the existing API.
- Implement the approved pronunciation feature.
- Verify the complete request and response lifecycle.

### Risks and Open Questions

- Where should Amazon Polly integration reside?
- How will React communicate with Flask during local development?
- What happens if Amazon Polly is unavailable?
- Which existing API endpoints can be reused without modification?
- How will new functionality be tested without breaking existing features?

### Software Engineering Lifecycle

Requirements → Plan → Build → Review → Explain

### AI Agent Orchestration

Orient → Constrain → Propose → Interrogate → Decide → Verify → Commit or Discard

### Definition of Done

- Existing automated tests continue to pass.
- React retrieves vocabulary from Flask.
- React creates vocabulary records in PostgreSQL.
- Spanish pronunciation audio plays successfully.
- Polly failures do not prevent normal vocabulary functionality.
- Architecture decisions and rejected alternatives are documented.
- I can explain the application architecture without relying on the AI agent.

## Week 3 – Prompt B Requirements Review

### Agent Findings

The existing Flask API already supports retrieving and creating vocabulary records. Existing SQLAlchemy models, PostgreSQL tables and validation functions can be reused by React.

No database schema changes are currently required for the minimum React vocabulary feature.

### Approved Requirements Refinements

The initial React MVP will include:

1. A vocabulary list.
2. A lesson selector.
3. A vocabulary creation form.
4. Spanish vocabulary pronunciation using Amazon Polly.
5. Loading states and readable error messages.

The remaining application pages will continue using the existing HTML, CSS, JavaScript and Flask templates.

### Existing API Contract

- GET /api/lessons – Retrieve lessons for the vocabulary form.
- GET /api/options – Retrieve allowed input options.
- GET /api/vocabulary – Retrieve vocabulary.
- GET /api/vocabulary?lesson_id=ID – Filter vocabulary by lesson.
- POST /api/vocabulary – Create a vocabulary record.

A new pronunciation endpoint may be required depending on the approved Polly architecture.

### Minimum Vertical Slice

1. Open the React vocabulary page.
2. Retrieve vocabulary records from Flask and PostgreSQL.
3. Select a valid lesson.
4. Create a vocabulary record.
5. Refresh the page and verify that the record persists.
6. Play Spanish pronunciation using Amazon Polly.

### Failure Handling

If Amazon Polly fails, vocabulary retrieval, vocabulary creation and the existing learning features must remain operational.

Only the pronunciation feature should display an error.

### Agent Recommendations Requiring Further Investigation

- Vite development proxy versus Flask-CORS.
- Browser-side AWS SDK versus server-side Boto3 integration.
- Flask Unicode JSON configuration.
- Polly audio endpoint design.
- AWS credential handling and least-privilege permissions.

### Deferred Features

- Migrating all existing pages to React.
- Audio caching and S3 storage.
- Speech recognition.
- Authentication and multiple user accounts.
- Advanced AI grading.
- Cloud deployment.

### Decision

Proceed with a vocabulary-focused vertical slice while preserving the existing application.

Final architecture decisions will be documented in PLAN.md after completing Prompt C.

## Week 3 – Prompt C Architecture Review

### Verified Live Application

- PostgreSQL is accepting connections on port 5432.
- The spanish_learning database contains four tables.
- PostgreSQL contains 12 lessons and 96 vocabulary records.
- GET /api/lessons returned HTTP 200 and valid JSON.
- GET /api/vocabulary returned vocabulary records.
- .env and .venv are excluded from Git.
- No .env commits were found in the available Git history.

### Proposed Architecture Decisions

1. Preserve the existing Flask REST API, SQLAlchemy models and PostgreSQL database.
2. Preserve the original HTML, CSS and JavaScript frontend while introducing React.
3. Use Flask and Boto3 to communicate with Amazon Polly.
4. Use restricted Flask-CORS configuration for local React communication.
5. Use GET /api/vocabulary/<int:word_id>/audio for vocabulary pronunciation.
6. Mock Amazon Polly during automated tests.
7. Generate audio on demand without adding database audio storage or S3.

### Rejected Alternatives

- Rewriting the existing Flask backend.
- Migrating all seven pages to React at once.
- Using browser-side AWS credentials for Polly.
- Introducing authentication or Cognito during the MVP.
- Adding audio caching or cloud deployment prematurely.

The Vite development proxy remains a viable alternative, but Flask-CORS is preferred for demonstrating the course learning objectives.

### AI Agent Corrections

The agent recommended implementing the Polly backend on Day 2.

I rejected this recommendation because the official planning lab specifies Day 2 for Polly practice and Day 3 for application implementation.

The agent also recommended correcting JSON_AS_ASCII immediately. This is deferred because escaped Unicode remains valid JSON and does not prevent the existing application from working.

### Security Considerations

- Never expose AWS access keys in frontend code.
- Never commit database or AWS credentials.
- Prefer temporary AWS credentials and least-privilege permissions.
- Restrict pronunciation to saved vocabulary records.
- Validate text length and handle AWS failures.
- Keep the local application bound to approved interfaces.
- Prevent unnecessary repeated Polly requests.

### Remaining Verification

- Confirm the current Git commit and working tree.
- Rerun dependency checks.
- Rerun the 24 existing automated tests.
- Confirm the vocabulary endpoint HTTP status.
- Complete Prompt C follow-up.
- Approve the architecture and complete PLAN.md.

## December 1, 2026 – Final Pre-Development Baseline Verification

### Application

Mi Camino Español

### Environment

- Operating system: WSL Ubuntu
- Python: 3.14.4
- Virtual environment: .venv
- Application baseline commit: 84821f1
- Flask development server: http://127.0.0.1:5000

### Git Verification

Expected documentation changes:

- NOTES.md modified.
- PLAN.md newly created.
- No unexpected application source-code changes reported.

### Dependency Verification

Command:

`python -m pip check`

Result: No broken requirements found.

### Automated Regression Testing

Command:

`python -m unittest discover tests -v`

Results:

- Total tests: 24
- Passed: 24
- Failed: 0
- Success rate: 100%
- Execution time: 0.338 seconds

### Live API Verification

| Method | Endpoint | HTTP Status |
|---|---|---|
| GET | / | 200 |
| GET | /api/lessons | 200 |
| GET | /api/vocabulary | 200 |
| GET | /api/progress | 200 |

### Observations

HTTP 304 responses for static files are normal browser caching behavior.

The missing favicon returned HTTP 404 but does not affect the application's core functionality.

The Flask development server is operating in debug mode and is bound to the local loopback interface. Debug mode must not be exposed in a production environment.

### Engineering Decision

The existing application baseline has passed verification.

Proceed with the Week 3 Day 1 supervisor review and implementation planning without modifying the existing application code.

Future changes will be evaluated against this baseline to detect regressions.



## Week 3 Day 1 – Final Architecture Review and Curriculum Alignment

**Date:** December 1, 2026

### Prompt C Follow-Up Results

The AI agent completed the architecture follow-up review and evaluated the following:

- AWS credential management in WSL.
- Boto3 credential provider chain.
- Minimum vocabulary pronunciation endpoint.
- Counterarguments against server-side Polly integration.
- Restricted Flask-CORS configuration.
- Differences between CORS, authentication and authorization.
- AWS cost and security risks.
- Automated testing and failure handling.
- Corrected Week 3 development schedule.

### Engineering Decisions and Justifications

| Decision | Selected Approach | Rejected Alternative | Reason |
|---|---|---|---|
| Backend | Preserve existing Flask API | Rewrite backend | Reduce regression risk |
| Database | Preserve PostgreSQL | Replace database | Existing schema supports the MVP |
| Frontend | Incremental React migration | Rewrite all pages | Reduce complexity |
| Polly integration | Flask and Boto3 | Browser-side AWS SDK | Centralize credential handling and validation |
| Local communication | Restricted Flask-CORS | Vite development proxy | Demonstrate CORS learning objectives |
| Pronunciation | Vocabulary-specific endpoint | Arbitrary text endpoint | Limit MVP scope and reduce abuse surface |
| Testing | Isolated databases and mocked AWS calls | Live AWS calls in automated tests | Improve repeatability and control costs |
| Audio storage | On-demand synthesis | S3 and persistent caching | Avoid unnecessary infrastructure |

These decisions remain subject to the final supervisor review and human approval.

### Additional AI Agent Corrections

1. TESTING=True alone does not guarantee database isolation. Automated tests must explicitly use an isolated test database.

2. Restricting pronunciation to existing vocabulary records reduces arbitrary text requests but does not eliminate repeated-request abuse or AWS charges.

3. AWS credentials do not need to be stored exclusively in ~/.aws/credentials. Approved AWS profiles, temporary credentials and future IAM roles are also valid.

4. Audio caching will be deferred because edited vocabulary could cause outdated pronunciation to be replayed.

5. AWS requests should use bounded timeouts and retries to prevent speech synthesis failures from unnecessarily delaying the application.

6. Unicode escapes are valid JSON. Modernizing the JSON_AS_ASCII configuration is an optional optimization, not an MVP requirement.

### Official Week 3 Day 1 Coursework

Complete the following in order:

1. Software engineering lifecycle lesson.
2. AI agent orchestration lesson.
3. Plan with Agent lab.
4. Supervisor review.
5. Prompt D – Define the first Day 3 coding task.
6. Two-minute oral explanation.
7. Challenge 1 – Containerizing PostgreSQL and Python.
8. Challenge 2 – AWS RDS.
9. Document verification evidence.
10. Submit completed coursework.

### Day 1 Challenge 1 – Containerizing PostgreSQL and Python

The challenge will demonstrate:

- PostgreSQL 15 containers.
- SQL initialization scripts.
- Custom Docker images.
- Persistent Docker volumes.
- Python database client containers.
- Docker networking.
- Docker exec.
- Database connectivity and persistence verification.

The challenge will remain separate from the working Mi Camino Español application.

Use a separate host port if needed to avoid conflicting with the existing PostgreSQL server on port 5432.

Do not commit actual credentials into Dockerfiles.

### Day 1 Challenge 2 – AWS RDS

The instructor specifies MySQL for this challenge.

The challenge will demonstrate:

- Amazon RDS instance creation.
- MySQL database connectivity.
- Security group configuration.
- Database operations.
- Snapshot creation.
- Restoration from a snapshot.
- Restored data verification.

Restrict database network access, verify current AWS pricing and review resource cleanup.

Do not migrate the existing Mi Camino Español PostgreSQL database during this exercise.

### Official Week 3 Day 2 Coursework

Complete the following in order:

1. AWS Polly overview lesson.
2. Polly Console and CLI lab.
3. Explore voices and engines.
4. Practice lexicons.
5. Practice Speech Synthesis Markup Language (SSML).
6. Generate and verify speech audio.
7. Record findings supporting Decision B in PLAN.md.
8. Challenge 1 – Generating XMLs.
9. Document and submit completed coursework.

Day 2 is for Polly practice. Do not implement Flask pronunciation routes or React components.

### Day 2 Challenge – Generating XMLs

Use Spanish learning text to practice speech synthesis.

Required activities:

- Select a text excerpt.
- Write pseudocode describing speech optimizations.
- Use an AI agent to draft lexicon and SSML XML files.
- Review and refine generated XML.
- Synthesize speech using the AWS CLI.
- Listen to and verify the generated audio.
- Document commands, XML files and verification evidence.

The challenge artifacts will remain separate from the main application.

### Coursework Repository

Official coursework repository:

~/codeplatoon/projects/aico

Application repository:

~/codeplatoon/projects/mi-camino-espanol

Official coursework branch: main

Verified curriculum commit: dc62c0c

Git synchronization completed successfully.

The instructor's upstream repository is configured for fetching, with upstream pushing disabled.

Save coursework under Module01-Systems/Week03-SWE_Lifecycle and the corresponding day, lesson, lab or challenge directory.

Preserve all instructor-provided instructions and solution examples.

### Remaining Day 1 Planning Activities

- [ ] Populate and save PLAN.md.
- [ ] Complete Antigravity supervisor review.
- [ ] Document supervisor findings.
- [ ] Make approved corrections to PLAN.md.
- [ ] Complete Prompt D.
- [ ] Perform the two-minute oral explanation.
- [ ] Verify the planning lab exit criteria.
- [ ] Save completed lab deliverables in the official coursework repository.

### Current Development Status

The original application remains operational.

The pre-development baseline has been verified with 24 passing automated tests, working Flask API endpoints and PostgreSQL connectivity.

No React or Amazon Polly application implementation has started.

The next activity is completing and reviewing PLAN.md.

## Week 3 Day 1 – Supplemental Supervisor Verification

**Date:** December 1, 2026

### Verified Development Environment

| Component | Version |
|---|---|
| Python | 3.14.4 |
| Node.js | 22.22.1 |
| npm | 9.2.0 |
| Flask | 3.1.3 |
| Flask-SQLAlchemy | 3.1.1 |

Boto3 and Flask-CORS are not currently installed. Compatible versions will be evaluated before Day 3 implementation.

### Verified Live Database Inventory

- Lessons: 12
- Vocabulary records: 96
- Practice questions: 89
- Database tables: 4

The live question count was verified using:

`psql -d spanish_learning -c "SELECT COUNT(*) FROM questions;"`

### Existing Frontend Baseline

| Page | HTTP Status |
|---|---|
| / | 200 |
| /lessons | 200 |
| /flashcards | 200 |
| /practice | 200 |
| /review | 200 |
| /progress | 200 |
| /manage | 200 |

All seven existing HTML page routes returned HTTP 200.

These results establish the frontend regression baseline before React integration.

### Engineering Decision

Preserve the existing application and dependencies.

Verify Node.js and npm compatibility with the selected Vite version during Day 2 readiness checks.

Evaluate compatible Boto3 and Flask-CORS versions before installing dependencies on Day 3.

No application source-code changes were made during supplemental verification.

## Week 3 Day 1 – Final Supervisor Decision Record

**Date:** December 1, 2026

### Review Results

Claude Code completed a read-only technical review.

- Critical: 1
- High: 5
- Medium: 6
- Low: 5
- Total findings: 17

### Human Engineering Decisions

| Finding | Decision |
|---|---|
| C1 | Accept explicit database isolation and fail-closed testing safeguards |
| H1 | Accept a complete pronunciation response contract |
| H2 | Refine repeated-request controls; defer audio caching |
| H3 | Refine CORS and AWS cost protection requirements |
| H4 | Accept lazy AWS client creation and mocked testing |
| H5 | Refine credential and IAM requirements |
| M1 | Accept measurable acceptance criteria |
| M2 | Accept prioritized Day 3 development order |
| M3 | Refine timeout and retry configuration |
| M4 | Accept explicit plaintext pronunciation validation |
| M5 | Accept SQLite and PostgreSQL testing distinctions |
| M6 | Accept prerequisite verification |
| L1 | Accept explicit CORS acceptance criteria |
| L2 | Accept improved API contract |
| L3 | Live question count verified; historical timing retained in notes |
| L4 | Refine documentation and retain necessary architectural reasoning |
| L5 | Defer obsolete Flask configuration cleanup |

### Most Important Lesson

TESTING=True does not guarantee database isolation.

Automated tests must explicitly use isolated databases.

Improperly configured test setup and teardown could modify or delete the existing application database.

Database safety will therefore precede CORS and feature implementation on Day 3.

### Agent Supervision

The supervisor findings were evaluated individually rather than automatically accepted.

Recommendations involving AWS cost controls, retry behavior and IAM restrictions were refined to avoid unsupported security guarantees.

### Documentation

Detailed implementation safeguards are recorded in PLAN.md Section 21.

No application source code, dependencies or AWS infrastructure were changed during this planning review.

### Status

Supervisor findings reviewed.

Pending verification of saved corrections, Prompt D and oral explanation.

## Week 3 Day 1 – Prompt D Implementation Planning

### Agent Verification

Claude Code confirmed that all 17 supervisor findings have documented decisions in PLAN.md and NOTES.md.

Five additional consistency and readiness issues were identified.

### Engineering Decisions

- Correct conflicting development priorities in PLAN.md.
- Complete the pronunciation HTTP response contract.
- Add explicit database isolation testing requirements.
- Commit planning documentation separately from application implementation.
- Verify Node.js and npm executable locations.

### First Approved Day 3 Task

Implement a fail-closed database isolation safeguard.

During automated testing, permit only approved in-memory SQLite database configurations.

Reject unsafe database configurations before database initialization.

### Second Planned Day 3 Task

Implement restricted Flask-CORS and verify communication requirements for React.

### Expected Testing Progression

- Current verified baseline: 24 passing tests.
- Database safety task: approximately 32 total tests.
- Flask-CORS task: approximately 40 total tests.

Future test counts are targets and are not verified results.

### Engineering Lesson

A fail-closed allowlist is safer than relying solely on a list of prohibited database configurations.

### Status

Prompt D completed as a read-only planning exercise.

No application implementation, dependency installation or AWS requests were authorized.

The remaining Day 1 activities are the oral explanation, final planning verification and documentation submission before beginning the assigned challenges.

### Node.js and npm Path Verification – G5

- Node.js version: 22.22.1
- Node.js executable: /usr/bin/node
- npm version: 9.2.0
- npm executable: /usr/bin/npm

The which and type -a commands confirmed that WSL Ubuntu executables take precedence over the Windows npm installation.

Decision: Preserve the existing development environment. Verify compatibility with the selected Vite version before Day 3 implementation.

Status: Executable path verification complete. No installation changes required at this stage.

## Week 3 Day 2 — Amazon Polly Implementation Results

Date: December 3, 2026

### Implementation

Successfully configured the AWS CLI and generated Spanish speech using Amazon Polly.

- Voice: Lupe
- Language: es-US
- Region: us-east-1
- Proposed engine: Neural
- Output format: MP3
- Neural sample rate: 24 kHz
- Standard sample rate: 22.05 kHz

### Verification

Successfully generated five audio files covering Standard synthesis, Neural synthesis, lexicon customization, SSML customization and combined synthesis.

Amazon Polly accepted both the pronunciation lexicon and the SSML document.

The preferred listening experience remains subject to manual audio comparison.

### Pronunciation and Speech Optimization

Created a custom lexicon that maps A1 to the spoken alias "a uno."

Created SSML that reduces the speaking rate to 85% and introduces pauses to improve accessibility for beginner Spanish learners.

### Decision B — Polly Placement

Retain the Flask backend proxy architecture.

React will communicate with Flask through the REST API. Flask will use Boto3 to communicate with Amazon Polly.

AWS credentials will remain server-side. The browser will receive generated audio rather than directly authenticating to AWS.

### Day 3 Implementation Priorities

1. Correct the database testing safety issue identified during Day 1.
2. Verify the existing Flask and PostgreSQL backend.
3. Configure restricted CORS access for the React development server.
4. Create the React frontend using Vite.
5. Connect React to the existing vocabulary API.
6. Implement vocabulary listing and creation.
7. Create a backend Polly service using Boto3.
8. Add an audio API endpoint.
9. Implement the frontend Listen button.
10. Verify the complete application workflow.

### Scope

Day 2 AWS practice was completed in a separate scratch directory. No Flask application source code was modified during the Polly exercise.

## Day 4 AM refactor list

Date: December 7, 2026

Process: approve, implement, verify and commit one refactor at a time (Day 4 AM lab, Part 3). Orientation baseline: application commit 21beca4, 86 backend and 161 frontend tests passing.

### Approved order

1. **Refactor 1 – JSON body for unexpected API errors** (`app/api.py`, `tests/test_api.py`). An unexpected exception inside an `/api` route returned Flask's HTML 500 page (and, with `debug=True` in WSL, the Werkzeug debugger page). Add a narrowly scoped API blueprint handler that returns a fixed JSON 500 message, rolls back the session and logs only the error category. Status: **completed** in commit f59913e (8 new backend tests).
2. **Refactor 2 – Replace the ignored `JSON_AS_ASCII` setting** (`app/config.py`, `app/__init__.py`). Flask 3.1.3 ignores `JSON_AS_ASCII`; responses escape `ñ` as `\u00f1`. Use `app.json.ensure_ascii = False` (PLAN L5). Status: **completed** in commit 35757d0 (1 new backend test).
3. **Refactor 3 – React API request timeout** (`frontend/src/api/client.ts`). `requestJson` has no timeout, so a stalled Flask server leaves the UI loading and Listen buttons disabled indefinitely. Status: **completed** in commit ac30b3d (12 new frontend tests). (The `FLASK_DEBUG` alternate was not chosen.)

### Progress

| Refactor | Status | Evidence |
|---|---|---|
| 1 – JSON 500 for unexpected API errors | Committed: f59913e | 94 backend + 161 frontend = 255 tests passing after the commit |
| 2 – `app.json.ensure_ascii = False` | Committed: 35757d0 | New test failed against the original configuration (raw bytes `a\u00f1o`), passes after the fix; 95 backend + 161 frontend = 256 tests passing |
| 3 – React request timeout (`REQUEST_TIMEOUT_MS = 30_000`) | Committed: ac30b3d | 11 of the new and updated tests failed against the original `client.ts`; all pass after the change. 95 backend + 173 frontend = 268 tests passing |

Refactor 2 verification: installed Flask 3.1.3 contains no reference to `JSON_AS_ASCII`; its `DefaultJSONProvider` defaults to `ensure_ascii = True`. After the fix, API JSON contains `año`, `música` and `español` as UTF-8 bytes, and parsed values are unchanged.

Refactor 3 notes: the timeout is a browser waiting policy, not a server limit. When it fires, the browser stops waiting, but Flask may still finish, save a word or create paid Polly audio, so a timed-out request uses the existing "may already have been saved / created" warnings. A caller cancellation (for example changing lessons) is passed through silently and is never reported as a timeout. No automatic retries were added.

### Confirmed PLAN.md drift (corrected in commit b19f6c9; see PLAN.md Section 22)

- PLAN sections 7 and 9 specify `GET /api/vocabulary/<id>/audio` returning `audio/mpeg`. The application implements `POST /api/generate` returning Base64 JSON, plus `/api/history`, `/api/stats`, `/api/health` and the `audio_generations` table, following the Day 3 challenge contract.
- PLAN section 9 rejects a POST endpoint accepting arbitrary text; `/api/generate` accepts `text` (React sends only `vocabularyId`).
- PLAN section 13 lists `.jsx`/`.js` files and `tests/test_pronunciation.py`; the application uses `.tsx`/`.ts` and `tests/test_speech.py`, and Docker files were added on Day 3.
- PLAN sections 1, 15, M1 and L3 still record baseline commit 84821f1 and 24 tests.
- NOTES.md (Prompt C review) still names the old pronunciation endpoint.

### Documentation alignment (Day 4 AM exit requirement)

Status: **completed** in commit b19f6c9 (PLAN.md, README.md, frontend/README.md). Verified: all 948 original PLAN.md lines preserved in order, 86 of 86 source references match ac30b3d, `git diff --check ac30b3d b19f6c9` clean, no application source or dependency changes.

- PLAN.md: dated "Day 4 AM update" notes were added under each outdated passage; the original text is kept. New Section 22 describes the application as built: justified deviations, `POST /api/generate`, history, stats and health endpoints, the `AudioGeneration` model, Docker, actual file names, test milestones (24 → 247 → 255 → 256 → 268), the three refactors, request-response traces, verification status and deferred work.
- README.md: added `/api/health`, UTF-8 JSON, the unexpected-error JSON 500 and its sanitized logging, current test totals, and the 30-second timeout with the HTTP 504 warning gap. Removed the statement that there is no request timeout.
- frontend/README.md: replaced the "no request timeout" limitation with a Request timeout section covering timeout, cancellation, cleanup, uncertain POST outcomes and limitations. Updated the test count from 161 to 173.
- All 86 line numbers cited in the PLAN.md Section 22 traces were checked automatically against commit ac30b3d.

### Day 4 AM completion summary

| Commit | Change |
|---|---|
| f59913e | Refactor 1: fixed JSON 500 for unexpected API errors, with sanitized logging |
| 35757d0 | Refactor 2: UTF-8 JSON (`app.json.ensure_ascii = False`) |
| ac30b3d | Refactor 3: 30-second frontend request timeout with safe cancellation |
| b19f6c9 | Documentation alignment (PLAN.md Section 22, README.md, frontend/README.md) |

- Automated: 95 backend + 173 frontend = 268 tests pass (21 added during Day 4 AM: 9 backend, 12 frontend). `npm run build`, `npm run lint` and `pip check` pass. No new dependencies.
- Manual: the checks listed below have **not** been run or recorded yet.
- Not pushed: the four commits are local only (`main` is ahead of `origin/main` by 4).
  - **Status update (December 7, 2026, Day 4 PM):** superseded. All four commits are now on GitHub. Verified after `git fetch`: `git status -sb` shows `main...origin/main`, `git rev-list --count origin/main..main` is 0, and `origin/main` is at `b19f6c9`. The line above is kept as the record of the state when it was written.
- Coursework write-up: `aico/Module01-Systems/Week03-SWE_Lifecycle/Day04AM-Optimize/labs/lab01-project/mi-camino-espanol-submission/`.

### Manual verification still pending (no results recorded yet)

- `curl -i -X POST http://127.0.0.1:5000/api/vocabulary -H "Content-Type: application/json" -d '{}'` should return 400 JSON.
- `curl -i http://127.0.0.1:5000/api/vocabulary/999999` should return 404 JSON.
- `curl -s 'http://127.0.0.1:5000/api/vocabulary?lesson_id=1' | head -c 300` should show `¡Hola! ¿Qué tal?` as plain characters.
- Browser timeout check with DevTools network throttling (40 000 ms latency), using a GET request only.

#### Manual verification results — recorded December 7, 2026, 22:56:55 UTC (Day 4 PM)

The list above is kept as written on Day 4 AM. These results were run by me against the local Flask server and the WSL `spanish_learning` PostgreSQL database. None of these requests changed data: the POST was rejected by validation before any database write.

| # | Request | Result | Status |
|---|---|---|---|
| 1 | `GET /api/health` | HTTP 200, `application/json`, `{"status":"ok"}` | **Confirmed**: Flask is running and can query PostgreSQL |
| 2 | `GET /api/vocabulary/999999` | HTTP 404, `application/json`, error `Vocabulary 999999 was not found.` | **Confirmed**: a 404 inside an `/api` route is kept, not turned into a 500 (Refactor 1) |
| 3 | `POST /api/vocabulary` with `{}` | HTTP 400, `application/json`, required-field errors for `english`, `lesson_id` and `spanish` | **Confirmed**: the validation handler wins over the unexpected-error handler (Refactor 1); nothing saved |
| 4 | `GET /api/vocabulary?lesson_id=1` | Success, 9 records. Readable Spanish characters, including `¡Hola! ¿Qué tal?`, `Buenos días, señora López.`, `mañana`, `Adiós` and `Sofía` | **Confirmed** as displayed (Refactor 2). The stricter byte check (counting `\u00` escape sequences) was not reported, and the display tool was not recorded |
| 5 | Vocabulary record 98, observed in the response to request 4 | `barato` / `inexpensive`, lesson 1, gender `masculine` | **Observation only.** The seed data defines 8 words for lesson 1, so this is the ninth record. It proves an extra record exists, **not** how or when it was created (it is not assumed to come from a React demonstration). No change was made |
| 6 | VS Code navigation | I opened `app/api.py:231`, `app/models.py:56`, `app/speech.py:112`, `frontend/src/components/VocabularyForm.tsx:33`, `frontend/src/api/client.ts:86`, `frontend/src/hooks/usePronunciation.ts:34` | **Confirmed** navigation to the six code-walk locations. This is preparation, not the graded explanation |

**Still pending** (no result recorded):

- the browser timeout check with DevTools throttling (Refactor 3);
- the unknown-URL check (`/api/does-not-exist`), the `\u00` escape count and the optional CORS preflight check from the Day 4 AM `COMMANDS.md`;
- the UI happy path in the browser (read, one write, optional Listen).

### Considered and deferred

- N+1 queries in `Lesson.to_dict` (25 SQL statements for 12 lessons): measurable but negligible at this data size.
- Unused `SECRET_KEY` default: the app uses no sessions.

### Explicitly out of scope this morning

- ~~Docker Hub exploration challenge~~
- ~~ECS deployment challenge~~
- ~~EC2, Launch Templates, Auto Scaling Groups, load balancers or any other deployment work~~
- ~~New features~~

## Week 3 Day 4 PM — Explainability Gate preparation

Date: December 7, 2026

Baseline: application `b19f6c9` and coursework `8bc0d07`, both pushed. 95 backend + 173 frontend = 268 tests pass (re-run during the Day 4 PM orientation; no database, network or AWS access).

**Status: preparation only. The gate has not been attempted yet.** The Part 5 postmortem below stays empty until I have actually run the demonstration.

This prep was drafted with Claude Code from the current source code. At the gate I explain it in my own words, without reading it as a script (gate rule 5).

Supervisor decisions for Day 4 PM:

- D1: one live Polly Listen request is optional. I decide whether to run it myself.
- D2: I add one real vocabulary word through the React form myself.
- D3: no Docker rebuild or container recreation until Week 4. The Docker images still contain Day 3 code.
- D4: the Day 4 PM challenges (auto scaling stress test, full-stack ASGs, load balancing) are deferred, as the challenges README instructs. Week 4 study notes replace them (below).

### Part 1 — Gate prep (lab requirements)

**Demo steps**

1. Start PostgreSQL, Flask (`python run.py`, `http://127.0.0.1:5000`) and React (`npm run dev`, `http://127.0.0.1:5173`).
2. **Read:** select the Spanish lesson "Family and Descriptions"; the vocabulary list reloads for that lesson.
3. **Write:** add one real vocabulary word with the React form (planned: *la abuela*, see the demo guide).
4. **Polly (only if I decide to spend one paid request):** click **Listen** once on one word, then **Play**. If I skip it, I show the pronunciation history and explain the path instead.
5. Stop clicking. Open `PLAN.md` (Decisions A, B and C, then Section 22) and walk the source code.

**Backend files I will open**

- `app/api.py`: the routes the UI calls (`list_vocabulary`, `create_vocabulary`, `generate_speech`).
- `app/models.py`: the `Lesson`, `Vocabulary` and `AudioGeneration` tables.
- Extra, for Polly: `app/speech.py`.

**Frontend files I will open**

- `frontend/src/components/VocabularyForm.tsx` (and `frontend/src/App.tsx`): the components that start the requests.
- `frontend/src/api/client.ts`: the only module that calls Flask with `fetch`.

**Polly credentials and placement, in one line (Decision B)**

React never talks to AWS. It sends `POST /api/generate` to Flask, and Flask calls Amazon Polly (us-east-1, voice Lupe, neural engine) with boto3. Credentials stay on the server and come from boto3's standard credential provider chain (my approved AWS CLI profile or temporary credentials in WSL). They are never in the code, `.env`, Git, the Docker images or any `VITE_*` variable. The browser receives only the finished MP3, as Base64 inside JSON.

**Rejected alternatives (PLAN.md Sections 7, 8 and 10)**

| Decision | Chosen | Rejected alternative | Why rejected |
|---|---|---|---|
| A – API contract | Reuse the existing Flask API routes | Rewrite the API specifically for React | The existing routes already validate and save data. A rewrite adds regression risk without a real benefit |
| B – Polly placement | Flask proxy with boto3 | React calls Polly directly with the AWS JavaScript SDK | The browser would need AWS credentials (temporary credentials to manage). Flask keeps validation, credentials, error handling and test mocking in one place. Trade-off: an extra network hop, backend bandwidth, and Base64 is about 33% larger than raw MP3 |
| C – CORS | Flask-CORS restricted to `http://localhost:5173` and `http://127.0.0.1:5173` | Vite development proxy | A proxy is valid, but Flask-CORS lets me show origins, CORS headers and the OPTIONS preflight. (Docker later uses a same-origin Nginx proxy, because there the page and the API share one address.) |

Note: the rejected "POST that accepts arbitrary text" from Section 9 is **not** a good example of a rejected alternative, because I partly reversed it. The Day 3 challenge contract required `POST /api/generate` with bounded `text`. React still sends only `vocabularyId`, which keeps the original intent. I explain it as "a requirement changed my decision".

### Demonstration guide (line numbers at `b19f6c9`)

#### Pre-flight (free; writes nothing)

```bash
cd ~/codeplatoon/projects/mi-camino-espanol
source .venv/bin/activate
python -m unittest discover tests          # expect: Ran 95 tests ... OK
(cd frontend && npx vitest run)            # expect: 173 passed
pg_isready -h 127.0.0.1                    # expect: accepting connections
```

- Terminal 1: `python run.py`. If I plan to run the Listen demo and my Polly credentials are not in my default AWS profile, I start Flask with `AWS_PROFILE=<my-profile-name> python run.py`. That is a profile name only. I never paste keys into the terminal or into notes.
- Terminal 2: `cd frontend && npm run dev`.
- Check: `curl -s http://127.0.0.1:5000/api/health` should print `{"status":"ok"}`.
- Browser: open `http://127.0.0.1:5173`, with DevTools Network tab open.

#### Step A — select a lesson (read only)

| Question | Answer | Where |
|---|---|---|
| 1. What starts it? | The lesson `<select>` changes, and `onChange` calls `setLessonId` | `components/LessonSelector.tsx:34-37`, `App.tsx:84` |
| 2. Which helper runs? | A new `loadVocabulary` (a `useCallback` on `lessonId`) restarts the `useApiRequest` effect. The cleanup aborts the old request, then `getVocabulary` sends `GET /api/vocabulary?lesson_id=N` through `requestJson` | `App.tsx:24-28`, `hooks/useApiRequest.ts:29,52`, `api/client.ts:169-176, 86` |
| 3. Which Flask route? | `list_vocabulary()`; `optional_int_arg` reads `lesson_id` | `app/api.py:221`, `:129` |
| 4. PostgreSQL? | One `SELECT` filtered by lesson; `to_dict()` adds the lesson title | `app/api.py:227`, `app/models.py:71` |
| 5. Polly? | Not involved | – |
| 6. What returns? | `parseList` checks the JSON. `setResult` stores it only if the request was not aborted. `VocabularyList` renders, or "No vocabulary found" | `useApiRequest.ts:44-45`, `App.tsx:119-132` |

In DevTools: one GET, plus `Access-Control-Allow-Origin: http://127.0.0.1:5173` (or `localhost`) in the response headers.

#### Step B — add one real vocabulary word (I do this by hand)

Before typing, I check the "Family and Descriptions" list. *La abuela* is not in the seed data (the lesson has *los abuelos*, and its questions use *mi abuela*), but I may have added it earlier. If it is already there, I choose another real word that is missing.

| Field | Value |
|---|---|
| Lesson | Family and Descriptions |
| Spanish | la abuela |
| English | the grandmother |
| Gender | feminine |
| Example | Mi abuela es muy amable. |

- Click **Add word once**. Expect the notice `Added "la abuela" to Family and Descriptions.` and the word in the list.
- This writes one permanent row to my local `spanish_learning` database. The React app has no delete button, and I keep the word.
- If a network or timeout message appears, the word may already be saved, so I **check the list before trying again**.

| Question | Answer | Where |
|---|---|---|
| 1. What starts it? | Form submit calls `handleSubmit`. A ref blocks a double submit, and `validateVocabularyForm` checks the fields first (invalid fields send nothing) | `components/VocabularyForm.tsx:33, 35, 39`; `forms/vocabularyForm.ts:44` |
| 2. Which helper runs? | `createVocabulary` sends a POST with a JSON body. In WSL the browser sends an OPTIONS preflight first | `api/client.ts:181`, `:86`, `:131` |
| 3. Which Flask route? | `create_vocabulary()` → `validate_vocabulary()` → `ensure_lesson_exists()` | `app/api.py:231`, `app/validation.py:102`, `app/api.py:216` |
| 4. PostgreSQL? | `SELECT` the lesson, then `INSERT` the word and `COMMIT`; returns 201 | `app/api.py:217, 235-238` |
| 5. Polly? | Not involved | – |
| 6. What returns? | `parseVocabularyItem` checks the record. The form clears the word fields (the lesson stays), `onCreated` → `handleCreated` sets the notice and refreshes the list and the lesson counts without a flash, and `finally` unlocks the form | `VocabularyForm.tsx:51-61`, `App.tsx:42-48` |

Failure paths: a 400 marks the rejected fields with the app's own messages (`forms/vocabularyForm.ts:121`). A network error or timeout says the word "may already have been saved" (`:136`). There is never an automatic retry.

#### Step C — Listen (optional; one paid request, my decision)

- Cost: one *la abuela* request is 9 characters. As an **illustrative estimate only**: using the historical neural rate of $16 per million characters recorded in README.md, that would be about $0.00015 outside the free tier. This figure has not been checked against current AWS pricing (which can change, and free-tier eligibility depends on my account), so I check the AWS Polly pricing page before relying on it. Either way, it is a real, billable AWS call.
- I click **Listen once**. While it runs, every Listen button is disabled, so a second click is not possible.
- If I get "Pronunciation is temporarily unavailable" (503), I **do not keep clicking**. I explain the 503 path instead. A 503 here has several possible causes (see the troubleshooting table): missing, expired or denied credentials are only one of them.
- A network error or timeout message means the audio may still have been created and billed.
- Success: a **Play** button appears (no autoplay), and the history total goes up by one.

| Question | Answer | Where |
|---|---|---|
| 1. What starts it? | The **Listen** button → `onListen` → `listen()`. It allows one request at a time and sets the `loading` state, which disables all Listen buttons | `components/VocabularyCard.tsx:39-41`, `App.tsx:127`, `hooks/usePronunciation.ts:34-45` |
| 2. Which helper runs? | `generateSpeech` sends `POST /api/generate` with `{"vocabularyId": id, "voiceId": "Lupe"}` | `usePronunciation.ts:47`, `api/client.ts:189` |
| 3. Which Flask route? | `generate_speech()`: 4 KB body limit, then `validate_generate_request()` | `app/api.py:498-502`, `app/validation.py:148` |
| 4. PostgreSQL? | Before Polly: a read-only `SELECT` of the word (404 if missing, and Polly is not called). After Polly succeeds: `INSERT` into `audio_generations` and `COMMIT` | `app/api.py:508-513`, `:524-526` |
| 5. Polly? | `speech.synthesize_speech()` checks the allowlists and the on/off switch, creates the boto3 client lazily, calls `SynthesizeSpeech`, then reads at most 1 MB and always closes the stream | `app/api.py:517`; `app/speech.py:112-143, 102, 129, 156-187` |
| 6. What returns? | `parseGeneratedAudio` checks the Base64 text, size, content type and voice. The state becomes `ready`, and `onGenerated` refreshes history and stats. `AudioPlayer` builds a Blob URL, and I press **Play** | `usePronunciation.ts:52-53`, `App.tsx:36`, `PronunciationPanel.tsx:41`, `AudioPlayer.tsx:35, 98` |

Error mapping: 404, 503 and 502 show fixed messages (`audio/pronunciation.ts:20-27`). AWS error text never reaches the browser or the log (`app/speech.py:146-153`).

#### Supporting points for the code walk

- Application factory: `app/__init__.py:17-50`. Order: UTF-8 JSON (21) → configuration (22) → **database-URL check** (26-29) → database (30) → CORS (31) → blueprints (36-37) → JSON 404/405 for `/api/*` URLs that match no route or method (39-50). Not every error is JSON; see the note under the troubleshooting table.
- Configuration: `app/config.py`. `DATABASE_URL` comes from `.env` (58). The startup check accepts only a URL whose database **name** is `spanish_learning` (15, 90-110). It does not check the host, port or user, so it cannot prove which server is used. With `TESTING` on, a stricter, fail-closed guard accepts only in-memory SQLite with no host, user, password or options (113-137). CORS allowlist (30-36, 69-75). Polly settings (144-165).
- Models: `app/models.py:3-5` (diagram). `Vocabulary.lesson_id` is a foreign key with `ON DELETE CASCADE` (60-62). `AudioGeneration` stands alone and stores metadata only (159-184).
- React state: `App.tsx` owns `lessonId` (15). `useApiRequest` always has one of three states, `loading`, `success` or `error` (`hooks/useApiRequest.ts:6`). Its `retry` (56) shows loading again; its `refresh` (59) keeps the old data on screen.
- Morning refactors:
  - Refactor 1 (`f59913e`): `handle_unexpected_error`, `app/api.py:86-111`.
  - Refactor 2 (`35757d0`): `app.json.ensure_ascii = False`, `app/__init__.py:21`.
  - Refactor 3 (`ac30b3d`): `requestJson` timeout, `frontend/src/api/client.ts:73-114`.

### Prepared Q&A notes (lab Part 4)

- **Why Flask?** It was already my Week 2 backend, with tested routes, SQLAlchemy models and validation. It is small enough to read end to end, and boto3 (Python) calls Polly from the server.
- **What breaks if CORS is missing?** In WSL the page (`:5173`) and the API (`:5000`) are different origins. JSON POSTs fail at the preflight and are never sent. GETs reach Flask, but the browser hides the response. The UI shows "Could not reach the API … allowed by CORS". CORS is a set of response headers that tells a *browser* which page origins may read API responses. The browser enforces it; the server still runs every request it receives. It does not identify a user or control access: curl and scripts ignore it, so protecting the API would need separate authentication and authorization, which this app does not have.
- **Where does the data live, and where does Polly live?** In PostgreSQL `spanish_learning` (WSL), through SQLAlchemy. Polly is an AWS service in us-east-1, called only by Flask (`app/speech.py`). Only metadata about each pronunciation is stored, never the audio.
- **Morning refactors:** see the three bullets above (problem → change → test evidence).
- **Before a real production deployment:**
  - authentication and rate limiting (nothing protects paid Polly calls);
  - HTTPS;
  - an IAM role for Polly instead of a developer profile;
  - a managed database with backups;
  - no `debug=True`;
  - logging and monitoring;
  - rebuilt, scanned images.
- **What does Week 4 add?** Cloud deployment: Docker images in a registry, a VPC with subnets and security groups, Launch Templates, Auto Scaling Groups, and load balancers. **None of this is deployed.** Today the app runs only on my machine. The Docker Compose stack from the Day 3 challenge is local packaging, published only on `127.0.0.1`, with Polly switched off.

### Local troubleshooting

| Symptom | Likely cause | What to check |
|---|---|---|
| UI: "Could not reach the API at http://127.0.0.1:5000 …"; `curl` says `Connection refused` | Flask is not running, or it stopped at startup | Look at terminal 1. A startup `RuntimeError` about `DATABASE_URL` means `.env` is missing or points at the wrong database (I check the variable name only, never print the value). `ss -ltnp \| grep 5000` shows whether something else holds the port |
| Any `/api` route (including `/api/health`) returns 503 "The database is unavailable…"; UI: "The service is temporarily unavailable. Check that Flask and PostgreSQL are running." (a fixed client message for every 503) | Flask is running, but SQLAlchemy raised an `OperationalError` (`app/api.py:66-69`). Possible causes: PostgreSQL stopped or still starting, wrong host or port in `DATABASE_URL`, a rejected login, too many connections, or a network problem | `pg_isready -h 127.0.0.1`; `sudo service postgresql status`. If PostgreSQL is running, check the `.env` settings by name without printing secrets. Then "Try again" in the UI |
| 500 "A database error occurred. Have you run seed.py…" | Any database error other than an `OperationalError` or `IntegrityError` (`app/api.py:72-75`). Missing tables are only **one** possibility; others include a schema mismatch, bad data or a permissions problem. The message always suggests `seed.py` (known limitation, PLAN §22.10) | **Inspect first:** find the exact request and route (DevTools or `curl -i`), and read the Flask terminal. This handler does not log the error (PLAN §22.10), so I may need to reproduce it. Check which tables exist read-only (for example `psql -d spanish_learning -c '\dt'`). Only if tables are confirmed missing, and with supervisor approval, consider `python seed.py`: it creates missing tables and **inserts starter data if the lessons table is empty** |
| DevTools console: "blocked by CORS policy" | Page opened from an unapproved origin (for example a different port) | The page must be `http://127.0.0.1:5173` or `http://localhost:5173` (Vite uses `strictPort`). Check: `curl -si -H "Origin: http://127.0.0.1:5173" http://127.0.0.1:5000/api/lessons \| grep -i access-control-allow-origin` |
| 400 | Invalid input | The form marks the rejected fields; the request body or query string is wrong |
| 404 | The word or lesson no longer exists | Reload the list |
| 409 | Duplicate (for example a lesson title) | Use a different value |
| 413 | `/api/generate` body over 4 KB | Should not happen from the UI |
| 500 "An unexpected server error occurred." | An unexpected exception inside an `/api` route (Refactor 1; `app/api.py:86-111`) | Flask terminal shows the method, route and exception class name only |
| 502 on Listen | Polly could not create audio | Do not retry repeatedly; explain the path |
| 503 on Listen | Several possible causes. From Polly (`app/speech.py`): synthesis turned off with `POLLY_SYNTHESIS_ENABLED=false` (123); credentials missing, expired, invalid or denied, connection failures and timeouts (136-141, 45-56); throttling or a temporary Polly failure, including any AWS 5xx (151); an error while reading the audio stream (172-174). From the database: an `OperationalError` while looking up the word or saving history (`app/api.py:66-69`) | Read the Flask terminal: it logs only the error class or AWS error code. Check the database first (`/api/health`), then that Flask was started with the intended profile name. Do not keep clicking: each attempt can be billable |
| "did not respond within 30 seconds, so the browser stopped waiting" | Flask is stuck (debugger pause, long database lock, hung Polly call) | Terminal 1. The server may still finish the work, so check the list (or history) before retrying a POST |

**Not every error response is JSON** (PLAN §22.10):

- An HTTP error raised inside a route that has no JSON handler (for example a 403) keeps its status, but Refactor 1 returns it unchanged, so the body is Werkzeug's HTML (`app/api.py:97-98`).
- HTML page routes (outside `/api`) use HTML error pages.
- In Docker, errors generated by Nginx itself (502, 504, 413) are HTML.

The React client does not depend on the error body. For any error status it shows its own message based on the status code (`frontend/src/api/client.ts:142-144`). For a 400 it reads only the field names, and only if the body is valid JSON (`client.ts:53-65`).

### Week 4 study outline (study only; nothing here is deployed)

Week 4 days: Day 1 Docker → Day 2 custom VPC (subnets, NACLs, bastion) → Day 3 Launch Templates → Day 4 AM ASG and ALB → Day 4 PM Module 1 review.

| Topic | What it is | How it *could* support Mi Camino Español later | Questions to study |
|---|---|---|---|
| Docker | Images and containers | We already have local images: `api` (Gunicorn + Flask) and `web` (Nginx + React). They must be rebuilt with the Day 4 AM code | Registries (Docker Hub vs. ECR); image tags vs. digests; amd64 vs. arm64 (Graviton) builds |
| VPC | A private network in AWS | Holds every app resource | CIDR ranges; route tables; internet gateway vs. NAT gateway (and NAT's hourly cost) |
| Subnets | Ranges of the VPC in one Availability Zone | Public subnets for the load balancer; private subnets for the API and the database | Why the database should never be in a public subnet; using two AZs for availability |
| Security groups | Stateful, instance-level firewalls | ALB accepts 80/443 from the internet → API accepts 5000 only from the ALB's security group → database accepts 5432 only from the API's security group | Referencing one security group from another; least privilege |
| NACLs | Stateless, subnet-level rules | An extra layer in front of the private subnets | Stateless vs. stateful; ephemeral ports |
| Launch Templates | An instance recipe: AMI, type, security groups, IAM role, user data | User data would install Docker and start the `api` or `web` container with non-secret settings | Why secrets must **not** go in user data (visible in the console and instance metadata) |
| Auto Scaling Groups | Keep N healthy instances; replace failed ones; scale on a metric | The API can run as several identical copies because it is stateless (no sessions; audio is not stored) | Min/desired/max; target tracking; health check grace period; run `seed.py` **once**, not on every instance |
| ALB + target groups | One DNS name that spreads requests to healthy targets | Path routing: `/api/*` → API target group, `/` → web. That keeps the same-origin design, so no CORS change is needed. Health check on `/api/health` (already exists, runs `SELECT 1`) | One ALB vs. two (cost; two would need the CORS allowlist changed in code); HTTPS with ACM |
| CloudWatch | Metrics, alarms, logs | CPU alarms for scaling; Gunicorn and Flask logs; an AWS Budget alarm for Polly and ALB costs | Which metrics fit a small API (requests per target, 5xx count) |
| IAM roles | Permissions without stored keys | An EC2 instance role allowing only `polly:SynthesizeSpeech` replaces my developer profile. Today's Docker setting `AWS_EC2_METADATA_DISABLED=true` would block a role, so enabling Polly would be a deliberate, reviewed change | Instance profiles; least privilege; why Polly stays off until authentication and rate limiting exist |
| Shared database | One database for every API instance | Amazon RDS PostgreSQL in private subnets, database name `spanish_learning` (the startup check rejects any other database name; it checks the name only, not which server). All instances read and write the same lessons, words and history | RDS vs. PostgreSQL in a container on EC2; backups; storing the password (Secrets Manager / Parameter Store) |

Possible future shape (**a design to study, not a deployment**):

```text
Internet ─> ALB (public subnets) ─┬─ /      ─> web target group (Nginx + React)
                                  └─ /api/* ─> api target group (Gunicorn + Flask, ASG, private subnets)
                                                 ├─> RDS PostgreSQL "spanish_learning" (private subnets)
                                                 └─> Amazon Polly (IAM role; disabled until auth + rate limits)
```

Risks to remember before any real deployment:

- **Cost:** ALBs, NAT gateways and public IPv4 addresses are billed by the hour; set a budget alarm first and tear everything down afterward.
- **Load tests:** never point a load test at `/api/generate`, because every request is a paid Polly call.
- **No authentication:** behind a public address, anyone could trigger paid Polly calls.

### Remaining Day 4 PM lab requirements

- [ ] Review and restate this prep in my own words (Part 1).
- [ ] Run the four pending Day 4 AM manual checks (none of them changes data).
  - Update (December 7, 2026, 22:56:55 UTC): three of the four are confirmed (400, 404, readable UTF-8), plus `/api/health`. The browser timeout check is still pending. Details under "Manual verification results" in the Day 4 AM section above.
- [ ] Run the demo: read, one write, optional Listen (Part 2).
- [ ] Walk two backend and two frontend files plus the Polly placement (Part 3).
  - Update (December 7, 2026): I opened all six code-walk locations in VS Code (preparation only; the walkthrough itself has not been given).
- [ ] Answer at least three Q&A questions (Part 4).
- [ ] Write the Part 5 postmortem below **after** the demo.
- [ ] Coursework write-up for Day 4 PM (not started; needs approval).
  - Update (December 7, 2026): approved and drafted in `aico/Module01-Systems/Week03-SWE_Lifecycle/Day04PM-Explainability_Gate/labs/lab01-project/mi-camino-espanol-submission/`; not committed. Its postmortem stays empty until after the gate.

### Part 5 — Postmortem (to be written after the actual gate)

Not yet written. The gate has not been attempted.

- What I explained well:
- What still feels fuzzy:
- One question to revisit in the Week 4 deployment labs:
