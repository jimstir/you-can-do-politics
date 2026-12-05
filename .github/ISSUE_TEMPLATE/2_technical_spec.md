---
name: "COSS / RFC-1 Technical Specification Proposal"
description: "Propose a single master COSS Spec or modular subsystem COSS Spec with RFC 2119 keyword calibration."
title: "[COSS-SPEC]: SPEC-<NNN> <Subsystem or Application Title>"
labels: ["coss-spec", "spec-review"]
assignees: []
---

## 1. Spec Topology & Scope Justification
- **Originating PRD / Requirements Doc:** <!-- Path or link -->
- **Proposed Spec File:** `docs/specs/SPEC-<!-- number -->-<!-- slug -->.md`
- **Topology Choice:** <!-- Single Master Spec | Modular Subsystem Spec (justify why) -->
- **Related Stories (Created in Stage 2 after Spec Sign-Off):** TBD

---

## 2. RFC 2119 Keyword Calibration Posture
<!-- Document agreed strictness decisions so MUST / MUST NOT / SHOULD / MAY apply uniformly across components -->
- **`MUST` / `REQUIRED` Guarantees:** 
- **`MUST NOT` / `SHALL NOT` Prohibitions:** 
- **`SHOULD` / `RECOMMENDED` Defaults:** 
- **`MAY` / `OPTIONAL` Extension Hooks:** 

---

## 3. Chronological End-to-End Flows Covered
1. **Base Primitives & Shared Structs/Errors:** 
2. **Flow 1:** <!-- Actor/UI Trigger -> Off-Chain Prep -> Contract Execution/Reverts -> Events/UI State -->
3. **Flow 2:** 

---

## 4. State Transitions & Security Considerations Summary
- **Lifecycle / Verification States:** <!-- e.g., UNVERIFIED -> VERIFIED -> STALE -> REVOKED -->
- **Primary Threat Vectors & Mitigations:** <!-- e.g., Reentrancy, root concurrency, oracle/attestation staleness, replay -->

---

## 5. Sign-Off Checklist (`Stage 1 -> Stage 2 Gate`)
- [ ] Follows `skills/coss-spec-authoring/templates/COSS-SPEC-TEMPLATE.md`.
- [ ] Every `MUST` and `MUST NOT` rule is indexed in the `REQ-*` Requirement Checklist table.
- [ ] Approved by developer to unlock Stage 2 (Wave 1 & Wave 2 GitHub User Story generation).
