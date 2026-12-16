import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useStylesheet } from "../hooks/useStylesheet";
import { initPadangApp } from "../services/padangAppEngine";

export default function AppPage() {
  useStylesheet("/css/app.css");
  const navigate = useNavigate();
  const initialized = useRef(false);

  useEffect(() => {
    document.title = "PadangBooking";
    if (initialized.current) return;
    initialized.current = true;
    initPadangApp(navigate);
  }, [navigate]);

  return (
    <>
      <header className="bar">
        <div className="wrap">
          <div className="brand">
            <svg width="30" height="22" viewBox="0 0 30 22" aria-hidden="true">
              <rect
                x="1"
                y="1"
                width="28"
                height="20"
                rx="2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <line
                x1="15"
                y1="1"
                x2="15"
                y2="21"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <circle
                cx="15"
                cy="11"
                r="3.6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <rect
                x="1"
                y="6.5"
                width="4"
                height="9"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <rect
                x="25"
                y="6.5"
                width="4"
                height="9"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </svg>
            <span id="brand-name">PadangBooking</span>{" "}
            <span className="demo-tag">Trial</span>
          </div>
          <nav
            className="views"
            role="tablist"
            aria-label="Choose a view"
            id="nav"
          ></nav>
          <div className="acct" id="acct"></div>
        </div>
      </header>

      <main className="wrap">
        <div
          className="sub-bar"
          id="sub-bar"
          hidden
          style={{ marginBottom: "20px" }}
        ></div>

        <section className="view" id="view-book">
          <div>
            <h1>Book a field</h1>
            <p className="lede" id="book-lede"></p>
          </div>
          <div className="days" id="days" aria-label="Choose a day"></div>
          <div className="book-grid">
            <div className="panel">
              <div className="fields" id="fields"></div>
              <div className="legend">
                <span>
                  <i className="sw"></i>Available
                </span>
                <span>
                  <i className="sw" style={{ background: "var(--busy)" }}></i>
                  Booked
                </span>
                <span>
                  <i
                    className="sw"
                    style={{
                      background:
                        "repeating-linear-gradient(135deg,var(--surface-2) 0 3px,var(--surface) 3px 6px)",
                      borderStyle: "dashed",
                    }}
                  ></i>
                  Closed
                </span>
                <span>
                  <i
                    className="sw"
                    style={{
                      background: "var(--pitch)",
                      borderColor: "var(--pitch)",
                    }}
                  ></i>
                  Your selection
                </span>
                <span>
                  <b className="ref">+ Referee</b>Referee included
                </span>
              </div>
              <div className="slots" id="slots"></div>
            </div>
            <aside
              className="panel summary"
              id="summary"
              aria-live="polite"
            ></aside>
          </div>
        </section>

        <section className="view" id="view-auth" hidden>
          <div>
            <h1>Log in or register</h1>
            <p className="lede">
              You need an account to book. We use your details to confirm
              bookings, send reminders and follow up payments.
            </p>
          </div>
          <div className="auth-grid">
            <div className="panel">
              <h2>Log in</h2>
              <form id="login-form" noValidate style={{ marginTop: "12px" }}>
                <div className="fld">
                  <label htmlFor="l-email">Email</label>
                  <input id="l-email" type="email" autoComplete="username" />
                </div>
                <div className="fld">
                  <label htmlFor="l-pass">Password</label>
                  <input
                    id="l-pass"
                    type="password"
                    autoComplete="current-password"
                  />
                </div>
                <p className="err" id="l-err" hidden></p>
                <button className="btn" type="submit">
                  Log in
                </button>
              </form>
              <div className="demo-box" style={{ marginTop: "16px" }}>
                <span className="label">Demo accounts</span>
                <span>
                  Customer: <code>ahmad@example.com</code> /{" "}
                  <code>demo1234</code>{" "}
                  <button
                    className="btn sm ghost"
                    type="button"
                    data-fill="ahmad@example.com|demo1234"
                  >
                    Use
                  </button>
                </span>
                <span>
                  Admin: <code>admin@covearena.my</code> /{" "}
                  <code>admin1234</code>{" "}
                  <button
                    className="btn sm ghost"
                    type="button"
                    data-fill="admin@covearena.my|admin1234"
                  >
                    Use
                  </button>
                </span>
                <span>
                  Counter staff: <code>staff@covearena.my</code> /{" "}
                  <code>staff1234</code>{" "}
                  <button
                    className="btn sm ghost"
                    type="button"
                    data-fill="staff@covearena.my|staff1234"
                  >
                    Use
                  </button>
                </span>
                <span>
                  Field owner: <code>owner@covearena.my</code> /{" "}
                  <code>owner1234</code>{" "}
                  <button
                    className="btn sm ghost"
                    type="button"
                    data-fill="owner@covearena.my|owner1234"
                  >
                    Use
                  </button>
                </span>
              </div>
            </div>
            <div className="panel">
              <h2>Register</h2>
              <form id="reg-form" noValidate style={{ marginTop: "12px" }}>
                <div className="fld">
                  <label htmlFor="r-name">Full name</label>
                  <input id="r-name" autoComplete="name" />
                </div>
                <div className="fld">
                  <label htmlFor="r-team">Team name (optional)</label>
                  <input id="r-team" autoComplete="off" />
                </div>
                <div className="fld">
                  <label htmlFor="r-phone">Phone (WhatsApp)</label>
                  <input
                    id="r-phone"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="e.g. 012-345 6789"
                  />
                </div>
                <div className="fld">
                  <label htmlFor="r-email">
                    Email (for confirmations and reminders)
                  </label>
                  <input id="r-email" type="email" autoComplete="email" />
                </div>
                <div className="fld">
                  <label htmlFor="r-pass">
                    Password (at least 8 characters)
                  </label>
                  <input
                    id="r-pass"
                    type="password"
                    autoComplete="new-password"
                  />
                </div>
                <p className="note" style={{ margin: 0 }} id="r-note"></p>
                <p className="err" id="r-err" hidden></p>
                <button className="btn" type="submit">
                  Create account
                </button>
              </form>
            </div>
          </div>
        </section>

        <section className="view" id="view-mine" hidden>
          <div>
            <h1>My bookings</h1>
            <p className="lede" id="mine-lede"></p>
          </div>
          <div className="kpis" id="mine-kpis"></div>
          <div className="tbl-wrap">
            <table className="wide" id="mine-up"></table>
          </div>
          <h2>Past and cancelled</h2>
          <div className="tbl-wrap">
            <table className="wide" id="mine-past"></table>
          </div>
          <div className="panel">
            <h2>My details</h2>
            <form className="row-form top" id="me-form" noValidate></form>
          </div>
        </section>

        <section className="view" id="view-membership" hidden>
          <div>
            <h1>Membership</h1>
            <p className="lede">
              Members get discounts applied automatically when they book. Some
              plans limit how many discounted bookings you can make each month.
            </p>
          </div>
          <div id="mem-mine"></div>
          <div className="tier-grid" id="tiers"></div>
        </section>

        <section className="view" id="view-desk" hidden>
          <div className="toolbar">
            <div>
              <h1>Front desk</h1>
              <p className="lede">
                Every booking for the day. Record deposits, collect the balance
                after the game, and handle no-shows, moves and cancellations.
              </p>
            </div>
            <div className="datebar">
              <button
                className="btn ghost sm"
                type="button"
                id="desk-prev"
                aria-label="Previous day"
              >
                ‹
              </button>
              <div className="fld">
                <label htmlFor="desk-date">Day</label>
                <input type="date" id="desk-date" />
              </div>
              <button
                className="btn ghost sm"
                type="button"
                id="desk-next"
                aria-label="Next day"
              >
                ›
              </button>
              <button className="btn sm" type="button" id="desk-add">
                Add booking
              </button>
            </div>
          </div>
          <div className="panel" id="add-panel" hidden>
            <h2>Add booking</h2>
            <p className="note" id="add-note"></p>
            <form className="row-form top" id="add-form" noValidate></form>
          </div>
          <div className="kpis" id="desk-kpis"></div>
          <div className="tbl-wrap">
            <table className="wide" id="desk-table"></table>
          </div>
        </section>

        <section className="view" id="view-customers" hidden>
          <div className="toolbar">
            <div>
              <h1>Customers</h1>
              <p className="lede">
                Everyone registered to book, with their membership, credit and
                anything to follow up.
              </p>
            </div>
            <div className="fld" style={{ minWidth: "240px" }}>
              <label htmlFor="c-search">Search</label>
              <input
                id="c-search"
                placeholder="Name, team, phone or email"
                autoComplete="off"
              />
            </div>
          </div>
          <div className="kpis" id="cust-kpis"></div>
          <div className="tbl-wrap">
            <table className="wide" id="cust-table"></table>
          </div>
          <div className="panel">
            <h2>Register a customer</h2>
            <p className="note">
              For someone who books by phone or walks in. They can log in later
              by registering with the same email.
            </p>
            <form className="row-form top" id="nc-form" noValidate></form>
          </div>
        </section>

        <section className="view" id="view-emails" hidden>
          <div>
            <h1>Emails</h1>
            <p className="lede">
              Two emails go out automatically: a booking confirmation straight
              away and a reminder the day before the game. In this demo, emails
              are listed here but not actually sent.
            </p>
          </div>
          <div className="panel">
            <h2>Due to send</h2>
            <div
              className="stack"
              id="mail-due"
              style={{ marginTop: "12px" }}
            ></div>
          </div>
          <div className="panel">
            <h2>Sent</h2>
            <div
              className="stack"
              id="mail-sent"
              style={{ marginTop: "12px" }}
            ></div>
          </div>
        </section>

        <section className="view" id="view-owner" hidden>
          <div>
            <h1>Reports</h1>
            <p className="lede">
              A summary of bookings and income for the next 7 days: how full
              each field is, what it will earn, memberships, and money kept or
              owed.
            </p>
          </div>
          <div className="kpis" id="own-kpis"></div>
          <div className="two">
            <div className="panel">
              <h2>Utilisation by field</h2>
              <p className="note">Slots booked ÷ slots offered, next 7 days</p>
              <div className="bars" id="util"></div>
            </div>
            <div className="panel">
              <h2>Booking value by field</h2>
              <p className="note">
                Active bookings after discounts, next 7 days, RM
              </p>
              <div className="bars" id="rev"></div>
            </div>
          </div>
          <p className="note">
            PadangBooking - Sports Court Management System. Manage courts, bookings, pricing and customer payments from one platform. Supported booking and configuration changes are saved to the database.
          </p>
        </section>

        <section className="view" id="view-activity" hidden>
          <div className="toolbar">
            <div>
              <h1>Activity log</h1>
              <p className="lede">
                Who did what, and when: payments, no-shows, cancellations,
                refunds, credit, memberships and setup changes.
              </p>
            </div>
            <div className="fld" style={{ minWidth: "220px" }}>
              <label htmlFor="log-who">Person</label>
              <select id="log-who"></select>
            </div>
          </div>
          <div className="tbl-wrap">
            <table className="compact" id="log-table"></table>
          </div>
        </section>

        <section className="view" id="view-setup" hidden>
          <div className="toolbar">
            <div>
              <h1>Setup</h1>
              <p className="lede">
                Fields, slots and prices, deposit rules, booking questions and
                membership plans. Changes show up straight away for customers.
              </p>
            </div>
            <button className="btn ghost sm" type="button" id="reset-cfg">
              Reset to sample setup
            </button>
          </div>
          <div id="setup-body" className="view"></div>
        </section>

        <section className="view" id="view-billing" hidden>
          <div>
            <h1>Plan and payments</h1>
            <p className="lede">
              Your PadangBooking subscription, and the bank account your
              customers pay into.
            </p>
          </div>
          <div className="plan-head" id="plan-head"></div>
          <div className="tier-grid" id="plan-cards"></div>
          <div className="panel">
            <h2>How customers pay you</h2>
            <p className="note" style={{ margin: "6px 0 0" }}>
              Customers pay deposits, balances and memberships by DuitNow QR or
              bank transfer, straight into this account. Cash and cards aren't
              taken.
            </p>
            <form className="row-form top" id="vp-form" noValidate></form>
          </div>
          <div className="panel">
            <h2>Subscription payments</h2>
            <div className="tbl-wrap" style={{ marginTop: "12px" }}>
              <table className="compact" id="pay-hist"></table>
            </div>
          </div>
          <div className="panel demo-tools">
            <h2>Demo controls</h2>
            <p className="note" style={{ margin: "6px 0 12px" }}>
              To show the trial reminders in a demo. These aren't part of the
              real product, and each one clears any subscription.
            </p>
            <div className="actions" id="demo-tools"></div>
          </div>
        </section>
      </main>

      <dialog className="dlg" id="pay-dlg">
        <div className="dlg-in" id="pay-body"></div>
      </dialog>
      <dialog className="dlg" id="alert-dlg">
        <div className="dlg-in" id="alert-body"></div>
      </dialog>
      <div className="lock" id="lock" hidden>
        <div className="panel lock-card" id="lock-card"></div>
      </div>
      <div className="toast" id="toast" hidden></div>
    </>
  );
}
