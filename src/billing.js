const { User, StatusEvent, Bill } = require("./models");

const dateKey = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.TIMEZONE || "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

function monthBounds(year, month) {
  const pad = (n) => String(n).padStart(2, "0");
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    start: `${year}-${pad(month)}-01`,
    end: `${year}-${pad(month)}-${pad(last)}`,
    last,
  };
}

async function billedDatesFor(userId, year, month) {
  const { start, end, last } = monthBounds(year, month);
  const events = await StatusEvent.find({
    user: userId,
    effectiveDate: { $lte: end },
  })
    .sort({ effectiveDate: 1, createdAt: 1 })
    .lean();
  let status = "OUT";
  let cursor = 0;
  const billed = [];
  const today = dateKey();
  for (let day = 1; day <= last; day++) {
    const key = `${start.slice(0, 8)}${String(day).padStart(2, "0")}`;
    if (key > today) continue;
    while (cursor < events.length && events[cursor].effectiveDate <= key)
      status = events[cursor++].status;
    if (status === "IN") billed.push(key);
  }
  return billed;
}

async function generateBills(year, month) {
  const users = await User.find({ role: "employee", active: true });
  const price = Number(process.env.LUNCH_PRICE || 350);
  for (const user of users) {
    const dates = await billedDatesFor(user._id, year, month);
    await Bill.findOneAndUpdate(
      { user: user._id, year, month },
      {
        lunchDays: dates.length,
        pricePerLunch: price,
        amount: dates.length * price,
        billedDates: dates,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  return users.length;
}

module.exports = { dateKey, billedDatesFor, generateBills };
