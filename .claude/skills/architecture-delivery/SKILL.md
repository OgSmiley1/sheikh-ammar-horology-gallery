---
name: architecture-delivery
description: Use for new features, integrations, architecture decisions, refactors or multi-task builds. Not for copy-only changes.
---
# Architecture Delivery
Inspect current stack and working tree. Establish baseline. Choose smallest compatible architecture, document API/data contracts and affected files. Plan vertical user-visible slices; write success and failure cases. When parallel agents are supported, give non-overlapping ownership and merge in dependency order; otherwise sequence. Add migrations only with review, backup and dev environment; no production changes without authorization. Run existing and new tests and check diff. Keep old behaviors unless intentionally changed. Capture checkpoint and actual evidence.
