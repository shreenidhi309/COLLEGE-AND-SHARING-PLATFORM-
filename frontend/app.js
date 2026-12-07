const notesContainer = document.querySelector("#notes");
const statusElement = document.querySelector("#status");
const searchInput = document.querySelector("#search");
const subjectInput = document.querySelector("#subject");
const dialog = document.querySelector("#upload-dialog");
const uploadForm = document.querySelector("#upload-form");

document.querySelector("#open-upload").addEventListener("click", () => dialog.showModal());
document.querySelector("#close-upload").addEventListener("click", () => dialog.close());

function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function loadNotes() {
    statusElement.textContent = "Loading notes...";
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set("search", searchInput.value.trim());
    if (subjectInput.value.trim()) params.set("subject", subjectInput.value.trim());

    try {
        const response = await fetch(`/api/notes${params.size ? `?${params}` : ""}`);
        if (!response.ok) throw new Error("Could not load notes.");

        const notes = await response.json();
        statusElement.textContent = `${notes.length} note${notes.length === 1 ? "" : "s"} available`;
        notesContainer.innerHTML = "";

        for (const note of notes) {
            const card = document.createElement("article");
            card.className = "note-card";
            card.innerHTML = `
                <h3>${escapeHtml(note.title)}</h3>
                <p>${escapeHtml(note.description || "No description provided.")}</p>
                <div class="note-meta">${escapeHtml(note.subject)} &middot; ${formatSize(note.size)}</div>
                <div class="note-actions">
                    <a class="secondary-button" href="/api/notes/${encodeURIComponent(note._id)}/download">Download</a>
                </div>
            `;
            notesContainer.appendChild(card);
        }

        if (!notes.length) {
            notesContainer.innerHTML = '<p>No notes found. Be the first to share one.</p>';
        }
    } catch (error) {
        statusElement.textContent = error.message;
    }
}

function escapeHtml(value) {
    const element = document.createElement("span");
    element.textContent = value;
    return element.innerHTML;
}

uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = uploadForm.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = "Uploading...";

    try {
        const response = await fetch("/api/notes", {
            method: "POST",
            body: new FormData(uploadForm)
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Could not upload the note.");

        uploadForm.reset();
        dialog.close();
        await loadNotes();
    } catch (error) {
        statusElement.textContent = error.message;
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Upload note";
    }
});

searchInput.addEventListener("input", debounce(loadNotes, 300));
subjectInput.addEventListener("input", debounce(loadNotes, 300));

function debounce(callback, delay) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => callback(...args), delay);
    };
}

loadNotes();
