---
name: performance-budget
description: Use when tuning speed, image/video delivery, frontend bundles, APIs, database queries or scalability. Not for copy-only edits.
---
# Performance Budget
Baseline representative flows and inputs; record device/network/environment. Web defaults: good field p75 LCP ≤2.5s, INP ≤200ms, CLS ≤0.1; lab results are proxies, not field compliance. Set project-specific bundle, API p95 latency, memory and request budgets; don't optimize without measurements. Reduce unnecessary JS, media sizes, render work and queries; cache only with correct identity/invalidation; lazy-load noncritical assets. Measure same conditions before/after, test correctness and fallbacks. Report actual metrics vs target and any bottlenecks.
