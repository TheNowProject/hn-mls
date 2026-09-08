import { useLayoutEffect, useRef } from "react";
import "../styles/matrix.css";
import {
  AGENT_FIXTURE,
  COMPARABLE_FIXTURES,
  FORECLOSURE_HISTORY_FIXTURES,
  LISTING_FIXTURE,
  LISTING_HISTORY_FIXTURES,
  MORTGAGE_HISTORY_FIXTURES,
  PROPERTY_FIXTURE,
  SALE_HISTORY_FIXTURES,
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

function MatrixShell({
  children,
  activeNav = "MY MATRIX",
  compact = false,
  searchContext = null,
  scrollCanvas = false,
}) {
  return (
    <section className={cx(
      "mx-experience",
      compact && "mx-experience--compact",
      scrollCanvas && "mx-experience--scroll-canvas",
    )}>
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
          placeholder={searchContext ? undefined : "Enter Shorthand or MLS#"}
          value={searchContext?.value}
          data-tutorial-annotation={searchContext?.addressAnnotation}
        />
        <InertButton className="mx-clear" aria-label="Clear search">×</InertButton>
        {searchContext ? (
          <TargetButton
            className="mx-search-square"
            aria-label="Run quick search"
            data-step-target={searchContext.target}
            onTarget={searchContext.onTarget}
          >
            ⌕
          </TargetButton>
        ) : (
          <InertButton className="mx-search-square" aria-label="Run quick search">⌕</InertButton>
        )}
        <InertButton
          className="mx-recent"
          data-tutorial-annotation={searchContext?.savedAnnotation}
        >
          Recent Searches&nbsp; ↶
        </InertButton>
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

function MatrixBottomBar({ cmaTarget = null, onTarget = null }) {
  return (
    <div className="mx-bottom-tools">
      <div className="mx-tool-tabs">
        {['Actions', 'Refine', 'Save', 'Carts'].map((item, index) => (
          <InertButton key={item} className={index === 0 ? 'is-active' : undefined}>{item}</InertButton>
        ))}
      </div>
      <div className="mx-tool-actions">
        {['Criteria', 'Email', 'Print', 'Share Link', 'CMA', 'Directions', 'Stats', 'Export', 'Quick CMA', 'Cloud CMA'].map((item) => (
          item === 'CMA' && cmaTarget ? (
            <TargetButton
              key={item}
              className="mx-bottom-cma"
              data-step-target={cmaTarget}
              onTarget={onTarget}
            >
              {item}
            </TargetButton>
          ) : <InertButton key={item}>{item}</InertButton>
        ))}
      </div>
    </div>
  );
}

function SearchHistoryStep({ onTarget }) {
  return (
    <MatrixShell
      activeNav="SEARCH"
      searchContext={{
        value: `${PROPERTY.address}, ${PROPERTY.cityStateZip}`,
        addressAnnotation: 'history-search-address',
        savedAnnotation: 'history-search-saved',
        target: 'history-search',
        onTarget,
      }}
    >
      <div className="mx-global-search-page">
        <section
          className="mx-global-search-scope"
          data-tutorial-annotation="history-search-scope"
        >
          <span className="mx-global-search-icon" aria-hidden="true">⌕</span>
          <div>
            <p className="mx-eyebrow">MATRIX GLOBAL SEARCH</p>
            <h1>Search listings, addresses, or MLS numbers</h1>
            <p>The quick-search bar above accepts a complete address and returns every matching Listing.</p>
          </div>
        </section>

        <div
          className="mx-global-filter-strip"
          data-tutorial-annotation="history-search-filters"
        >
          <span>Search scope</span>
          <b>Residential</b>
          <span>MLS status</span>
          <b>All</b>
          <span>Match</span>
          <b>Exact address</b>
        </div>

        <div className="mx-global-search-grid">
          <section className="mx-search-category-card">
            <h2>Property search</h2>
            <p>Use the global field for a street address, MLS number, map area, or saved shorthand.</p>
            <div className="mx-search-example">
              <span>Ready to search</span>
              <strong>{PROPERTY.address}</strong>
              <small>{PROPERTY.cityStateZip} · All Listing statuses</small>
            </div>
          </section>
          <section className="mx-search-category-card mx-search-category-card--muted">
            <h2>Other search categories</h2>
            <div className="mx-search-category-list">
              <span>Residential Quick</span>
              <span>Residential Detail</span>
              <span>Open House</span>
              <span>Cross Property</span>
            </div>
          </section>
        </div>
      </div>
    </MatrixShell>
  );
}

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
              {LISTING_HISTORY_FIXTURES.map((row, index) => (
                <tr key={row.mlsId} className={index === 0 ? 'mx-result-current' : undefined}>
                  <td><span className="mx-checkbox" /></td>
                  <td>{index + 1}</td>
                  <td><img src={PHOTO_PATHS[index]} alt="Property thumbnail" /></td>
                  <td><span className="mx-link">{row.mlsId}</span></td>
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
                  <td>{row.listDate}</td>
                  <td>{PROPERTY.sqft}</td>
                  <td>{PROPERTY.beds}</td>
                  <td>{PROPERTY.baths}</td>
                  <td>{row.status === 'Closed' ? row.closePrice : row.listPrice}</td>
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
              <img
                src={src}
                alt={`${PROPERTY.address}, view ${index + 1}`}
                loading="eager"
                decoding="sync"
              />
              <figcaption>{index + 1} / {PHOTO_PATHS.length}</figcaption>
            </figure>
          ))}
        </div>
        <MatrixBottomBar />
      </div>
    </MatrixShell>
  );
}

function ListingHistoryRecord({ record, index }) {
  return (
    <article className="mx-listing-history-record">
      <header className="mx-listing-history-meta">
        <span>MLS #: <b className="mx-link">{record.mlsId}</b></span>
        <strong>{PROPERTY.address}</strong>
        <span>Prop Type: <b>RESI</b></span>
        <span className={cx('mx-history-status', record.status === 'Active' && 'is-active')}>
          {record.status}
        </span>
      </header>
      <div className="mx-listing-history-body">
        <img src={PHOTO_PATHS[index]} alt={`Historical Listing ${record.mlsId}`} />
        <table aria-label={`Listing events for MLS ${record.mlsId}`}>
          <thead>
            <tr>
              <th>Field Name</th>
              <th>Effective Dt</th>
              <th>Change Dt</th>
              <th>Chg Time</th>
              <th>Previous Value</th>
              <th>New Value</th>
              <th>DOM</th>
            </tr>
          </thead>
          <tbody>
            {record.events.map((event, eventIndex) => (
              <tr key={`${record.mlsId}-${event.date}-${event.field}-${eventIndex}`}>
                <td>{event.field}</td>
                <td>{event.date}</td>
                <td>{event.date}</td>
                <td>{eventIndex === 0 ? '10:15 AM' : '03:14 PM'}</td>
                <td>{event.previousValue}</td>
                <td>{event.newValue}</td>
                <td>{event.dom}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

function PublicHistory({ view, onTarget }) {
  const foreclosure = FORECLOSURE_HISTORY_FIXTURES[0];

  return (
    <section
      className="mx-public-history"
      data-history-section="public-records"
      aria-labelledby="mx-sale-history-title"
    >
      {view === 'listing' && (
        <div
          className="mx-public-history-preview"
          data-tutorial-annotation="history-matrix-public-preview"
        >
          <span>Public-record scope</span>
          <strong>
            {SALE_HISTORY_FIXTURES.length} sales · {MORTGAGE_HISTORY_FIXTURES.length} mortgages · {FORECLOSURE_HISTORY_FIXTURES.length} closed foreclosure record
          </strong>
          <small>Property records, separate from the MLS Listings above</small>
        </div>
      )}
      <h2
        id="mx-sale-history-title"
        className="mx-public-history-heading"
        aria-label="Sale History from Public Records"
      >
        {view === 'listing' ? (
          <TargetButton
            className="mx-public-history-jump"
            data-step-target="history-open-public-records"
            onTarget={onTarget}
          >
            <span>Sale History from Public Records</span>
            <small>Recorded Property events continue below</small>
            <b>View public records ↓</b>
          </TargetButton>
        ) : (
          <span className="mx-public-history-title-row">
            <span>Sale History from Public Records</span>
            <small>{SALE_HISTORY_FIXTURES.length} records · Most recent first</small>
          </span>
        )}
      </h2>

      <section
        className="mx-public-history-section"
        data-history-records="sale"
        data-tutorial-annotation={view === 'public-records' ? 'history-public-sale' : undefined}
        aria-label="Sale History from Public Records records"
      >
        <table className="mx-public-history-table mx-public-history-table--sale">
          <thead>
            <tr>
              <th>Rec. Date</th>
              <th>Nominal</th>
              <th>Buyer Name(s)</th>
              <th>Seller Name(s)</th>
              <th>Document #</th>
              <th>Document Type</th>
            </tr>
          </thead>
          <tbody>
            {SALE_HISTORY_FIXTURES.map((record) => (
              <tr key={record.documentNumber}>
                <td>{record.recordingDate}</td>
                <td>{record.nominal ? 'Yes' : ''}</td>
                <td>{record.buyerNames}</td>
                <td>{record.sellerNames}</td>
                <td>{record.documentNumber}</td>
                <td>{record.documentType}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section
        className="mx-public-history-section"
        data-history-records="mortgage"
        data-tutorial-annotation={view === 'public-records' ? 'history-public-mortgage' : undefined}
        aria-labelledby="mx-mortgage-history-title"
      >
        <h2 id="mx-mortgage-history-title">Mortgage History</h2>
        <table className="mx-public-history-table mx-public-history-table--mortgage">
          <thead>
            <tr><th>Date</th><th>Amount</th><th>Mortgage Lender</th><th>Mortgage Code</th></tr>
          </thead>
          <tbody>
            {MORTGAGE_HISTORY_FIXTURES.map((record) => (
              <tr key={`${record.date}-${record.code}`}>
                <td>{record.date}</td>
                <td>{record.amount}</td>
                <td>{record.lender}</td>
                <td>
                  <span className={cx('mx-mortgage-code', record.code === 'REFI' && 'is-refi')}>
                    {record.code}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section
        className="mx-public-history-section mx-foreclosure-history"
        data-history-records="foreclosure"
        data-tutorial-annotation={view === 'public-records' ? 'history-public-foreclosure' : undefined}
        aria-labelledby="mx-foreclosure-history-title"
      >
        <div className="mx-public-section-heading">
          <h2 id="mx-foreclosure-history-title">Foreclosure History</h2>
          <span>Historical record · {foreclosure.status}</span>
        </div>
        <article className="mx-foreclosure-record">
          <h3>{foreclosure.recordType}</h3>
          <dl>
            <div><dt>Foreclosure Filing Dt:</dt><dd>{foreclosure.filingDate}</dd></div>
            <div><dt>Original Doc #:</dt><dd>{foreclosure.originalDocumentNumber}</dd></div>
            <div><dt>Trustee Name:</dt><dd>{foreclosure.trusteeName}</dd></div>
            <div><dt>Recording Date:</dt><dd>{foreclosure.recordingDate}</dd></div>
            <div><dt>Buyer 1:</dt><dd>{foreclosure.borrowerNames[0]}</dd></div>
            <div><dt>Lender Name:</dt><dd>{foreclosure.lenderName}</dd></div>
            <div><dt>Document Number:</dt><dd>{foreclosure.documentNumber}</dd></div>
            <div><dt>Buyer 2:</dt><dd>{foreclosure.borrowerNames[1]}</dd></div>
            <div><dt>Mortgage Amount:</dt><dd>{foreclosure.mortgageAmount}</dd></div>
          </dl>
          <p className="mx-foreclosure-resolution">
            <b>Resolution date: {foreclosure.resolutionDate}</b>
            <span>{foreclosure.resolution}. This is not an active notice.</span>
          </p>
        </article>
      </section>

      <div
        className="mx-public-history-source"
        data-tutorial-annotation={view === 'public-records' ? 'history-public-source' : undefined}
      >
        <span>Property public-record source</span>
        <strong>Tarrant County · Data current as of August 26, 2026</strong>
        <small>Records shown here are separate from MLS Listing history.</small>
      </div>
    </section>
  );
}

function MatrixHistoryStep({ onTarget, view = 'listing' }) {
  const pageRef = useRef(null);

  useLayoutEffect(() => {
    const page = pageRef.current;
    const canvas = page?.closest('.mx-canvas');
    if (!page || !canvas) return;

    if (view === 'listing') {
      canvas.scrollTop = 0;
      return;
    }

    const publicRecords = page.querySelector('[data-history-section="public-records"]');
    if (!publicRecords) return;
    const canvasRect = canvas.getBoundingClientRect();
    const recordsRect = publicRecords.getBoundingClientRect();
    canvas.scrollTop = Math.max(0, canvas.scrollTop + recordsRect.top - canvasRect.top - 8);
  }, [view]);

  return (
    <MatrixShell activeNav="SEARCH" compact scrollCanvas>
      <div
        ref={pageRef}
        className="mx-detail-page mx-history-page"
        data-history-view={view}
      >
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

        <div
          className="mx-listing-history"
          data-history-section="listing"
          data-tutorial-annotation={view === 'listing' ? 'history-matrix-records' : undefined}
        >
          <div className="mx-listing-history-heading">
            <h2>Listing History from MLS</h2>
            <span>{LISTING_HISTORY_FIXTURES.length} distinct Listing records · Most recent first</span>
          </div>
          {LISTING_HISTORY_FIXTURES.map((record, index) => (
            <ListingHistoryRecord key={record.mlsId} record={record} index={index} />
          ))}
        </div>

        <PublicHistory view={view} onTarget={onTarget} />

        {view === 'public-records' ? (
          <MatrixBottomBar cmaTarget="history-open-cma" onTarget={onTarget} />
        ) : (
          <MatrixBottomBar />
        )}
      </div>
    </MatrixShell>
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

export function HistoryChapter({ step = 1, onTarget }) {
  const safeStep = Number.isInteger(step) && step >= 1 && step <= 5 ? step : 1;

  if (safeStep === 2) return <SearchResultsStep onTarget={onTarget} />;
  if (safeStep === 3) return <ListingDetailStep onTarget={onTarget} />;
  if (safeStep === 4) return <MatrixHistoryStep onTarget={onTarget} view="listing" />;
  if (safeStep === 5) return <MatrixHistoryStep onTarget={onTarget} view="public-records" />;
  return <SearchHistoryStep onTarget={onTarget} />;
}
