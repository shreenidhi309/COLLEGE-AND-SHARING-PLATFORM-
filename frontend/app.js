const view = document.querySelector("#view");
const dialog = document.querySelector("#content-dialog");
let currentView = "notes";
let studentName = localStorage.getItem("collegeHubStudent") || "";

document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
        document.querySelector(".tab.active")?.classList.remove("active");
        tab.classList.add("active");
        currentView = tab.dataset.view;
        renderView();
    });
});

function escapeHtml(value) {
    const element = document.createElement("span");
    element.textContent = value ?? "";
    return element.innerHTML;
}

function formatDate(value) {
    return value ? new Date(value).toLocaleString() : "";
}

async function api(path, options = {}) {
    const response = await fetch(path, options);
    const data = response.status === 204 ? null : await response.json();
    if (!response.ok) throw new Error(data?.message || "Request failed.");
    return data;
}

async function renderView() {
    if (currentView === "notes") return renderNotes();
    if (currentView === "chat") return renderChat();
    if (currentView === "summarizer") return renderSummarizer();
    return renderCommunity(currentView);
}

async function renderNotes() {
    view.innerHTML = `
        <div class="section-heading"><div><p class="eyebrow">Resources</p><h2>Study Notes</h2></div>
        <button class="primary-button" id="add-note">Share a note</button></div>
        <div class="toolbar"><input id="note-search" type="search" placeholder="Search notes"><input id="note-subject" placeholder="Subject"></div>
        <p id="note-status"></p><div id="note-grid" class="card-grid"></div>`;
    document.querySelector("#add-note").onclick = showNoteForm;
    document.querySelector("#note-search").oninput = debounce(loadNotes, 300);
    document.querySelector("#note-subject").oninput = debounce(loadNotes, 300);
    await loadNotes();
}

async function loadNotes() {
    const params = new URLSearchParams();
    const search = document.querySelector("#note-search")?.value.trim();
    const subject = document.querySelector("#note-subject")?.value.trim();
    if (search) params.set("search", search);
    if (subject) params.set("subject", subject);
    try {
        const notes = await api(`/api/notes${params.size ? `?${params}` : ""}`);
        document.querySelector("#note-status").textContent = `${notes.length} note${notes.length === 1 ? "" : "s"} available`;
        document.querySelector("#note-grid").innerHTML = notes.map(note => `
            <article class="card"><h3>${escapeHtml(note.title)}</h3><p>${escapeHtml(note.description || "No description.")}</p>
            <div class="meta">${escapeHtml(note.subject)} &middot; ${formatSize(note.size)}</div>
            <a class="secondary-button" href="/api/notes/${note._id}/download">Download</a></article>`).join("") ||
            "<p>No notes found.</p>";
    } catch (error) {
        document.querySelector("#note-status").textContent = error.message;
    }
}

function showNoteForm() {
    dialog.innerHTML = `<form id="note-form" class="dialog-form">
        <div class="dialog-heading"><h2>Share your notes</h2><button type="button" class="icon-button close-dialog">&times;</button></div>
        <label>Title<input name="title" required maxlength="120"></label>
        <label>Subject<input name="subject" required maxlength="80"></label>
        <label>Description<textarea name="description" maxlength="500"></textarea></label>
        <label>File<input name="file" type="file" required></label>
        <button class="primary-button" type="submit">Upload</button></form>`;
    dialog.showModal();
    dialog.querySelector(".close-dialog").onclick = () => dialog.close();
    dialog.querySelector("#note-form").onsubmit = async event => {
        event.preventDefault();
        try {
            await api("/api/notes", { method: "POST", body: new FormData(event.target) });
            dialog.close();
            loadNotes();
        } catch (error) {
            alert(error.message);
        }
    };
}

async function renderCommunity(type) {
    const labels = {
        "lost-found": ["Lost & Found", "Report or find items"],
        event: ["College Events", "Upcoming campus activities"],
        announcement: ["Announcements", "Important college updates"],
        doubt: ["Doubt Discussion", "Ask and answer student questions"],
        "study-group": ["Study Groups", "Find or create a study team"]
    };
    const [title, subtitle] = labels[type];
    view.innerHTML = `<div class="section-heading"><div><p class="eyebrow">${subtitle}</p><h2>${title}</h2></div>
        <button class="primary-button" id="add-post">Create post</button></div><div id="community-grid" class="card-grid"></div>`;
    document.querySelector("#add-post").onclick = () => showPostForm(type);
    await loadCommunity(type);
}

async function loadCommunity(type) {
    try {
        const posts = await api(`/api/community/${type}`);
        document.querySelector("#community-grid").innerHTML = posts.map(post => `
            <article class="card"><div class="meta">${escapeHtml(post.status)} &middot; ${escapeHtml(post.author)} &middot; ${formatDate(post.createdAt)}</div>
            <h3>${escapeHtml(post.title)}</h3><p>${escapeHtml(post.description)}</p>
            ${post.location ? `<p><strong>Location:</strong> ${escapeHtml(post.location)}</p>` : ""}
            ${post.eventDate ? `<p><strong>Date:</strong> ${formatDate(post.eventDate)}</p>` : ""}
            <details><summary>${post.replies?.length || 0} replies</summary>
                ${(post.replies || []).map(reply => `<p><strong>${escapeHtml(reply.author)}:</strong> ${escapeHtml(reply.message)}</p>`).join("")}
                <form class="reply-form" data-id="${post._id}"><input name="author" placeholder="Your name" value="${escapeHtml(studentName)}">
                <input name="message" required placeholder="Add a reply"><button class="secondary-button">Reply</button></form>
            </details></article>`).join("") || "<p>No posts yet.</p>";
        document.querySelectorAll(".reply-form").forEach(form => {
            form.onsubmit = async event => {
                event.preventDefault();
                try {
                    await api(`/api/community/${type}/${form.dataset.id}/replies`, {
                        method: "POST", headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(Object.fromEntries(new FormData(form)))
                    });
                    loadCommunity(type);
                } catch (error) { alert(error.message); }
            };
        });
    } catch (error) {
        document.querySelector("#community-grid").textContent = error.message;
    }
}

function showPostForm(type) {
    const eventFields = type === "event" ? `<label>Event date<input name="eventDate" type="datetime-local"></label>` : "";
    const locationField = type === "lost-found" ? `<label>Location<input name="location" maxlength="160"></label>` : "";
    dialog.innerHTML = `<form id="post-form" class="dialog-form">
        <div class="dialog-heading"><h2>Create post</h2><button type="button" class="icon-button close-dialog">&times;</button></div>
        <label>Your name<input name="author" maxlength="80" value="${escapeHtml(studentName)}"></label>
        <label>Title<input name="title" required maxlength="160"></label>
        <label>Details<textarea name="description" required maxlength="3000"></textarea></label>
        ${locationField}${eventFields}<button class="primary-button">Publish</button></form>`;
    dialog.showModal();
    dialog.querySelector(".close-dialog").onclick = () => dialog.close();
    dialog.querySelector("#post-form").onsubmit = async event => {
        event.preventDefault();
        const body = Object.fromEntries(new FormData(event.target));
        if (body.author) localStorage.setItem("collegeHubStudent", body.author);
        studentName = body.author;
        try {
            await api(`/api/community/${type}`, {
                method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
            });
            dialog.close();
            loadCommunity(type);
        } catch (error) { alert(error.message); }
    };
}

async function renderChat() {
    view.innerHTML = `<div class="section-heading"><div><p class="eyebrow">Private conversation</p><h2>Student Chat</h2></div></div>
        <div class="chat-layout"><form id="chat-setup" class="panel">
        <label>Your name<input id="chat-me" maxlength="80" value="${escapeHtml(studentName)}" required></label>
        <label>Chat with<input id="chat-other" maxlength="80" required></label>
        <button class="primary-button">Open chat</button></form>
        <div class="panel"><div id="chat-messages" class="chat-messages"></div>
        <form id="chat-send" class="chat-send"><input name="message" required placeholder="Type a message">
        <button class="primary-button">Send</button></form></div></div>`;
    document.querySelector("#chat-setup").onsubmit = event => {
        event.preventDefault();
        studentName = document.querySelector("#chat-me").value.trim();
        localStorage.setItem("collegeHubStudent", studentName);
        loadChat();
    };
    document.querySelector("#chat-send").onsubmit = async event => {
        event.preventDefault();
        const me = document.querySelector("#chat-me").value.trim();
        const other = document.querySelector("#chat-other").value.trim();
        const message = new FormData(event.target).get("message");
        if (!me || !other) return alert("Enter both student names.");
        try {
            await api("/api/chat/messages", { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ sender: me, receiver: other, message }) });
            event.target.reset();
            loadChat();
        } catch (error) { alert(error.message); }
    };
}

async function loadChat() {
    const me = document.querySelector("#chat-me").value.trim();
    const other = document.querySelector("#chat-other").value.trim();
    if (!me || !other) return;
    const messages = await api(`/api/chat/messages?studentA=${encodeURIComponent(me)}&studentB=${encodeURIComponent(other)}`);
    const box = document.querySelector("#chat-messages");
    box.innerHTML = messages.map(message => `<div class="chat-message ${message.sender === me ? "mine" : ""}">
        <strong>${escapeHtml(message.sender)}</strong><span>${escapeHtml(message.message)}</span></div>`).join("");
    box.scrollTop = box.scrollHeight;
}

async function renderSummarizer() {
    view.innerHTML = `<div class="section-heading"><div><p class="eyebrow">Extractive AI</p><h2>Notes Summarizer</h2></div></div>
        <div class="panel summarizer"><label>Paste notes<textarea id="summary-text" rows="12" placeholder="Paste your study notes here..."></textarea></label>
        <label>Summary sentences<input id="summary-count" type="number" min="2" max="10" value="5"></label>
        <button id="summarize-button" class="primary-button">Summarize</button>
        <div id="summary-result"></div></div>`;
    document.querySelector("#summarize-button").onclick = async () => {
        try {
            const result = await api("/api/ai/summarize", { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: document.querySelector("#summary-text").value,
                    sentences: document.querySelector("#summary-count").value }) });
            document.querySelector("#summary-result").innerHTML =
                `<h3>Summary</h3><p>${escapeHtml(result.summary)}</p><div class="meta">${result.summaryWordCount} summary words &middot; ${result.wordCount} source words</div>`;
        } catch (error) { alert(error.message); }
    };
}

async function refreshNotifications() {
    if (!studentName) return;
    try {
        const items = await api(`/api/chat/notifications?student=${encodeURIComponent(studentName)}`);
        document.querySelector("#notification-count").textContent = items.length;
    } catch (_) {}
}

document.querySelector("#notification-button").onclick = async () => {
    if (!studentName) {
        const name = prompt("Enter your student name:");
        if (!name) return;
        studentName = name.trim();
        localStorage.setItem("collegeHubStudent", studentName);
    }
    const items = await api(`/api/chat/notifications?student=${encodeURIComponent(studentName)}`);
    alert(items.length ? items.map(item => `${item.sender}: ${item.message}`).join("\n") : "No unread notifications.");
    await api("/api/chat/notifications/read", { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student: studentName }) });
    refreshNotifications();
};

function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function debounce(callback, delay) {
    let timer;
    return () => {
        clearTimeout(timer);
        timer = setTimeout(callback, delay);
    };
}

renderView();
refreshNotifications();
setInterval(refreshNotifications, 15000);
