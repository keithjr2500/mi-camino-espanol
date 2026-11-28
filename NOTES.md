# Mi Camino Español

## Day 4 From Generated to Engineered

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
| GET, POST | /lessons | List or create lessons |
| GET, PUT, DELETE | /lessons/{id} | Manage individual lessons |
| GET, POST | /vocabulary | List or create vocabulary |
| GET, PUT, DELETE | /vocabulary/{id} | Manage individual words |
| GET, POST | /questions | List or create questions |
| GET, PUT, DELETE | /questions/{id} | Manage individual questions |
| GET | /tests/daily | Retrieve 10 practice questions without answers |
| POST | /attempts | Grade and save a submitted answer |
| GET | /attempts | Retrieve practice history and missed answers |
| GET | /progress | Calculate lesson accuracy |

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
