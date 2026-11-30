const router = require("express").Router();
const {
  createBooking,
  getMyBookings,
  cancelBooking,
  getAllBookings,
  getOrganizerBookings,
  updateBookingStatus,
  getStats,
} = require("../controllers/bookingController");
const { protect, adminOnly } = require("../middleware/auth");

router.post("/", protect, createBooking);
router.get("/mine", protect, getMyBookings);
router.get("/organizer", protect, getOrganizerBookings);
router.get("/stats", protect, adminOnly, getStats);
router.get("/", protect, adminOnly, getAllBookings);
router.patch("/:id/cancel", protect, cancelBooking);
router.patch("/:id/status", protect, updateBookingStatus);

module.exports = router;
