# ADR-NNNN: <short title in sentence case>

## Status

<one of: Proposed | Accepted — YYYY-MM-DD | Superseded by ADR-XXXX | Deprecated>

<Optional: one sentence on what this supersedes or builds on.>

## Context

What's the situation that forces a decision? Include constraints, non-goals, prior commitments (existing code, contracts with other systems), and the threat or risk model if relevant. Cite files, README sections, or other ADRs.

## Decision

The choice made, stated unambiguously. If the decision has multiple parts, number them. Include code/SQL/config snippets when they make the contract concrete — the goal is that a reader can implement this without re-deriving the reasoning.

## Alternatives considered

For each rejected option:

### <Alternative name>

- **Pro:** …
- **Con:** …
- **Verdict:** rejected because <one-line reason>.

There must be at least one rejected alternative; "we did the obvious thing" isn't an architectural decision worth an ADR.

## Consequences

### Positive

- What gets easier or faster as a result.

### Negative — and the mitigations

- The cost of this choice, paired with how we mitigate it. Don't paper over downsides; name them and say what we're doing about them.

### Operational

- What changes about day-to-day work — code review checks, migration patterns, on-call expectations.

## References

- File or migration this ADR ratifies.
- Related ADRs (cited explicitly, not just hyperlinked).
- External docs, RFCs, or vendor pages that informed the call.
