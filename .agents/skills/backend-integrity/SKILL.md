---
name: backend-integrity
description: Use for APIs, authentication, databases, multi-tenant systems, files, payments and external integrations. Not for static UI.
---
# Backend Integrity
Document entity relations, constraints and ownership. Validate server-side; enforce authentication AND authorization on every protected operation. Test two users against each other; test expired sessions and direct endpoint access. Use parameterized queries, transactions for related writes, idempotency for retries/webhooks, signed webhook verification, bounded timeouts and safe retries. Separate dev/prod data, use synthetic fixtures, redact logs; practice migration and backup/restore in dev. Use sandbox payments; no real purchases or secret exposure. Test failure, duplicate and unauthorized paths. Do not assert compliance.
