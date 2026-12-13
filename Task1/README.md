# Task Assignment API

A small REST API that assigns tasks to mock users and rejects invalid references with clear, consistent errors.
Built for assessment **BE-011 (Backend Development)**. All users and tasks are fictional sample data; no real company system is involved.

**Stack:** Node.js, Express, SQLite (better-sqlite3), Jest and Supertest.

## What it does

- Assigns a task to a user (`POST /tasks/:taskID/assign`).
- Rejects bad input and unknown task or user IDs with a controlled error, never a crash.
- Enforces two business rules: a task can have only one owner, and a user can hold only one task at a time.
- Saves data in a SQLite file, so assignments survive a server restart.

## Live demo

Live URL: **https://internship-tasks-2.onrender.com**

Open it in a browser to see the welcome message, `/health`, `/users` and `/tasks`. Use curl, Postman or Insomnia for the POST request (see "Try it with curl" below, with the live URL in place of `http://localhost:3000`).

The demo runs on a free host, so two things are expected. The first request after a quiet period can take up to a minute, because the server wakes up. Data also resets when the server restarts, and the sample users and tasks are added again automatically.

## Setup

Requires Node.js 18 or newer.

```bash
git clone https://github.com/prometheus-log/INTERNSHIP_TASKS.git
cd INTERNSHIP_TASKS/Task1
npm install
cp .env.example .env
node fictional_data.js
node index.js
```

The server starts at `http://localhost:3000` (or the port set in `.env`).

Run the tests with:

```bash
npm test
```

## Environment variables

Settings live in `.env`, which is never committed. `.env.example` shows the keys.

| Variable | Meaning | Default if missing |
| --- | --- | --- |
| `PORT` | Port the server listens on | `3000` |
| `DB_PATH` | Path of the SQLite database file | `task_assignment.db` |

No passwords or API keys are needed, because SQLite is a plain file.

## Sample data

`node fictional_data.js` creates the tables (if missing) and adds 4 users (ids 1 to 4) and 4 tasks (ids 101 to 104). It is safe to run more than once.

To reset all data: stop the server, delete `task_assignment.db`, then run `node fictional_data.js` again.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | Welcome message and the list of endpoints |
| GET | `/health` | Check that the server is running |
| GET | `/users` | List all users |
| GET | `/tasks` | List all tasks |
| POST | `/tasks/:taskID/assign` | Assign a task to a user |

### POST /tasks/:taskID/assign

The task id goes in the URL. The user id goes in the JSON body.

**Request**

```
POST /tasks/101/assign
Content-Type: application/json

{ "userID": 2 }
```

**Success (200)**

```json
{
  "message": "Task Successfully Assigned",
  "task": {
    "id": 101,
    "title": "Construct Login Page Authentication",
    "priority": "high",
    "status": "pending",
    "assignedTo": 2
  }
}
```

### Errors

Every error has the same shape: `{ "error": "message" }`.

| Status | When | Message |
| --- | --- | --- |
| 400 | `userID` is missing or not a number | `userID must be a number` |
| 404 | The task does not exist | `Task Not Found` |
| 404 | The user does not exist | `User Not Found` |
| 409 | The task is already assigned | `Task already assigned` |
| 409 | The user already has a task | `User already has a task` |

Checks run in this order and stop at the first problem: validate input, find the task, find the user, check the task is free, check the user is free, then save.

### Repeated requests

Sending the same assign request twice returns **409 Task already assigned** the second time. A task is never silently reassigned or moved to another user.

## Try it with curl

A browser address bar can only send GET, so use curl, Postman or Insomnia for the POST request.

```bash
# Success (200)
curl -X POST http://localhost:3000/tasks/101/assign \
  -H "Content-Type: application/json" -d '{"userID": 2}'

# Task already assigned (409): run the same command again
# Missing userID (400)
curl -X POST http://localhost:3000/tasks/101/assign \
  -H "Content-Type: application/json" -d '{}'

# Unknown task (404)
curl -X POST http://localhost:3000/tasks/999/assign \
  -H "Content-Type: application/json" -d '{"userID": 2}'

# Unknown user (404)
curl -X POST http://localhost:3000/tasks/102/assign \
  -H "Content-Type: application/json" -d '{"userID": 99}'

# User already has a task (409): run the success command first, then:
curl -X POST http://localhost:3000/tasks/102/assign \
  -H "Content-Type: application/json" -d '{"userID": 2}'

# Check the result
curl http://localhost:3000/tasks
```

On Windows Command Prompt, write the body as `-d "{\"userID\": 2}"`.

## Data model

**users:** `id` (primary key), `name`, `email`, `role`, `isassigned` (0 or 1, default 0).

**tasks:** `id` (primary key), `title`, `priority`, `status` (default `pending`), `assignedTo` (references `users.id`; empty means the task is free).

Foreign keys are switched on, so `assignedTo` can only hold the id of a real user.

## Tests

`npm test` runs 7 automated tests (Jest and Supertest). They use a temporary in-memory database that is reset before every test, so the real database file is never touched.

1. Valid assignment returns 200
2. Missing `userID` returns 400
3. Unknown task returns 404
4. Unknown user returns 404
5. Already assigned task returns 409
6. User who already has a task returns 409
7. The assignment is saved in the database

## Project structure

```
Task1/
├── app.js               Routes and business rules (exports the app)
├── index.js             Loads .env and starts the server
├── db.js                Database connection and table schema
├── fictional_data.js    Seeds the sample users and tasks
├── app.test.js          Automated tests
├── .env.example         Example settings (the real .env is not committed)
├── .gitignore           Keeps .env, node_modules and *.db out of Git
└── package.json
```

`app.js` and `index.js` are separate so the tests can import the app without starting a real server.

## Design decisions

- **SQLite:** one file, no server and no credentials, so anyone can clone and run the project quickly.
- **409 for conflicts:** a repeated or competing request is refused instead of quietly changing the owner.
- **One user, one task:** a rule chosen for this prototype and tracked with the `isassigned` flag.
- **Consistent errors:** every error is `{ "error": "message" }`.

## Possible improvements

- An endpoint to mark a task as done, which would free the user for a new task.
- Wrap the two database updates of an assignment in one transaction.
- Move to a server database such as Postgres, with its login details kept in `.env`.

Implementation notes with a fuller explanation of every feature are provided as a separate document.