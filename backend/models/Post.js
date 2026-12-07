const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ["lost-found", "event", "announcement", "doubt", "study-group"],
            required: true
        },
        title: { type: String, required: true, trim: true, maxlength: 160 },
        description: { type: String, required: true, trim: true, maxlength: 3000 },
        author: { type: String, trim: true, maxlength: 80, default: "Anonymous" },
        status: { type: String, default: "open", trim: true, maxlength: 40 },
        location: { type: String, trim: true, maxlength: 160, default: "" },
        eventDate: { type: Date },
        replies: [{
            author: { type: String, default: "Anonymous", maxlength: 80 },
            message: { type: String, required: true, maxlength: 1000 },
            createdAt: { type: Date, default: Date.now }
        }]
    },
    { timestamps: true }
);

module.exports = mongoose.model("Post", postSchema);
