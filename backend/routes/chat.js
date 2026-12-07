const express = require("express");
const Message = require("../models/Message");

const router = express.Router();

router.get("/messages", async (req, res, next) => {
    try {
        const { studentA, studentB } = req.query;
        if (!studentA || !studentB) return res.status(400).json({ message: "Two student names are required." });
        const messages = await Message.find({
            $or: [
                { sender: studentA, receiver: studentB },
                { sender: studentB, receiver: studentA }
            ]
        }).sort({ createdAt: 1 });
        res.json(messages);
    } catch (error) {
        next(error);
    }
});

router.post("/messages", async (req, res, next) => {
    try {
        if (!req.body.sender || !req.body.receiver || !req.body.message) {
            return res.status(400).json({ message: "Sender, receiver, and message are required." });
        }
        const message = await Message.create(req.body);
        res.status(201).json(message);
    } catch (error) {
        next(error);
    }
});

router.get("/notifications", async (req, res, next) => {
    try {
        const { student } = req.query;
        if (!student) return res.status(400).json({ message: "Student name is required." });
        const unread = await Message.find({ receiver: student, read: false }).sort({ createdAt: -1 }).limit(20);
        res.json(unread);
    } catch (error) {
        next(error);
    }
});

router.patch("/notifications/read", async (req, res, next) => {
    try {
        await Message.updateMany(
            { receiver: req.body.student, read: false },
            { $set: { read: true } }
        );
        res.json({ message: "Notifications marked as read." });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
