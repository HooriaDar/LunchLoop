const $ = (s) => document.querySelector(s);
const state = {
  token: localStorage.getItem("token"),
  user: null,
  view: "home",
};
const savedTheme = localStorage.getItem("theme") || "light";
document.documentElement.dataset.theme = savedTheme;
const favicon = document.querySelector('link[rel="icon"]');
if (favicon) favicon.href = "/LunchLoop_icon_square_alt.png";
const money = (n) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(n || 0);
const monthName = (m) =>
  new Date(2025, m - 1, 1).toLocaleString("en", { month: "long" });
const fmt = (d) =>
  new Date(d).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const icon = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10M9 20v-6h6v6"/></svg>',
  calendar:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2"/></svg>',
  bills:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6m-6 4h6m-6 4h3"/></svg>',
  employees:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 20v-2.5A4.5 4.5 0 0 1 8 13h2a4.5 4.5 0 0 1 4.5 4.5V20M16 6.5a3 3 0 0 1 0 5.8M17 14a4 4 0 0 1 3.5 4V20"/></svg>',
  activity:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.5M4 4v4.5h4.5"/><path d="M12 7v5l3 2"/></svg>',
  settings:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/></svg>',
  suggestions:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14a3 3 0 0 1-3 3H9l-5 4v-4a3 3 0 0 1-2-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v7Z"/><path d="M7 9h10M7 13h6"/></svg>',
  polls:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V10m7 10V4m7 16v-7"/><path d="M3 20h18"/></svg>',
};

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed.");
  return data;
}
function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2400);
}
function initials(name) {
  return name
    .split(" ")
    .map((x) => x[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
function navItems() {
  if (state.user.mustChangePassword) return [["settings", "Set password"]];
  return state.user.role === "admin"
    ? [
        ["home", "Overview"],
        ["employees", "Employees"],
        ["bills", "Billing"],
        ["activity", "Activity"],
        ["suggestions", "Suggestions"],
        ["polls", "Polls"],
        ["settings", "Settings"],
      ]
    : [
        ["home", "Dashboard"],
        ["calendar", "My calendar"],
        ["bills", "My bills"],
        ["suggestions", "Suggestions"],
        ["polls", "Polls"],
        ["settings", "Settings"],
      ];
}
function navShortLabel(key, label) {
  return (
    {
      home: "Home",
      employees: "Team",
      bills: "Bills",
      activity: "Log",
      suggestions: "Ideas",
      polls: "Polls",
      settings: "Settings",
      calendar: "Calendar",
    }[key] || label
  );
}
function renderNav() {
  const html = navItems()
    .map(
      ([key, label]) =>
        `<button class="nav-btn ${state.view === key ? "active" : ""}" data-view="${key}" aria-label="${label}"><span class="nav-icon">${icon[key]}</span><span class="nav-text">${label}</span><span class="nav-short">${navShortLabel(key, label)}</span></button>`,
    )
    .join("");
  $("#nav").innerHTML = html;
  $("#bottom-nav").innerHTML = html;
  document.querySelectorAll("[data-view]").forEach(
    (b) =>
      (b.onclick = () => {
        state.view = b.dataset.view;
        render();
      }),
  );
}
function showApp() {
  if (state.user.mustChangePassword) state.view = "settings";
  $("#login").classList.add("hidden");
  $("#app").classList.remove("hidden");
  $("#avatar").textContent = initials(state.user.name);
  $("#greeting").textContent = `Hello, ${state.user.name.split(" ")[0]}`;
  $("#date-label").textContent = new Date().toLocaleDateString("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  renderNav();
  render();
}

$("#login-form").onsubmit = async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    const data = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(f)),
    });
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem("token", state.token);
    showApp();
  } catch (e) {
    toast(e.message);
  }
};
document.querySelectorAll("[data-demo]").forEach(
  (b) =>
    (b.onclick = () => {
      const f = $("#login-form");
      f.email.value =
        b.dataset.demo === "admin"
          ? "admin@lunchloop.com"
          : "employee@lunchloop.com";
      f.password.value = "Lunch@123";
    }),
);
$("#logout").onclick = logout;
$("#mobile-logout").onclick = logout;
function logout() {
  localStorage.removeItem("token");
  location.reload();
}

async function render() {
  renderNav();
  $("#content").innerHTML =
    '<div class="empty">Loading your lunch records…</div>';
  try {
    if (state.user.role === "admin") await renderAdmin();
    else await renderEmployee();
  } catch (e) {
    $("#content").innerHTML = `<div class="card empty">${e.message}</div>`;
  }
}
async function renderEmployee() {
  if (state.view === "home") return employeeHome();
  if (state.view === "calendar") return employeeCalendar();
  if (state.view === "settings") return settingsPage();
  if (state.view === "suggestions") return employeeSuggestions();
  if (state.view === "polls") return employeePolls();
  return employeeBills();
}
async function employeeHome() {
  const now = new Date(),
    [cal, bills, history] = await Promise.all([
      api(
        `/api/me/calendar?month=${now.getMonth() + 1}&year=${now.getFullYear()}`,
      ),
      api("/api/bills"),
      api("/api/me/history"),
    ]);
  const current = bills.find(
    (b) => b.month === now.getMonth() + 1 && b.year === now.getFullYear(),
  );
  $("#content").innerHTML =
    `<section class="hero"><div><span class="eyebrow light">CURRENT LUNCH STATUS</span><h1>You're ${state.user.lunchStatus}</h1><p>${state.user.lunchStatus === "IN" ? "Lunch is being counted until you switch OUT." : "No lunches are being counted right now."}</p></div><div class="status-ring"><b>${state.user.lunchStatus}</b></div></section>
  <div class="grid"><div class="card span-8 action-card"><div><h3>Taking office lunch?</h3><p class="muted">Your choice stays active until you change it.</p></div><div class="toggle"><button data-status="IN" class="${state.user.lunchStatus === "IN" ? "active" : ""}">IN</button><button data-status="OUT" class="${state.user.lunchStatus === "OUT" ? "active" : ""}">OUT</button></div></div>
  <div class="card span-4 metric"><h3>This month</h3><strong>${cal.dates.length} <small>lunches</small></strong><small>${money((current?.pricePerLunch || 350) * cal.dates.length)} projected</small></div>
  <div class="card span-7"><div class="section-head"><h3>${monthName(cal.month)} at a glance</h3><button class="link-btn" data-view-go="calendar">Full calendar →</button></div>${calendarHTML(cal.year, cal.month, cal.dates)}</div>
  <div class="card span-5"><h3>Recent changes</h3><div class="list">${
    history
      .slice(0, 4)
      .map(
        (h) =>
          `<div class="row" style="grid-template-columns:1fr auto"><div><b>Switched ${h.status}</b><small class="muted" style="display:block">${fmt(h.effectiveDate + "T12:00:00")}</small></div><span class="pill ${h.status.toLowerCase()}">${h.status}</span></div>`,
      )
      .join("") || '<div class="empty">No changes yet.</div>'
  }</div></div></div>`;
  document
    .querySelectorAll("[data-status]")
    .forEach((b) => (b.onclick = () => changeStatus(b.dataset.status)));
  document.querySelector("[data-view-go]").onclick = () => {
    state.view = "calendar";
    render();
  };
}
async function changeStatus(status) {
  if (status === state.user.lunchStatus) return;
  try {
    state.user = await api("/api/me/status", {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    toast(`You are now ${status}.`);
    render();
  } catch (e) {
    toast(e.message);
  }
}
function calendarHTML(year, month, dates) {
  const first = new Date(year, month - 1, 1),
    days = new Date(year, month, 0).getDate(),
    today = new Date(),
    cells = ["M", "T", "W", "T", "F", "S", "S"].map(
      (x) => `<div class="day head">${x}</div>`,
    );
  let offset = (first.getDay() + 6) % 7;
  for (let i = 0; i < offset; i++) cells.push("<div></div>");
  for (let d = 1; d <= days; d++) {
    const key = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push(
      `<div class="day ${dates.includes(key) ? "in" : ""} ${today.getFullYear() === year && today.getMonth() + 1 === month && today.getDate() === d ? "today" : ""}">${d}</div>`,
    );
  }
  return `<div class="calendar">${cells.join("")}</div>`;
}
async function employeeCalendar() {
  const now = new Date(),
    cal = await api(
      `/api/me/calendar?month=${now.getMonth() + 1}&year=${now.getFullYear()}`,
    );
  $("#content").innerHTML =
    `<div class="section-head"><div><span class="eyebrow">YOUR RECORD</span><h2>${monthName(cal.month)} ${cal.year}</h2></div><span class="pill in">${cal.dates.length} lunches</span></div><div class="card">${calendarHTML(cal.year, cal.month, cal.dates)}<p class="muted" style="margin:22px 0 0">Highlighted dates are included in your lunch count. Your persistent IN/OUT changes determine this record.</p></div>`;
}
async function employeeBills() {
  const bills = await api("/api/bills");
  $("#content").innerHTML =
    `<div class="section-head"><div><span class="eyebrow">FULL TRANSPARENCY</span><h2>Bill history</h2></div></div><div class="card billing-table"><div class="row header bill-row employee-bill-row"><span>Period</span><span>Lunches</span><span>Rate</span><span>Total</span><span>Status</span></div>${bills.map((b) => `<div class="row bill-row employee-bill-row"><b>${monthName(b.month)} ${b.year}</b><span>${b.lunchDays} days</span><span>${money(b.pricePerLunch)}</span><b>${money(b.amount)}</b><span class="pill ${b.status}">${b.status}</span></div>`).join("") || '<div class="empty">No bills generated yet.</div>'}</div>`;
}

async function renderAdmin() {
  if (state.view === "home") return adminHome();
  if (state.view === "employees") return adminEmployees();
  if (state.view === "bills") return adminBills();
  if (state.view === "settings") return settingsPage();
  if (state.view === "suggestions") return adminSuggestions();
  if (state.view === "polls") return adminPolls();
  return adminActivity();
}
async function adminHome() {
  const [o, employees, bills] = await Promise.all([
    api("/api/admin/overview"),
    api("/api/admin/employees"),
    api("/api/bills"),
  ]);
  $("#content").innerHTML =
    `<div class="admin-hero"><span class="eyebrow light">TODAY'S LUNCH PULSE</span><h1>${o.inCount} employees are in for lunch</h1></div><div class="grid"><div class="card span-4 metric"><h3>Active employees</h3><strong>${o.employees}</strong><small>enrolled in LunchLoop</small></div><div class="card span-4 metric"><h3>Lunches today</h3><strong>${o.inCount}</strong><small>${o.outCount} currently out</small></div><div class="card span-4 metric"><h3>Outstanding</h3><strong>${money(o.unpaid)}</strong><small>across unpaid bills</small></div><div class="card span-7"><div class="section-head"><h3>Who's in today</h3><button class="link-btn" data-go="employees">Manage all →</button></div>${peopleRows(employees.filter((e) => e.lunchStatus === "IN").slice(0, 5))}</div><div class="card span-5"><h3>Recent bills</h3>${
      bills
        .slice(0, 5)
        .map(
          (b) =>
            `<div class="row" style="grid-template-columns:1fr auto"><div><b>${b.user?.name}</b><small class="muted" style="display:block">${monthName(b.month)} · ${b.lunchDays} lunches</small></div><span class="pill ${b.status}">${b.status}</span></div>`,
        )
        .join("") || '<div class="empty">No bills yet.</div>'
    }</div></div>`;
  const go = document.querySelector("[data-go]");
  if (go)
    go.onclick = () => {
      state.view = "employees";
      render();
    };
}
function peopleRows(list) {
  return `<div class="list">${list.map((e) => `<div class="row" style="grid-template-columns:1.6fr 1fr auto"><div class="person"><span class="person-dot">${initials(e.name)}</span><div><b>${e.name}</b><small class="muted" style="display:block">${e.email}</small></div></div><span>${e.department}</span><span class="pill ${e.lunchStatus.toLowerCase()}">${e.lunchStatus}</span></div>`).join("") || '<div class="empty">Nobody is in right now.</div>'}</div>`;
}
async function adminEmployees() {
  const employees = await api("/api/admin/employees");
  $("#content").innerHTML =
    `<div class="section-head"><div><span class="eyebrow">YOUR TEAM</span><h2>Employees</h2></div><button class="primary" id="add-employee">+ Add employee</button></div><div class="card employee-table"><div class="row header"><span>Employee</span><span>Department</span><span>Status</span><span>Joined</span><span>Actions</span></div>${employees.map((e) => `<div class="row employee-row" data-employee="${e._id}"><div class="person"><span class="person-dot">${initials(e.name)}</span><div><b>${e.name}</b><small class="muted">${e.email}</small></div></div><span>${e.department}</span><span class="pill ${e.lunchStatus.toLowerCase()}">${e.lunchStatus}</span><span>${fmt(e.createdAt)}</span><div class="employee-actions"><button class="details-action" data-details="${e._id}">View details</button><button class="status-action" data-id="${e._id}" data-next="${e.lunchStatus === "IN" ? "OUT" : "IN"}">Set ${e.lunchStatus === "IN" ? "OUT" : "IN"}</button><button class="icon-danger" data-delete="${e._id}" data-name="${escapeHtml(e.name)}" title="Remove ${escapeHtml(e.name)}">×</button></div></div>`).join("")}</div>`;
  $("#add-employee").onclick = employeeModal;
  document.querySelectorAll("[data-details]").forEach(
    (button) =>
      (button.onclick = (event) => {
        event.stopPropagation();
        employeeDetails(button.dataset.details);
      }),
  );
  document.querySelectorAll(".employee-row").forEach(
    (row) =>
      (row.onclick = (event) => {
        if (!event.target.closest("button"))
          employeeDetails(row.dataset.employee);
      }),
  );
  document.querySelectorAll("[data-next]").forEach(
    (b) =>
      (b.onclick = async (event) => {
        event.stopPropagation();
        try {
          await api(`/api/admin/employees/${b.dataset.id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status: b.dataset.next }),
          });
          toast("Status updated.");
          render();
        } catch (e) {
          toast(e.message);
        }
      }),
  );
}
async function employeeDetails(employeeId, month, year) {
  const now = new Date();
  month = month || now.getMonth() + 1;
  year = year || now.getFullYear();
  try {
    const data = await api(
      `/api/admin/employees/${employeeId}/calendar?month=${month}&year=${year}`,
    );
    const employee = data.employee;
    const previous = new Date(year, month - 2, 1);
    const next = new Date(year, month, 1);
    $("#content").innerHTML =
      `<div class="section-head"><button class="secondary back-button" id="back-employees">Employees</button></div><div class="employee-detail-head card"><div class="person"><span class="person-dot large">${initials(employee.name)}</span><div><h2>${employee.name}</h2><p class="muted">${employee.email} · ${employee.department}${employee.contact ? ` · ${employee.contact}` : ""}</p></div></div><span class="pill ${employee.lunchStatus.toLowerCase()}">${employee.lunchStatus} now</span></div><div class="grid"><div class="card span-8"><div class="calendar-toolbar"><button class="secondary" id="previous-month">‹</button><div><span class="eyebrow">LUNCH RECORD</span><h2>${monthName(month)} ${year}</h2></div><button class="secondary" id="next-month">›</button></div>${calendarHTML(year, month, data.dates)}<div class="calendar-legend"><span><i class="legend-in"></i> IN — lunch charged</span><span><i class="legend-out"></i> OUT — not charged</span></div></div><div class="card span-4 month-total"><span class="eyebrow">MONTH TOTAL</span><strong>${data.totalDays}</strong><h3>days IN</h3><p class="muted">These are the shaded dates included in ${employee.name.split(" ")[0]}'s monthly lunch count.</p></div></div>`;
    $("#back-employees").onclick = adminEmployees;
    $("#previous-month").onclick = () =>
      employeeDetails(
        employeeId,
        previous.getMonth() + 1,
        previous.getFullYear(),
      );
    $("#next-month").onclick = () =>
      employeeDetails(employeeId, next.getMonth() + 1, next.getFullYear());
  } catch (error) {
    toast(error.message);
  }
}
function employeeModal() {
  document.body.insertAdjacentHTML(
    "beforeend",
    `<div class="modal-backdrop"><form class="modal" id="employee-form"><h2>Add employee</h2><p class="muted">Create their secure LunchLoop account.</p><label>Full name<input name="name" required></label><label>Work email<input name="email" type="email" required></label><label>Department<input name="department" required></label><label>Temporary password<input name="password" type="password" minlength="8" required></label><div class="modal-actions"><button class="secondary" type="button" id="cancel">Cancel</button><button class="primary">Create account</button></div></form></div>`,
  );
  $("#cancel").onclick = () => $(".modal-backdrop").remove();
  $("#employee-form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api("/api/admin/employees", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(new FormData(e.target))),
      });
      $(".modal-backdrop").remove();
      toast("Employee added.");
      render();
    } catch (e) {
      toast(e.message);
    }
  };
}
async function adminBills() {
  const bills = await api("/api/bills");
  const now = new Date();
  $("#content").innerHTML =
    `<div class="section-head"><div><span class="eyebrow">MONTHLY LEDGER</span><h2>Billing</h2></div><div class="head-actions"><button class="secondary export-action" id="export-excel">Export Excel</button><button class="primary" id="generate">Generate last month</button></div></div><div class="card billing-table"><div class="row header bill-row admin-bill-row"><span>Employee</span><span>Period</span><span>Lunches</span><span>Total</span><span>Status</span></div>${bills.map((b) => `<div class="row bill-row admin-bill-row"><div class="person"><span class="person-dot">${initials(b.user?.name || "?")}</span><b>${b.user?.name}</b></div><span>${monthName(b.month)} ${b.year}</span><span>${b.lunchDays} × ${money(b.pricePerLunch)}</span><b>${money(b.amount)}</b>${Number(b.amount) > 0 && b.status === "unpaid" ? `<button class="link-btn" data-paid="${b._id}">Mark paid</button>` : Number(b.amount) === 0 ? `<span class="pill paid">${money(0)}</span>` : `<span class="pill paid">paid</span>`}</div>`).join("") || '<div class="empty">No bills yet. Generate last month to begin.</div>'}</div>`;
  $("#export-excel").onclick = exportExcelModal;
  $("#generate").onclick = async () => {
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    try {
      const r = await api("/api/admin/bills/generate", {
        method: "POST",
        body: JSON.stringify({
          month: prev.getMonth() + 1,
          year: prev.getFullYear(),
        }),
      });
      toast(`${r.generated} bills generated.`);
      render();
    } catch (e) {
      toast(e.message);
    }
  };
  document.querySelectorAll("[data-paid]").forEach(
    (b) =>
      (b.onclick = async () => {
        await api(`/api/admin/bills/${b.dataset.paid}/paid`, {
          method: "PATCH",
        });
        toast("Payment confirmed.");
        render();
      }),
  );
}
function exportExcelModal() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  document.body.insertAdjacentHTML(
    "beforeend",
    `<div class="modal-backdrop"><form class="modal" id="export-form"><div class="export-icon">⇩</div><h2>Export monthly report</h2><p class="muted">Choose any month to download an Excel workbook containing every employee's total IN days and bill.</p><label>Report month<input name="period" type="month" value="${defaultMonth}" required></label><div class="modal-actions"><button class="secondary" type="button" id="cancel-export">Cancel</button><button class="primary">Download .xlsx</button></div></form></div>`,
  );
  $("#cancel-export").onclick = () => $(".modal-backdrop").remove();
  $("#export-form").onsubmit = async (event) => {
    event.preventDefault();
    const [year, month] = event.target.period.value.split("-");
    const submit = event.target.querySelector("button.primary");
    submit.disabled = true;
    submit.textContent = "Preparing…";
    try {
      const response = await fetch(
        `/api/admin/exports/monthly.xlsx?month=${Number(month)}&year=${Number(year)}`,
        { headers: { Authorization: `Bearer ${state.token}` } },
      );
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Export failed.");
      }
      const blob = await response.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `LunchLoop-${year}-${month}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
      $(".modal-backdrop").remove();
      toast("Excel report downloaded.");
    } catch (error) {
      toast(error.message);
      submit.disabled = false;
      submit.textContent = "Download .xlsx";
    }
  };
}
async function adminActivity() {
  const events = await api("/api/admin/events");
  $("#content").innerHTML =
    `<div class="section-head"><div><span class="eyebrow">AUDIT TRAIL</span><h2>Status activity</h2></div></div><div class="card activity-table"><div class="row header activity-row"><span>Employee</span><span>Change</span><span>Effective</span><span>Changed by</span></div>${events.map((e) => `<div class="row activity-row"><div class="person"><span class="person-dot">${initials(e.user?.name || "?")}</span><b>${e.user?.name}</b></div><span class="pill ${e.status.toLowerCase()}">${e.status}</span><span>${fmt(e.effectiveDate + "T12:00:00")}</span><span>${e.changedBy?.name}</span></div>`).join("") || '<div class="empty">No activity yet.</div>'}</div>`;
}

async function employeeSuggestions() {
  const suggestions = await api("/api/suggestions/mine");
  $("#content").innerHTML =
    `<div class="section-head"><div><span class="eyebrow">YOUR VOICE MATTERS</span><h2>Suggestion box</h2></div></div><div class="suggestion-layout"><form class="card suggestion-form" id="suggestion-form"><div class="suggestion-mark">✦</div><h3>Share an idea</h3><p class="muted">Tell the office team how lunch service could be better. Be as specific as you like.</p><label>Your suggestion<textarea name="message" maxlength="1000" minlength="5" placeholder="I suggest…" required></textarea></label><div class="form-foot"><small class="muted"><span id="suggestion-count">0</span>/1000</small><button class="primary">Submit suggestion</button></div></form><div class="card"><h3>My recent suggestions</h3><div class="suggestion-list">${suggestions.map((item) => `<article class="suggestion-item"><p>${escapeHtml(item.message)}</p><footer><span>${fmt(item.createdAt)}</span><span class="pill ${item.status === "reviewed" ? "paid" : "out"}">${item.status}</span></footer></article>`).join("") || '<div class="empty">You have not submitted any suggestions yet.</div>'}</div></div></div>`;
  const textarea = $("#suggestion-form textarea");
  textarea.oninput = () =>
    ($("#suggestion-count").textContent = textarea.value.length);
  $("#suggestion-form").onsubmit = async (event) => {
    event.preventDefault();
    const button = event.target.querySelector("button");
    button.disabled = true;
    try {
      await api("/api/suggestions", {
        method: "POST",
        body: JSON.stringify({ message: textarea.value }),
      });
      toast("Suggestion submitted. Thank you.");
      employeeSuggestions();
    } catch (error) {
      toast(error.message);
      button.disabled = false;
    }
  };
}

async function adminSuggestions() {
  const suggestions = await api("/api/admin/suggestions");
  const newCount = suggestions.filter((item) => item.status === "new").length;
  $("#content").innerHTML =
    `<div class="section-head"><div><span class="eyebrow">TEAM FEEDBACK</span><h2>Suggestions</h2></div><span class="pill ${newCount ? "unpaid" : "paid"}">${newCount} new</span></div><div class="admin-suggestions">${suggestions.map((item) => `<article class="card suggestion-admin-card"><header><div class="person"><span class="person-dot">${initials(item.user?.name || "?")}</span><div><b>${escapeHtml(item.user?.name || "Removed employee")}</b><small class="muted">${escapeHtml(item.user?.department || "")}</small></div></div><span class="pill ${item.status === "reviewed" ? "paid" : "unpaid"}">${item.status}</span></header><p>${escapeHtml(item.message)}</p><footer><small class="muted">${fmt(item.createdAt)} · ${escapeHtml(item.user?.email || "")}</small>${item.status === "new" ? `<button class="secondary" data-reviewed="${item._id}">Mark reviewed</button>` : ""}</footer></article>`).join("") || '<div class="card empty">No suggestions have been submitted yet.</div>'}</div>`;
  document.querySelectorAll("[data-reviewed]").forEach(
    (button) =>
      (button.onclick = async () => {
        try {
          await api(
            `/api/admin/suggestions/${button.dataset.reviewed}/reviewed`,
            { method: "PATCH" },
          );
          toast("Marked as reviewed.");
          adminSuggestions();
        } catch (error) {
          toast(error.message);
        }
      }),
  );
}

async function employeePolls() {
  const polls = await api("/api/polls");
  $("#content").innerHTML = `<div class="section-head"><div><span class="eyebrow">TEAM DECISIONS</span><h2>Menu polls</h2></div></div><div class="poll-grid">${polls.map((poll) => `<form class="card poll-card" data-poll-form="${poll._id}"><header><span class="poll-icon">✓</span><small class="muted">Posted ${fmt(poll.createdAt)}</small></header><h3>${escapeHtml(poll.question)}</h3><div class="vote-options">${poll.options.map((option) => `<label class="vote-option ${option.selected ? "selected" : ""}"><input type="radio" name="optionId" value="${option._id}" ${option.selected ? "checked" : ""}><span>${escapeHtml(option.text)}</span><i></i></label>`).join("")}</div><button class="primary wide poll-submit">${poll.options.some((option) => option.selected) ? "Update my vote" : "Submit my vote"}</button></form>`).join("") || '<div class="card empty">There are no active polls right now.</div>'}</div>`;
  document.querySelectorAll("[data-poll-form]").forEach((form) => {
    form.onchange = () => form.querySelectorAll(".vote-option").forEach((label) => label.classList.toggle("selected", label.querySelector("input").checked));
    form.onsubmit = async (event) => {
      event.preventDefault();
      const optionId = new FormData(form).get("optionId");
      if (!optionId) return toast("Choose an option first.");
      const button = form.querySelector("button"); button.disabled = true;
      try { const result = await api(`/api/polls/${form.dataset.pollForm}/vote`, { method: "POST", body: JSON.stringify({ optionId }) }); toast(result.message); employeePolls(); }
      catch (error) { toast(error.message); button.disabled = false; }
    };
  });
}

async function adminPolls() {
  const polls = await api("/api/admin/polls");
  $("#content").innerHTML = `<div class="section-head"><div><span class="eyebrow">COLLECTIVE CHOICE</span><h2>Menu polls</h2></div><button class="primary" id="create-poll">+ Create poll</button></div><div class="admin-polls">${polls.map((poll) => `<article class="card poll-results"><header><div><span class="pill ${poll.active ? "in" : "out"}">${poll.active ? "active" : "closed"}</span><h3>${escapeHtml(poll.question)}</h3></div><strong>${poll.totalVotes}<small> votes</small></strong></header><div class="result-options">${poll.options.map((option) => `<div class="result-option ${option.winning ? "winner" : ""}"><div><span>${escapeHtml(option.text)}${option.winning ? " · leading" : ""}</span><b>${option.votes} (${option.percentage}%)</b></div><div class="result-track"><i style="width:${option.percentage}%"></i></div></div>`).join("")}</div><footer><small class="muted">Created ${fmt(poll.createdAt)}</small>${poll.active ? `<button class="secondary" data-close-poll="${poll._id}">Close voting</button>` : ""}</footer></article>`).join("") || '<div class="card empty">Create your first poll to collect menu preferences.</div>'}</div>`;
  $("#create-poll").onclick = pollModal;
  document.querySelectorAll("[data-close-poll]").forEach((button) => button.onclick = async () => {
    const confirmed = await confirmAction({ title: "Close this poll?", message: "Employees will no longer be able to vote or change their choice.", confirmLabel: "Close voting" });
    if (!confirmed) return;
    try { await api(`/api/admin/polls/${button.dataset.closePoll}/close`, { method: "PATCH" }); toast("Poll closed."); adminPolls(); }
    catch (error) { toast(error.message); }
  });
}

function pollModal() {
  document.body.insertAdjacentHTML("beforeend", `<div class="modal-backdrop"><form class="modal poll-modal" id="poll-form"><h2>Create a menu poll</h2><p class="muted">Ask one clear question and add between two and six choices.</p><label>Question<input name="question" placeholder="Which Friday lunch should we add?" minlength="5" required></label><div class="poll-option-inputs"><label>Option 1<input name="option" placeholder="Chicken biryani" required></label><label>Option 2<input name="option" placeholder="Pasta" required></label><label>Option 3<input name="option" placeholder="Optional"></label><label>Option 4<input name="option" placeholder="Optional"></label><label>Option 5<input name="option" placeholder="Optional"></label><label>Option 6<input name="option" placeholder="Optional"></label></div><div class="modal-actions"><button class="secondary" type="button" id="cancel-poll">Cancel</button><button class="primary">Publish poll</button></div></form></div>`);
  $("#cancel-poll").onclick = () => $(".modal-backdrop").remove();
  $("#poll-form").onsubmit = async (event) => {
    event.preventDefault();
    const data = new FormData(event.target);
    const options = data.getAll("option").map((option) => option.trim()).filter(Boolean);
    try { await api("/api/admin/polls", { method: "POST", body: JSON.stringify({ question: data.get("question"), options }) }); $(".modal-backdrop").remove(); toast("Poll published."); adminPolls(); }
    catch (error) { toast(error.message); }
  };
}

function settingsPage() {
  const theme = document.documentElement.dataset.theme || "light";
  $("#content").innerHTML =
    `${state.user.mustChangePassword ? '<div class="password-required"><span>!</span><div><b>Create your permanent password</b><p>Your administrator gave you a temporary password. Change it now to unlock LunchLoop.</p></div></div>' : ""}<div class="section-head"><div><span class="eyebrow">PERSONAL PREFERENCES</span><h2>${state.user.mustChangePassword ? "Secure your account" : "Settings"}</h2></div></div>
  <div class="settings-grid ${state.user.mustChangePassword ? "forced-password" : ""}">
    <form class="card" id="profile-form"><h3>Profile details</h3><p class="muted">Keep your office information up to date.</p>
      <label>Full name<input name="name" value="${escapeHtml(state.user.name)}" required minlength="2"></label>
      <label>Email address<input value="${escapeHtml(state.user.email)}" disabled><small class="field-note">Contact an administrator to change your login email.</small></label>
      <label>Contact number<input name="contact" value="${escapeHtml(state.user.contact || "")}" placeholder="e.g. +92 300 1234567"></label>
      <button class="primary form-submit">Save profile</button>
    </form>
    <div class="settings-stack">
      <form class="card" id="password-form"><h3>Change password</h3><p class="muted">Use at least eight characters.</p>
        <label>Current password<input name="currentPassword" type="password" required></label>
        <label>New password<input name="newPassword" type="password" minlength="8" required></label>
        <button class="primary form-submit">Update password</button>
      </form>
      <div class="card"><h3>Appearance</h3><p class="muted">Choose how LunchLoop looks on this device.</p>
        <div class="theme-options"><button class="theme-choice ${theme === "light" ? "active" : ""}" data-theme-choice="light"><span>☀</span><b>Light</b></button><button class="theme-choice ${theme === "dark" ? "active" : ""}" data-theme-choice="dark"><span>☾</span><b>Dark</b></button></div>
      </div>
    </div>
  </div>`;
  $("#profile-form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      state.user = await api("/api/me/profile", {
        method: "PATCH",
        body: JSON.stringify(Object.fromEntries(new FormData(e.target))),
      });
      $("#greeting").textContent = `Hello, ${state.user.name.split(" ")[0]}`;
      $("#avatar").textContent = initials(state.user.name);
      toast("Profile saved.");
    } catch (error) {
      toast(error.message);
    }
  };
  $("#password-form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      const result = await api("/api/me/password", {
        method: "PATCH",
        body: JSON.stringify(Object.fromEntries(new FormData(e.target))),
      });
      e.target.reset();
      toast(result.message);
      if (state.user.mustChangePassword) {
        state.user.mustChangePassword = false;
        state.view = "home";
        renderNav();
        render();
      }
    } catch (error) {
      toast(error.message);
    }
  };
  document.querySelectorAll("[data-theme-choice]").forEach(
    (button) =>
      (button.onclick = () => {
        document.documentElement.dataset.theme = button.dataset.themeChoice;
        localStorage.setItem("theme", button.dataset.themeChoice);
        if (favicon) favicon.href = "/LunchLoop_icon_square_alt.png";
        settingsPage();
      }),
  );
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>'"]/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[
        char
      ],
  );
}

async function recolorLogo(source) {
  const image = new Image();
  image.src = source;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const colors = [
    { from: [96, 116, 86], to: [134, 155, 126] },
    { from: [240, 223, 199], to: [246, 243, 235] },
    { from: [192, 109, 73], to: [201, 202, 172] },
    { from: [132, 33, 31], to: [127, 32, 32] },
  ];
  for (let i = 0; i < pixels.data.length; i += 4) {
    if (pixels.data[i + 3] === 0) continue;
    const nearest = colors.reduce(
      (best, color) => {
        const distance =
          (pixels.data[i] - color.from[0]) ** 2 +
          (pixels.data[i + 1] - color.from[1]) ** 2 +
          (pixels.data[i + 2] - color.from[2]) ** 2;
        return distance < best.distance ? { color, distance } : best;
      },
      { color: colors[0], distance: Infinity },
    ).color;
    pixels.data[i] = nearest.to[0];
    pixels.data[i + 1] = nearest.to[1];
    pixels.data[i + 2] = nearest.to[2];
  }
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL("image/png");
}

async function applyBrandPalette() {
  try {
    const [horizontal, square] = await Promise.all([
      recolorLogo("/LunchLoop_logo_horizontal.png"),
      recolorLogo("/LunchLoop_icon_square.png"),
    ]);
    document
      .querySelectorAll(".brand-logo-wide")
      .forEach((logo) => (logo.src = horizontal));
    const favicon = document.querySelector('link[rel="icon"]');
    if (favicon) favicon.href = square;
  } catch (error) {
    console.warn("Logo palette could not be applied.", error);
  }
}

function confirmAction({ title, message, confirmLabel, danger = false }) {
  return new Promise((resolve) => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<div class="modal-backdrop"><div class="modal confirm-modal"><div class="confirm-icon ${danger ? "danger-bg" : ""}">${danger ? "!" : "✓"}</div><h2>${title}</h2><p class="muted">${message}</p><div class="modal-actions"><button class="secondary" data-confirm="no">Cancel</button><button class="primary ${danger ? "danger-button" : ""}" data-confirm="yes">${confirmLabel}</button></div></div></div>`,
    );
    document.querySelectorAll("[data-confirm]").forEach(
      (button) =>
        (button.onclick = () => {
          const answer = button.dataset.confirm === "yes";
          $(".modal-backdrop").remove();
          resolve(answer);
        }),
    );
  });
}

const employeeActionObserver = new MutationObserver(() => {
  document.querySelectorAll("[data-next]").forEach((statusButton) => {
    if (statusButton.parentElement.querySelector("[data-delete]")) return;
    const row = statusButton.closest(".row");
    const name =
      row?.querySelector(".person b")?.textContent || "this employee";
    const removeButton = document.createElement("button");
    removeButton.className = "icon-danger";
    removeButton.dataset.delete = statusButton.dataset.id;
    removeButton.dataset.name = name;
    removeButton.title = "Remove employee";
    removeButton.textContent = "×";
    statusButton.insertAdjacentElement("afterend", removeButton);
  });
});
employeeActionObserver.observe($("#content"), {
  childList: true,
  subtree: true,
});

document.addEventListener(
  "click",
  async (event) => {
    const removeButton = event.target.closest("[data-delete]");
    if (removeButton) {
      const confirmed = await confirmAction({
        title: "Remove employee?",
        message: `${removeButton.dataset.name} will lose access. Their historical bills and audit trail will remain intact.`,
        confirmLabel: "Remove employee",
        danger: true,
      });
      if (!confirmed) return;
      try {
        const result = await api(
          `/api/admin/employees/${removeButton.dataset.delete}`,
          { method: "DELETE" },
        );
        toast(result.message);
        render();
      } catch (error) {
        toast(error.message);
      }
    }
  },
  true,
);

document.addEventListener(
  "click",
  async (event) => {
    const paidButton = event.target.closest("[data-paid]");
    if (!paidButton) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const row = paidButton.closest(".row");
    const employee =
      row?.querySelector(".person b")?.textContent || "this employee";
    const amount = row?.querySelector(":scope > b")?.textContent || "this bill";
    const confirmed = await confirmAction({
      title: "Confirm payment",
      message: `You are about to mark ${employee}'s ${amount} bill as paid. Proceed?`,
      confirmLabel: "Yes, mark paid",
    });
    if (!confirmed) return;
    try {
      await api(`/api/admin/bills/${paidButton.dataset.paid}/paid`, {
        method: "PATCH",
      });
      toast(`${employee}'s bill is now paid.`);
      render();
    } catch (error) {
      toast(error.message);
    }
  },
  true,
);

(async function init() {
  if (!state.token) return;
  try {
    state.user = await api("/api/me");
    showApp();
  } catch {
    localStorage.removeItem("token");
  }
})();
