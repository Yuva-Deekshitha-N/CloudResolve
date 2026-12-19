# CloudResolve - Application Architecture

## 1. Objective

CloudResolve is a MERN-based cloud incident management and service monitoring platform that helps developers monitor service availability, automatically detect failures, manage incidents and analyse system reliability.

## 2. Problem Statement

Developers may not immediately discover when their websites or APIs become unavailable. Manual monitoring and scattered incident tracking can increase downtime and delay resolution.

CloudResolve provides a centralized platform for automated health monitoring, incident management and reliability analytics.

## 3. Application Architecture

The application follows a layered client-server architecture.

```text
React Frontend
      |
      | REST APIs (HTTP/JSON)
      v
Express Backend
      |
      v
Authentication and Validation Middleware
      |
      v
Controllers
      |
      v
Business Logic / Services
      |
      v
Mongoose Models
      |
      v
MongoDB Atlas
```

A scheduled monitoring engine runs within the Node.js backend and performs periodic HTTP health checks on registered services.

## 4. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite |
| Styling | Tailwind CSS, shadcn/ui |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JWT, bcrypt |
| Scheduling | node-cron |
| HTTP Requests | Axios |
| Charts | Recharts |
| Testing | Jest, Supertest, Postman |
| AI Development Tool | Code0 |
| Version Control | Git, GitHub |

## 5. Backend Folder Architecture

```text
server/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   ├── jobs/
│   ├── validators/
│   ├── utils/
│   ├── app.js
│   └── server.js
├── tests/
├── .env.example
└── package.json
```

### Separation of Responsibilities

- config: Database and environment configuration.
- routes: REST API endpoint definitions.
- controllers: Request handling and response generation.
- models: MongoDB schemas and database indexes.
- middleware: Authentication, authorization and error handling.
- services: Business logic and monitoring operations.
- jobs: Scheduled monitoring tasks.
- validators: Request and input validation.
- utils: Reusable helper functions.
- tests: Automated application and API tests.
- app.js: Express application configuration.
- server.js: Database connection, server startup and scheduler.

The monitoring logic will be separated from API controllers to improve maintainability and independent testing.

## 6. Core Modules

1. Authentication
2. Service Management
3. Automated Service Monitoring
4. Incident Management
5. Dashboard Analytics

## 7. Database Design

MongoDB will contain four main collections:

- Users
- Services
- Incidents
- HealthLogs

### Collection 1: Users

Stores registered application users.

| Field | Data Type | Purpose |
|---|---|---|
| _id | ObjectId | Unique user ID |
| name | String | User's name |
| email | String | Unique email address |
| passwordHash | String | Hashed password |
| createdAt | Date | Registration time |
| updatedAt | Date | Last update |

#### Constraints

- Name, email and password are required during registration.
- Email must be unique and normalized to lowercase.
- Passwords must be hashed using bcrypt.
- Password hashes must not be returned in API responses.

#### Indexes

- Unique index on email.

### Collection 2: Services

Stores services registered by users for monitoring.

| Field | Data Type | Purpose |
|---|---|---|
| _id | ObjectId | Unique service ID |
| userId | ObjectId | Reference to the service owner |
| name | String | Service name |
| url | String | Endpoint to monitor |
| description | String | Service description |
| status | String | Current health status |
| interval | Number | Monitoring interval in minutes |
| responseTime | Number | Latest response time in milliseconds |
| consecutiveFailures | Number | Continuous failed checks |
| consecutiveSuccesses | Number | Continuous successful checks |
| lastCheckedAt | Date | Latest monitoring time |
| nextCheckAt | Date | Next scheduled monitoring time |
| isActive | Boolean | Whether monitoring is enabled |
| createdAt | Date | Creation time |
| updatedAt | Date | Last update |

#### Allowed Service Statuses

- unknown
- operational
- degraded
- down

#### Default Values

- status: unknown
- interval: 5 minutes
- responseTime: null
- consecutiveFailures: 0
- consecutiveSuccesses: 0
- lastCheckedAt: null
- nextCheckAt: Current timestamp
- isActive: true

#### Constraints

- Each service must belong to a registered user.
- Only HTTP and HTTPS endpoints are allowed.
- Monitoring intervals must be within configured limits.
- Users can access only their own services.
- The number of services per user will be limited.

#### Indexes

- Compound index on userId and isActive.
- Compound index on isActive and nextCheckAt.

### Collection 3: Incidents

Stores automatically generated and manually reported incidents.

| Field | Data Type | Purpose |
|---|---|---|
| _id | ObjectId | Unique incident ID |
| userId | ObjectId | Reference to incident owner |
| serviceId | ObjectId | Reference to affected service |
| title | String | Incident title |
| description | String | Problem details |
| severity | String | Incident severity |
| status | String | Current incident stage |
| source | String | Automatic or manual |
| resolutionNotes | String | Details of the resolution |
| timeline | Array | History of incident updates |
| resolvedAt | Date | Resolution timestamp |
| createdAt | Date | Creation timestamp |
| updatedAt | Date | Last update |

#### Allowed Severity Values

- critical
- high
- medium
- low

#### Allowed Incident Statuses

- open
- investigating
- identified
- resolved

#### Allowed Source Values

- automatic
- manual

#### Timeline Structure

Each timeline entry contains:

- action: Description of the incident update.
- previousStatus: Previous incident status, if applicable.
- newStatus: Updated incident status, if applicable.
- performedBy: User reference or system identifier.
- timestamp: Time of the update.

#### Constraints

- An incident must reference an existing service.
- The incident owner must match the service owner.
- Only one unresolved automatic incident is allowed per service.
- Manual incidents must not be automatically resolved.
- resolvedAt is recorded when an incident is resolved.

#### Indexes

- Compound index on userId and status.
- Compound index on serviceId and status.
- Partial unique index on serviceId for automatic incidents
  whose status is open, investigating or identified.

### Collection 4: HealthLogs

Stores the results of completed service health checks.

| Field | Data Type | Purpose |
|---|---|---|
| _id | ObjectId | Unique health log ID |
| serviceId | ObjectId | Reference to monitored service |
| status | String | Health-check result |
| statusCode | Number | HTTP response code, if available |
| responseTime | Number | Response time in milliseconds |
| errorMessage | String | Failure reason, if applicable |
| checkedAt | Date | Health-check timestamp |

#### Allowed Health Statuses

- operational
- degraded
- down

#### Constraints

- Each health log must reference a monitored service.
- Network errors and timeouts are recorded as failed checks.
- Error messages are stored without exposing sensitive data.
- Health logs are retained for 30 days.

#### Indexes

- Compound index on serviceId and checkedAt.
- TTL index on checkedAt with a 30-day expiration period.

The TTL index allows MongoDB to automatically remove expired health logs. Expiration is asynchronous and may not be immediate.

## 8. Database Relationships

- One user can own many services.
- One user can own many incidents.
- One service can have many incidents.
- One service can have many health logs.

MongoDB ObjectId references will represent these relationships.

When deleting a service, its associated incidents and health logs must be handled explicitly to prevent orphaned records.

## 9. Automated Monitoring Architecture

The monitoring engine consists of:

- Scheduler: Triggers monitoring jobs every minute.
- Monitoring Service: Identifies services due for checking.
- URL Validator: Validates endpoints before HTTP requests.
- Health Checker: Performs HTTP requests and measures latency.
- Incident Service: Creates and resolves automatic incidents.
- Health Logger: Stores monitoring results in MongoDB.

### Monitoring Workflow

1. The scheduler runs every minute.
2. Fetch active services whose nextCheckAt is due.
3. Prevent overlapping checks for the same service.
4. Validate the service URL and resolved destination.
5. Perform a safe HTTP request with a five-second timeout.
6. Measure response time and classify service health.
7. Update consecutive success and failure counters.
8. Store the health-check result in HealthLogs.
9. Create or resolve automatic incidents when required.
10. Update lastCheckedAt and nextCheckAt.

### Monitoring Rules

| Condition | Result |
|---|---|
| HTTP 2xx and response time <= 1000 ms | Operational |
| HTTP 2xx and response time > 1000 ms | Degraded |
| Non-2xx response | Down |
| Network error or timeout | Down |
| Three consecutive failed checks | Create automatic incident |
| Two consecutive successful checks | Resolve automatic incident |

A degraded response is considered available but slow.

A successful check resets consecutiveFailures.

A failed check resets consecutiveSuccesses.

Monitoring counters will be updated atomically, and overlapping checks will be prevented to avoid inconsistent results.

The scheduler will use the following cron expression:

```text
* * * * *
```

This executes every minute. Individual service intervals are controlled using the nextCheckAt field.

The scheduler will start after a successful database connection and stop during graceful application shutdown.

## 10. Duplicate Incident Prevention

Before creating an automatic incident, check whether an unresolved automatic incident already exists for the service.

Unresolved statuses include:

- open
- investigating
- identified

An automatic incident must not be duplicated simply because its status changes from open to investigating or identified.

A database-level partial unique index will enforce this rule even when concurrent requests attempt to create incidents.

Manual incidents are managed separately.

## 11. Incident Lifecycle

```text
Open
  |
  v
Investigating
  |
  v
Identified
  |
  v
Resolved
```

Developers can update incident severity, status and resolution notes.

Direct resolution is allowed when appropriate, such as automatic recovery or a manually confirmed fix.

Every meaningful incident update is recorded in the timeline.

Automatic incidents are resolved after two consecutive successful checks.

Manual incidents require explicit user resolution.

## 12. REST API Design

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register a user |
| POST | /api/auth/login | Authenticate a user |
| GET | /api/auth/me | Retrieve current user |

### Service APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/services | Register a service |
| GET | /api/services | List user's services |
| GET | /api/services/:id | Retrieve service details |
| PATCH | /api/services/:id | Update service |
| DELETE | /api/services/:id | Delete service |
| POST | /api/services/:id/check | Trigger manual health check |
| GET | /api/services/:id/logs | Retrieve health-check history |

### Incident APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/incidents | Create manual incident |
| GET | /api/incidents | List user's incidents |
| GET | /api/incidents/:id | Retrieve incident details |
| PATCH | /api/incidents/:id | Update incident |
| DELETE | /api/incidents/:id | Delete incident |

### Dashboard APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/dashboard/summary | Retrieve summary statistics |
| GET | /api/dashboard/trends | Retrieve historical analytics |
| GET | /api/health | Check backend availability |

All endpoints except registration, login and backend health require authentication.

## 13. Dashboard Analytics

The dashboard will display:

- Total registered services.
- Operational services.
- Degraded services.
- Down services.
- Active incidents.
- Resolved incidents.
- Overall measured uptime percentage.
- Average incident resolution time.
- Incident severity distribution.
- Recent incidents.
- Historical response-time trends.

### Uptime Calculation

```text
Uptime (%) = Successful health checks / Total health checks * 100
```

Operational and degraded checks count as successful checks.

Uptime is estimated from recorded health checks, not continuous availability measurements.

If no checks exist, uptime is displayed as N/A.

Historical analytics are limited to the retained health logs.

### Average Incident Resolution Time

```text
Resolution Time = resolvedAt - createdAt

Average Resolution Time =
Sum of resolved incident durations / Number of resolved incidents
```

Only resolved incidents are included in this calculation.

## 14. Authentication and Authorization

- Passwords are hashed using bcrypt.
- JWT access tokens are generated after successful login.
- Access tokens expire after one hour.
- Authentication middleware verifies JWT tokens.
- Protected endpoints enforce resource ownership.
- Ownership validation applies to read, create, update and
  delete operations wherever relevant.
- Incident creation verifies ownership of the affected service.
- Health logs and dashboard analytics are restricted to
  resources owned by the authenticated user.
- Authentication and service operations use rate limiting.

Refresh token rotation is outside the initial MVP scope.

## 15. Security Requirements

### General Application Security

- JWT authentication.
- Password hashing using bcrypt.
- Input validation and sanitization.
- Resource ownership validation.
- Environment variables for sensitive credentials.
- Centralized error handling.
- Helmet security middleware.
- Restricted CORS configuration.
- API rate limiting.
- Request body size limits.

### SSRF Protection

The monitoring engine makes HTTP requests to user-provided URLs. Therefore, it must protect against server-side request forgery (SSRF).

The planned security controls are:

- Allow only HTTP and HTTPS protocols.
- Reject URLs containing embedded credentials.
- Reject localhost and non-public IP destinations.
- Block private, loopback, link-local, reserved and cloud
  metadata destinations for IPv4 and IPv6.
- Validate DNS resolution before making requests.
- Ensure the actual connection uses a validated destination
  to prevent DNS rebinding.
- Disable automatic HTTP redirects.
- Enforce a five-second request timeout.
- Limit response size.
- Limit concurrent monitoring requests.
- Limit manual health-check frequency.
- Validate URLs before registration and before every probe.

Public monitoring of arbitrary URLs will only be enabled after these security controls are implemented and tested.

## 16. Error Handling

The backend will use centralized error-handling middleware.

Common HTTP status codes:

| Status Code | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid input |
| 401 | Authentication required |
| 403 | Access forbidden |
| 404 | Resource not found |
| 409 | Resource conflict |
| 429 | Too many requests |
| 500 | Internal server error |

API responses will follow a consistent JSON structure.

Example success response:

```json
{
  "success": true,
  "message": "Service created successfully",
  "data": {}
}
```

Example error response:

```json
{
  "success": false,
  "message": "Invalid service URL"
}
```

Internal stack traces and sensitive configuration details must not be exposed in production responses.

## 17. Testing Strategy

### Manual Testing

- User registration and login.
- Service creation, editing and deletion.
- Incident creation and status updates.
- Dashboard analytics.
- Complete frontend and backend workflows.

### Automated Testing

Jest and Supertest will be used to test:

- Authentication and authorization.
- Invalid request validation.
- Service CRUD operations.
- Incident CRUD operations.
- Cross-user resource access restrictions.
- Monitoring success and failure handling.
- Duplicate incident prevention.
- Automatic incident resolution.
- URL validation and SSRF protection.
- Dashboard calculations.

A separate test database will be used to avoid modifying production application data.

External HTTP requests will be mocked where appropriate to make monitoring tests deterministic.

## 18. AI-Assisted Architecture Review

The initial architecture was reviewed using the Code0 VS Code extension.

The review identified improvements related to:

- Backend separation of responsibilities.
- Database indexes and log retention.
- Monitoring counters and scheduling.
- Duplicate incident prevention.
- Authentication and resource ownership.
- SSRF protection.
- Scalability limitations.

Recommendations were evaluated against the project scope.

Detailed AI-assisted development activities will be documented in docs/AI_USAGE.md.

## 19. Scope and Limitations

The initial version is designed for individual user accounts and a single backend monitoring process.

Potential limitations include:

- Monitoring depends on backend process availability.
- Free-tier hosting may suspend inactive backend services.
- Uptime is estimated from periodic health checks.
- Health logs are retained for 30 days.
- Distributed monitoring is not supported.
- A single-process scheduler is not intended for
  horizontally scaled production deployments.

## 20. Future Enhancements

- Multi-user teams and role-based access control.
- Email and Slack notifications.
- Distributed monitoring workers.
- Circuit breaker implementation.
- Randomized scheduling jitter.
- Refresh token rotation.
- Manual and automatic incident linking.
- Configurable monitoring thresholds.
- Advanced incident analytics.
- Longer historical data retention.

## 21. Development Status

Architecture planning, backend implementation, frontend implementation and security audit are complete.

Deployment and final verification are pending.
