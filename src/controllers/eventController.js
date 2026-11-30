const Event = require("../models/Event");
const Booking = require("../models/Booking");

const pickFields = (body) => {
  const { title, description, category, location, price, image, isActive, slots } = body;
  const data = { title, description, category, location, price, image, isActive };

  if (Array.isArray(slots)) {
    data.slots = slots.map((s) => ({
      ...(s._id ? { _id: s._id } : {}),
      date: s.date,
      time: s.time,
      capacity: Number(s.capacity) || 1,
      booked: Number(s.booked) || 0,
    }));
  }

  Object.keys(data).forEach((key) => data[key] === undefined && delete data[key]);
  return data;
};

const canManage = (event, user) =>
  user.role === "admin" || String(event.createdBy) === String(user._id);

exports.getEvents = async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) {
      const safe = req.query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.title = { $regex: safe, $options: "i" };
    }
    const events = await Event.find(filter).populate("createdBy", "name").sort({ createdAt: -1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
};

exports.getAllEvents = async (req, res, next) => {
  try {
    const events = await Event.find().populate("createdBy", "name").sort({ createdAt: -1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
};

exports.getMyEvents = async (req, res, next) => {
  try {
    const events = await Event.find({ createdBy: req.user._id }).sort({ createdAt: -1 }).lean();
    const ids = events.map((e) => e._id);
    const pending = await Booking.aggregate([
      { $match: { event: { $in: ids }, status: "pending" } },
      { $group: { _id: "$event", count: { $sum: 1 } } },
    ]);
    const pendingMap = {};
    pending.forEach((p) => {
      pendingMap[String(p._id)] = p.count;
    });
    res.json(events.map((e) => ({ ...e, pending: pendingMap[String(e._id)] || 0 })));
  } catch (err) {
    next(err);
  }
};

exports.getEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate("createdBy", "name");
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json(event);
  } catch (err) {
    next(err);
  }
};

exports.createEvent = async (req, res, next) => {
  try {
    const event = await Event.create({ ...pickFields(req.body), createdBy: req.user._id });
    res.status(201).json(event);
  } catch (err) {
    err.status = 400;
    next(err);
  }
};

exports.updateEvent = async (req, res, next) => {
  try {
    const existing = await Event.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Event not found" });
    if (!canManage(existing, req.user)) {
      return res.status(403).json({ message: "You can only edit your own events" });
    }
    const event = await Event.findByIdAndUpdate(req.params.id, pickFields(req.body), {
      new: true,
      runValidators: true,
    });
    res.json(event);
  } catch (err) {
    err.status = 400;
    next(err);
  }
};

exports.deleteEvent = async (req, res, next) => {
  try {
    const existing = await Event.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Event not found" });
    if (!canManage(existing, req.user)) {
      return res.status(403).json({ message: "You can only delete your own events" });
    }
    await Event.findByIdAndDelete(existing._id);
    await Booking.deleteMany({ event: existing._id });
    res.json({ message: "Event deleted" });
  } catch (err) {
    next(err);
  }
};
