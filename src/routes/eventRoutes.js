const router = require("express").Router();
const {
  getEvents,
  getAllEvents,
  getMyEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
} = require("../controllers/eventController");
const { protect, adminOnly } = require("../middleware/auth");

router.get("/", getEvents);
router.get("/mine", protect, getMyEvents);
router.get("/manage/all", protect, adminOnly, getAllEvents);
router.get("/:id", getEvent);
router.post("/", protect, createEvent);
router.put("/:id", protect, updateEvent);
router.delete("/:id", protect, deleteEvent);

module.exports = router;
