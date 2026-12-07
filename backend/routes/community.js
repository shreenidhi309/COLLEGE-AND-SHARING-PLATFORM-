const express = require("express");
const Post = require("../models/Post");

const router = express.Router();
const types = ["lost-found", "event", "announcement", "doubt", "study-group"];

router.get("/:type", async (req, res, next) => {
    try {
        if (!types.includes(req.params.type)) return res.status(404).json({ message: "Feature not found." });
        const posts = await Post.find({ type: req.params.type }).sort({ createdAt: -1 });
        res.json(posts);
    } catch (error) {
        next(error);
    }
});

router.post("/:type", async (req, res, next) => {
    try {
        if (!types.includes(req.params.type)) return res.status(404).json({ message: "Feature not found." });
        const post = await Post.create({ ...req.body, type: req.params.type });
        res.status(201).json(post);
    } catch (error) {
        next(error);
    }
});

router.post("/:type/:id/replies", async (req, res, next) => {
    try {
        const post = await Post.findOne({ _id: req.params.id, type: req.params.type });
        if (!post) return res.status(404).json({ message: "Post not found." });
        if (!req.body.message) return res.status(400).json({ message: "Reply message is required." });
        post.replies.push({ author: req.body.author || "Anonymous", message: req.body.message });
        await post.save();
        res.status(201).json(post);
    } catch (error) {
        next(error);
    }
});

router.patch("/:type/:id/status", async (req, res, next) => {
    try {
        const post = await Post.findOneAndUpdate(
            { _id: req.params.id, type: req.params.type },
            { status: req.body.status },
            { new: true, runValidators: true }
        );
        if (!post) return res.status(404).json({ message: "Post not found." });
        res.json(post);
    } catch (error) {
        next(error);
    }
});

router.delete("/:type/:id", async (req, res, next) => {
    try {
        const post = await Post.findOneAndDelete({ _id: req.params.id, type: req.params.type });
        if (!post) return res.status(404).json({ message: "Post not found." });
        res.status(204).end();
    } catch (error) {
        next(error);
    }
});

router.use((error, req, res, next) => {
    if (error.name === "ValidationError") return res.status(400).json({ message: error.message });
    if (error.name === "CastError") return res.status(400).json({ message: "Invalid post ID." });
    console.error(error);
    res.status(500).json({ message: "Could not process the request." });
});

module.exports = router;
