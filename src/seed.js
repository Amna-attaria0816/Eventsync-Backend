require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");
const Event = require("./models/Event");

const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

const makeSlots = (offsets, times, capacity) =>
  offsets.flatMap((o) => times.map((time) => ({ date: addDays(o), time, capacity })));

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const email = process.env.ADMIN_EMAIL || "admin@eventsync.com";
  const password = process.env.ADMIN_PASSWORD || "Admin@123";

  let admin = await User.findOne({ email });
  if (!admin) {
    admin = await User.create({ name: "EventSync Admin", email, password, role: "admin" });
    console.log(`Admin created: ${email}`);
  } else {
    console.log("Admin already exists");
  }

  if ((await Event.countDocuments()) === 0) {
    await Event.insertMany([
      {
        title: "React from Zero to Deployed",
        description: "A hands-on workshop where you build and ship a small React app in one afternoon.",
        category: "workshop",
        location: "Saylani IT Hub, Karachi",
        price: 0,
        slots: makeSlots([3, 4], ["10:00", "14:00"], 25),
        createdBy: admin._id,
      },
      {
        title: "Career Counselling Session",
        description: "One-to-one 30 minute session to plan your next career move with an industry mentor.",
        category: "appointment",
        location: "Online (Google Meet)",
        price: 500,
        slots: makeSlots([2, 3, 5], ["11:00", "12:00", "16:30"], 1),
        createdBy: admin._id,
      },
      {
        title: "Design Thinking for Developers",
        description: "A practical seminar on turning rough ideas into usable product flows.",
        category: "seminar",
        location: "Expo Centre, Karachi",
        price: 1000,
        slots: makeSlots([7], ["09:30", "13:00"], 80),
        createdBy: admin._id,
      },
      {
        title: "Founders Coffee Meetup",
        description: "Meet local founders, swap stories and find collaborators over coffee.",
        category: "meetup",
        location: "The Second Cup, Clifton",
        price: 0,
        slots: makeSlots([6], ["17:00"], 30),
        createdBy: admin._id,
      },
      {
        title: "Resume Review Clinic",
        description: "Get honest feedback on your resume and LinkedIn profile in a focused 20 minute slot.",
        category: "appointment",
        location: "Online (Zoom)",
        price: 0,
        slots: makeSlots([1, 2], ["15:00", "15:30", "16:00"], 1),
        createdBy: admin._id,
      },
    ]);
    console.log("Sample events created");
  }

  await mongoose.disconnect();
  console.log("Seed finished");
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
