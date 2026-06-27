const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cron = require("node-cron");
const ExcelJS = require("exceljs");
require("dotenv").config();
const { User, StatusEvent, Bill, Suggestion, Poll } = require("./models");
const { dateKey, billedDatesFor, generateBills } = require("./billing");

const app = express();
const secret = process.env.JWT_SECRET || "development-only-change-me";
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

async function auth(req, res, next) {
  try {
    req.user = jwt.verify(
      (req.headers.authorization || "").replace("Bearer ", ""),
      secret,
    );
    const allowedDuringRotation = ["/api/me", "/api/me/password"];
    if (!allowedDuringRotation.includes(req.path)) {
      const account = await User.findById(req.user.id)
        .select("mustChangePassword active")
        .lean();
      if (!account?.active)
        return res
          .status(401)
          .json({ message: "This account is no longer active." });
      if (account.mustChangePassword) {
        return res.status(403).json({
          code: "PASSWORD_CHANGE_REQUIRED",
          message: "Change your temporary password to continue.",
        });
      }
    }
    next();
  } catch {
    res.status(401).json({ message: "Please sign in again." });
  }
}
const admin = (req, res, next) =>
  req.user.role === "admin"
    ? next()
    : res.status(403).json({ message: "Admin access required." });
const safeUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  department: u.department,
  contact: u.contact || "",
  lunchStatus: u.lunchStatus,
  mustChangePassword: Boolean(u.mustChangePassword),
});
async function billWithActualDays(bill, options = {}) {
  const dates = await billedDatesFor(bill.user?._id || bill.user, bill.year, bill.month);
  const pricePerLunch = bill.pricePerLunch || Number(process.env.LUNCH_PRICE || 350);
  const amount = dates.length * pricePerLunch;
  if (options.persist && bill._id) {
    await Bill.updateOne(
      { _id: bill._id },
      {
        lunchDays: dates.length,
        pricePerLunch,
        amount,
        billedDates: dates,
      },
    );
  }
  return {
    ...bill,
    lunchDays: dates.length,
    pricePerLunch,
    amount,
    billedDates: dates,
  };
}

app.post("/api/auth/login", async (req, res) => {
  const user = await User.findOne({
    email: String(req.body.email || "").toLowerCase(),
    active: true,
  });
  if (
    !user ||
    !(await bcrypt.compare(req.body.password || "", user.passwordHash))
  )
    return res.status(401).json({ message: "Incorrect email or password." });
  const payload = { id: String(user._id), role: user.role };
  res.json({
    token: jwt.sign(payload, secret, { expiresIn: "7d" }),
    user: safeUser(user),
  });
});

app.get("/api/me", auth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: "User not found." });
  res.json(safeUser(user));
});

app.patch("/api/me/profile", auth, async (req, res) => {
  const name = String(req.body.name || "").trim();
  const contact = String(req.body.contact || "").trim();
  if (name.length < 2)
    return res.status(400).json({ message: "Please enter a valid name." });
  if (contact.length > 40)
    return res
      .status(400)
      .json({ message: "Contact must be under 40 characters." });
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { name, contact },
    { new: true, runValidators: true },
  );
  if (!user) return res.status(404).json({ message: "User not found." });
  res.json(safeUser(user));
});

app.patch("/api/me/password", auth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (
    !user ||
    !(await bcrypt.compare(req.body.currentPassword || "", user.passwordHash))
  ) {
    return res.status(400).json({ message: "Current password is incorrect." });
  }
  if (String(req.body.newPassword || "").length < 8) {
    return res
      .status(400)
      .json({ message: "New password must be at least 8 characters." });
  }
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  user.mustChangePassword = false;
  await user.save();
  res.json({
    message: "Password updated successfully.",
    mustChangePassword: false,
  });
});

app.patch("/api/me/status", auth, async (req, res) => {
  const status = req.body.status;
  if (!["IN", "OUT"].includes(status))
    return res.status(400).json({ message: "Status must be IN or OUT." });
  const user = await User.findById(req.user.id);
  if (user.lunchStatus === status)
    return res.status(409).json({ message: `You are already ${status}.` });
  user.lunchStatus = status;
  await user.save();
  await StatusEvent.create({
    user: user._id,
    status,
    effectiveDate: dateKey(),
    changedBy: user._id,
    note: req.body.note || "",
  });
  res.json(safeUser(user));
});

app.get("/api/me/calendar", auth, async (req, res) => {
  const now = new Date();
  const month = Number(req.query.month || now.getMonth() + 1);
  const year = Number(req.query.year || now.getFullYear());
  res.json({
    month,
    year,
    dates: await billedDatesFor(req.user.id, year, month),
  });
});
app.get("/api/me/history", auth, async (req, res) =>
  res.json(
    await StatusEvent.find({ user: req.user.id })
      .sort({ effectiveDate: -1, createdAt: -1 })
      .limit(50)
      .lean(),
  ),
);
app.get("/api/suggestions/mine", auth, async (req, res) => {
  res.json(
    await Suggestion.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  );
});
app.post("/api/suggestions", auth, async (req, res) => {
  const message = String(req.body.message || "").trim();
  if (message.length < 5 || message.length > 1000) {
    return res
      .status(400)
      .json({ message: "Suggestion must be between 5 and 1,000 characters." });
  }
  const suggestion = await Suggestion.create({ user: req.user.id, message });
  res.status(201).json(suggestion);
});
app.get("/api/polls", auth, async (req, res) => {
  const polls = await Poll.find({ active: true }).sort({ createdAt: -1 }).lean();
  res.json(
    polls.map((poll) => ({
      _id: poll._id,
      question: poll.question,
      createdAt: poll.createdAt,
      options: poll.options.map((option) => ({
        _id: option._id,
        text: option.text,
        selected: option.votes.some((id) => String(id) === req.user.id),
      })),
    })),
  );
});
app.post("/api/polls/:id/vote", auth, async (req, res) => {
  const poll = await Poll.findOne({ _id: req.params.id, active: true });
  if (!poll) return res.status(404).json({ message: "This poll is no longer active." });
  const option = poll.options.id(req.body.optionId);
  if (!option) return res.status(400).json({ message: "Choose a valid option." });
  poll.options.forEach((item) => {
    item.votes = item.votes.filter((id) => String(id) !== req.user.id);
  });
  option.votes.push(req.user.id);
  await poll.save();
  res.json({ message: "Your vote has been recorded." });
});
app.get("/api/bills", auth, async (req, res) => {
  const query = req.user.role === "admin" ? {} : { user: req.user.id };
  const bills = await Bill.find(query)
      .populate("user", "name email department")
      .sort({ year: -1, month: -1 })
      .lean();
  const actualBills = await Promise.all(bills.map(billWithActualDays));
  if (req.user.role === "admin") {
    actualBills.sort(
      (a, b) =>
        b.amount - a.amount ||
        b.year - a.year ||
        b.month - a.month ||
        String(a.user?.name || "").localeCompare(String(b.user?.name || "")),
    );
  }
  res.json(actualBills);
});

app.get("/api/admin/overview", auth, admin, async (req, res) => {
  const [employees, inCount, unpaid] = await Promise.all([
    User.countDocuments({ role: "employee", active: true }),
    User.countDocuments({ role: "employee", active: true, lunchStatus: "IN" }),
    Bill.aggregate([
      { $match: { status: "unpaid" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
  ]);
  res.json({
    employees,
    inCount,
    outCount: employees - inCount,
    unpaid: unpaid[0]?.total || 0,
  });
});
app.get("/api/admin/employees", auth, admin, async (req, res) =>
  res.json(
    await User.find({ role: "employee", active: true })
      .select("-passwordHash")
      .sort({ name: 1 })
      .lean(),
  ),
);
app.get("/api/admin/employees/:id/calendar", auth, admin, async (req, res) => {
  const now = new Date();
  const month = Number(req.query.month || now.getMonth() + 1);
  const year = Number(req.query.year || now.getFullYear());
  if (!(month >= 1 && month <= 12 && year >= 2020))
    return res.status(400).json({ message: "Invalid month or year." });
  const employee = await User.findOne({ _id: req.params.id, role: "employee" })
    .select("-passwordHash")
    .lean();
  if (!employee)
    return res.status(404).json({ message: "Employee not found." });
  const dates = await billedDatesFor(employee._id, year, month);
  res.json({ employee, month, year, dates, totalDays: dates.length });
});
app.post("/api/admin/employees", auth, admin, async (req, res) => {
  const { name, email, department, password } = req.body;
  if (!name || !email || !password || password.length < 8)
    return res.status(400).json({
      message: "Name, email and an 8+ character password are required.",
    });
  try {
    const user = await User.create({
      name,
      email,
      department,
      role: "employee",
      mustChangePassword: true,
      passwordHash: await bcrypt.hash(password, 12),
    });
    res.status(201).json(safeUser(user));
  } catch (e) {
    res.status(409).json({
      message:
        e.code === 11000 ? "That email is already registered." : e.message,
    });
  }
});
app.patch("/api/admin/employees/:id/status", auth, admin, async (req, res) => {
  if (!["IN", "OUT"].includes(req.body.status))
    return res.status(400).json({ message: "Invalid status." });
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: "employee" },
    { lunchStatus: req.body.status },
    { new: true },
  );
  if (!user) return res.status(404).json({ message: "Employee not found." });
  await StatusEvent.create({
    user: user._id,
    status: req.body.status,
    effectiveDate: dateKey(),
    changedBy: req.user.id,
    note: "Updated by admin",
  });
  res.json(safeUser(user));
});
app.delete("/api/admin/employees/:id", auth, admin, async (req, res) => {
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: "employee", active: true },
    { active: false, lunchStatus: "OUT" },
    { new: true },
  );
  if (!user) return res.status(404).json({ message: "Employee not found." });
  await StatusEvent.create({
    user: user._id,
    status: "OUT",
    effectiveDate: dateKey(),
    changedBy: req.user.id,
    note: "Employee removed by admin",
  });
  res.json({ message: `${user.name} was removed.` });
});
app.get("/api/admin/events", auth, admin, async (req, res) =>
  res.json(
    await StatusEvent.find()
      .populate("user changedBy", "name")
      .sort({ effectiveDate: -1, createdAt: -1 })
      .limit(100)
      .lean(),
  ),
);
app.get("/api/admin/suggestions", auth, admin, async (req, res) => {
  res.json(
    await Suggestion.find()
      .populate("user", "name email department")
      .sort({ createdAt: -1 })
      .lean(),
  );
});
app.patch(
  "/api/admin/suggestions/:id/reviewed",
  auth,
  admin,
  async (req, res) => {
    const suggestion = await Suggestion.findByIdAndUpdate(
      req.params.id,
      { status: "reviewed" },
      { new: true },
    );
    if (!suggestion)
      return res.status(404).json({ message: "Suggestion not found." });
    res.json(suggestion);
  },
);
app.get("/api/admin/polls", auth, admin, async (req, res) => {
  const polls = await Poll.find().sort({ createdAt: -1 }).lean();
  res.json(
    polls.map((poll) => {
      const options = poll.options.map((option) => ({
        _id: option._id,
        text: option.text,
        votes: option.votes.length,
      }));
      const totalVotes = options.reduce((sum, option) => sum + option.votes, 0);
      const highest = Math.max(0, ...options.map((option) => option.votes));
      return {
        _id: poll._id,
        question: poll.question,
        active: poll.active,
        createdAt: poll.createdAt,
        closedAt: poll.closedAt,
        totalVotes,
        options: options.map((option) => ({
          ...option,
          percentage: totalVotes ? Math.round((option.votes / totalVotes) * 100) : 0,
          winning: option.votes === highest && highest > 0,
        })),
      };
    }),
  );
});
app.post("/api/admin/polls", auth, admin, async (req, res) => {
  const question = String(req.body.question || "").trim();
  const options = Array.isArray(req.body.options)
    ? req.body.options.map((option) => String(option).trim()).filter(Boolean)
    : [];
  if (question.length < 5) return res.status(400).json({ message: "Enter a clear poll question." });
  if (options.length < 2 || options.length > 6) {
    return res.status(400).json({ message: "A poll needs between 2 and 6 options." });
  }
  const poll = await Poll.create({
    question,
    options: options.map((text) => ({ text, votes: [] })),
    createdBy: req.user.id,
  });
  res.status(201).json(poll);
});
app.patch("/api/admin/polls/:id/close", auth, admin, async (req, res) => {
  const poll = await Poll.findByIdAndUpdate(
    req.params.id,
    { active: false, closedAt: new Date() },
    { new: true },
  );
  if (!poll) return res.status(404).json({ message: "Poll not found." });
  res.json(poll);
});
async function monthlyExcelReport(req, res) {
  const month = Number(req.query.month);
  const year = Number(req.query.year);
  if (!(month >= 1 && month <= 12 && year >= 2020 && year <= 2100)) {
    return res.status(400).json({ message: "Choose a valid month and year." });
  }

  const employees = await User.find({ role: "employee" })
    .sort({ name: 1 })
    .lean();
  const price = Number(process.env.LUNCH_PRICE || 350);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "LunchLoop";
  workbook.created = new Date();
  const sheet = workbook.addWorksheet("Monthly lunch report", {
    views: [{ state: "frozen", ySplit: 4 }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1 },
  });
  const monthLabel = new Date(year, month - 1, 1).toLocaleString("en", {
    month: "long",
  });
  sheet.mergeCells("A1:F1");
  sheet.getCell("A1").value = `LunchLoop — ${monthLabel} ${year}`;
  sheet.getCell("A1").font = {
    size: 18,
    bold: true,
    color: { argb: "FFF1E3D3" },
  };
  sheet.getCell("A1").fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF690B22" },
  };
  sheet.getCell("A1").alignment = { vertical: "middle", horizontal: "left" };
  sheet.getRow(1).height = 32;
  sheet.mergeCells("A2:F2");
  sheet.getCell("A2").value =
    `Generated ${new Date().toLocaleString("en-PK")} · Amounts in PKR`;
  sheet.getCell("A2").font = { italic: true, color: { argb: "FF596D65" } };
  const headers = [
    "Employee name",
    "Employee ID",
    "Department",
    "Total days IN",
    "Rate per lunch",
    "Bill amount",
  ];
  sheet.getRow(4).values = headers;
  sheet.getRow(4).font = { bold: true, color: { argb: "FFF6F3EB" } };
  sheet.getRow(4).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1B4D3E" },
  };

  const reportRows = [];
  for (const employee of employees) {
    const dates = await billedDatesFor(employee._id, year, month);
    const bill = await Bill.findOne({ user: employee._id, month, year }).lean();
    const rate = bill?.pricePerLunch ?? price;
    const amount = dates.length * rate;
    reportRows.push({
      name: employee.name,
      id: String(employee._id),
      department: employee.department || "General",
      days: dates.length,
      rate,
      amount,
    });
  }
  reportRows.sort(
    (a, b) => b.amount - a.amount || a.name.localeCompare(b.name),
  );

  let rowNumber = 5;
  for (const reportRow of reportRows) {
    const row = sheet.getRow(rowNumber++);
    row.values = [
      reportRow.name,
      reportRow.id,
      reportRow.department,
      reportRow.days,
      reportRow.rate,
      reportRow.amount,
    ];
    row.getCell(5).numFmt = '"PKR" #,##0';
    row.getCell(6).numFmt = '"PKR" #,##0';
    if (row.number % 2 === 0)
      row.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF1E3D3" },
      };
  }
  const totalRow = sheet.getRow(rowNumber);
  totalRow.values = [
    "TOTAL",
    "",
    "",
    { formula: `SUM(D5:D${rowNumber - 1})` },
    "",
    { formula: `SUM(F5:F${rowNumber - 1})` },
  ];
  totalRow.font = { bold: true, color: { argb: "FF690B22" } };
  totalRow.getCell(6).numFmt = '"PKR" #,##0';
  sheet.columns = [
    { width: 26 },
    { width: 28 },
    { width: 20 },
    { width: 17 },
    { width: 18 },
    { width: 18 },
  ];
  sheet.eachRow((row, number) => {
    if (number >= 4) row.alignment = { vertical: "middle" };
  });

  const filename = `LunchLoop-${year}-${String(month).padStart(2, "0")}.xlsx`;
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  await workbook.xlsx.write(res);
  res.end();
}
app.get("/api/admin/exports/monthly.xlsx", auth, admin, monthlyExcelReport);
app.get("/api/admin/reports/monthly.xlsx", auth, admin, monthlyExcelReport);
app.post("/api/admin/bills/generate", auth, admin, async (req, res) => {
  const month = Number(req.body.month),
    year = Number(req.body.year);
  if (!(month >= 1 && month <= 12 && year >= 2020))
    return res.status(400).json({ message: "Choose a valid month and year." });
  res.json({ generated: await generateBills(year, month) });
});
app.patch("/api/admin/bills/:id/paid", auth, admin, async (req, res) => {
  const bill = await Bill.findById(req.params.id);
  if (!bill) return res.status(404).json({ message: "Bill not found." });
  const actual = await billWithActualDays(bill.toObject(), { persist: true });
  bill.lunchDays = actual.lunchDays;
  bill.pricePerLunch = actual.pricePerLunch;
  bill.amount = actual.amount;
  bill.billedDates = actual.billedDates;
  bill.status = "paid";
  bill.paidAt = new Date();
  bill.markedPaidBy = req.user.id;
  await bill.save();
  res.json(bill);
});

app.get("/api/health", (req, res) =>
  res.json({
    status: "ok",
    database:
      mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  }),
);
app.use("/api", (req, res) =>
  res.status(404).json({ message: "Route not found." }),
);
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Something went wrong." });
});

cron.schedule(
  "5 0 1 * *",
  async () => {
    const now = new Date();
    const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    await generateBills(previous.getFullYear(), previous.getMonth() + 1);
  },
  { timezone: process.env.TIMEZONE || "Asia/Karachi" },
);
const port = process.env.PORT || 3000;
mongoose
  .connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/lunchloop")
  .then(() =>
    app.listen(port, () =>
      console.log(`LunchLoop running at http://localhost:${port}`),
    ),
  )
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });
