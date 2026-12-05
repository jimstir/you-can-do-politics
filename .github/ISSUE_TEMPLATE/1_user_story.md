---
name: "User Story (Foundation or Feature)"
description: "Create a Wave 1 [Foundation] or Wave 2 [Feature] user story explicitly linked to COSS Spec sections and REQ-* IDs."
title: "[Story - Foundation | Feature]: <US-X.Y Brief capability summary>"
labels: ["story", "backlog"]
assignees: []
---

## 1. Story Classification & Wave Dependency
- **Story Wave:** <!-- Select one: Wave 1 (Base Foundation) | Wave 2 (Core Feature) -->
- **Depends On Issues:** <!-- e.g., None (Wave 1 root) OR #1, #2 -->
- **Governing Workflow Skill(s):** <!-- e.g., smart-contract-dev-and-security, web3-api-and-mcp, ui-card-grid -->
- **Wave Placement Rationale:** <!-- Why must this be built now before downstream stories? -->

---

## 2. COSS Specification Lineage & Justifications (Mandatory)
<!-- Every story MUST cite the exact COSS Spec sections and REQ-* IDs detailing its components -->
- **COSS Spec File:** `docs/specs/SPEC-<!-- number -->-<!-- slug -->.md`
- **Referenced Spec Section(s):** <!-- e.g., §1 Base Primitives & §2 Flow 1: Entity Registration -->
- **Covered Requirement IDs (`REQ-*`):** <!-- e.g., REQ-BASE-01, REQ-FLOW1-01, REQ-FLOW1-02 -->

---

## 3. User Story Statement
- **As a** <Persona: Protocol Operator | Strategy Creator | Participant | Developer>
- **I want to** <perform a concrete capability or establish a foundational primitive>
- **So that** <system guarantee or user value achieved>

---

## 4. Acceptance Criteria (BDD / Gherkin)

```gherkin
Scenario: <Primary happy path derived from COSS Spec Flow>
  Given <precondition / registered state>
  When <contract call, API request, or UI interaction executes>
  Then <expected state transition, emitted event, or UI card update>

Scenario: <Normative MUST revert / boundary path>
  Given <unauthorized actor, stale attestation, or breached bound>
  When <action is attempted>
  Then <reverts with exact CustomError or blocks Stage-1 modal progression>
```

---

## 5. Definition of Done (DoD)
- [ ] Scoped Implementation Plan (citing `SPEC-xxx §Section` & skills) approved by developer in chat.
- [ ] Stage 3 functional implementation & unit tests pass (`forge test` / `npx tsc --noEmit`).
- [ ] *(If Smart Contract)* Stage 4 Slither, Aderyn, Fuzz/Invariant & Pashov Audit pass completed before UI ABI lock.
- [ ] *(If Frontend UI)* Verified against `docs/ui-components.md` (zero Summary Hub banners; live data intact).
- [ ] Stage 6 Pre-PR Diff Review completed; `docs/WORKFLOW-STATE.md` updated.
