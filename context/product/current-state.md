---
title: Current product and implementation state
status: current
authority: canonical
last_reviewed: 2026-09-08
---

# Current product and implementation state

The executable artifact is a Vietnamese, client-only VMLS V5 demo focused on one titled-property transaction in Phú Thượng:

```text
Đã có Property/NPID
→ Môi giới gửi yêu cầu xác nhận quyền đại diện
→ Người bán xác nhận
→ VMLS cấp PLID ở trạng thái “Đã khởi tạo”
→ Người bán xác nhận phạm vi thông tin được chia sẻ
→ Môi giới đăng Tin bán lên HouseNow; VMLS ghi nhận acknowledgement và snapshot mẫu
→ Môi giới khai báo giao dịch đã công chứng
→ VMLS đối soát bản ghi giao dịch 357
→ Thuế
→ VPĐKĐĐ
→ Người mua nhận thông báo lấy Giấy chứng nhận
```

It demonstrates linked identities, source provenance, transaction reconciliation, sequential external-processing projection, and role-scoped notifications. It is not an official registry, legal-policy specification, tax calculator, agency workflow, production integration, or proof that a named external system exposes an API.

`SOURCE CLAIM`: The supplied process image and meeting/demo discussion describe a transfer sequence involving notarization, tax obligations, and land-registration processing. They have not been independently validated as an approved Vietnam legal workflow.

`PROPOSAL`: V5 adopts the sequence below as a deterministic demo contract. Implemented behavior does not promote the source claim into legal policy.

## Current artifact

| Area | Current state | Evidence boundary |
|---|---|---|
| Public entry | Application portal with the headline “Hạ tầng giao dịch Bất động sản Hà Nội”: grouped catalog of 33 VMLS apps and features (Môi giới also see a 6-tile “Đào tạo & chứng chỉ” group that only shows the introduction notice), a member-account overview card, 8 simulated external systems, and the public Listing search | `PROPOSAL` interface; catalog tiles are introduction mockups that only show “Ứng dụng đang ở bản giới thiệu, chưa kết nối luồng” and open no flow |
| Guided tutorial | `/demo/vmls/?step=1..9` replays deterministic V5 snapshots across Agent, Seller, VMLS Ops, and Buyer without writing the root demo's browser state | `PROPOSAL` presentation surface; it reuses the V5 reducer and synthetic fixture but is not a live integration |
| Public catalogue | Four configured Listings exist initially; after HouseNow publication, the Phú Thượng allowlisted projection becomes the fifth and is prioritized | Synthetic/configured data only; no PTID, party, contract, representation detail, or processing state is Public |
| Property History | The authenticated workspace exposes a read-only `Lịch sử BĐS` view with separate transfer, security-interest, and loan source records for the configured NPID | `PROPOSAL` synthetic fixture; shared detail across eligible demo accounts is not a production permission policy or live external data |
| Representation seam | The responsible Agent requests Seller confirmation against the existing Phú Thượng NPID; only that Seller can confirm | `PROPOSAL`; confirmation is a client-side demo command, not proof of identity, authority, VNeID use, or a legally effective mandate |
| Listing creation | Seller confirmation creates the Phú Thượng Listing/PLID with status `Đã khởi tạo` | This status does not mean Active, approved, published, publicly distributed, or sent to HouseNow |
| Listing sharing and HouseNow publication | Seller confirms the sharing groups, then the Agent publishes the Listing to HouseNow; the demo records a configured acknowledgement and versioned `HouseNowListingSnapshot` | `PROPOSAL`; deterministic client-side fixture only, not a live API or proof of delivery |
| Transaction declaration | The responsible Agent submits a post-notarization declaration with Buyer reference, value, contract/notary facts, and document metadata | `PROPOSAL` command ownership and data contract; document bytes are not stored |
| Transaction identity | A successful declaration atomically creates the `Transaction` and VMLS PTID, Tax handoff, Audit Event, and Integration Event | `PROPOSAL`; PTID is a demo orchestration reference, not an official identifier or Closing Record |
| 357 source | VMLS Ops may import one configured `TransactionSourceRecord357` and reconcile it against the Agent declaration field by field | `PROPOSAL`; source records remain separate and 357 never overwrites the declaration |
| External status | One VMLS Ops control advances exactly one configured Tax/VPĐKĐĐ event in a six-event linear sequence | `PROPOSAL`; no live Tax or VPĐKĐĐ request is made |
| Notifications | Tax-due work is delivered to the Seller; completion/collection work is delivered to the Buyer | Local inbox/work-item behavior only; it does not prove legal service or agency delivery |
| Runtime accounts | Môi giới, Sàn môi giới, Người bán, Người mua, and Vận hành HNRE, each a seeded username/email + password account with one preassigned role | Client-side demo sign-in only: credentials ship in the bundle, the session lives in `localStorage`, and it is not authentication or production entitlement |
| Runtime | Static Vite/React client with configured fixtures and reducer/state machines; no backend, database, analytics, or live API | `FACT` for this repository architecture |
| Persistence | Versioned V5 browser store replays the demo; malformed, incompatible, or tampered state fails closed to the initial fixture | Browser convenience only, not authoritative persistence |
| Deployment target | `vmls.housenow.com.vn` | Deployment status must be verified separately |

Historical Phase 5–6 plans and [ADR 0001](../decisions/0001-local-mvp-architecture.md) describe a replaced Node/SQLite exploration slice. [Transaction flow v2](./vmls-process-v2.md) and [transaction screens v3](./vmls-process-v3.md) remain superseded design history and do not control V5. V5 restores their narrow pre-transaction seam through Seller sharing confirmation and Agent publication to HouseNow; it does not restore the old storyboard's activation, notary, readiness, or two-route runtime.

## Information architecture

The public landing provides:

- HNRE branding: the user-facing product name changed from VMLS to HNRE (Dec 2026) and the mark is the Hà Nội emblem (`public/assets/brand/hnre-logo.png`); technical identifiers such as the `vmls` role ID, `vmls:*` storage keys, `vmls-*` CSS classes, and the `/demo/vmls/` path are unchanged;
- no user-facing copy says demo, mẫu, or mô phỏng, and “Sổ bộ sống”/Living Registry is shown as “Hồ sơ Bất động sản”. The runtime is still a client-side prototype; the limits in this document still apply even though the UI no longer labels them;
- a separate `Tin bán có định danh, dữ liệu có nguồn` page (`#/tin-ban`), opened only from the header, with an allowlisted search across the four Listings available initially and, after HouseNow publication, the fifth Phú Thượng Listing/PLID; a signed-in Agent also sees the not-yet-represented Phú Thượng NPID there with `Đăng ký quyền bán`. Thirteen further registry properties (CH2629609855–10513) are registrable too and each runs the same full journey as its own case: representation request → Người bán confirmation and sharing → HouseNow publication (PLID-HN-00301–00313, then shown on Tin bán) → notarized declaration (PTID-HN-00101–00113) → source-357 sync and the six Thuế/VPĐKĐĐ milestones. Each case has its own fixtures (history, listing, HouseNow snapshot, declaration defaults, source record, milestone IDs) on the same November 2026 timeline (requests from 03/11, HouseNow publication 12/11, declaration 13/11, transfer completed 27/11; owner-declared transactions 17/11 and 24/11); the one Người bán, Môi giới and Người mua accounts are parties to all cases. `Danh sách BĐS` lists every case the account may see, each row opens that property's own dossier, and `Thông báo` merges all cases' notifications. The primary case keeps its storage key; the other cases are stored together under `hnre:property-cases:2026-12:v1`; `Đặt lại dữ liệu` and the invalid-dossier guard reset all cases;
- three further registry properties of Trần Văn An (CH2629475522–10603) carry certificate data (GCN and registry-entry numbers, parcel/map sheet, project/building/unit for the apartment, land-use purpose, ownership form, masked owner) but no price or area, and stay off Tin bán until put up for sale. Người bán and Người mua both have `Đăng Tin bán` on `#/tong-quan` and in `Danh sách BĐS` (`#/vai-tro/{seller|buyer}/dang-tin`): enter an NPID, HNRE fills the certificate data, the poster enters price, land and built area and bedrooms, then either posts publicly (the card appears on Tin bán as `Có thể đăng ký quyền bán` with that price and the existing request → confirmation → sharing flow follows) or assigns a Môi giới found by personal or certificate code (`001090012345` / `29001090012345320` = `moigioi`), choosing scope, term and sharing groups in the same form, which grants selling rights and creates the PLID at once so the Môi giới can publish to HouseNow. The Môi giới has `Đăng ký quyền bán bằng NPID` in `Danh sách BĐS` (`#/vai-tro/agent/dang-ky`) for unposted NPIDs, continuing to the existing registration form. An NPID already listed, posted or represented is refused as `Bất động sản này đã được đăng ký bán, không thể tạo.`; an unknown one as `NPID không tồn tại.`. Only `nguoiban` actually completes postings; the Người mua dashboard shows its own Tin bán on sale (PLID-HN-00211) under `Tin bán của tôi`;
- `Báo cáo NCTT` (Agent only) lists as report subjects only properties whose Người bán confirmed this Agent's representation: any property after its Người bán confirms. With none, the picker shows an empty state that links to Tin bán;
- `#/` is the public landing page for everyone, signed in or not. After sign-in, Người mua and Người bán go to their dashboard (`#/tong-quan`) and every other role goes to the application portal (`#/ung-dung`); both are labelled `Ứng dụng của tôi`;
- every signed-in header, in the portal, the dashboard, and the role workspace, has the same two links: `Trang chủ` (the public landing) and `Ứng dụng của tôi`. The workspace header no longer shows the dataset label;
- an app catalog without per-tile flow status; search, group filters, and `Xem thêm`/`Thu gọn` work locally. A signed-out click asks the visitor to sign in. Signed in, `Hồ sơ Bất động sản` opens the account's `Danh sách BĐS`; every other tile shows the introduction notice and navigates nowhere;
- signed in, the portal greets the account as `Chào <tên>` like the buyer and seller dashboards, with no context line below; the public landing shows at most five Tin bán with a `Xem tất cả Tin bán` link;
- every Tin bán and registrable card shows a photo of its Property from `public/assets/listings/<NPID>.webp` (AI-generated); visible copy no longer calls content demo, sample or illustrative, and the market section shows no source note or description;
- beside the catalog, `Báo cáo, tin tức và hướng dẫn` lists the public knowledge articles in the dashboard's card style; the member-account card and external-systems list were removed. Every external integration is still a configured local replay;
- registrable-property cards on `Tin bán` use the same card layout as public Listings; the homepage and workspace headers share height and inline edges;
- a login dialog (`#/dang-nhap`) with the HNRE emblem, username/email + password (with a show/hide toggle) and no in-dialog account list or warning; there is no role picker, and wrong credentials, pending state, and Enter submission are handled. Below a `hoặc đăng nhập bằng` divider, `Đăng nhập bằng iHanoiID` only shows that iHanoiID sign-in is not supported yet; no iHanoiID integration exists.

A successful sign-in always returns to the homepage; `Không gian làm việc` then opens the account's `Danh sách BĐS`. Workspace routes require a signed-in account and open only that account's role: unauthenticated visits go to sign-in, other-role URLs redirect to the account's own property list. Signing out clears only the sign-in and the optional simulated VNeID session; the shared V5 business state persists, so another account can continue the same journey. `Đặt lại dữ liệu` stays a separate action that resets business state without signing out.

The separate `/demo/vmls/` entry provides a nine-step, URL-addressable tutorial over the same synthetic Phú Thượng journey. It automatically selects the actor required by each step, keeps Seller representation confirmation distinct from Seller sharing consent, and batches the six configured Tax/VPĐKĐĐ events only at the presentation-controller layer. Each source event remains a separate reducer transition and history item. Step 8 opens the Property History view and step 9 explains its three separate source-record groups before completion. The tutorial does not use or mutate the root V5 `localStorage` envelope, and it excludes the independent 357 synchronization command from its guided path.

The authenticated demo workspace provides:

- separate screens: `Danh sách BĐS` (`/bat-dong-san`), the NPID/PTID dossier (`/ho-so/{id}`, opened by selecting a property in the list; there is no separate dossier menu entry), `Thông báo` (`/thong-bao`), and the Agent's `Thiết lập quyền đại diện` (`/dang-ky/{NPID}`); after HouseNow publication the Agent's dossier shows `Khai báo giao dịch`, which opens the notarized-declaration form in a centered popup; the tutorial keeps its single-page workspace with the inline form;
- one Phú Thượng Property/NPID that the Agent finds in Tin bán and selects before the representation form opens, then Seller confirmation, Seller sharing consent, Agent publication to HouseNow, and the post-notary declaration; Agent and Brokerage list the property only after representation is requested;
- organization-level read-only monitoring for the Brokerage;
- recipient-scoped inbox, work items, and safe transaction milestones for Seller and Buyer;
- source records, reconciliation, event history, and two independent synchronization controls for VMLS Ops.
- a `Tổng quan` / `Lịch sử BĐS` workspace switch for accounts already allowed to open the NPID dossier; it grants no new dossier access and the Public landing receives no Property History fields.

Bank, Developer, VPCC, Tax, VPĐKĐĐ, agency-operation, VNeID, represented-market governance, and Developer-transfer workspaces are not navigable V5 runtime roles. Their canonical actor/domain distinctions and historical modules remain in the repository; runtime removal does not erase them from the broader product model.

Legacy or unknown hashes fail closed to the landing. They must not silently grant the Agent projection or select another role.

## Role jobs and command ownership

| Runtime account | V5 job |
|---|---|
| Môi giới | Request Seller confirmation, publish the initialized Listing to HouseNow after Seller sharing consent, then submit the post-notary transaction declaration and monitor the PTID |
| Sàn môi giới | Monitor the Organization's Listing/transaction and derived milestones; no declaration or approval gate |
| Người bán | Confirm the pending representation request, confirm the information shared for publication, later receive/open the tax-obligation notification/work item, and inspect only the permitted Seller projection |
| Người mua | Inspect only the permitted Buyer projection and receive/open the completion notification to collect the updated certificate at VPĐKĐĐ |
| Vận hành HNRE | Inspect provenance and histories, synchronize the configured 357 transaction record once, review reconciliation, and advance the next configured external event |

`PROPOSAL`: This ownership split is the V5 demo contract, not an approved Vietnam responsibility matrix. Production authorization still requires User, Membership, Organization, Role, Purpose, Resource, Action, Scope, field classification, consent, and effective time as defined in [permissions](../domain/permissions.md).

## Record and event model

V5 keeps these records separate:

- `Property` / NPID: durable asset identity;
- `RepresentationRequest` and confirmed `Representation`: the Agent proposal and Seller decision for the existing NPID;
- `Listing` / PLID: market offering created only after Seller confirmation, initially `Đã khởi tạo`;
- `HouseNowListingSnapshot`: immutable configured source snapshot with external Listing ID, version, and source/VMLS timestamps;
- `TransactionDeclaration`: the Agent's post-notary declaration and document metadata;
- `Transaction` / PTID: VMLS orchestration record created from an accepted declaration;
- `TransactionSourceRecord357`: independent transaction source record imported later by Ops;
- `ReconciliationResult`: per-field comparison between the VMLS declaration and 357 record;
- `PropertyTransferHistoryRecord`, `SecurityInterestHistoryRecord`, and `LoanHistoryRecord`: three independent, provenance-bearing, read-only synthetic source collections attached to the NPID and unrelated to the current PTID lifecycle;
- Tax and VPĐKĐĐ `ExternalProcessingCase` records and immutable `ExternalStatusEvent` history;
- two separate financial-obligation rows for personal income tax and registration fee;
- recipient-scoped notifications and work items;
- user Audit Events and system/integration events, retained as separate append-oriented histories.

The V5 runtime does not create `BuyerDeclaration`, a notary-processing case, a transfer-route branch, or a `ClosingRecord`. Buyer reference is one restricted field of the transaction declaration. `NPID`, `PLID`, `PTID`, external source IDs, contract IDs, and event IDs are never used interchangeably.

### HouseNow and 357 provenance

`PROPOSAL`: Seller representation confirmation creates only the initialized PLID. Seller then confirms an allowlisted sharing scope, and the Agent runs the explicit HouseNow publication command. That command records a deterministic acknowledgement and immutable source snapshot; it never becomes the Property itself and does not prove a live API delivery.

`PROPOSAL`: The 357 record is a transaction source received after declaration. VMLS stores source transaction ID, NPID, contract facts, transaction value, masked Buyer/Seller values, notary organization, source timestamp, and VMLS receipt timestamp. It remains distinct from both the HouseNow snapshot and Agent declaration.

Reconciliation returns one result per configured comparable field:

- `matched`;
- `mismatched`;
- `missing_in_vmls`;
- `missing_in_357`.

A mismatch or missing value is visible to Ops but does not overwrite either source and does not block the Tax/VPĐKĐĐ sequence. The main Phú Thượng fixture reconciles successfully.

## V5 lifecycle

### Representation and Listing initialization

The initial/reset Phú Thượng journey contains the Property/NPID and an unrequested representation state. It contains no Phú Thượng Listing/PLID, no matched HouseNow snapshot in a role projection, no transaction declaration, and no PTID.

The responsible Agent requests Seller confirmation for the existing NPID. The request records the configured representation scope and effective period but does not create a Listing. Only the selected Seller can confirm the pending request.

`PROPOSAL`: An accepted Seller representation confirmation atomically marks the Representation confirmed and creates the Phú Thượng Listing/PLID with status `Đã khởi tạo`. Seller must next confirm the exact information groups shared for publication. Only then may the Agent publish to HouseNow; publication records a deterministic acknowledgement and snapshot and makes the allowlisted Public projection available.

### Declaration

Only after the Representation is confirmed, the initialized PLID exists, Seller sharing consent is recorded, and HouseNow publication is acknowledged, the Agent submits that configured PLID with Buyer reference, whole-VND transaction value, contract number/date, notary organization/date, and file metadata. The notarized transfer contract PDF is required; the deposit contract PDF is optional. Only filename, media type, size, and configured reference metadata are retained.

An accepted `SUBMIT_TRANSACTION_DECLARATION` atomically:

1. takes NPID, PLID, and Seller from the configured Listing;
2. appends the declaration;
3. creates PTID and Tax case/handoff;
4. appends one Audit Event and one Integration Event.

The command is Agent-only, exact-shape validated, and one-shot for the configured Listing. Wrong actor, Listing, document type, missing/extra field, or duplicate submission leaves all state unchanged.

### Independent synchronization controls

After declaration, VMLS Ops has two controls:

- `Đồng bộ từ 357` imports the configured transaction record once and produces reconciliation. It is independent from external-status progression.
- `Đồng bộ từ Thuế và VPĐKĐĐ` previews and applies exactly the next valid configured event. The UI cannot choose an arbitrary source or status. After the sixth event the next-event preview disappears and the disabled button reads `Đã hoàn thành giao dịch và thông báo đến người bán, người mua`.

The external sequence is:

| Event | Result and side effect |
|---:|---|
| 1 | Tax has received the dossier; an appointment/awaiting-obligation notice is available |
| 2 | Financial obligations require action; one Seller notification and external-work item are created |
| 3 | `Đã đóng thuế TNCN` and `Đã đóng lệ phí trước bạ` are recorded separately; the Seller work item closes and the VPĐKĐĐ handoff is created |
| 4 | VPĐKĐĐ has received the administrative dossier for title transfer |
| 5 | VPĐKĐĐ is processing the administrative procedure |
| 6 | Transfer processing is complete; PTID completes and one Buyer notification/work item directs collection of the updated certificate at VPĐKĐĐ |

There is no VPĐKĐĐ case before both obligation rows complete. Duplicate, stale, skipped, exhausted, or malformed event commands are atomic no-ops and cannot regress state.

## Projection and notification boundary

- Public search uses an explicit allowlist and never serializes Representation requests/confirmation evidence, PTID, parties, document metadata, contract facts, financial-obligation detail, notifications, work items, or internal events. Phú Thượng appears only after the explicit HouseNow publication command records its snapshot.
- Agent sees the assigned Property and request state; after Seller sharing consent, the Agent publishes to HouseNow and then receives the declaration form and safe processing milestones.
- Brokerage sees its Organization's safe monitoring projection and cannot mutate the transaction.
- Seller and Buyer see only their own safe transaction projection and recipient-scoped inbox/work items. Neither sees the other party's private reference, and the fixed Buyer account sees no Phú Thượng identity/inbox/work when no declaration exists or when its configured Party reference is not the declared Buyer.
- Seller notification says that financial obligations require action; it shows no amount and makes no assertion about which party legally owes a particular charge.
- Buyer completion is a notification/work item, not an acknowledgement that a certificate was collected.
- Ops alone sees the two source records, per-field reconciliation, external cases/events, and synchronization controls.

Opening a notification marks only that recipient's item read and routes to the permitted dossier projection. Role switching alone never advances the lifecycle or marks an item read.

## Persistence and reset

- The V5 product demo uses the dedicated browser schema key `vmls:phu-thuong:2026-08:v6`; the schema number was bumped because restoring Representation changes the initial state and replay semantics.
- Full V4 command logs and the previous transaction-only V5 envelope remain schema-incompatible and are never replayed. The explicit Representation seam is recorded only in the current V5 state/history.
- After V5 initializes successfully, only the explicitly named legacy demo/market/VNeID keys are removed; unrelated browser storage is untouched.
- Reload and valid direct routes restore the same projection, unread counts, reconciliation, and processing index.
- Invalid payloads, actors, action logs, schema versions, or routes fail closed to the initial fixture/landing.
- `Đặt lại dữ liệu` restores the Property with an unrequested Representation, removes the Phú Thượng PLID/matched snapshot plus V5 transaction progress and notifications, and returns to the public landing with the other four Listings.
- Fixture timestamps are deterministic; the interface labels them `Bộ dữ liệu mẫu` instead of presenting a future date as a live observation.

## Data, integration, and approval boundary

- `FACT`: The executable is client-only; identities, source organizations, Listing records, documents, events, and notifications are synthetic or masked.
- `FACT`: Bundled HouseNow/357 materials are local reference assets and make no external request.
- `SOURCE CLAIM`: The supplied process image and meeting flow state a notarization → Tax → land-registration sequence.
- `PROPOSAL`: The representation request/confirmation seam, initialized-PLID timing, local HouseNow snapshot match, post-notary Agent declaration, PTID timing, 357 reconciliation, six-event sequence, financial-obligation labels, and notification timing are deterministic V5 demo contracts.
- `OPEN QUESTION`: Official identifier owners, legal state transitions, responsibility for each tax/fee, official message schemas, source authority, integration security, retries, SLAs, retention, and completion evidence require authorized stakeholder approval.

Evidence labels remain in maintained documentation and QA artifacts. The product interface communicates the boundary with source labels, timestamps, honest local states, read-only projections, and absence of unsupported actions; it does not render evidence badges or legal disclaimers as product copy.
