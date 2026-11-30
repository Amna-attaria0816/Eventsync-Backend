const Booking = require("../models/Booking");
const Event = require("../models/Event");
const User = require("../models/User");

const INACTIVE = ["rejected", "cancelled"];
const STATUSES = ["pending", "approved", "rejected", "completed", "cancelled"];

const isActive = (status) => !INACTIVE.includes(status);

const adjustSlot = async (booking, delta) => {
  const event = await Event.findById(booking.event);
  if (!event) return;
  const slot = event.slots.id(booking.slotId);
  if (!slot) return;
  slot.booked = Math.max(0, slot.booked + delta);
  await event.save();
};

exports.createBooking = async (req, res, next) => {
  try {
    const { eventId, slotId, note } = req.body;

    const event = await Event.findById(eventId);
    if (!event || !event.isActive) return res.status(404).json({ message: "Event not found" });

    if (String(event.createdBy) === String(req.user._id)) {
      return res.status(400).json({ message: "You are hosting this event, so you cannot book it" });
    }

    const slot = event.slots.id(slotId);
    if (!slot) return res.status(404).json({ message: "Time slot not found" });

    const today = new Date().toISOString().slice(0, 10);
    if (slot.date < today) return res.status(400).json({ message: "This slot has already passed" });
    if (slot.booked >= slot.capacity) {
      return res.status(400).json({ message: "This slot is fully booked" });
    }

    const duplicate = await Booking.findOne({
      user: req.user._id,
      event: event._id,
      slotId,
      status: { $nin: INACTIVE },
    });
    if (duplicate) return res.status(400).json({ message: "You have already booked this slot" });

    slot.booked += 1;
    await event.save();

    const booking = await Booking.create({
      user: req.user._id,
      event: event._id,
      slotId,
      slotDate: slot.date,
      slotTime: slot.time,
      note,
    });

    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
};

exports.getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate("event", "title category location price")
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
};

exports.cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (!["pending", "approved"].includes(booking.status)) {
      return res.status(400).json({ message: `A ${booking.status} booking cannot be cancelled` });
    }
    booking.status = "cancelled";
    await booking.save();
    await adjustSlot(booking, -1);
    res.json(booking);
  } catch (err) {
    next(err);
  }
};

exports.getAllBookings = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const bookings = await Booking.find(filter)
      .populate("user", "name email phone")
      .populate("event", "title category")
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
};

exports.getOrganizerBookings = async (req, res, next) => {
  try {
    const events = await Event.find({ createdBy: req.user._id }).select("_id");
    const filter = { event: { $in: events.map((e) => e._id) } };
    if (req.query.status) filter.status = req.query.status;
    const bookings = await Booking.find(filter)
      .populate("user", "name email phone")
      .populate("event", "title category")
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
};

exports.updateBookingStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status)) return res.status(400).json({ message: "Invalid status" });

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const hostEvent = await Event.findById(booking.event);
    const isHost = hostEvent && String(hostEvent.createdBy) === String(req.user._id);
    if (req.user.role !== "admin" && !isHost) {
      return res.status(403).json({ message: "Only the event host can change this request" });
    }

    const wasActive = isActive(booking.status);
    const willBeActive = isActive(status);

    if (!wasActive && willBeActive) {
      const event = await Event.findById(booking.event);
      const slot = event && event.slots.id(booking.slotId);
      if (slot && slot.booked >= slot.capacity) {
        return res.status(400).json({ message: "This slot is full, cannot restore the booking" });
      }
      await adjustSlot(booking, 1);
    }
    if (wasActive && !willBeActive) await adjustSlot(booking, -1);

    booking.status = status;
    await booking.save();
    await booking.populate([
      { path: "user", select: "name email phone" },
      { path: "event", select: "title category" },
    ]);
    res.json(booking);
  } catch (err) {
    next(err);
  }
};

exports.getStats = async (req, res, next) => {
  try {
    const [users, events, bookings, grouped] = await Promise.all([
      User.countDocuments({ role: "user" }),
      Event.countDocuments(),
      Booking.countDocuments(),
      Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);
    const byStatus = { pending: 0, approved: 0, rejected: 0, completed: 0, cancelled: 0 };
    grouped.forEach((g) => {
      byStatus[g._id] = g.count;
    });
    res.json({ users, events, bookings, byStatus });
  } catch (err) {
    next(err);
  }
};
