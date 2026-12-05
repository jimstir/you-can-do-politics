---
name: "Bug / Security Finding Report"
description: "File an actionable defect from unit/fuzz counterexamples, Slither/Aderyn, Pashov audit, or staging."
title: "[Bug | Security]: <Concise defect or invariant breach summary>"
labels: ["bug", "triage"]
assignees: []
---

## 1. Defect Summary & Source
- **Discovered Via:** <!-- Unit Test | Foundry Fuzz/Invariant | Slither/Aderyn | Pashov Audit | UI Diff Review | Testnet -->
- **Violated COSS Spec Section & `REQ-*` ID:** `docs/specs/SPEC-<!-- num -->.md §<!-- section --> (REQ-<!-- id -->)`
- **Audit / Detector Reference (if applicable):** <!-- e.g., Pashov [M-01] or Slither reentrancy-no-eth -->

---

## 2. Environment & Component
- **Network / Runtime:** <!-- Local Anvil/Foundry | Sepolia | Base Sepolia | Next.js UI -->
- **Affected Files:** <!-- e.g., src/TreasuryVault.sol, src/components/vaults/VaultGrid.tsx -->
- **Commit / Branch:** 

---

## 3. Minimal Reproduction / Fuzz Counterexample
```text
<!-- Paste forge test -vvvv trace, fuzz seed/call sequence, or UI reproduction steps -->
```

---

## 4. Expected vs. Actual Behavior
- **Expected (per COSS Spec):** 
- **Actual:** 

---

## 5. Invariant & Capital Impact
- [ ] Minor logic / UI defect (no capital or invariant breach; check `docs/ui-components.md` if UI constraint needed)
- [ ] **Invariant or Security Breach** (blocks ABI lock / requires Stage 4 remediation + regression test)
