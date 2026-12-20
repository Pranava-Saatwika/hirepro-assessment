# HirePro

HirePro is a small recruiting pipeline for keeping candidate applications organized. Recruiters can add candidates, search and filter by role or hiring stage, update candidate stages, and review a live summary of the pipeline.

### Short demo

Run `npm run demo` and open [http://localhost:5173](http://localhost:5173). The seeded pipeline lets you search a candidate, filter by stage or role, add a candidate, and change their stage. The demo uses temporary data, so you can try the whole workflow without a local MongoDB service.

## Features

- Add candidates with name, email, role, experience, location, stage, and recruiter notes.
- Search candidates by name, email, role, or location.
- Filter by hiring stage or open role.
- Move a candidate through Applied, Screening, Interview, Offer, and Hired stages.
- Review pipeline totals from a MongoDB aggregation endpoint.
- Reject invalid fields and duplicate email addresses with readable API errors.
- Run a sample-data demo backed by a temporary in-memory MongoDB.

## Technologies

- MongoDB and Mongoose
- Node.js and Express
- React 18 and Vite
- Lucide icons
- Node's built-in test runner, Supertest, and MongoDB Memory Server

## Architecture

```text
React client (client/)
       │ HTTP / JSON
       ▼
Express API (server/src/)
       │ Mongoose
       ▼
MongoDB
```

`server/src/models/Candidate.js` defines the candidate schema and allowed stages. Express routes validate input, query candidates, update records, and aggregate counts for the dashboard. The React app calls those API routes and renders the candidate pipeline.

## Run the sample demo

This starts the React app with six sample candidates and a temporary MongoDB database. Demo changes disappear when the process stops.

```bash
npm install
npm run demo
```

Open [http://localhost:5173](http://localhost:5173). The first demo or test run may download a MongoDB binary through MongoDB Memory Server.

## Run with persistent MongoDB

1. Install and start MongoDB locally, or create a MongoDB Atlas database.
2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`.
3. Install the packages and optionally add example records:

   ```bash
   npm install
   npm run seed
   ```

4. Start the API and client:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:5173](http://localhost:5173).

The API listens on port `5000` by default. Change `PORT`, `MONGODB_URI`, or `CLIENT_ORIGIN` in `server/.env` when needed.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API health check |
| `GET` | `/api/candidates?q=&status=&role=` | Search and filter candidates |
| `POST` | `/api/candidates` | Add a candidate |
| `PATCH` | `/api/candidates/:id` | Update candidate fields, including stage |
| `DELETE` | `/api/candidates/:id` | Remove a candidate |
| `GET` | `/api/stats` | Pipeline totals by stage |

## Tests and build

```bash
npm test
npm run build
```

The integration tests use an isolated in-memory MongoDB and cover candidate creation, stage changes, role and stage filtering, removal, validation, duplicate emails, ID errors, and dashboard totals.

## Code0 development notes

The Frigga Code0 extension is installed, but I could not complete a Code0-assisted task in this environment. Its existing VS Code chat was attached to another project, and creating a HirePro session failed before a prompt could be processed with `failed to prepare Windows sandbox: app runtime provisioning service is unavailable`. No Code0-generated code or suggestions were applied.

These are three planned Code0 activities and the independent checks completed for the same areas. The extension did not return suggestions for any of them:

| Planned Code0 activity | Code0 outcome | Independent verification |
| --- | --- | --- |
| Review the candidate API structure and validation boundaries. | No Code0 result; its session failed before the request was processed. | Tests cover required fields, malformed email, unknown stages, duplicate email, and invalid IDs. |
| Trace a stage change from the React control through Express to MongoDB. | No Code0 result; the same session error prevented the review. | The API integration test updates a candidate stage and confirms the filtered query returns the updated record. |
| Review CRUD and statistics tests for missing cases. | No Code0 result; the test review could not be sent. | All 5 integration tests pass, covering create, list/filter, update, delete, validation, duplicate email, and aggregate counts. |

## Known limitations

- There is no authentication or role-based access control; this is a local assessment prototype and should not store real candidate data.
- The role list is a small fixed set in the form; role creation and job description management are out of scope.
- The API returns at most 200 candidates and the table does not yet paginate.
- The sample-data demo uses temporary storage; use a persistent MongoDB URI for data that must survive restarts.

## Project structure

```text
client/
  src/App.jsx          React interface and candidate workflows
  src/styles.css       Responsive interface styling
server/
  src/models/          Mongoose schemas
  src/routes/          Candidate and statistics endpoints
  src/app.js           Express middleware and error handling
  src/index.js         Persistent MongoDB server entry point
  src/demo.js          Temporary MongoDB demo entry point
  test/                API integration tests
```
