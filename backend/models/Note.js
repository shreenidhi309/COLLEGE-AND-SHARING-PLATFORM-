const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120
        },
        subject: {
            type: String,
            required: true,
            trim: true,
            maxlength: 80
        },
        description: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },
        originalName: {
            type: String,
            required: true
        },
        mimeType: {
            type: String,
            required: true
        },
        size: {
            type: Number,
            required: true
        },
        fileData: {
            type: Buffer,
            required: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Note", noteSchema);
