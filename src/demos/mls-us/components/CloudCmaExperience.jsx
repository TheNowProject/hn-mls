import "../styles/cma.css";
import {
  AGENT_FIXTURE,
  CMA_FIXTURE,
  COMPARABLE_FIXTURES,
  LISTING_FIXTURE,
  PROPERTY_FIXTURE,
  SELLER_FIXTURE,
} from "../fixture.js";

const ASSET_ROOT = "/assets/demos/mls-us";

const subject = {
  ...PROPERTY_FIXTURE,
  price: LISTING_FIXTURE.price,
  reportFor: SELLER_FIXTURE.name,
};

const comparables = COMPARABLE_FIXTURES.map((comparable) => ({
  ...comparable,
  image: comparable.imagePath,
  details: `${comparable.beds} Beds · ${comparable.baths} Baths · ${comparable.sqft} sqft · ${comparable.yearBuilt}`,
}));

const selectedPages = [
  "Title page",
  "Map of all listings",
  "Summary of comparable properties",
  "Listings chapter",
  "Property details",
  "Adjustments",
  "Comparable property statistics",
  "Suggested list price",
];

function InertButton({ children, className = "", ...props }) {
  return (
    <button
      type="button"
      className={className}
      aria-disabled="true"
      disabled
      {...props}
    >
      {children}
    </button>
  );
}

function TargetButton({ children, className = "", onTarget, label, targetKey }) {
  return (
    <button
      type="button"
      className={`cma-target ${className}`}
      data-tutorial-target="true"
      data-step-target={targetKey}
      aria-label={label}
      onClick={() => onTarget(targetKey)}
    >
      {children}
    </button>
  );
}

function CloudCmaLogo() {
  return (
    <div className="cma-brand" aria-label="Cloud CMA">
      <span className="cma-brand__mark" aria-hidden="true">
        ♞
      </span>
      <span>Cloud CMA</span>
    </div>
  );
}

function CloudCmaHeader({ annotationKey }) {
  return (
    <header className="cma-header">
      <CloudCmaLogo />
      <nav
        className="cma-header__nav"
        aria-label="Cloud CMA navigation"
        data-tutorial-annotation={annotationKey}
      >
        {[
          "Home",
          "CMA",
          "Buyer Tour",
          "Property",
          "Presentation",
          "Flyer",
          "Homebeat",
        ].map((item) => (
          <InertButton key={item} className="cma-header__link">
            {item}
          </InertButton>
        ))}
      </nav>
      <div className="cma-header__tools">
        <InertButton className="cma-icon-button" aria-label="Help">
          ?
        </InertButton>
        <InertButton className="cma-avatar" aria-label={`${AGENT_FIXTURE.name} account`}>
          {AGENT_FIXTURE.initials}
        </InertButton>
      </div>
    </header>
  );
}

function WizardProgress({ active, annotationKey }) {
  const stages = ["Criteria", "Listings", "Customize", "Publish"];

  return (
    <ol
      className="cma-wizard"
      aria-label="CMA report progress"
      data-tutorial-annotation={annotationKey}
    >
      {stages.map((stage, index) => {
        const stageNumber = index + 1;
        const isCurrent = stageNumber === active;
        const isComplete = stageNumber < active;

        return (
          <li
            key={stage}
            className={`${isCurrent ? "is-current" : ""} ${
              isComplete ? "is-complete" : ""
            }`}
            aria-current={isCurrent ? "step" : undefined}
          >
            <span>{isComplete ? "✓" : stageNumber}</span>
            {stage}
          </li>
        );
      })}
    </ol>
  );
}

function ReportThumbnail() {
  return (
    <div className="cma-report-thumb" aria-hidden="true">
      <span>CMA</span>
      <div className="cma-report-thumb__homes">
        <span>⌂</span>
        <i />
        <span>⌂</span>
      </div>
    </div>
  );
}

function RecentReportCard({
  name,
  address,
  views = 0,
  featured = false,
  annotationKey,
}) {
  return (
    <article
      className={`cma-report-card ${featured ? "is-featured" : ""}`}
      data-tutorial-annotation={annotationKey}
    >
      <div className="cma-report-card__body">
        <ReportThumbnail />
        <div className="cma-report-card__copy">
          <span className="cma-report-card__eyebrow">CMA report</span>
          <h2>{name}</h2>
          <p>{address}</p>
          <small>Matrix</small>
        </div>
        <InertButton className="cma-more" aria-label={`More options for ${name}`}>
          •••
        </InertButton>
      </div>
      <div className="cma-report-card__actions">
        <InertButton>View PDF</InertButton>
        <InertButton>View Live</InertButton>
        <span aria-label={`${views} report views`}>◉ {views}</span>
        <InertButton>Edit</InertButton>
      </div>
    </article>
  );
}

function DashboardStep({ onTarget }) {
  return (
    <main className="cma-page cma-dashboard">
      <div className="cma-promo">
        <span>New Feature</span>
        Build polished presentations and share them from Cloud CMA.
      </div>
      <h1>Recent Reports</h1>
      <div className="cma-report-grid">
        <TargetButton
          className="cma-create-report"
          onTarget={onTarget}
          label="Create New Report"
          targetKey="cma-create-report"
        >
          <span aria-hidden="true">＋</span>
          <strong>Create New Report</strong>
          <small>CMA · Buyer Tour · Property Report</small>
        </TargetButton>
        <RecentReportCard
          featured
          annotationKey="cma-recent-report"
          name="Market Review"
          address="3816 Wisteria Ridge, Arlington, TX 76005"
          views={4}
        />
        <RecentReportCard
          name="Price Update"
          address="912 Harvest Run, Fort Worth, TX 76120"
          views={2}
        />
        <RecentReportCard
          name="CMA Report"
          address="607 Blue Heron Drive, Mansfield, TX 76063"
          views={5}
        />
        <RecentReportCard
          name="Seller Review"
          address="1412 Magnolia Bend, Arlington, TX 76012"
          views={1}
        />
      </div>
      <section className="cma-whats-new" aria-label="What's New">
        <h2>What&apos;s New</h2>
        <div>
          <span>Better presentations</span>
          <span>Live report insights</span>
          <span>Client-ready sharing</span>
        </div>
      </section>
    </main>
  );
}

function ReadonlyField({ label, value, className = "" }) {
  return (
    <label className={`cma-field ${className}`}>
      <span>{label}</span>
      <input value={value} readOnly aria-disabled="true" tabIndex="-1" />
    </label>
  );
}

function CriteriaStep({ onTarget }) {
  return (
    <main className="cma-page cma-workspace">
      <div className="cma-page-title-row">
        <div>
          <p className="cma-kicker">Comparative Market Analysis</p>
          <h1>Create CMA Report</h1>
        </div>
        <TargetButton
          className="cma-primary"
          onTarget={onTarget}
          label="Fetch comparable listings"
          targetKey="cma-fetch-listings"
        >
          Fetch Listings
        </TargetButton>
      </div>
      <WizardProgress active={1} annotationKey="cma-criteria-progress" />

      <section
        className="cma-subject-panel"
        data-tutorial-annotation="cma-subject-property"
      >
        <img
          src={`${ASSET_ROOT}/property-01.webp`}
          alt={`Front exterior of ${subject.address}`}
        />
        <div className="cma-subject-panel__summary">
          <span>Subject Property</span>
          <h2>{subject.address}</h2>
          <p>
            {subject.city}, {subject.state} {subject.zip}
          </p>
          <dl>
            <div>
              <dt>List price</dt>
              <dd>{subject.price}</dd>
            </div>
            <div>
              <dt>Home</dt>
              <dd>
                {subject.beds} bd · {subject.baths} ba · {subject.sqft} sqft
              </dd>
            </div>
          </dl>
        </div>
        <div className="cma-subject-panel__fields">
          <ReadonlyField label="Report for" value={subject.reportFor} />
          <ReadonlyField label="Report title" value="Comparative Market Analysis" />
        </div>
      </section>

      <section className="cma-method-card">
        <h2>How do you want to get comparative listings?</h2>
        <div className="cma-method-grid">
          <div data-tutorial-annotation="cma-exact-listings">
            <div className="cma-method-heading">
              <span className="cma-radio is-selected" aria-hidden="true" />
              <div>
                <h3>Exact Listings</h3>
                <p>By MLS numbers</p>
              </div>
            </div>
            <label className="cma-field">
              <span>MLS Numbers</span>
              <textarea
                value="NTX-20841632, NTX-20839017, NTX-20837704, NTX-20835188"
                readOnly
                aria-disabled="true"
                tabIndex="-1"
              />
            </label>
            <small>Separate MLS numbers with commas, spaces, or new lines.</small>
          </div>
          <div data-tutorial-annotation="cma-quick-search">
            <div className="cma-method-heading">
              <span className="cma-radio" aria-hidden="true" />
              <div>
                <h3>Quick Search</h3>
                <p>Automatically find listings by proximity</p>
              </div>
            </div>
            <div className="cma-proximity-options">
              <span>Get at least <strong>10</strong> listings</span>
              <span>Within <strong>1.5 miles</strong> of the subject</span>
              <span>Go back <strong>12 months</strong> for off-market listings</span>
            </div>
            <InertButton className="cma-text-action">› More Criteria</InertButton>
            <small>
              Start broad, then review every comparable in the next step.
            </small>
          </div>
        </div>
      </section>
    </main>
  );
}

function MapPin({ className, children }) {
  return <span className={`cma-map-pin ${className}`}>{children}</span>;
}

function ComparableRow({ comparable, index }) {
  const isExcluded = index === 2;
  const adjustment = ["Adjusted +$8,000", "Adjusted −$12,000", "Excluded", "No adjustment"][index];

  return (
    <article
      className={`cma-comp-row ${isExcluded ? "is-excluded" : ""}`}
      data-tutorial-annotation={index === 0 ? "cma-comparable-row" : undefined}
    >
      <img src={comparable.image} alt={`Exterior of ${comparable.address}`} />
      <div className="cma-comp-row__copy">
        <h3>{comparable.address}</h3>
        <p>Arlington, TX 76005</p>
        <small>{comparable.details}</small>
      </div>
      <div className="cma-comp-row__price">
        <strong>{comparable.price}</strong>
        <span className={`is-${comparable.tone}`}>{comparable.status}</span>
      </div>
      <div className="cma-comp-row__tools">
        <span
          className={`cma-check ${isExcluded ? "is-excluded" : "is-checked"}`}
          aria-label={isExcluded ? "Excluded comparable" : "Included comparable"}
        >
          {isExcluded ? "×" : "✓"}
        </span>
        <span className="cma-adjustment">{adjustment}</span>
        <InertButton>Notes &amp; Adjustments</InertButton>
        <InertButton aria-label={`${isExcluded ? "Include" : "Exclude"} ${comparable.address}`}>
          {isExcluded ? "Include" : "Exclude"}
        </InertButton>
      </div>
      <span className="cma-comp-row__number">{index + 1}</span>
    </article>
  );
}

function ListingsStep({ onTarget }) {
  return (
    <main className="cma-page cma-workspace cma-listings-step">
      <div className="cma-page-title-row">
        <div>
          <p className="cma-kicker">Comparative Market Analysis</p>
          <h1>Review Comparable Listings</h1>
        </div>
        <TargetButton
          className="cma-primary"
          onTarget={onTarget}
          label="Continue to customize the report"
          targetKey="cma-review-comps"
        >
          Continue
          <span aria-hidden="true">→</span>
        </TargetButton>
      </div>
      <WizardProgress active={2} annotationKey="cma-listings-progress" />

      <section className="cma-map-card" data-tutorial-annotation="cma-comparable-map">
        <div className="cma-map-canvas">
          <img src={`${ASSET_ROOT}/osm-arlington.webp`} alt="Map of Arlington comparable listings" />
          <span className="cma-subject-pin" title="Subject Property" aria-label="Subject Property">
            ★
          </span>
          <MapPin className="pin-one">$478K</MapPin>
          <MapPin className="pin-two">$512K</MapPin>
          <MapPin className="pin-three">$470K</MapPin>
          <MapPin className="pin-four">$495K</MapPin>
          <div className="cma-map-zoom" aria-hidden="true">
            <span>+</span>
            <span>−</span>
          </div>
          <small className="cma-map-credit">© OpenStreetMap contributors</small>
        </div>
        <div className="cma-map-subject">
          <div>
            <span>Subject Property</span>
            <strong>{subject.address}</strong>
            <small>
              {subject.beds} beds · {subject.baths} baths · {subject.sqft} sqft
            </small>
          </div>
          <div>
            <span>Suggested range</span>
            <strong>{CMA_FIXTURE.suggestedRange}</strong>
          </div>
        </div>
      </section>

      <div className="cma-comps-layout">
        <section className="cma-comps-panel">
          <div className="cma-comps-panel__toolbar">
            <h2>Listings</h2>
            <div>
              <InertButton>⇅ Sort Listings</InertButton>
              <InertButton>✓ Include All</InertButton>
              <InertButton>× Exclude All</InertButton>
            </div>
          </div>
          <div className="cma-comp-list">
            {comparables.map((comparable, index) => (
              <ComparableRow key={comparable.address} comparable={comparable} index={index} />
            ))}
          </div>
        </section>
        <aside
          className="cma-summary-panel"
          data-tutorial-annotation="cma-comparable-summary"
        >
          <h2>Summary of Listings</h2>
          <div className="cma-status-counts">
            <span><i className="is-active" /> Active <strong>1</strong></span>
            <span><i className="is-sold" /> Closed <strong>3</strong></span>
          </div>
          <h2>Summary of Prices</h2>
          <dl>
            <div><dt>Low</dt><dd>$469,500</dd></div>
            <div><dt>Median</dt><dd>$486,500</dd></div>
            <div><dt>Average</dt><dd>$488,625</dd></div>
            <div><dt>High</dt><dd>$512,000</dd></div>
          </dl>
          <p><strong>3 included · 1 excluded</strong><br />Two price adjustments recorded.</p>
        </aside>
      </div>
    </main>
  );
}

function CustomizeStep({ onTarget }) {
  const availableGroups = [
    {
      title: "Agent",
      items: ["Cover letter", "Agent resume", "Recent sales", "Our company"],
    },
    {
      title: "Analysis",
      items: ["Online valuation analysis", "Seller net sheet", "Time to sell"],
    },
    {
      title: "Closing",
      items: ["Marketing action plan", "Preparing for closing", "Client testimonials"],
    },
  ];

  return (
    <main className="cma-page cma-workspace cma-customize-step">
      <div className="cma-page-title-row">
        <div>
          <p className="cma-kicker">Comparative Market Analysis</p>
          <h1>Customize CMA</h1>
        </div>
        <TargetButton
          className="cma-primary"
          onTarget={onTarget}
          label="Publish CMA report"
          targetKey="cma-publish"
        >
          Publish
          <span aria-hidden="true">→</span>
        </TargetButton>
      </div>
      <WizardProgress active={3} annotationKey="cma-customize-progress" />

      <section className="cma-theme-row" data-tutorial-annotation="cma-report-theme">
        <div>
          <span>Theme</span>
          <strong>Modern Slate</strong>
        </div>
        {["Modern Slate", "Clean White", "Warm Sand"].map((theme, index) => (
          <InertButton
            key={theme}
            className={`cma-theme-card ${index === 0 ? "is-selected" : ""}`}
          >
            <span className={`cma-theme-swatch swatch-${index + 1}`} />
            {theme}
          </InertButton>
        ))}
        <div className="cma-theme-settings">
          <span>Cover</span><strong>Photo</strong>
          <span>Font</span><strong>Inter</strong>
        </div>
      </section>

      <div className="cma-customize-layout">
        <aside className="cma-library-panel" data-tutorial-annotation="cma-page-library">
          <div className="cma-panel-heading">
            <div>
              <span>Page Library</span>
              <h2>Add pages</h2>
            </div>
            <span className="cma-page-count">11 available</span>
          </div>
          {availableGroups.map((group) => (
            <section key={group.title} className="cma-library-group">
              <h3>⌄ {group.title}</h3>
              {group.items.map((item) => (
                <div key={item}>
                  <InertButton aria-label={`Add ${item}`}>＋</InertButton>
                  <span>{item}</span>
                  <InertButton>Edit</InertButton>
                </div>
              ))}
            </section>
          ))}
        </aside>

        <section className="cma-selected-panel" data-tutorial-annotation="cma-selected-pages">
          <div className="cma-panel-heading">
            <div>
              <span>Presentation</span>
              <h2>Selected pages</h2>
            </div>
            <span className="cma-page-count">8 pages</span>
          </div>
          <div className="cma-selected-list">
            {selectedPages.map((page, index) => (
              <div key={page} className={index === 3 ? "is-chapter" : ""}>
                <span className="cma-drag" aria-hidden="true">⋮⋮</span>
                <span className="cma-page-number">{index + 1}</span>
                <strong>{page}</strong>
                {index === 0 && <em>Comparative Market Analysis</em>}
                <InertButton aria-label={`Remove ${page}`}>−</InertButton>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

function PublishStep({ onTarget }) {
  return (
    <main className="cma-page cma-workspace cma-publish-step">
      <div className="cma-page-title-row">
        <div>
          <p className="cma-kicker">Comparative Market Analysis</p>
          <h1>Publish CMA</h1>
        </div>
        <span
          className="cma-published-status"
          data-tutorial-annotation="cma-report-ready"
        >
          <span aria-hidden="true">✓</span>
          Report ready
        </span>
      </div>
      <WizardProgress active={4} annotationKey="cma-publish-progress" />

      <div className="cma-publish-layout">
        <section className="cma-ready-card">
          <span className="cma-success-icon" aria-hidden="true">✓</span>
          <div>
            <p className="cma-kicker">Your CMA is ready</p>
            <h2>For {subject.reportFor}</h2>
            <p>
              {subject.address}<br />
              {subject.city}, {subject.state} {subject.zip}
            </p>
          </div>
          <ReportThumbnail />
          <div className="cma-ready-card__actions">
            <InertButton className="cma-secondary">View PDF</InertButton>
            <TargetButton
              className="cma-secondary cma-live-target"
              onTarget={onTarget}
              label="View Live CMA report"
              targetKey="cma-view-live"
            >
              View Live
            </TargetButton>
          </div>
          <div
            className="cma-sharing-options"
            data-tutorial-annotation="cma-sharing-options"
          >
            <h3>Sharing options</h3>
            <InertButton>✉ <span>Email Report</span></InertButton>
            <InertButton>▣ <span>Copy PDF Link</span></InertButton>
            <InertButton>▣ <span>Copy Live Link</span></InertButton>
          </div>
        </section>

        <section
          className="cma-output-preview"
          aria-label="Published CMA report preview"
          data-tutorial-annotation="cma-report-preview"
        >
          <div className="cma-output-preview__paper">
            <span>Comparative Market Analysis</span>
            <h2>{subject.address}</h2>
            <p>
              Prepared for {subject.reportFor}<br />
              Arlington, Texas
            </p>
            <img
              src={`${ASSET_ROOT}/property-01.webp`}
              alt={`Front exterior of ${subject.address}`}
            />
            <div className="cma-output-preview__stats">
              <div><span>Suggested range</span><strong>{CMA_FIXTURE.suggestedRange}</strong></div>
              <div><span>Average price</span><strong>{CMA_FIXTURE.averagePrice}</strong></div>
              <div><span>Average $ / sqft</span><strong>{CMA_FIXTURE.averagePricePerSqft}</strong></div>
            </div>
          </div>
          <div className="cma-preview-pagination">
            <InertButton aria-label="Previous report page">‹</InertButton>
            <span>1 of 8</span>
            <InertButton aria-label="Next report page">›</InertButton>
          </div>
        </section>
      </div>
    </main>
  );
}

const stepViews = {
  1: DashboardStep,
  2: CriteriaStep,
  3: ListingsStep,
  4: CustomizeStep,
  5: PublishStep,
};

export function CmaChapter({ step, onTarget }) {
  const normalizedStep = Number.isInteger(Number(step)) ? Number(step) : 1;
  const StepView = stepViews[normalizedStep] ?? stepViews[1];

  return (
    <section className="cma-experience" aria-label="Cloud CMA workflow">
      <CloudCmaHeader annotationKey={normalizedStep === 1 ? "cma-product-nav" : undefined} />
      <StepView onTarget={onTarget} />
    </section>
  );
}
