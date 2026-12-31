---
name: debug-recovery
description: Use when an app crashes, a test fails, a feature does not work, or a regression appears. Not for speculative redesign.
---
# Debug Recovery
Reproduce with exact inputs, expected/actual, logs and environment. Find first causal error; isolate frontend/network/backend/data. Form one falsifiable hypothesis and instrument minimally. Fix narrowly, add regression test, rerun real path. If two attempts fail, stop repeating guesses; preserve logs and diff, safely revert only isolated agent changes if possible, and inspect a new hypothesis or report a blocker. Never delete user changes or roll back a database without understanding consequences and authorization. Log root cause and prevention.
