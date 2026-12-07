const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");
const notesRouter = require("./backend/routes/notes");
const communityRouter = require("./backend/routes/community");
const chatRouter = require("./backend/routes/chat");
const aiRouter = require("./backend/routes/ai");

dotenv.config();

const app = express();

app.use(express.json());
app.use(cors());
app.use("/api/notes", notesRouter);
app.use("/api/community", communityRouter);
app.use("/api/chat", chatRouter);
app.use("/api/ai", aiRouter);
app.use(express.static(path.join(__dirname, "frontend")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "frontend", "index.html"));
});

const PORT = process.env.PORT || 5000;

async function startServer() {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
        throw new Error("MONGO_URI is required. Set it in your environment or .env file.");
    }

    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB");

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

startServer().catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
});