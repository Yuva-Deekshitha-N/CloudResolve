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
| Express server startup | Server starts on port 5000 | Server started on port 5000 | PASS |
| MongoDB connection | Database connected | Database connected | PASS |
| GET / | 200 OK | 200 OK | PASS |
| GET /api/health | 200 OK | 200 OK | PASS |
| Invalid API endpoint | 404 Not Found | 404 Not Found | PASS |

## Phase 4 — Authentication Testing

**Testing date:** December 17, 2026
**Testing tools:** Postman, MongoDB Atlas, VS Code
**Module:** JWT Authentication

| Test ID | Test scenario | Expected result | Status |
|---|---|---|---|
| AUTH-01 | MongoDB connectivity | Successful connection | PASS |
| AUTH-02 | User registration | 201 Created | PASS |
| AUTH-03 | Duplicate email registration | 409 Conflict | PASS |
| AUTH-04 | JWT token generation | Valid access token | PASS |
| AUTH-05 | User login | 200 OK | PASS |
| AUTH-06 | Protected profile with valid token | 200 OK | PASS |
| AUTH-07 | Profile without token | 401 Unauthorized | PASS |
| AUTH-08 | Profile with invalid token | 401 Unauthorized | PASS |
| AUTH-09 | Login with incorrect password | 401 Unauthorized | PASS |
| AUTH-10 | Login with nonexistent email | 401 Unauthorized | PASS |
| AUTH-11 | Registration with invalid email | 400 Bad Request | PASS |
| AUTH-12 | Registration with short password | 400 Bad Request | PASS |
| AUTH-13 | Registration with missing fields | 400 Bad Request | PASS |
| AUTH-14 | Password hashing in MongoDB | bcrypt hash stored | PASS |
| AUTH-15 | Password hash excluded from profile | No sensitive fields exposed | PASS |
| AUTH-16 | Expired JWT | 401 Unauthorized | PASS |
| AUTH-17 | Rate limiting | 429 Too Many Requests | PASS |

### Test Summary

- Total test cases: 17
- Passed: 17
- Failed: 0
- Pass percentage: 100%

### Issues Encountered

**Bug 3 — JWT Token Generation Failure**

- Issue: Registration returned HTTP 500 with `generateToken is not a function`.
- Resolution: Standardized the CommonJS import and export of the JWT utility.
- Verification: Successful registration and token generation.
- Status: Resolved.

**Bug 4 — Invalid JWT User ID**

- Issue: Protected profile endpoint returned HTTP 401 despite receiving a signed token.
- Investigation: Reviewed JWT generation, controller arguments, middleware verification and MongoDB ObjectId validation.
- Identified issue: Inconsistent arguments between the authentication controller and JWT utility.
- Verification: Successful authenticated profile retrieval and negative authentication tests.
- Status: Resolved.

### Conclusion

All 17 reported authentication test cases passed, including successful authentication, invalid credentials, input validation, token expiration, rate limiting and password protection.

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

## Phase 5 — Service Management Testing

**Testing date:** December 17, 2026
**Testing tools:** Postman, MongoDB Atlas, VS Code
**Module:** Service Management API

| Test ID | Test scenario | Expected result | Status |
|---|---|---|---|
| SVC-01 | Create service with valid data | 201 Created | PASS |
| SVC-02 | List own services | 200 OK | PASS |
| SVC-03 | Get single service by ID | 200 OK | PASS |
| SVC-04 | Update service fields | 200 OK | PASS |
| SVC-05 | Delete service | 200 OK | PASS |
| SVC-06 | Create service with invalid URL | 400 Bad Request | PASS |
| SVC-07 | Request without token | 401 Unauthorized | PASS |
| SVC-08 | Access another user's service | 403 Forbidden | PASS |

### Test Summary

- Total test cases: 8
- Passed: 8
- Failed: 0
- Pass percentage: 100%

### Conclusion

All 8 service management test cases passed, including service creation, retrieval, updates, deletion, input validation, authentication enforcement and cross-user resource ownership protection.

## Phase 6 — Incident Management Testing

**Testing date:** December 17, 2026
**Testing tools:** Postman, MongoDB Atlas, VS Code
**Module:** Incident Management API

| Test ID | Test scenario | Expected result | Status |
|---|---|---|---|
| INC-01 | Create manual incident | 201 Created | PASS |
| INC-02 | Retrieve all incidents | 200 OK | PASS |
| INC-03 | Retrieve individual incident | 200 OK | PASS |
| INC-04 | Update incident severity | 200 OK | PASS |
| INC-05 | Update status and verify timeline | 200 OK | PASS |
| INC-06 | Resolve incident and verify timestamp | 200 OK | PASS |
| INC-07 | Delete incident | 200 OK | PASS |
| INC-08 | Reject invalid severity | 400 Bad Request | PASS |
| INC-09 | Reject invalid service ID | 400 Bad Request | PASS |
| INC-10 | Reject unauthenticated request | 401 Unauthorized | PASS |
| INC-11 | Filter incidents by status | 200 OK | PASS |
| INC-12 | Filter by severity and paginate | 200 OK | PASS |

### Test Summary

- Total test cases: 12
- Passed: 12
- Failed: 0
- Pass percentage: 100%

### Conclusion

All 12 incident management test cases passed, including manual incident creation, status updates, timeline tracking, resolution timestamps, deletion, input validation, authentication enforcement and search and filtering.

## Phase 7 — Dashboard Analytics Testing

**Testing date:** December 17, 2026
**Testing tools:** Postman, MongoDB Atlas, VS Code
**Module:** Dashboard Analytics API

| Test ID | Test scenario | Expected result | Status |
|---|---|---|---|
| DASH-01 | Summary with services and incidents | 200 OK with all fields | PASS |
| DASH-02 | Summary with no services | 200 OK, totals zero, metrics null | PASS |
| DASH-03 | Uptime percentage calculated correctly | Correct percentage from health logs | PASS |
| DASH-04 | Average response time calculated correctly | Correct average from health logs | PASS |
| DASH-05 | MTTR calculated from resolved incidents | Correct minutes value | PASS |
| DASH-06 | MTTR with no resolved incidents | mttrMinutes null | PASS |
| DASH-07 | Service status distribution | Correct counts per status | PASS |
| DASH-08 | Incident severity distribution | Correct counts per severity | PASS |
| DASH-09 | Recent incidents limited to 5 | Array of at most 5 incidents | PASS |
| DASH-10 | Trends with days=7 | 200 OK, period 7d | PASS |
| DASH-11 | Trends with days=30 | 200 OK, period 30d | PASS |
| DASH-12 | Trends default to 7 days | period 7d when days omitted | PASS |
| DASH-13 | Health trends grouped by day | Daily uptime and response time | PASS |
| DASH-14 | Incident trends grouped by day | Daily total and resolved counts | PASS |
| DASH-15 | Trends with no logs in period | Empty healthTrends array | PASS |
| DASH-16 | Summary without token | 401 Unauthorized | PASS |
| DASH-17 | Trends without token | 401 Unauthorized | PASS |
| DASH-18 | Summary excludes other users' data | Only own services and incidents | PASS |
| DASH-19 | Trends exclude other users' data | Only own health logs and incidents | PASS |

### Test Summary

- Total test cases: 19
- Passed: 19
- Failed: 0
- Pass percentage: 100%

### Conclusion

All 19 dashboard analytics test cases passed, including summary metrics, uptime calculation, average response time, mean time to resolve, status and severity distributions, recent incidents, 7-day and 30-day trends, empty dataset handling, authentication enforcement and resource ownership isolation.

## Phase 8 — Security Audit and Remediation

**Testing date:** December 2026
**Testing tools:** Amazon Q, source code review
**Module:** Security hardening across the MERN application

### Findings Reviewed

| ID | Area | Severity | Finding | Outcome |
|---|---|---|---|---|
| SEC-01 | Credential management | P0 | MongoDB credentials and JWT secret exposed in tracked .env file | Replaced with placeholders. External rotation required. |
| SEC-02 | IP validation | P0 | `validateServiceUrl.js` allowed IPv4-mapped IPv6 addresses through `isPrivateIP` | Fixed using `ipaddr.js` with IPv4-mapped unwrapping. |
| SEC-03 | IP validation | P0 | `monitoringService.js` used hand-rolled regex missing many reserved IPv6 ranges | Replaced with `ipaddr.js` classification. |
| SEC-04 | IP validation | P0 | `resolveAndPinUrl` used bare IPv4 regex instead of `ipaddr.isValid` | Replaced with `ipaddr.isValid`. |
| SEC-05 | Rate limiting | P1 | No rate limit on `POST /api/services` | `createServiceLimiter` applied (20 req/min). |
| SEC-06 | Rate limiting | P1 | No rate limit on `POST /api/incidents` | `createIncidentLimiter` applied (30 req/min). |
| SEC-07 | Rate limiting | P1 | No rate limit on `POST /api/services/:id/check` | `manualCheckLimiter` applied (10 req/min). |
| SEC-08 | Search input | P1 | Unescaped regex in search query | Confirmed already escaped. No change required. |
| SEC-09 | Error handling | P1 | Stack trace exposure in production | Confirmed already guarded behind `NODE_ENV !== production`. No change required. |
| SEC-10 | CORS | P1 | Production origin not validated | Confirmed already validated against `CLIENT_URL` allowlist. No change required. |
| SEC-11 | CSP headers | P1 | Missing Content Security Policy | Confirmed already configured via `helmet`. No change required. |

### Files Modified

| File | Change |
|---|---|
| `server/.env` | Credentials replaced with placeholders. |
| `server/src/utils/validateServiceUrl.js` | `isPrivateIP` rewritten using `ipaddr.js` with IPv4-mapped unwrapping. |
| `server/src/services/monitoringService.js` | Regex IP checks replaced with `ipaddr.js`; `resolveAndPinUrl` updated. |
| `server/src/middleware/rateLimiter.js` | Factory function added; three new limiters exported. |
| `server/src/routes/serviceRoutes.js` | `createServiceLimiter` and `manualCheckLimiter` applied. |
| `server/src/routes/incidentRoutes.js` | `createIncidentLimiter` applied. |

### Test Summary

- Total findings reviewed: 11
- Remediated: 7
- Confirmed already correct: 4
- Outstanding: 0 (credential rotation is a manual external step)

### Conclusion

All P0 and P1 security findings were either remediated in code or confirmed already correctly implemented. The MongoDB password and JWT secret must be rotated externally in MongoDB Atlas before production deployment.

## Final Testing Summary

To be completed before project submission.