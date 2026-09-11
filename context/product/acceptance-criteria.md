---
title: MVP acceptance criteria baseline
status: draft
authority: working
last_reviewed: 2026-09-08
---

# MVP acceptance criteria baseline

Status: `DRAFT`
These criteria define testable outcomes. They do not approve unresolved legal or operating policy.

`SOURCE CLAIM`: The supplied process image and meeting flow describe notarization followed by Tax and land-registration work. The sequence is not independently approved legal policy.

`PROPOSAL`: The following V5 criteria define the deterministic client-side demo contract. The broader MVP criteria later in this document remain product baselines outside the narrower runtime slice.

## V5 executable-demo acceptance contract

### V5-AC-01 Landing, catalogue, and runtime accounts

- The public landing uses the Living Registry direction and the headline `Hạ tầng giao dịch Bất động sản Quốc gia`.
- A lightly animated NPID–PLID–PTID/HouseNow/357/Tax/VPĐKĐĐ network respects `prefers-reduced-motion`.
- Public search contains four configured Listings initially. Only after Seller sharing confirmation and Agent publication to HouseNow does the Phú Thượng snapshot's allowlisted `Đang bán` projection become the fifth prioritized result.
- Public output contains no Representation request/confirmation evidence, PTID, party, contract/document, obligation, processing, notification, work-item, Property History, Audit Event, or Integration Event field.
- `Mở tài khoản demo` exposes exactly Môi giới, Sàn môi giới, Người bán, Người mua, and Vận hành VMLS; unread badges are scoped per account.
- Legacy/unknown routes return to the landing and never default to an Agent projection.

### V5-AC-02 Representation, identity, HouseNow snapshot, and declaration

- The initial/reset fixture has the Phú Thượng Property/NPID and a `Representation` in `Chưa gửi`; it has no Phú Thượng Listing/PLID, matched `HouseNowListingSnapshot`, declaration, or PTID.
- Only the responsible Agent can run `REQUEST_SELLER_CONFIRMATION` with the exact configured `{ propertyId, scope, startsOn, expiresOn }`. Success changes Representation to `Chờ xác nhận` and does not create a Listing.
- Only the selected Seller can run `CONFIRM_REPRESENTATION` with exact `{ accepted: true }` against that pending request.
- Seller representation confirmation atomically changes Representation to `Đã xác nhận` and creates `PLID-HN-00208` with status `Đã khởi tạo`; it does not create the HouseNow snapshot.
- Only Seller can run exact-shape `CONFIRM_LISTING_SHARING`; required groups cannot be removed. Only the Agent can then run one-shot `PUBLISH_LISTING_TO_HOUSENOW`, which records the configured acknowledgement and immutable HouseNow snapshot.
- Before publication, the Listing remains absent from Public search and transaction declaration remains unavailable.
- Wrong actor, malformed/extra payload, duplicate, skipped, or out-of-order request/confirmation is an atomic no-op.
- NPID, PLID, external HouseNow Listing ID, contract ID, 357 transaction ID, PTID, source-case IDs, and event IDs remain distinct.
- Only after the Representation is confirmed and effective, Seller sharing consent exists, and HouseNow publication/snapshot exist can the responsible Agent submit the configured post-notary declaration.
- Input contains Buyer reference, whole-VND value, contract number/date, notary organization/date, required notarized-transfer-contract PDF metadata, and optional deposit-contract PDF metadata. NPID, PLID, and Seller derive from the Listing.
- Contract date cannot follow notarization, notarization cannot follow the fixture submission timestamp, and all three configured dates must fall within the confirmed Representation period. Action availability depends on the submission-time authority, not on the form's default contract values.
- Wrong actor, PLID, missing/wrong document, malformed value/date, extra field, or second submission produces no partial change.
- Success atomically creates `TransactionDeclaration`, PTID, Tax case/handoff, Audit Event, and Integration Event while storing no file bytes/base64/path.

### V5-AC-03 357 source and reconciliation

- Only VMLS Ops can synchronize the configured `TransactionSourceRecord357`, and the command succeeds at most once.
- The Agent declaration, HouseNow Listing snapshot, and 357 transaction source remain separate immutable/provenance-bearing records.
- Reconciliation classifies each configured field as `matched`, `mismatched`, `missing_in_vmls`, or `missing_in_357` without overwriting a source.
- The main fixture reconciles all comparable fields. Dedicated tests cover mismatch and both missing directions.
- Reconciliation differences remain visible to Ops but never block `ADVANCE_EXTERNAL_PROCESSING`.

### V5-AC-04 Sequential external processing

- Only VMLS Ops can advance processing; the command has no caller-supplied source, status, event index, or outcome.
- Each valid invocation applies exactly one next event: Tax received → action required → both obligations completed → VPĐKĐĐ received → VPĐKĐĐ processing → complete.
- Event 3 displays `Đã đóng thuế TNCN` and `Đã đóng lệ phí trước bạ` as separate completed rows and only then creates the VPĐKĐĐ handoff.
- No Land Registry case exists before both obligation rows complete.
- Duplicate, stale, skipped, exhausted, malformed, and unauthorized attempts are atomic no-ops; status never regresses and events do not duplicate.
- 357 synchronization and external-status progression are independent and may occur in either order after declaration.

### V5-AC-05 Notifications and work items

- Event 2 creates exactly one Seller notification and open work item without a tax amount or allocation of legal liability.
- Event 3 resolves the Seller work item without deleting its notification/history.
- Event 6 completes PTID and creates exactly one notification/work item for the declared Buyer; the fixed Buyer demo account receives it only when its configured `buyerRef` is the one declared.
- Only the recipient can mark a notification read; reading does not complete work or advance processing.
- Opening a notification routes to that account's permitted dossier projection, and unread/read state survives reload.
- The Buyer has no readiness or certificate-receipt acknowledgement command, and completion creates no `ClosingRecord`.

### V5-AC-06 Projections, replay, and reset

- Agent can request Representation, publish to HouseNow after Seller sharing consent, then declare and monitor; Seller alone confirms the pending request and sharing scope; Brokerage is monitoring-only; Buyer receives its recipient-scoped projection; Ops alone sees source comparison and synchronization controls.
- Before the declaration assigns the configured Buyer—or when the declaration names a different Buyer—that Buyer projection contains no Phú Thượng Property, Listing, case, transaction identity, notification, or work item.
- Seller and Buyer never receive the other party's reference. Seller notification contains no financial amount or payer assertion.
- `records.propertyHistory` keeps transfer, security-interest, and loan source records separate from one another and from the current PTID, Closing Record, 357 source, and processing history. Every record retains its own source key and source/VMLS timestamps.
- All five runtime accounts receive the same detailed synthetic Property History only after their existing projection permits the NPID dossier. The history grants no new access; the Buyer has no Property History before the configured Buyer reference is declared.
- Property History is read-only and remains unchanged across every accepted/rejected reducer action, replay, reload, and reset. Existing V5 action logs replay against the new fixture without a schema/storage-key change.
- Every accepted command appends the appropriate immutable history; user Audit Events, system Integration Events, and external source events remain separate.
- V5 state round-trips through its versioned browser key. V4, malformed, tampered, or unsupported payloads fail closed to the initial fixture.
- Successful V5 initialization removes only explicitly named legacy demo/market/VNeID keys and never clears unrelated browser storage.
- Reset restores the Phú Thượng Property and `Chưa gửi` Representation, removes its PLID/matched snapshot plus V5 transaction/notification progress, restores the four-Listing public catalogue, and returns to the landing.
- Runtime navigation contains no Bank, Developer, VPCC, Tax, VPĐKĐĐ, VNeID, agency-operation, Buyer-readiness, Developer-transfer, or Closing Record workspace/action.

### V5-AC-07 Guided tutorial entry

- `/demo/vmls/` is an independent Vite entry with nine deterministic steps addressable as `?step=1` through `?step=9`; an invalid query fails closed to step 1.
- The tutorial reuses V5 reducer actions and role projections but never reads or writes the root V5 browser-state key.
- The actor sequence is Agent → Seller → Seller → Agent → Agent → VMLS Ops → Seller → Buyer → Buyer. Role navigation and actions outside the current step are disabled.
- Seller representation confirmation and Seller sharing consent remain separate explicit actions. The declaration uses bundled synthetic PDF metadata; the root workspace retains its real file-input requirement.
- One guided Ops action replays Tax events 1–2 separately. The Seller coachmark transition replays events 3–6 separately as VMLS Ops; reading a Seller notification never advances processing.
- Step 7 exposes no obligation amount or payer assertion. Step 8 says that the result is ready to collect at VPĐKĐĐ and does not assert that the Buyer has received a certificate; its only guided CTA opens `Lịch sử BĐS`. Step 9 directly restores that view, explains transfer, security-interest, loan, and provenance records, then completes the tutorial.
- The guided path excludes 357 synchronization, makes no runtime request to HouseNow, 357, Tax, or VPĐKĐĐ, and leaves all source/audit events distinct.
- During the nine steps, the guide has no dimming overlay or detached controller. Contextual explanations appear only when their highlighted region is hovered or focused.
- Guide paint is clipped below the sticky VMLS header. If the effective CTA is outside the safe viewport, a directional scroll cue is shown; on the two Seller consent steps, the yellow CTA ring targets the checkbox first and moves to the confirmation button only after consent is checked.

## Broader MVP baseline

## AC-01 Canonical identity and relist history

Given a Property with one or more historical Listings, when an authorized Agent creates a new Listing, then:

- the Property ID remains unchanged;
- a new Listing ID is allocated;
- all prior Listings remain queryable and unchanged;
- the new Listing references the selected Property/Unit and input source;
- an Audit Event identifies actor, organization, time, and creation method.

Edge cases: multiple candidate Properties, multi-parcel relation, Project Unit without Property link, conflicting address source, prior withdrawn/closed Listing.

## AC-02 Duplicate active representation

Given a candidate Listing whose subject and effective period conflict with an existing Active Listing, when activation is requested, then:

- the system evaluates configured duplicate/representation rules;
- silent duplicate activation is prohibited;
- the user sees matching evidence without unauthorized sensitive fields;
- a review case can record exception or rejection;
- the outcome is audited.

## AC-03 Listing validation and submission

When a Listing Input is submitted:

- field-level errors identify missing or invalid values;
- conditional rules use transaction type, Property type, representation, dates, and visibility;
- failed validation preserves user input;
- Incoming and Active rule sets are explicitly versioned and distinct;
- Active cannot be reached while blocking validation, authority, verification, or issue conditions remain.

## AC-04 Review and lifecycle transitions

For every proposed transition:

- only allowed next transitions are offered;
- backend policy checks actor, Membership, organization, resource scope, current version, effective period, and required evidence;
- invalid, stale, duplicate, or unauthorized requests make no partial state change;
- success commits current state, Listing Status Event, Audit Event, and downstream event atomically or through a reliable outbox;
- correction appends a compensating event and never deletes history.

## AC-05 Field visibility

For Public, Agent, responsible Agent, Brokerage, Developer, Bank, Buyer, Owner/Seller, Steward, and future authority-scoped Regulator scenarios:

- every field group matches the approved visibility matrix;
- restricted values do not leak through search snippets, counts where sensitive, exports, reports, notifications, URLs, logs, analytics, caches, or error messages;
- denied states explain the policy category without revealing protected content;
- restricted read/override is audited where policy requires.

## AC-06 Provenance and verification

For every identity-critical or authority-critical claim:

- source identity/key and effective/retrieval time are available to authorized users;
- normalized values retain lineage to raw source claims;
- conflicts do not destroy source records;
- verification states identify claim scope, verifier, rule version, assessment time, and expiry/review where relevant;
- public badges never imply broader or permanent verification than the recorded claim.

## AC-07 Duplicate review and merge

When duplicate candidates are reviewed:

- users can compare source identifiers, normalized address, geospatial/project-unit context, and history;
- only authorized Steward/authority roles can finalize merge;
- not-duplicate, link, and merge outcomes require reasons;
- merge preserves aliases, source records, Listing history, Audit Events, and downstream correlation;
- rerunning the same merge command is idempotent.

## AC-08 Search and discovery

- Search distinguishes Property, Listing, Project, Unit, and permitted source records.
- Filters use governed taxonomy and explicit units/currency/time semantics.
- Public, Industry, and Restricted search documents are independently authorized.
- Status/price changes reach relevant indexes within an approved measurable SLA.
- Stale or failed indexing is observable and reconcilable.

## AC-09 Project and Unit inventory

- Import validates Project/Building/Unit identity and reports row-level errors.
- Replaying the same source batch does not duplicate Units.
- Unit identity state is separate from commercial availability.
- Price/status changes are effective-dated and audited.
- Distribution assignment limits which Organization can create/distribute Unit Listings.

## AC-10 Buyer collaboration and consent

- Buyers see only Public data and the purpose-bound projection of their own transaction; they never receive another Buyer's record or unrestricted Seller data.
- Shortlist, share, contact, and viewing requests do not expose restricted Listing data.
- Sharing data with an Agent or Bank requires clear purpose and consent scope.
- Revocation prevents future access while preserving lawful audit/history.
- Data Issue reports can be submitted without exposing reporter details to unauthorized parties.

## AC-11 Operations and future regulator oversight

- Quality queues show assignment, severity, age, source, affected resources, and resolution history.
- Regulator detail access is bounded by authority and purpose; default dashboard views are aggregate.
- Override requires reason, authority reference where applicable, and Audit Event.
- Audit search/export applies retention, masking, and export authorization.

Regulator scenarios remain a deferred authorization boundary and are not part of the target six-actor market release.

## AC-12 Integration reliability

- Imports and outbound feeds have stable source/message IDs.
- Retries do not create duplicate records or events.
- Failed delivery is observable with reason and next action.
- Reconciliation identifies missing, stale, duplicate, and conflicting downstream state.
- Replay is authorized, bounded, and audited.

## AC-13 Administration and Break-glass Access

- Every user can inspect their own active Membership, Entitlement, Purpose, Scope, expiry and relevant Consent without seeing another Party's private access record.
- Organization Admin can manage Membership and approved Entitlement templates only inside the Organization boundary.
- System Admin can manage platform identity, Organization state and policy versions but receives no Restricted business-data fields by default.
- Break-glass Access requires a Resource, Field Classification, Purpose, incident/reference, duration and an approver distinct from the requester for critical field groups.
- Elevated access expires automatically, cannot be silently renewed and records every Restricted read in an immutable audit trail.
- Consent records and Access Request decisions are projected only to the data subject, requester, data owner, scoped approver or lawful authority.
- Cross-organization approval without explicit ownership or delegated authority is rejected by the backend.

## AC-14 Owner/Seller authority and oversight

- A Seller can see only Properties linked through an own verified/claimed relationship and receives no organization-wide search entitlement from the Seller role.
- Creating an Ownership Claim records claimant, claimed relationship, Property candidate, evidence references, status, effective time and Audit Event; it does not alter canonical Property data or imply automatic verification.
- Granting representation records Agent/Brokerage party, transaction and exclusivity scope, effective/expiry dates, evidence or acknowledgement version and distribution conditions.
- Renewing, replacing or revoking representation creates a new version/event and preserves the prior agreement and every Listing created under it.
- Seller distribution consent presents the exact public-field preview, channel or recipient class, purpose, duration and revocation effect before confirmation.
- Revocation blocks future use after its effective time and creates downstream reconciliation work; it does not silently delete history or fabricate a Listing transition.
- A Seller request to correct data, pause distribution or withdraw a Listing creates a review case with reason, evidence, owner, SLA and outcome; only an authorized lifecycle transition mutates Listing status.
- Seller Listing views expose permitted price/status/distribution and transaction milestones but never buyer identity, brokerage CRM, private remarks, underwriting data or unrestricted audit events.
- Conflicting claimants, co-owners, expired authority and disputed representation enter explicit pending/blocked states and cannot be bypassed by client-side controls.
- Every sensitive Seller action and every restricted read is purpose-, scope- and time-checked and audited.

## Relationship between V5 and the broader baseline

The V5 executable is accepted against V5-AC-01 through V5-AC-07. It provides visible evidence for the narrow Representation request/confirmation seam, identity, provenance, projection, append-only history, idempotency, and integration-reconciliation principles in AC-01 and AC-04 through AC-06/AC-12. It does not claim to implement Listing activation/publication/distribution, backend enforcement, the full Listing lifecycle, consent/access governance, Project inventory, CMA, production administration, or live integrations described by the broader MVP baseline.

All V5 identities and source records must remain synthetic or masked. Passing V5 tests does not validate the supplied process as legal policy or approve official NPID/PTID ownership, Tax rules, VPĐKĐĐ procedure, 357 contracts, HouseNow contracts, or agency SLAs.
