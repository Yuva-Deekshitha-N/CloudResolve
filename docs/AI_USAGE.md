# AI Development Experience

## AI Tool Used

- Tool: Code0 VS Code Extension
- AI Provider: OpenRouter
- Purpose: AI-assisted software development, architecture
  review, implementation, debugging and testing.

## Activity 1 - Application Architecture Review

### Task

Review the initial architecture of CloudResolve, including
database design, automated service monitoring, incident
management, authentication and security requirements.

### Prompt Given to Code0

I am developing CloudResolve, a MERN-based cloud incident
management and automated service monitoring platform.

Please review my docs/ARCHITECTURE.md file.

The application uses React, Express, Node.js, MongoDB,
Mongoose, JWT authentication and node-cron.

Review the following:

1. Application architecture and separation of responsibilities.
2. MongoDB collection design and relationships.
3. Automated monitoring and incident creation logic.
4. Duplicate incident prevention.
5. Authentication and resource ownership.
6. SSRF risks associated with monitoring user-provided URLs.
7. Potential edge cases and scalability limitations.

Suggest improvements suitable for a small application
that must be completed within 24 hours.

Explain why each improvement is necessary.

Do not generate implementation code or modify files yet.
I want to independently review your recommendations
before implementing them.

### How Code0 Helped

Code0 reviewed the architecture document and identified
several areas that required improvement:

- Separation of monitoring logic from API controllers.
- Missing MongoDB indexes.
- Unbounded growth of health-check records.
- Potential race conditions during monitoring.
- Missing consecutive success tracking.
- Duplicate automatic incident creation.
- JWT expiration and resource ownership validation.
- SSRF vulnerabilities associated with user-provided URLs.
- API rate limiting and scalability limitations.

The review helped identify potential engineering problems
before beginning the implementation.

### Changes Made to the Architecture Plan

Based on the review, the following improvements were
selected for the application:

- Introduced a separate monitoring service and scheduler.
- Defined a layered backend folder structure.
- Added MongoDB compound indexes.
- Added a TTL index to retain health logs for 30 days.
- Added consecutiveSuccesses to the Services schema.
- Added nextCheckAt for persistent monitoring schedules.
- Defined atomic monitoring counter updates.
- Improved duplicate incident prevention.
- Defined one-hour JWT access token expiration.
- Extended resource ownership validation to all relevant
  protected operations.
- Added detailed SSRF protection requirements.
- Added API rate limiting and monitoring limits.

### Recommendations Modified

Not all AI-generated recommendations were accepted directly.

1. Cron Scheduling

   Code0 suggested the cron expression */15 * * * *
   while discussing 15-second scheduling.

   This expression actually executes every 15 minutes.

   The revised design uses * * * * * to execute the
   scheduler every minute, while nextCheckAt determines
   which services are due for monitoring.

2. Duplicate Incident Prevention

   Code0 suggested checking only automatic incidents
   with an open status.

   This could allow duplicate incidents when an existing
   incident is investigating or identified.

   The revised design checks all unresolved automatic
   incidents and plans to enforce uniqueness at the
   database level.

3. Resource Ownership

   Code0 emphasized ownership validation for update
   and delete operations.

   The revised architecture also protects read operations,
   health logs and dashboard analytics.

4. SSRF Protection

   Code0 suggested protocol validation and blocking
   common private IP addresses.

   The revised architecture includes DNS validation,
   IPv4 and IPv6 restrictions, DNS rebinding protection,
   redirect restrictions and request limits.

5. Health Log Retention

   Code0 suggested different retention periods of
   30 and 90 days.

   A 30-day retention period was selected for the MVP
   to limit database storage requirements.

### Recommendations Deferred

The following recommendations were deferred because
they would increase implementation complexity without
being essential to the initial application:

- Circuit breaker implementation.
- Randomized scheduling jitter.
- Separate probe error collection.
- Linking manual and automatic incidents.

These features may be considered in future versions.

### Independent Verification

The recommendations were compared against the planned
application requirements and incident lifecycle.

The review focused on:

- Correct interpretation of cron scheduling expressions.
- MongoDB collection relationships and index requirements.
- Incident creation and resolution conditions.
- Resource ownership requirements.
- Security risks associated with external HTTP requests.
- Implementation complexity within the assessment deadline.

The proposed corrections were incorporated into the
architecture plan rather than accepting all AI-generated
suggestions without evaluation.

Implementation-level verification and automated testing
will be performed during the development phases.

### Final Outcome

The architecture review resulted in a more structured
application design with clearer backend responsibilities,
improved database planning, stronger security requirements
and more reliable monitoring and incident management logic.

The revised design is documented in docs/ARCHITECTURE.md.

Status: Architecture review completed.
Implementation and testing are pending.

---

## Activity 2 - Backend API Development

To be documented during backend development.

- Task:
- Prompt given to Code0:
- How Code0 helped:
- Changes made:
- Independent verification:
- Final outcome:

---

## Activity 3 - Service Monitoring

To be documented during monitoring engine development.

- Task:
- Prompt given to Code0:
- How Code0 helped:
- Changes made:
- Independent verification:
- Final outcome:

---

## Activity 4 - Frontend Integration

To be documented during frontend development and API integration.

- Task:
- Prompt given to Code0:
- How Code0 helped:
- Changes made:
- Independent verification:
- Final outcome:

---

## Activity 5 - Testing and Debugging

To be documented during application testing.

- Task:
- Prompt given to Code0:
- How Code0 helped:
- Changes made:
- Independent verification:
- Final outcome:

---

## Responsible AI Usage

Code0 is used as a development assistant rather than
a replacement for independent engineering decisions.

AI-generated recommendations and code will be reviewed,
modified where necessary and validated before being
included in the application.

The developer remains responsible for understanding
the implementation, maintaining code quality, testing
functionality and addressing security requirements.