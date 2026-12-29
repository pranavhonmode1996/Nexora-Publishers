"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AdminInvoiceManager } from "@/components/admin-invoice-manager/AdminInvoiceManager";
import { AdminMembershipManager } from "@/components/admin-membership-manager/AdminMembershipManager";
import { AdminProductionManager } from "@/components/admin-production-manager/AdminProductionManager";
import { AdminUserManager } from "@/components/admin-user-manager/AdminUserManager";
import type { AdminInvoice } from "@/lib/data/admin-billing";
import type { AdminMembershipApplication } from "@/lib/data/admin-memberships";
import type { AdminProductionItem } from "@/lib/data/admin-production";
import type { AdminManagedUser } from "@/lib/data/admin-users";
import "./AdminWorkspace.scss";

export type AdminScreenKey =
  | "overview"
  | "issues"
  | "production"
  | "journals"
  | "memberships"
  | "users"
  | "finance"
  | "settings"
  | "account";
const nav: { key: AdminScreenKey; label: string; href: string }[] = [
  { key: "overview", label: "Overview", href: "/dashboard/admin" },
  { key: "issues", label: "Issues", href: "/dashboard/admin/issues" },
  {
    key: "production",
    label: "Production",
    href: "/dashboard/admin/production",
  },
  {
    key: "journals",
    label: "Journals & subjects",
    href: "/dashboard/admin/journals",
  },
  {
    key: "memberships",
    label: "Memberships",
    href: "/dashboard/admin/memberships",
  },
  { key: "finance", label: "Payments", href: "/dashboard/admin/finance" },
  { key: "users", label: "Users & roles", href: "/dashboard/admin/users" },
  {
    key: "settings",
    label: "Settings & CMS",
    href: "/dashboard/admin/settings",
  },
  {
    key: "account",
    label: "Account & notifications",
    href: "/dashboard/admin/account",
  },
];
const titles: Record<AdminScreenKey, string> = {
  overview: "Publisher Admin",
  issues: "Issues & Publication Manager",
  production: "Production Workspace",
  journals: "Journals & Subjects Manager",
  memberships: "Membership Management",
  users: "Users & Roles",
  finance: "Payments, Invoices & Refunds",
  settings: "Site Settings & CMS",
  account: "Account, Notifications & 404 States",
};
const screenInfo: Record<AdminScreenKey, { eyebrow: string; summary: string }> =
  {
    overview: {
      eyebrow: "OVERVIEW",
      summary: "A live view of publishing activity across Scholara.",
    },
    issues: {
      eyebrow: "PUBLICATION",
      summary:
        "Organize accepted articles into issues and manage publication schedules.",
    },
    production: {
      eyebrow: "PRODUCTION · #SCH-2026-792",
      summary:
        "Coordinate copyediting, typesetting, author proofs, and publication readiness.",
    },
    journals: {
      eyebrow: "JOURNAL CATALOG",
      summary: "Manage journals, subject hierarchy, and submission settings.",
    },
    memberships: {
      eyebrow: "MEMBERSHIP OPERATIONS",
      summary: "Review requests, verify payments, and manage member records.",
    },
    users: {
      eyebrow: "ACCESS CONTROL",
      summary: "Manage platform accounts and their journal roles.",
    },
    finance: {
      eyebrow: "FINANCE",
      summary: "Review payments, invoices, revenue, and refund requests.",
    },
    settings: {
      eyebrow: "PLATFORM CONFIGURATION",
      summary:
        "Edit site pages, navigation, policies, templates, and integrations.",
    },
    account: {
      eyebrow: "ACCOUNT CENTER",
      summary:
        "Review notifications, profile preferences, and friendly recovery states.",
    },
  };
const rows = {
  issues: [
    ["Vol 15, Issue 1", "Scheduled", "Dec 30, 2026"],
    ["Vol 14, Issue 4", "Published", "Oct 12, 2026"],
    ["Vol 15, Issue 2", "Draft", "Feb 2027"],
  ],
  memberships: [
    [
      "Dr. Amara Okafor",
      "University of Lagos · Individual 2Y",
      "Payment verified · $2,530",
    ],
    [
      "Prof. Hiro Tanaka",
      "Kyoto Medical Center · Institutional",
      "Documents needed · 1 day ago",
    ],
    ["Dr. K. Takahashi", "Individual · 1Y", "Renewal request · 3 days ago"],
  ],
  users: [
    [
      "Dr. Elena Rostova",
      "elena.rostova@ki.se",
      "Editor · Reviewer",
      "12m ago",
    ],
    ["Prof. Marcus Vance", "m.vance@ethz.ch", "Author · Reviewer", "2h ago"],
    ["Dr. K. Takahashi", "k.takahashi@kyoto-u.ac.jp", "Author", "1d ago"],
  ],
  finance: [
    ["#TX-9921", "ETH Zurich Dept. · Institutional 2Y", "$11,560", "Paid"],
    ["#TX-9918", "Dr. K. Takahashi · APC invoice", "$850", "Pending"],
    [
      "#TX-9904",
      "Karolinska Institute · Membership",
      "$11,560",
      "Refund requested",
    ],
  ],
  production: [
    ["Copyediting", "A. Kim · Complete", "Verified"],
    ["Layout proof", "Typesetting team · Complete", "Verified"],
    ["Author proof", "Awaiting sign-off", "Due Dec 22"],
  ],
  journals: [
    ["J. Cancer Research Reviews", "Clinical Medicine · Oncology", "Active"],
    ["Translational Oncology", "Clinical Medicine · Oncology", "Active"],
    ["Cardiology Journal", "Clinical Medicine · Cardiology", "Draft"],
  ],
  overview: [
    ["Revenue this month", "$84,210", "↑ 14.2%"],
    ["New memberships", "128", "↑ 8.6%"],
    ["Submissions", "642", "↑ 11.0%"],
    ["Acceptance rate", "41.8%", "Steady"],
  ],
  settings: [
    ["General", "Brand, locale, and publishing defaults", "Configured"],
    ["Pages & navigation", "Public pages and menu links", "12 pages"],
    ["Policies", "Open access and ethics policies", "Published"],
  ],
  account: [
    ["Galley proof ready · #SCH-792", "System notification", "2h ago"],
    ["Review submitted · #SCH-815", "Editorial notification", "1d ago"],
    ["Membership renewal reminder", "Account notification", "3d ago"],
  ],
} as const;

export function AdminWorkspace({ screen, initialUsers = [], initialPageToken = null, currentAdminId = "", initialInvoices = [], initialMemberships = [], initialProduction = [] }: { screen: AdminScreenKey; initialUsers?: AdminManagedUser[]; initialPageToken?: string | null; currentAdminId?: string; initialInvoices?: AdminInvoice[]; initialMemberships?: AdminMembershipApplication[]; initialProduction?: AdminProductionItem[] }) {
  const [message, setMessage] = useState("");
  const [selectedTab, setSelectedTab] = useState("General");
  const [menu, setMenu] = useState(false);
  const [draft, setDraft] = useState("");
  const info = screenInfo[screen];
  const action = (text: string) =>
    setMessage(
      `${text} is available as a preview. No platform data has been changed.`,
    );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    action("Changes");
  };
  return (
    <div className={`admin-workspace admin-workspace--${screen}`}>
      <aside className={`admin-workspace__sidebar${menu ? " is-open" : ""}`}>
        <Link className="admin-workspace__brand" href="/dashboard/admin">
          <span aria-hidden="true">S</span>
          <b>Scholara</b>
          <small>Publisher admin</small>
        </Link>
        <nav aria-label="Administration navigation">
          {nav.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              aria-current={item.key === screen ? "page" : undefined}
              className={item.key === screen ? "is-active" : ""}
            >
              <span aria-hidden="true">
                {
                  ["▦", "▤", "◷", "▧", "♙", "＄", "♧", "⚙", "◎"][
                    nav.indexOf(item)
                  ]
                }
              </span>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="admin-workspace__sidebar-user">
          <span>AD</span>
          <div>
            <b>Admin account</b>
            <small>Platform administrator</small>
          </div>
        </div>
      </aside>
      {menu && (
        <button
          className="admin-workspace__scrim"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        />
      )}
      <main className="admin-workspace__main">
        <header className="admin-workspace__topbar">
          <button
            className="admin-workspace__menu"
            onClick={() => setMenu(!menu)}
            aria-label="Toggle navigation"
            aria-expanded={menu}
          >
            ☰
          </button>
          <div className="admin-workspace__crumb">
            Scholara <span>/</span> Administration <span>/</span>{" "}
            {titles[screen]}
          </div>
          <button
            className="admin-workspace__theme"
            aria-label="Toggle color theme"
            onClick={() =>
              (document.documentElement.dataset.theme =
                document.documentElement.dataset.theme === "dark"
                  ? "light"
                  : "dark")
            }
          >
            ◐
          </button>
          <span className="admin-workspace__avatar" aria-label="Admin profile">
            AD
          </span>
        </header>
        <div className="admin-workspace__content">
          <div className="admin-workspace__heading">
            <div>
              <span>{info.eyebrow}</span>
              <h1>{titles[screen]}</h1>
              <p>{info.summary}</p>
            </div>
            <div className="admin-workspace__heading-actions">
              {["issues", "journals"].includes(screen) && (
                <button
                  className="admin-workspace__primary"
                  onClick={() =>
                    action(
                      screen === "issues"
                        ? "Issue creation"
                        : screen === "journals"
                          ? "Journal creation"
                          : "User invitation",
                    )
                  }
                >
                  ＋{" "}
                  {screen === "issues"
                    ? "Create issue"
                    : screen === "journals"
                      ? "Create journal"
                      : "Invite user"}
                </button>
              )}
              {screen === "finance" && (
                <button onClick={() => action("CSV export")}>Export CSV</button>
              )}
            </div>
          </div>
          {message && (
            <p className="admin-workspace__message" role="status">
              {message}
            </p>
          )}
          {screen === "overview" && (
            <>
              <section
                className="admin-workspace__metrics"
                aria-label="Publishing metrics"
              >
                {rows.overview.map((row) => (
                  <article key={row[0]}>
                    <span>{row[0]}</span>
                    <strong>{row[1]}</strong>
                    <small>{row[2]}</small>
                  </article>
                ))}
              </section>
              <section className="admin-workspace__overview-grid">
                <article className="admin-workspace__panel">
                  <h2>Revenue: memberships vs article fees</h2>
                  <div
                    className="admin-workspace__chart"
                    role="img"
                    aria-label="Revenue has generally risen from July through December"
                  >
                    <div style={{ height: "38%" }} />
                    <div style={{ height: "48%" }} />
                    <div style={{ height: "44%" }} />
                    <div style={{ height: "61%" }} />
                    <div style={{ height: "74%" }} />
                    <div style={{ height: "88%" }} />
                  </div>
                  <div className="admin-workspace__months">
                    {["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((m) => (
                      <span key={m}>{m}</span>
                    ))}
                  </div>
                </article>
                <article className="admin-workspace__panel">
                  <h2>
                    Pending approvals{" "}
                    <span className="admin-workspace__count">6</span>
                  </h2>
                  <p>3 institutional membership requests</p>
                  <p>2 reviewer applications</p>
                  <p>1 fee waiver override</p>
                  <button onClick={() => action("Approval queue")}>
                    Review queue →
                  </button>
                </article>
                <article className="admin-workspace__panel admin-workspace__health">
                  <h2>System health</h2>
                  <strong>99.98%</strong>
                  <p>Uptime · All services operational</p>
                </article>
              </section>
            </>
          )}
          {screen === "issues" && (
            <>
              <section className="admin-workspace__issue-grid">
                <article className="admin-workspace__panel">
                  <h2>Issues</h2>
                  {rows.issues.map((r) => (
                    <div className="admin-workspace__list-row" key={r[0]}>
                      <div>
                        <b>{r[0]}</b>
                        <small>{r[2]}</small>
                      </div>
                      <span className="admin-workspace__status">{r[1]}</span>
                      <button onClick={() => action(`${r[0]} management`)}>
                        Manage
                      </button>
                    </div>
                  ))}
                </article>
                <article className="admin-workspace__panel">
                  <h2>
                    Vol 15, Issue 1{" "}
                    <span className="admin-workspace__status">Scheduled</span>
                  </h2>
                  <p>Table of contents preview</p>
                  {[
                    "Liquid Biopsy Panels in Stage I NSCLC · pp. 1–14",
                    "Adaptive Dose Escalation Phase II · pp. 15–28",
                  ].map((x) => (
                    <div className="admin-workspace__article-row" key={x}>
                      ⠿ {x}
                      <button
                        aria-label={`More actions for ${x}`}
                        onClick={() => action("Article actions")}
                      >
                        ⋮
                      </button>
                    </div>
                  ))}
                  <button
                    className="admin-workspace__primary"
                    onClick={() => action("Issue publication")}
                  >
                    Publish issue
                  </button>
                </article>
              </section>
              <section className="admin-workspace__panel">
                <h2>Unscheduled accepted articles</h2>
                <div className="admin-workspace__list-row">
                  <b>CAR-T Persistence in Solid Tumors</b>
                  <span>Accepted · 3 days ago</span>
                  <button onClick={() => action("Add to issue")}>
                    ＋ Add to issue
                  </button>
                </div>
              </section>
            </>
          )}
          {screen === "production" && <AdminProductionManager initialItems={initialProduction} />}
          {screen === "journals" && (
            <>
              <section className="admin-workspace__journal-grid">
                <article className="admin-workspace__panel">
                  <h2>
                    Subject hierarchy{" "}
                    <button onClick={() => action("Subject creation")}>
                      ＋
                    </button>
                  </h2>
                  {[
                    "Clinical Medicine",
                    "　Oncology",
                    "　　Translational Oncology",
                    "　Cardiology",
                    "　Public Health",
                    "Engineering & Technology",
                  ].map((x, i) => (
                    <button
                      className="admin-workspace__tree"
                      key={x}
                      onClick={() => setSelectedTab(x)}
                    >
                      {i % 3 === 0 ? "▾" : "⋮⋮"} {x}
                    </button>
                  ))}
                </article>
                <form className="admin-workspace__panel" onSubmit={submit}>
                  <h2>Journal settings</h2>
                  <label>
                    Active journal
                    <select>
                      <option>J. Cancer Research Reviews</option>
                      <option>Translational Oncology</option>
                      <option>Cardiology Journal</option>
                    </select>
                  </label>
                  <label>
                    Journal name
                    <input defaultValue="J. Cancer Research Reviews" />
                  </label>
                  <div className="admin-workspace__form-row">
                    <label>
                      ISSN
                      <input defaultValue="2768-4120" />
                    </label>
                    <label>
                      APC amount (USD)
                      <input defaultValue="850" />
                    </label>
                  </div>
                  <label className="admin-workspace__check">
                    <input type="checkbox" defaultChecked /> Accepting
                    submissions
                  </label>
                  <label>
                    Aims & scope
                    <textarea
                      defaultValue="Publishes clinical oncology trials, liquid biopsy validations, and translational reviews."
                      rows={4}
                    />
                  </label>
                  <button className="admin-workspace__primary">
                    Save changes
                  </button>
                </form>
              </section>
            </>
          )}
          {screen === "memberships" && <AdminMembershipManager initialApplications={initialMemberships} />}
          {screen === "users" && <AdminUserManager initialUsers={initialUsers} initialPageToken={initialPageToken} currentAdminId={currentAdminId} />}
          {screen === "finance" && <AdminInvoiceManager initialInvoices={initialInvoices} />}
          {screen === "settings" && (
            <>
              <section
                className="admin-workspace__tabs"
                role="tablist"
                aria-label="Settings sections"
              >
                {[
                  "General",
                  "Pages",
                  "Navigation",
                  "Policies",
                  "Email Templates",
                  "Payment Gateways",
                  "Integrations",
                ].map((t) => (
                  <button
                    key={t}
                    role="tab"
                    aria-selected={selectedTab === t}
                    onClick={() => setSelectedTab(t)}
                  >
                    {t}
                  </button>
                ))}
              </section>
              {selectedTab === "Email Templates" ? (
                <section className="admin-workspace__settings-grid">
                  <form className="admin-workspace__panel" onSubmit={submit}>
                    <h2>Email template: Decision accepted</h2>
                    <label>
                      Subject
                      <input defaultValue="Your manuscript has been accepted — {{journal_title}}" />
                    </label>
                    <label>
                      Message
                      <textarea
                        rows={8}
                        defaultValue={
                          "Dear {{author_name}},\n\nWe are pleased to accept manuscript {{manuscript_id}} for publication in {{journal_title}}."
                        }
                      />
                    </label>
                    <button className="admin-workspace__primary">
                      Save template
                    </button>
                  </form>
                  <aside className="admin-workspace__panel">
                    <h2>Available variables</h2>
                    <p>{"{{author_name}}"}</p>
                    <p>{"{{manuscript_id}}"}</p>
                    <p>{"{{journal_title}}"}</p>
                    <button onClick={() => action("Test email")}>
                      Send test email
                    </button>
                  </aside>
                </section>
              ) : (
                <section className="admin-workspace__settings-grid">
                  <article className="admin-workspace__panel">
                    <h2>{selectedTab}</h2>
                    {rows.settings.map((r) => (
                      <button
                        className="admin-workspace__list-row"
                        key={r[0]}
                        onClick={() => setDraft(r[0])}
                      >
                        <b>{r[0]}</b>
                        <span>{r[1]}</span>
                        <small>{r[2]}</small>
                      </button>
                    ))}
                  </article>
                  <form className="admin-workspace__panel" onSubmit={submit}>
                    <h2>
                      {selectedTab === "Pages"
                        ? "Page editor: Open Access Policy"
                        : `${selectedTab} settings`}
                    </h2>
                    <label>
                      Title
                      <input defaultValue="Open Access Policy" />
                    </label>
                    <label>
                      Content
                      <textarea
                        rows={7}
                        defaultValue="All articles published by Scholara are immediately available worldwide under the Creative Commons CC-BY 4.0 license."
                      />
                    </label>
                    <button
                      onClick={() => action("Page preview")}
                      type="button"
                    >
                      Preview
                    </button>{" "}
                    <button className="admin-workspace__primary">
                      Publish page
                    </button>
                  </form>
                </section>
              )}
            </>
          )}
          {screen === "account" && (
            <>
              <section className="admin-workspace__account-grid">
                <article className="admin-workspace__panel">
                  <div className="admin-workspace__section-title">
                    <h2>Notifications</h2>
                    <button
                      onClick={() => action("Mark all notifications read")}
                    >
                      Mark all read
                    </button>
                  </div>
                  {rows.account.map((r) => (
                    <div className="admin-workspace__notification" key={r[0]}>
                      <span className="admin-workspace__dot" />
                      <div>
                        <b>{r[0]}</b>
                        <small>{r[1]}</small>
                      </div>
                      <time>{r[2]}</time>
                    </div>
                  ))}
                </article>
                <form className="admin-workspace__panel" onSubmit={submit}>
                  <h2>Profile settings</h2>
                  <div className="admin-workspace__profile-head">
                    <span className="admin-workspace__avatar">MV</span>
                    <b>Prof. Marcus Vance</b>
                  </div>
                  <label>
                    ORCID
                    <input defaultValue="0000-0002-1825-0097" />
                  </label>
                  <label>
                    Email
                    <input type="email" defaultValue="m.vance@ethz.ch" />
                  </label>
                  {[
                    "Email alerts for decisions",
                    "Two-factor authentication",
                    "Public directory listing",
                  ].map((t, i) => (
                    <label className="admin-workspace__check" key={t}>
                      <input type="checkbox" defaultChecked={i !== 1} />
                      {t}
                    </label>
                  ))}
                  <button className="admin-workspace__primary">
                    Save profile
                  </button>
                </form>
              </section>
              <section className="admin-workspace__panel admin-workspace__not-found">
                <span aria-hidden="true">404</span>
                <div>
                  <span className="admin-workspace__eyebrow">
                    ERROR STATE PREVIEW
                  </span>
                  <h2>We couldn’t find that page.</h2>
                  <p>Search our journals or return home.</p>
                  <label>
                    Search journals{" "}
                    <input
                      type="search"
                      placeholder="Try a title, subject, or DOI"
                    />
                  </label>
                  <Link className="admin-workspace__primary" href="/">
                    Back to home
                  </Link>
                  <Link href="/journals">Browse journals</Link>
                </div>
              </section>
            </>
          )}
          {!['users', 'finance', 'memberships', 'production'].includes(screen) && <p className="admin-workspace__preview-note">Preview data only. Administrative actions are not connected to a backend.</p>}
        </div>
      </main>
    </div>
  );
}
