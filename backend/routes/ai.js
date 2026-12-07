const express = require("express");

const router = express.Router();

function summarize(text, maxSentences = 5) {
    const sentences = text
        .replace(/\s+/g, " ")
        .match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [];
    if (sentences.length <= maxSentences) return sentences.join(" ").trim();

    const words = text.toLowerCase().match(/[a-z0-9]+/g) || [];
    const frequency = new Map();
    for (const word of words) {
        if (word.length > 3) frequency.set(word, (frequency.get(word) || 0) + 1);
    }

    const ranked = sentences.map((sentence, index) => {
        const score = (sentence.toLowerCase().match(/[a-z0-9]+/g) || [])
            .reduce((total, word) => total + (frequency.get(word) || 0), 0);
        return { sentence: sentence.trim(), score, index };
    }).sort((a, b) => b.score - a.score)
        .slice(0, maxSentences)
        .sort((a, b) => a.index - b.index);

    return ranked.map(item => item.sentence).join(" ");
}

router.post("/summarize", (req, res) => {
    const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (!text) return res.status(400).json({ message: "Text is required." });
    if (text.length > 30000) return res.status(400).json({ message: "Text exceeds 30,000 characters." });

    const sentences = Math.min(10, Math.max(2, Number(req.body.sentences) || 5));
    res.json({
        summary: summarize(text, sentences),
        wordCount: text.split(/\s+/).length,
        summaryWordCount: summarize(text, sentences).split(/\s+/).length
    });
});

module.exports = router;
