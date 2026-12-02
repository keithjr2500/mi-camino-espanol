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