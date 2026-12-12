const express = require("express");
const Assignment = require("../models/Assignment");
const { requireAuth } = require("../middleware/requireAuth");

const router = express.Router();

router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const assignments = await Assignment.find({ owner: req.user._id }).sort({
      dueDate: 1,
    });
    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch assignments" });
  }
});

router.post("/", async (req, res) => {
  try {
    const assignment = await Assignment.create({
      title: req.body.title,
      course: req.body.course,
      dueDate: req.body.dueDate,
      status: req.body.status,
      owner: req.user._id,
    });
    res.status(201).json(assignment);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({ message: "Failed to create assignment" });
  }
});
router.put("/:id", async (req, res) => {
  try {
    const updates = {};
    for (const field of ["title", "course", "dueDate", "status"]) {
      if (Object.hasOwn(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    const assignment = await Assignment.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    );

    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    res.json(assignment);
  } catch (error) {
    res.status(400).json({ message: "Failed to update assignment" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const assignment = await Assignment.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    });

    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    res.json({ message: "Assignment deleted successfully" });
  } catch (error) {
    res.status(400).json({ message: "Failed to delete assignment" });
  }
});

module.exports = router;