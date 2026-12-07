const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
    {
        sender: { type: String, required: true, trim: true, maxlength: 80 },
        receiver: { type: String, required: true, trim: true, maxlength: 80 },
        message: { type: String, required: true, trim: true, maxlength: 2000 },
        read: { type: Boolean, default: false }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Message", messageSchema);
