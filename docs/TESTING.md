# Testing and Validation

## Testing Tools

- Postman - Manual REST API testing.
- Jest - Automated testing framework.
- Supertest - Express API integration testing.
- MongoDB Memory Server - Isolated database testing.
- Browser - Initial GET endpoint verification.

## Testing Objectives

- Verify application functionality.
- Validate API request and response handling.
- Ensure database connectivity.
- Verify authentication and resource ownership.
- Identify and resolve application errors.
- Validate automated monitoring and incident management.
- Verify frontend and backend integration.

## Phase 3 - Backend Setup Testing

| Test | Expected Result | Actual Result | Status |
|---|---|---|---|
| Express server startup | Server starts on port 5000 | Pending verification | Pending |
| MongoDB connection | Database connected | Pending verification | Pending |
| GET / | 200 OK | Pending verification | Pending |
| GET /api/health | 200 OK | Pending verification | Pending |
| Invalid API endpoint | 404 Not Found | Pending verification | Pending |

## Manual Testing

Manual testing is performed during each development phase
to verify application functionality and identify unexpected
behaviour.

Additional results will be documented as development progresses.

## API Testing

API endpoints will be tested using Postman.

Testing will cover:

- Valid requests.
- Invalid requests.
- Missing required fields.
- Unauthorized access.
- Invalid resource IDs.
- Duplicate records.
- Resource ownership violations.
- HTTP status codes.
- JSON response consistency.

Detailed results will be added during API development.

## Automated Testing

Automated tests will be implemented using Jest and Supertest.

Planned test coverage:

- User registration and login.
- JWT authentication.
- Service CRUD operations.
- Incident CRUD operations.
- Resource ownership validation.
- Monitoring success and failure handling.
- Duplicate incident prevention.
- Automatic incident resolution.
- SSRF protection.
- Dashboard calculations.

Status: Pending implementation.

## Bugs Identified and Fixed

### Bug 1 - MongoDB Authentication Failure

**Phase:** Backend Setup

**Error:**

    Server startup failed: bad auth : Authentication failed.

**Observed Behaviour:**

The Express application failed to start because MongoDB
Atlas rejected the database authentication credentials.

**Possible Root Cause:**

Incorrect database username, password or connection string,
or improperly encoded special characters in the password.

**Troubleshooting:**

- Verify MongoDB Atlas database credentials.
- Verify the database username and cluster hostname.
- Check the MONGO_URI environment variable.
- Check password URL encoding.
- Restart the backend server.
- Verify the database connection using GET /api/health.

**Resolution:**

To be updated with the actual fix.

**Status:** Pending verification.

## Known Limitations

- Monitoring depends on backend process availability.
- The initial version uses a single-process scheduler.
- Free-tier hosting may affect monitoring availability.
- Uptime is estimated from periodic health checks.
- Historical health logs will be retained for 30 days.
- Distributed monitoring is outside the initial MVP scope.

Additional limitations will be documented after testing.

## Final Testing Summary

To be completed before project submission.