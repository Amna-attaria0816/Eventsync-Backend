const mongoose = require("mongoose");

const slotSchema = new mongoose.Schema({
  date: { type: String, required: true },
  time: { type: String, required: true },
  capacity: { type: Number, required: true, min: 1, default: 1 },
  booked: { type: Number, default: 0, min: 0 },
});

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["workshop", "appointment", "seminar", "meetup"],
      default: "workshop",
    },
    location: { type: String, trim: true, default: "" },
    price: { type: Number, min: 0, default: 0 },
    image: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true },
    slots: [slotSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Event", eventSchema);
