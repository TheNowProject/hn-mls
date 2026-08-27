import "../styles/matrix.css";
import {
  AGENT_FIXTURE,
  COMPARABLE_FIXTURES,
  LISTING_FIXTURE,
  PROPERTY_FIXTURE,
  SELLER_FIXTURE,
  formatPropertyLocation,
} from "../fixture.js";

const PROPERTY = {
  ...PROPERTY_FIXTURE,
  cityStateZip: formatPropertyLocation(),
  mls: LISTING_FIXTURE.mlsId,
  price: LISTING_FIXTURE.price,
  agent: AGENT_FIXTURE.name,
  brokerage: AGENT_FIXTURE.brokerage,
};

const MATRIX_NAV = [
  "MY MATRIX",
  "SEARCH",
  "STATS",
  "ROSTER",
  "TAX",
  "FINANCE",
  "LINKS",
  "MARKET REPORTS",
  "MORE",
];

const LISTING_TABS = [
  "Property Info",
  "Location/Schools",
  "Rooms",
  "Features",
  "Lot Info",
  "Utilities",
  "Environment",
  "Financial",
  "HOA",
  "Agent/Office",
  "Showing",
  "Remarks",
  "Condo Info",
  "Farm & Ranch",
  "Status",
];

const PHOTO_PATHS = Array.from(
  { length: 10 },
  (_, index) => `/assets/demos/mls-us/property-${String(index + 1).padStart(2, "0")}.webp`,
);

const DASHBOARD_LISTING = COMPARABLE_FIXTURES.find((listing) => listing.status === 'Active');

function cx(...classNames) {
  return classNames.filter(Boolean).join(" ");
}

function InertButton({ children, className, ...props }) {
  return (
    <button
      type="button"
      className={className}
      aria-disabled="true"
      tabIndex={-1}
      onClick={(event) => event.preventDefault()}
      {...props}
    >
      {children}
    </button>
  );
}

function TargetButton({ children, className, onTarget, ...props }) {
  return (
    <button
      type="button"
      className={className}
      data-tutorial-target="true"
      onClick={() => onTarget(props["data-step-target"])}
      {...props}
    >
      {children}
    </button>
  );
}

function InertInput({ className, ...props }) {
  return (
    <input
      className={className}
      readOnly
      aria-disabled="true"
      tabIndex={-1}
      {...props}
    />
  );
}

function MatrixMark() {
  return (
    <div className="mx-brand" aria-label="NTREIS Matrix">
      <span className="mx-brand-roof" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="mx-brand-copy">
        <strong>ntreis</strong>
        <small>matrix</small>
      </span>
    </div>
  );
}

function MatrixShell({ children, activeNav = "MY MATRIX", compact = false }) {
  return (
    <section className={cx("mx-experience", compact && "mx-experience--compact")}>
      <header className="mx-header">
        <MatrixMark />
        <nav className="mx-main-nav" aria-label="Matrix navigation">
          {MATRIX_NAV.map((item) => (
            <InertButton
              key={item}
              className={cx("mx-nav-item", item === activeNav && "is-active")}
              aria-current={item === activeNav ? "page" : undefined}
            >
              {item}
            </InertButton>
          ))}
        </nav>
        <div className="mx-account">
          <span className="mx-aa">Aa</span>
          <span className="mx-bell" aria-hidden="true">♧</span>
          <span>Hello, Avery⌄</span>
        </div>
      </header>

      <div className="mx-quick-search">
        <span className="mx-help" aria-hidden="true">?</span>
        <InertInput
          aria-label="Quick search"
          placeholder="Enter Shorthand or MLS#"
        />
        <InertButton className="mx-clear" aria-label="Clear search">×</InertButton>
        <InertButton className="mx-search-square" aria-label="Run quick search">⌕</InertButton>
        <InertButton className="mx-recent">Recent Searches&nbsp; ↶</InertButton>
      </div>

      <main className="mx-canvas">{children}</main>

      <footer className="mx-footer">
        <span className="mx-footer-wordmark">Matrix<sup>™</sup></span>
        <span>
          North Texas Real Estate Information Systems, Inc.<br />
          Matrix v12.7 · © 2026 Cotality · Terms of Use
        </span>
        <strong>cotality</strong>
      </footer>
    </section>
  );
}

function Panel({ title, icon, children, className }) {
  return (
    <section className={cx("mx-panel", className)}>
      <h2 className="mx-panel-title">
        {icon && <span aria-hidden="true">{icon}</span>}
        {title}
      </h2>
      <div className="mx-panel-body">{children}</div>
    </section>
  );
}

function Field({ label, value, required = false, wide = false, multiline = false }) {
  return (
    <label className={cx("mx-field", wide && "mx-field--wide")}>
      <span>
        {label}
        {required && <b aria-label="required">*</b>}
      </span>
      {multiline ? (
        <textarea readOnly aria-disabled="true" tabIndex={-1} value={value} />
      ) : (
        <InertInput value={value} className={required ? "is-required" : undefined} />
      )}
    </label>
  );
}

function InertSelect({ label, value, required = false }) {
  return (
    <label className="mx-field">
      <span>
        {label}
        {required && <b aria-label="required">*</b>}
      </span>
      <span className={cx("mx-select-value", required && "is-required")} aria-disabled="true">
        {value}<i aria-hidden="true">⌄</i>
      </span>
    </label>
  );
}

function ActionBar({ children, wide = false }) {
  return <div className={cx("mx-action-bar", wide && "mx-action-bar--wide")}>{children}</div>;
}

function DashboardStep({ onTarget }) {
  return (
    <MatrixShell activeNav="MY MATRIX">
      <div className="mx-page-heading">
        <div data-tutorial-annotation="listing-dashboard-scope">
          <p className="mx-eyebrow">MY MATRIX</p>
          <h1>My Listings</h1>
        </div>
        <TargetButton
          className="mx-primary mx-add-listing"
          data-step-target="listing-add"
          onTarget={onTarget}
        >
          <span aria-hidden="true">＋</span> Add Listing
        </TargetButton>
      </div>

      <div className="mx-dashboard-grid">
        <div className="mx-dashboard-main">
          <div className="mx-listing-tools">
            <label>
              Show
              <span className="mx-fake-select" aria-disabled="true">My Active Listings⌄</span>
            </label>
            <label>
              Search
              <InertInput value="" placeholder="-- MLS # --" />
            </label>
            <span className="mx-run-full">⌕ Click here to run this as a Full Search</span>
          </div>

          <div className="mx-table-scroll">
            <table
              className="mx-data-table mx-my-listings"
              data-tutorial-annotation="listing-dashboard-inventory"
            >
              <thead>
                <tr>
                  <th aria-label="Select" />
                  <th>#</th>
                  <th>PH</th>
                  <th>MLS #</th>
                  <th>PType</th>
                  <th>Prop Sub Type</th>
                  <th>Status</th>
                  <th>Address</th>
                  <th>Subdivision</th>
                  <th>SqFt</th>
                  <th>Beds</th>
                  <th>Baths</th>
                  <th>Current Price</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><span className="mx-checkbox" /></td>
                  <td>1</td>
                  <td><img src={DASHBOARD_LISTING.imagePath} alt="Existing listing thumbnail" /></td>
                  <td><span className="mx-link">{DASHBOARD_LISTING.mlsId}</span></td>
                  <td>RESI</td>
                  <td>Single Family</td>
                  <td><span className="mx-status mx-status--active">{DASHBOARD_LISTING.status}</span></td>
                  <td><span className="mx-link">{DASHBOARD_LISTING.address}</span></td>
                  <td>{DASHBOARD_LISTING.subdivision}</td>
                  <td>{DASHBOARD_LISTING.sqft}</td>
                  <td>{DASHBOARD_LISTING.beds}</td>
                  <td>{DASHBOARD_LISTING.baths}</td>
                  <td>{DASHBOARD_LISTING.price}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <ActionBar>
            {['Edit', 'Manage Photos', 'Share', 'Reverse Prospect', 'Email', 'Print', 'Directions'].map((item) => (
              <InertButton key={item} className="mx-action">{item}</InertButton>
            ))}
          </ActionBar>
        </div>

        <aside
          className="mx-dashboard-side"
          data-tutorial-annotation="listing-dashboard-watch"
        >
          <Panel title="News & Alerts" icon="◉">
            <p>There are no active news postings.</p>
          </Panel>
          <Panel title="Market Watch" icon="▥">
            <div className="mx-market-row"><span>New Listing</span><b>37</b><i style={{ width: '74%' }} /></div>
            <div className="mx-market-row"><span>Back On Market</span><b>11</b><i style={{ width: '38%' }} /></div>
            <div className="mx-market-row"><span>Price Decrease</span><b>29</b><i style={{ width: '61%' }} /></div>
          </Panel>
        </aside>
      </div>
    </MatrixShell>
  );
}

function TaxResolveStep({ onTarget }) {
  return (
    <MatrixShell activeNav="MY MATRIX">
      <div className="mx-content-narrow">
        <Panel title="Add a New Property" icon="✚" className="mx-add-property-panel">
          <div
            className="mx-source-tabs"
            role="tablist"
            aria-label="Property source"
            data-tutorial-annotation="listing-tax-source"
          >
            <InertButton role="tab" className="mx-source-tab">Fill from Existing Listing</InertButton>
            <InertButton role="tab" aria-selected="true" className="mx-source-tab is-active">Fill From Realist Tax</InertButton>
            <InertButton role="tab" className="mx-source-tab">Start with a blank Property</InertButton>
          </div>

          <div
            className="mx-property-type-strip"
            aria-label="Selected Property type"
            data-tutorial-annotation="listing-property-type"
          >
            <span>Property Type</span>
            <strong>Residential</strong>
            <i aria-hidden="true">✓ selected</i>
            <span aria-disabled="true">Land</span>
            <span aria-disabled="true">Commercial</span>
            <span aria-disabled="true">Lease</span>
          </div>

          <div className="mx-subheader">Search for pre-existing Tax Record from which to Fill</div>
          <div className="mx-tax-copy">
            <h3>Tax Search</h3>
            <strong>Tax Search requires selecting a County AND one or more of the following:</strong>
            <p>Tax ID OR (Street Number &amp; Street Name) OR Owner Last Name</p>
            <small>Enter exact values only</small>
          </div>

          <div className="mx-tax-grid" data-tutorial-annotation="listing-tax-criteria">
            <InertSelect label="County" value="Tarrant" required />
            <Field label="Tax ID" value="" />
            <Field label="Street Number" value="1842" required />
            <Field label="Street Name" value="Copper Finch" required />
            <InertSelect label="Street Type" value="Court" />
            <Field label="Unit Number" value="" />
            <Field label="Owner Last Name" value="" />
            <Field label="Owner First Name" value="" />
          </div>

          <div className="mx-tax-match" data-tutorial-annotation="listing-tax-candidate">
            <span className="mx-tax-house" aria-hidden="true">⌂</span>
            <div>
              <strong>Ready to resolve from Tarrant County records</strong>
              <span>{PROPERTY.address}, {PROPERTY.cityStateZip}</span>
            </div>
            <span className="mx-tax-confidence">Exact address</span>
          </div>

          <ActionBar>
            <InertButton className="mx-action mx-action--neutral">✖ Cancel</InertButton>
            <TargetButton
              className="mx-primary"
              data-step-target="listing-resolve-tax"
              onTarget={onTarget}
            >
              ⌕ Resolve Tax Record
            </TargetButton>
          </ActionBar>
        </Panel>
      </div>
    </MatrixShell>
  );
}

function ListingFormStep({ onTarget }) {
  return (
    <MatrixShell activeNav="MY MATRIX" compact>
      <Panel title="Residential" icon="✚" className="mx-listing-form-panel">
        <div
          className="mx-step-tabs"
          role="tablist"
          aria-label="Residential listing sections"
          data-tutorial-annotation="listing-form-sections"
        >
          {LISTING_TABS.map((tab, index) => (
            <InertButton
              key={tab}
              role="tab"
              aria-selected={index === 0 ? "true" : undefined}
              className={cx("mx-step-tab", index === 0 && "is-active")}
            >
              {tab}
            </InertButton>
          ))}
        </div>

        <div className="mx-form-section-title">
          <strong>Property &amp; Listing Information</strong>
          <span>MLS Number: {PROPERTY.mls}</span>
        </div>

        <div className="mx-form-columns">
          <section data-tutorial-annotation="listing-form-property">
            <h3>Property</h3>
            <InertSelect label="Property Sub Type" value="Single Family Residence" required />
            <InertSelect label="Property Attached YN" value="No" required />
            <Field label="Street Number" value="1842" required />
            <Field label="Street Name" value="Copper Finch" required />
            <InertSelect label="Street Suffix" value="Court" required />
            <Field label="City" value="Arlington" required />
          </section>

          <section data-tutorial-annotation="listing-form-agreement">
            <h3>Listing Agreement</h3>
            <InertSelect label="Listing Agreement Type" value="Exclusive Right To Sell" required />
            <InertSelect label="Transaction Type" value="For Sale" required />
            <Field label="Seller" value={SELLER_FIXTURE.name} required />
            <Field label="Agreement Date" value={LISTING_FIXTURE.agreementDate} required />
            <Field label="List Date" value={LISTING_FIXTURE.listDate} required />
            <Field label="Expiration Date" value={LISTING_FIXTURE.expirationDate} required />
          </section>

          <section>
            <h3>Characteristics</h3>
            <Field label="List Price" value="485000" required />
            <Field label="Bedrooms Total" value="4" required />
            <Field label="Bathrooms Total" value="3" required />
            <Field label="Living Area" value="2486" required />
            <Field label="Year Built" value="2021" required />
            <InertSelect label="Living Area Source" value="Appraiser" required />
          </section>

          <section>
            <h3>Agent / Office</h3>
            <Field label="List Agent" value={PROPERTY.agent} required />
            <Field label="List Office" value={PROPERTY.brokerage} required />
            <Field label="Parcel ID" value={PROPERTY.parcelId} />
            <Field label="Subdivision" value={PROPERTY.subdivision} />
            <InertSelect label="Occupancy" value="Owner" />
            <InertSelect label="Internet Entire Listing" value="Yes" required />
          </section>
        </div>

        <div className="mx-completion-strip" data-tutorial-annotation="listing-form-readiness">
          <span><b>Property source:</b> Realist Tax · Tarrant County</span>
          <span><b>Required fields:</b> 24 of 24 complete</span>
          <span><b>Next:</b> Capture seller signature</span>
        </div>

        <ActionBar wide>
          <InertButton className="mx-action mx-action--neutral">▣ Save as Incomplete</InertButton>
          <InertButton className="mx-action mx-action--neutral">✓ Validate</InertButton>
          <InertButton className="mx-action mx-action--neutral">✖ Cancel Input</InertButton>
          <TargetButton
            className="mx-primary"
            data-step-target="listing-complete-form"
            onTarget={onTarget}
          >
            Continue to e-sign →
          </TargetButton>
        </ActionBar>
      </Panel>
    </MatrixShell>
  );
}

function RemineStep({ onTarget }) {
  return (
    <section className="rm-experience">
      <header className="rm-header">
        <div className="rm-logo"><span>R</span><strong>remine</strong></div>
        <div className="rm-header-center">Documents</div>
        <div className="rm-account"><span>{AGENT_FIXTURE.initials}</span> {AGENT_FIXTURE.name}⌄</div>
      </header>

      <div className="rm-layout">
        <aside className="rm-sidebar">
          <InertButton className="rm-create">＋ New document</InertButton>
          {['Dashboard', 'Documents', 'Packages', 'Templates', 'Contacts'].map((item) => (
            <InertButton key={item} className={cx("rm-nav", item === 'Documents' && 'is-active')}>
              <span aria-hidden="true">{item === 'Documents' ? '▤' : '◇'}</span>{item}
            </InertButton>
          ))}
          <div className="rm-side-footer">
            <strong>{PROPERTY.brokerage}</strong>
            <span>Transaction workspace</span>
          </div>
        </aside>

        <main className="rm-main">
          <div className="rm-crumbs">Documents / Listing agreements / <b>{PROPERTY.address}</b></div>
          <div className="rm-page-head" data-tutorial-annotation="listing-sign-status">
            <div>
              <span className="rm-kicker">EXCLUSIVE RIGHT TO SELL</span>
              <h1>{PROPERTY.address}</h1>
              <p>{PROPERTY.cityStateZip}</p>
            </div>
            <span className="rm-draft-pill">Ready to send</span>
          </div>

          <div className="rm-workspace-grid">
            <section
              className="rm-document-card"
              data-tutorial-annotation="listing-sign-document"
            >
              <div className="rm-document-toolbar">
                <span>1 / 4</span>
                <div>
                  <InertButton>−</InertButton>
                  <span>84%</span>
                  <InertButton>＋</InertButton>
                </div>
              </div>
              <div className="rm-paper">
                <div className="rm-paper-heading">RESIDENTIAL REAL ESTATE LISTING AGREEMENT</div>
                <p>This agreement is entered between the Seller and Broker identified below.</p>
                <div className="rm-paper-row"><b>Seller</b><span>{SELLER_FIXTURE.name}</span></div>
                <div className="rm-paper-row"><b>Broker</b><span>{PROPERTY.brokerage}</span></div>
                <div className="rm-paper-row"><b>Property</b><span>{PROPERTY.address}, {PROPERTY.cityStateZip}</span></div>
                <div className="rm-paper-row"><b>List price</b><span>{PROPERTY.price}</span></div>
                <div className="rm-paper-paragraphs">
                  <i /><i /><i /><i /><i /><i />
                </div>
                <div className="rm-signature-box">Seller signature</div>
              </div>
            </section>

            <aside className="rm-send-card">
              <h2>Send for signatures</h2>
              <p>Review recipients and delivery before sending.</p>
              <label>
                <span>Document name</span>
                <InertInput value="Copper Finch — Listing Agreement" />
              </label>
              <div className="rm-recipient" data-tutorial-annotation="listing-sign-seller">
                <span className="rm-recipient-number">1</span>
                <div><strong>{SELLER_FIXTURE.name}</strong><span>Seller · {SELLER_FIXTURE.email}</span></div>
                <span className="rm-role-pill">Needs to sign</span>
              </div>
              <div className="rm-recipient" data-tutorial-annotation="listing-sign-agent">
                <span className="rm-recipient-number">2</span>
                <div><strong>{PROPERTY.agent}</strong><span>Listing agent · {AGENT_FIXTURE.email}</span></div>
                <span className="rm-role-pill rm-role-pill--copy">Receives a copy</span>
              </div>
              <label>
                <span>Message</span>
                <textarea readOnly aria-disabled="true" tabIndex={-1} value={`Please review and sign the listing agreement for ${PROPERTY.address}.`} />
              </label>
              <div className="rm-secure-note">▣ Recipients receive a secure, time-limited signing link.</div>
              <div className="rm-send-actions">
                <InertButton className="rm-secondary">Save draft</InertButton>
                <TargetButton
                  className="rm-primary"
                  data-step-target="listing-send-sign"
                  onTarget={onTarget}
                >
                  Send for signature
                </TargetButton>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </section>
  );
}

function ValidationStep({ onTarget }) {
  return (
    <MatrixShell activeNav="MY MATRIX">
      <Panel title="Residential" icon="✚" className="mx-validation-panel">
        <div className="mx-step-tabs mx-step-tabs--status" role="tablist" aria-label="Residential listing sections">
          {LISTING_TABS.map((tab, index) => (
            <InertButton
              key={tab}
              role="tab"
              aria-selected={index === LISTING_TABS.length - 1 ? "true" : undefined}
              className={cx("mx-step-tab", index === LISTING_TABS.length - 1 && "is-active")}
            >
              {tab}
            </InertButton>
          ))}
        </div>

        <div className="mx-validation-grid">
          <section className="mx-status-information">
            <div
              className="mx-form-section-title"
              data-tutorial-annotation="listing-active-status"
            >
              <strong>Status Information</strong>
              <span>MLS Number: {PROPERTY.mls}</span>
            </div>
            <div className="mx-status-copy">
              <h3>Publish this listing as Active</h3>
              <p>
                An Active listing must comply with all input rules before it becomes available to
                authorized Matrix users. Property data, listing terms, photos and representation
                documents have been reviewed.
              </p>
              <div
                className="mx-final-property"
                data-tutorial-annotation="listing-active-summary"
              >
                <img src={PHOTO_PATHS[0]} alt={`Front exterior of ${PROPERTY.address}`} />
                <div>
                  <strong>{PROPERTY.address}</strong>
                  <span>{PROPERTY.cityStateZip}</span>
                  <span>{PROPERTY.beds} beds · {PROPERTY.baths} baths · {PROPERTY.sqft} sq ft</span>
                  <b>{PROPERTY.price}</b>
                </div>
              </div>
              <InertSelect label="Status" value="Active" required />
            </div>
          </section>

          <aside className="mx-validation-success" aria-label="Validation successful">
            <div className="mx-success-icon" aria-hidden="true">✓</div>
            <span className="mx-success-kicker">VALIDATION SUCCESSFUL</span>
            <h2>Ready to publish</h2>
            <p>All 42 Matrix input rules have passed.</p>
            <ul data-tutorial-annotation="listing-active-validation">
              <li><span>✓</span> Property identity resolved</li>
              <li><span>✓</span> Required listing fields complete</li>
              <li><span>✓</span> Listing agreement signed</li>
              <li><span>✓</span> Photos and public remarks added</li>
            </ul>
            <div
              className="mx-validation-agent"
              data-tutorial-annotation="listing-active-agent"
            >
              <span>Listing agent</span>
              <strong>{PROPERTY.agent}</strong>
              <small>{PROPERTY.brokerage}</small>
            </div>
          </aside>
        </div>

        <ActionBar wide>
          <InertButton className="mx-action mx-action--neutral">▣ Save as Incomplete</InertButton>
          <InertButton className="mx-action mx-action--valid">✓ Validated</InertButton>
          <InertButton className="mx-action mx-action--neutral">✖ Cancel Input</InertButton>
          <TargetButton
            className="mx-primary mx-submit-active"
            data-step-target="listing-submit-active"
            onTarget={onTarget}
          >
            ✓ Submit Active
          </TargetButton>
        </ActionBar>
      </Panel>
    </MatrixShell>
  );
}

function MatrixBottomBar() {
  return (
    <div className="mx-bottom-tools">
      <div className="mx-tool-tabs">
        {['Actions', 'Refine', 'Save', 'Carts'].map((item, index) => (
          <InertButton key={item} className={index === 0 ? 'is-active' : undefined}>{item}</InertButton>
        ))}
      </div>
      <div className="mx-tool-actions">
        {['Criteria', 'Email', 'Print', 'Share Link', 'CMA', 'Directions', 'Stats', 'Export', 'Quick CMA', 'Cloud CMA'].map((item) => (
          <InertButton key={item}>{item}</InertButton>
        ))}
      </div>
    </div>
  );
}

function SearchHistoryStep({ onTarget }) {
  return (
    <MatrixShell activeNav="SEARCH">
      <div className="mx-search-page">
        <div className="mx-search-title-row" data-tutorial-annotation="history-search-scope">
          <div>
            <p className="mx-eyebrow">RESIDENTIAL QUICK SEARCH</p>
            <h1>Find a property</h1>
          </div>
          <span className="mx-results-count">0 matches before search</span>
        </div>

        <div className="mx-search-workspace">
          <section className="mx-search-card">
            <h2>Location</h2>
            <p>Search by an exact address or MLS number.</p>
            <div className="mx-search-fields" data-tutorial-annotation="history-search-address">
              <Field label="Street Number" value="1842" required />
              <Field label="Street Name" value="Copper Finch" required />
              <InertSelect label="Street Type" value="Court" />
              <Field label="City" value="Arlington" />
              <Field label="Zip Code" value="76005" />
              <Field label="MLS Number" value="" />
            </div>
            <div className="mx-criteria-line" data-tutorial-annotation="history-search-filters">
              <span>Property Type</span>
              <b>Residential</b>
              <span>Status</span>
              <b>All</b>
            </div>
            <ActionBar>
              <InertButton className="mx-action mx-action--neutral">Clear</InertButton>
              <TargetButton
                className="mx-primary mx-run-search"
                data-step-target="history-search"
                onTarget={onTarget}
              >
                ⌕ Search address
              </TargetButton>
            </ActionBar>
          </section>

          <aside className="mx-search-guide" data-tutorial-annotation="history-search-saved">
            <span className="mx-guide-icon" aria-hidden="true">⌖</span>
            <h2>Search residential listings</h2>
            <p>Use the exact street number and street name to see every Listing associated with the Property.</p>
            <div><span>Recent search</span><strong>912 Willow Ridge Lane</strong></div>
            <div><span>Saved search</span><strong>Arlington · Active · $400k–$550k</strong></div>
          </aside>
        </div>
      </div>
    </MatrixShell>
  );
}

const HISTORY_ROWS = [
  { mls: PROPERTY.mls, status: 'Active', date: LISTING_FIXTURE.listDate, price: PROPERTY.price, sqft: PROPERTY.sqft },
  { mls: '20511842', status: 'Closed', date: '04/18/2023', price: '$452,000', sqft: PROPERTY.sqft },
  { mls: '20177605', status: 'Expired', date: '09/12/2022', price: '$465,000', sqft: PROPERTY.sqft },
  { mls: '19603441', status: 'Closed', date: '06/21/2021', price: '$398,500', sqft: PROPERTY.sqft },
];

function SearchResultsStep({ onTarget }) {
  return (
    <MatrixShell activeNav="SEARCH">
      <div className="mx-results-page">
        <InertButton className="mx-try-search">★ Try Our New Search</InertButton>
        <div className="mx-view-tabs" data-tutorial-annotation="history-results-view">
          <InertButton>☷ Criteria</InertButton>
          <InertButton>▧ Map</InertButton>
          <InertButton className="is-active">▦ Results</InertButton>
        </div>
        <div className="mx-results-toolbar" data-tutorial-annotation="history-results-count">
          <span>Previous</span><span>Next</span><b>1–4 of 4</b><span>Checked 0</span><span className="mx-link">All</span><span>· None · Page</span>
          <span className="mx-toolbar-spacer" />
          <span>Display</span><b className="mx-fake-select">Agent Single Line⌄</b><span>at</span><b className="mx-small-select">25⌄</b><span>per page</span>
        </div>

        <div className="mx-table-scroll">
          <table className="mx-data-table mx-results-table">
            <thead data-tutorial-annotation="history-results-columns">
              <tr>
                <th aria-label="Select" />
                <th>#</th>
                <th>PH</th>
                <th>MLS #</th>
                <th>PType</th>
                <th>Prop Sub Type</th>
                <th>Status</th>
                <th>Address</th>
                <th>Subdivision</th>
                <th>List Date</th>
                <th>SqFt</th>
                <th>Beds</th>
                <th>Baths</th>
                <th>Current Price</th>
              </tr>
            </thead>
            <tbody>
              {HISTORY_ROWS.map((row, index) => (
                <tr key={row.mls} className={index === 0 ? 'mx-result-current' : undefined}>
                  <td><span className="mx-checkbox" /></td>
                  <td>{index + 1}</td>
                  <td><img src={PHOTO_PATHS[index]} alt="Property thumbnail" /></td>
                  <td><span className="mx-link">{row.mls}</span></td>
                  <td>RESI</td>
                  <td>Single Family</td>
                  <td>
                    <span
                      className={cx('mx-status', row.status === 'Active' ? 'mx-status--active' : '')}
                      data-tutorial-annotation={index === 0 ? "history-results-active" : undefined}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td>
                    {index === 0 ? (
                      <TargetButton
                        className="mx-address-target"
                        data-step-target="history-open-result"
                        onTarget={onTarget}
                      >
                        {PROPERTY.address}
                      </TargetButton>
                    ) : (
                      <span className="mx-link">{PROPERTY.address}</span>
                    )}
                  </td>
                  <td>{PROPERTY.subdivision}</td>
                  <td>{row.date}</td>
                  <td>{row.sqft}</td>
                  <td>{PROPERTY.beds}</td>
                  <td>{PROPERTY.baths}</td>
                  <td>{row.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <MatrixBottomBar />
        <p className="mx-result-notes">
          Street Number Numeric is 1842<br />Street Name is “Copper Finch”<br />Found 4 results in 0.12 seconds.
        </p>
      </div>
    </MatrixShell>
  );
}

function ListingDetailStep({ onTarget }) {
  return (
    <MatrixShell activeNav="SEARCH" compact>
      <div className="mx-detail-page">
        <div className="mx-detail-toolbar">
          <span>Previous</span><span>Next</span><b>1 of 4</b><span>Checked 0</span><span className="mx-link">All</span><span>· None · Page</span>
          <span className="mx-toolbar-spacer" />
          <span>Display</span><b className="mx-fake-select">Agent Full⌄</b><span>at</span><b className="mx-small-select">1⌄</b><span>per page</span>
        </div>
        <h1 data-tutorial-annotation="history-detail-property">
          <span className="mx-checkbox" /> {PROPERTY.address}, Arlington, Texas 76005
        </h1>
        <div className="mx-detail-tabs" role="tablist" aria-label="Listing detail sections">
          {['Listing', 'Tax', 'Photos', 'History', 'Parcel Map', 'Flood Map', 'Foreclosure', 'Supplements'].map((item) => (
            item === 'History' ? (
              <TargetButton
                key={item}
                role="tab"
                className="mx-detail-tab mx-detail-tab--history"
                data-step-target="history-open-history"
                onTarget={onTarget}
              >
                {item}
              </TargetButton>
            ) : (
              <InertButton
                key={item}
                role="tab"
                className={cx('mx-detail-tab', item === 'Photos' && 'is-active')}
                data-tutorial-annotation={item === 'Photos' ? "history-detail-photos-tab" : undefined}
              >
                {item}
              </InertButton>
            )
          ))}
        </div>

        <div
          className="mx-listing-summary-strip"
          data-tutorial-annotation="history-detail-listing"
        >
          <span><b>MLS#:</b> {PROPERTY.mls}</span>
          <span className="mx-status mx-status--active">Active</span>
          <span><b>Property Type:</b> Residential</span>
          <strong>{PROPERTY.address}, {PROPERTY.cityStateZip}</strong>
          <span><b>LP:</b> {PROPERTY.price}</span>
        </div>

        <div
          className="mx-photo-gallery"
          aria-label="Property photos"
          data-tutorial-annotation="history-detail-gallery"
        >
          {PHOTO_PATHS.map((src, index) => (
            <figure key={src}>
              <img src={src} alt={`${PROPERTY.address}, view ${index + 1}`} />
              <figcaption>{index + 1} / {PHOTO_PATHS.length}</figcaption>
            </figure>
          ))}
        </div>
        <MatrixBottomBar />
      </div>
    </MatrixShell>
  );
}

function MatrixHistoryStep({ onTarget }) {
  return (
    <MatrixShell activeNav="SEARCH" compact>
      <div className="mx-detail-page mx-history-page">
        <div className="mx-detail-toolbar">
          <span>Previous</span><span>Next</span><b>1 of 4</b><span>Checked 0</span><span className="mx-link">All</span><span>· None · Page</span>
          <span className="mx-toolbar-spacer" />
          <span>Display</span><b className="mx-fake-select">Agent Full⌄</b><span>at</span><b className="mx-small-select">1⌄</b><span>per page</span>
        </div>
        <h1><span className="mx-checkbox" /> {PROPERTY.address}, Arlington, Texas 76005</h1>
        <div className="mx-detail-tabs" role="tablist" aria-label="Listing detail sections">
          {['Listing', 'Tax', 'Photos', 'History', 'Parcel Map', 'Flood Map', 'Foreclosure', 'Supplements'].map((item) => (
            <InertButton
              key={item}
              role="tab"
              aria-selected={item === 'History' ? 'true' : undefined}
              className={cx('mx-detail-tab', item === 'History' && 'is-active')}
              data-tutorial-annotation={item === 'History' ? "history-matrix-tab" : undefined}
            >
              {item}
            </InertButton>
          ))}
        </div>

        <div
          className="mx-listing-summary-strip"
          data-tutorial-annotation="history-matrix-current"
        >
          <span><b>MLS#:</b> {PROPERTY.mls}</span>
          <span className="mx-status mx-status--active">Active</span>
          <span><b>Property Type:</b> Residential</span>
          <strong>{PROPERTY.address}, {PROPERTY.cityStateZip}</strong>
          <span><b>LP:</b> {PROPERTY.price}</span>
        </div>

        <div className="mx-history-layout">
          <section
            className="mx-history-card"
            data-tutorial-annotation="history-matrix-records"
          >
            <div className="mx-history-heading">
              <div><span>Listing history</span><strong>Four MLS records for this Property</strong></div>
              <small>Most recent first</small>
            </div>
            <table>
              <thead>
                <tr><th>MLS #</th><th>Status</th><th>List date</th><th>List price</th><th>Close price</th><th>DOM</th><th>List agent</th></tr>
              </thead>
              <tbody>
                <tr><td>{PROPERTY.mls}</td><td><span className="mx-status mx-status--active">Active</span></td><td>{LISTING_FIXTURE.listDate}</td><td>{PROPERTY.price}</td><td>—</td><td>0</td><td>{PROPERTY.agent}</td></tr>
                <tr><td>20511842</td><td>Closed</td><td>02/16/2023</td><td>$459,000</td><td>$452,000</td><td>31</td><td>Morgan Patel</td></tr>
                <tr><td>20177605</td><td>Expired</td><td>05/09/2022</td><td>$465,000</td><td>—</td><td>126</td><td>Taylor Brooks</td></tr>
                <tr><td>19603441</td><td>Closed</td><td>03/04/2021</td><td>$405,000</td><td>$398,500</td><td>22</td><td>Riley Chen</td></tr>
              </tbody>
            </table>
          </section>

          <aside className="mx-public-record-card">
            <div className="mx-public-record-brand"><span>R</span><div><strong>Realist</strong><small>Tax &amp; Public Records</small></div></div>
            <h2>Continue with public records</h2>
            <p>Open the linked Property record to review recorded transfers, mortgages, and foreclosure notices.</p>
            <dl data-tutorial-annotation="history-public-preview">
              <div><dt>Parcel ID</dt><dd>{PROPERTY.parcelId}</dd></div>
              <div><dt>Last market sale</dt><dd>$452,000 · Apr 18, 2023</dd></div>
              <div><dt>Mortgage records</dt><dd>2</dd></div>
              <div><dt>Foreclosure notices</dt><dd>0 active</dd></div>
            </dl>
            <TargetButton
              className="mx-open-realist"
              data-step-target="history-open-realist"
              onTarget={onTarget}
            >
              Open in Realist ↗
            </TargetButton>
          </aside>
        </div>
        <MatrixBottomBar />
      </div>
    </MatrixShell>
  );
}

function RealistStep() {
  return (
    <section className="rl-experience">
      <header className="rl-header">
        <div className="rl-brand"><span>R</span><strong>Realist</strong><small>Tax &amp; Public Records</small></div>
        <nav aria-label="Realist navigation">
          {['Search', 'My Searches', 'Reports', 'Market Trends'].map((item, index) => (
            <InertButton key={item} className={index === 0 ? 'is-active' : undefined}>{item}</InertButton>
          ))}
        </nav>
        <div className="rl-account">{PROPERTY.agent}⌄</div>
      </header>
      <div className="rl-search-strip">
        <InertInput value={`${PROPERTY.address}, ${PROPERTY.cityStateZip}`} aria-label="Realist address search" />
        <InertButton>Search</InertButton>
      </div>

      <main className="rl-main">
        <div className="rl-page-head">
          <div>
            <p className="rl-breadcrumb">Search Results / Property Detail</p>
            <h1>{PROPERTY.address}</h1>
            <span>{PROPERTY.cityStateZip} · Tarrant County</span>
          </div>
          <div className="rl-head-actions">
            <InertButton>☆ Save</InertButton>
            <InertButton>▣ Print report</InertButton>
          </div>
        </div>

        <div className="rl-property-summary">
          <img src={PHOTO_PATHS[0]} alt={`Front exterior of ${PROPERTY.address}`} />
          <dl>
            <div><dt>Parcel ID</dt><dd>{PROPERTY.parcelId}</dd></div>
            <div><dt>Property type</dt><dd>Single Family Residence</dd></div>
            <div><dt>Year built</dt><dd>{PROPERTY.yearBuilt}</dd></div>
            <div><dt>Living area</dt><dd>{PROPERTY.sqft} sq ft</dd></div>
            <div><dt>Lot size</dt><dd>7,492 sq ft</dd></div>
            <div><dt>Last market sale</dt><dd>$452,000 · Apr 18, 2023</dd></div>
          </dl>
          <div className="rl-map-mini" aria-label="Map preview">
            <span className="rl-road rl-road--one" />
            <span className="rl-road rl-road--two" />
            <span className="rl-road rl-road--three" />
            <b aria-hidden="true">⌖</b>
            <small>© OpenStreetMap contributors</small>
          </div>
        </div>

        <div className="rl-record-layout">
          <section className="rl-record-card rl-record-card--sale">
            <div className="rl-record-title"><span>SALE HISTORY FROM PUBLIC RECORDS</span><small>3 records</small></div>
            <table>
              <thead><tr><th>Recording date</th><th>Sale price</th><th>Buyer</th><th>Seller</th><th>Document type</th></tr></thead>
              <tbody>
                <tr><td>04/18/2023</td><td>$452,000</td><td>{SELLER_FIXTURE.name}</td><td>Blue Haven Homes LLC</td><td>Special Warranty Deed</td></tr>
                <tr><td>06/21/2021</td><td>$398,500</td><td>Blue Haven Homes LLC</td><td>Heritage Residential</td><td>Warranty Deed</td></tr>
                <tr><td>11/02/2018</td><td>$112,000</td><td>Heritage Residential</td><td>Cedar Mesa Holdings</td><td>Contract of Sale</td></tr>
              </tbody>
            </table>
          </section>

          <section className="rl-record-card">
            <div className="rl-record-title"><span>MORTGAGE HISTORY</span><small>2 records</small></div>
            <table>
              <thead><tr><th>Date</th><th>Amount</th><th>Mortgage lender</th><th>Code</th></tr></thead>
              <tbody>
                <tr><td>04/18/2023</td><td>$361,600</td><td>Lone Star Community Bank</td><td>RESALE</td></tr>
                <tr><td>06/21/2021</td><td>$318,800</td><td>Trinity Home Lending</td><td>RESALE</td></tr>
              </tbody>
            </table>
          </section>

          <section className="rl-record-card rl-record-card--clear">
            <div className="rl-record-title"><span>FORECLOSURE HISTORY</span><small>No active notices</small></div>
            <div className="rl-clear-state"><span aria-hidden="true">✓</span><div><strong>No foreclosure records found</strong><p>Current county public-record search returned no notices of sale or trustee filings.</p></div></div>
          </section>
        </div>

        <div className="rl-footer-actions">
          <span>Data current as of August 26, 2026 · Source: Tarrant County public records</span>
          <span className="rl-finish rl-finish--open">Realist record open ✓</span>
        </div>
      </main>
    </section>
  );
}

export function ListingChapter({ step = 1, onTarget }) {
  const safeStep = Number.isInteger(step) && step >= 1 && step <= 5 ? step : 1;

  if (safeStep === 2) return <TaxResolveStep onTarget={onTarget} />;
  if (safeStep === 3) return <ListingFormStep onTarget={onTarget} />;
  if (safeStep === 4) return <RemineStep onTarget={onTarget} />;
  if (safeStep === 5) return <ValidationStep onTarget={onTarget} />;
  return <DashboardStep onTarget={onTarget} />;
}

export function HistoryChapter({ step = 1, onTarget, completed = false }) {
  const safeStep = Number.isInteger(step) && step >= 1 && step <= 4 ? step : 1;

  if (safeStep === 2) return <SearchResultsStep onTarget={onTarget} />;
  if (safeStep === 3) return <ListingDetailStep onTarget={onTarget} />;
  if (safeStep === 4 && completed) return <RealistStep />;
  if (safeStep === 4) return <MatrixHistoryStep onTarget={onTarget} />;
  return <SearchHistoryStep onTarget={onTarget} />;
}
