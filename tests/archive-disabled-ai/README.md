# Archived suites — AI answers disabled (2026-12-13)

These suites asserted behaviour of the Assistant AI-answer guard
(grounded/general reply screening, dose-gate, BYOK classifier rings)
and superseded reaudit censuses. On 2026-12-13 the user ordered
Assistant AI answers turned off: the Assistant answers only from
app data locally, LabScan explain and handover AI are removed, and
the server rejects chat/general/explain/handover tasks with 410.
The guard code they probed is no longer reachable from any answer
surface, so the suites were retired here instead of being kept
failing or rubber-stamped. Current coverage: tests/ai-function
(410 rejection), tests/audit-assistant-ui, tests/loop36b/37b/38b
privacy, tests/guard-structural.
