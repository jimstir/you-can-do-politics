## Pull Request Type
- [ ] **Stage 1 — COSS Solana Spec PR:** Adds or updates `docs/specs/SPEC-xxx.md` (PDAs, space, flows & `REQ-*`)
- [ ] **Stage 3 — Foundation / Functional Anchor Program PR:** Wave 1 or Wave 2 Rust/Anchor + LiteSVM unit tests
- [ ] **Stage 4 — Solana Security & Audit Remediation PR:** Trident fuzz harnesses, 12-lens audit report & approved fixes
- [ ] **Stage 5 — Codama / `@solana/kit` / Card-Grid UI PR:** Client bindings, adapters & UI components
- [ ] **Bugfix / Documentation PR:** Scoped fix or architectural record update

---

## Cross-Stage Lineage & Justifications (Mandatory)
- **GitHub Issue(s):** Closes #<!-- issue --> (or Relates to #<!-- issue -->)
- **COSS Spec Reference:** `docs/specs/SPEC-<!-- number -->.md` — `§<!-- Section Heading -->`
- **Verified `REQ-*` IDs:** <!-- e.g., REQ-PDA-01, REQ-FLOW1-01, REQ-FLOW1-02 -->
- **Governing Skills Invoked:** <!-- e.g., solana-program-dev-and-security, solana-audit-house-rules, ui-card-grid -->

---

## Summary of Changes
<!-- Concise summary citing why key architectural/account/UI choices were made -->

---

## Security, Specification & UI Verification Gates

### Solana / Anchor Programs (If `.rs` or `Cargo.toml` Modified)
- [ ] Matches PDA seeds, canonical bumps, `INIT_SPACE`, and `REQ-*` rules in `SPEC-xxx.md`.
- [ ] `overflow-checks = true` enabled; checked math & post-CPI `.reload()?` enforced.
- [ ] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `anchor build`, and **LiteSVM** unit tests pass.
- [ ] Stage 4 completed: `cargo audit` & **Ackee Trident** fuzz invariants pass; 12-lens report saved in `docs/security/audits/` (zero `.audit-*` temp folders or `*-keypair.json` secrets committed).

### Client & Frontend UI (If Off-Chain / `.tsx` Modified)
- [ ] `docs/IDL-AND-DEPENDENCY-MAP.md` and `docs/ui-components.md` checked & updated.
- [ ] Adheres to `Header + Clickable Card Grid` (zero Summary "Hub" banners prepended).
- [ ] Live `@solana/kit` data preserved (*"Requested Once, Keep Forever"*); Two-Stage Modal (`owner == PROGRAM_ID` + discriminator check) intact.
- [ ] Verified with `npx tsc --noEmit` (zero `next build` collisions; zero leaked `NEXT_PUBLIC_*` secrets).

```text
<!-- Paste cargo clippy / cargo test (LiteSVM) / trident / npx tsc --noEmit summary output here -->
```
