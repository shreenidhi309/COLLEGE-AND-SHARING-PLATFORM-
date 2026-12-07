const express = require("express");
const multer = require("multer");
const Note = require("../models/Note");

const router = express.Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }
});

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.get("/", async (req, res, next) => {
    try {
        const { subject, search } = req.query;
        const filter = {};

        if (subject) {
            filter.subject = new RegExp(`^${escapeRegex(subject)}$`, "i");
        }

        if (search) {
            const searchPattern = escapeRegex(search);
            filter.$or = [
                { title: new RegExp(searchPattern, "i") },
                { subject: new RegExp(searchPattern, "i") },
                { description: new RegExp(searchPattern, "i") }
            ];
        }

        const notes = await Note.find(filter)
            .select("-fileData")
            .sort({ createdAt: -1 });

        res.json(notes);
    } catch (error) {
        next(error);
    }
});

router.post("/", upload.single("file"), async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "A note file is required." });
        }

        const note = await Note.create({
            title: req.body.title,
            subject: req.body.subject,
            description: req.body.description,
            originalName: req.file.originalname,
            mimeType: req.file.mimetype,
            size: req.file.size,
            fileData: req.file.buffer
        });

        res.status(201).json({
            _id: note._id,
            title: note.title,
            subject: note.subject,
            description: note.description,
            originalName: note.originalName,
            mimeType: note.mimeType,
            size: note.size,
            createdAt: note.createdAt
        });
    } catch (error) {
        next(error);
    }
});

router.get("/:id/download", async (req, res, next) => {
    try {
        const note = await Note.findById(req.params.id);
        if (!note) {
            return res.status(404).json({ message: "Note not found." });
        }

        res.setHeader("Content-Type", note.mimeType);
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${encodeURIComponent(note.originalName)}"`
        );
        res.send(note.fileData);
    } catch (error) {
        next(error);
    }
});

router.delete("/:id", async (req, res, next) => {
    try {
        const note = await Note.findByIdAndDelete(req.params.id);
        if (!note) {
            return res.status(404).json({ message: "Note not found." });
        }

        res.status(204).end();
    } catch (error) {
        next(error);
    }
});

router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        return res.status(400).json({ message: error.message });
    }

    if (error.name === "ValidationError") {
        return res.status(400).json({ message: error.message });
    }

    if (error.name === "CastError") {
        return res.status(400).json({ message: "Invalid note ID." });
    }

    console.error(error);
    res.status(500).json({ message: "Could not process the request." });
});

module.exports = router;
