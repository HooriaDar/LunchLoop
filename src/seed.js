require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { User, StatusEvent, Bill } = require("./models");
const { dateKey } = require("./billing");

async function seed() {
  await mongoose.connect(
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/lunchloop",
  );
  const passwordHash = await bcrypt.hash("Lunch@123", 12);
  const admin = await User.findOneAndUpdate(
    { email: "admin@lunchloop.com" },
    {
      name: "Ayesha Khan",
      passwordHash,
      role: "admin",
      department: "Operations",
      lunchStatus: "OUT",
      active: true,
      mustChangePassword: false,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  const employee = await User.findOneAndUpdate(
    { email: "employee@lunchloop.com" },
    {
      name: "Hamza Ali",
      passwordHash,
      role: "employee",
      department: "Product",
      lunchStatus: "IN",
      active: true,
      mustChangePassword: false,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  if (!(await StatusEvent.exists({ user: employee._id }))) {
    await StatusEvent.create({
      user: employee._id,
      status: "IN",
      effectiveDate: dateKey(),
      changedBy: employee._id,
      note: "Joined office lunch",
    });
  }
  console.log(
    "Demo users ready: admin@lunchloop.com and employee@lunchloop.com / Lunch@123",
  );
  await mongoose.disconnect();
}
seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
