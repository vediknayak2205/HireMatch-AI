
const $ = (id) => document.getElementById(id);

const form = $("analysisForm");
const resumeInput = $("resumeInput");
const jobDescription = $("jobDescription");
const dropZone = $("dropZone");

let latestAnalysis = null;
let isAnalyzing = false;


/* THEME SWITCHING */

function applyTheme(theme) {

    document.documentElement.dataset.theme = theme;

    $("themeLabel").textContent =
        theme === "dark" ? "Light Mode" : "Dark Mode";

    try {
        localStorage.setItem("hirematch-theme", theme);
    } catch (error) {
        // Theme remains available for current session.
    }
}

let savedTheme = "light";

try {
    savedTheme = localStorage.getItem("hirematch-theme") || "light";
} catch (error) {
    // Use default theme.
}

applyTheme(savedTheme === "dark" ? "dark" : "light");

$("themeToggle").addEventListener("click", () => {

    const current = document.documentElement.dataset.theme;

    applyTheme(current === "dark" ? "light" : "dark");

});


/* STATUS MESSAGES */

function showStatus(message, type = "info") {

    const status = $("statusMessage");

    status.textContent = message;
    status.className = `status-message ${type}`;
    status.hidden = false;

}

function clearStatus() {

    $("statusMessage").hidden = true;
    $("statusMessage").textContent = "";

}


/* FILE UPLOAD */

function updateFileName() {

    const file = resumeInput.files[0];

    if (!file) {

        $("fileName").textContent = "No file selected";
        dropZone.classList.remove("has-file");

        return;
    }

    if (!/\.(pdf|docx)$/i.test(file.name)) {

        resumeInput.value = "";

        showStatus(
            "Please upload a PDF or DOCX file.",
            "error"
        );

        return updateFileName();
    }

    if (file.size > 5 * 1024 * 1024) {

        resumeInput.value = "";

        showStatus(
            "Resume file must be below 5 MB.",
            "error"
        );

        return updateFileName();
    }

    $("fileName").textContent =
        `${file.name} · ${(file.size / 1024).toFixed(1)} KB`;

    dropZone.classList.add("has-file");

    clearStatus();

}

resumeInput.addEventListener("change", updateFileName);

["dragenter", "dragover"].forEach(eventName => {

    dropZone.addEventListener(eventName, event => {

        event.preventDefault();

        if (!isAnalyzing) {
            dropZone.classList.add("dragover");
        }

    });

});

["dragleave", "drop"].forEach(eventName => {

    dropZone.addEventListener(eventName, event => {

        event.preventDefault();

        dropZone.classList.remove("dragover");

    });

});

dropZone.addEventListener("drop", event => {

    if (isAnalyzing) return;

    const file = event.dataTransfer.files[0];

    if (!file) return;

    try {

        const transfer = new DataTransfer();

        transfer.items.add(file);

        resumeInput.files = transfer.files;

        updateFileName();

    } catch (error) {

        showStatus(
            "Please select the file using Choose File.",
            "error"
        );

    }

});


/* CHARACTER COUNTER */

jobDescription.addEventListener("input", () => {

    $("charCount").textContent =
        jobDescription.value.length;

});


/* SIDEBAR NAVIGATION */

function activateTab(tab) {

    document.querySelectorAll("[data-tab]").forEach(button => {

        const active = button.dataset.tab === tab;

        button.classList.toggle("active", active);

        button.setAttribute(
            "aria-current",
            active ? "page" : "false"
        );

    });

    document.querySelectorAll(".tab-panel").forEach(panel => {

        panel.hidden = panel.id !== `tab-${tab}`;

    });

}

document.querySelectorAll("[data-tab]").forEach(button => {

    button.addEventListener("click", () => {

        if (!latestAnalysis) {

            showStatus(
                "Upload your resume and complete an analysis first."
            );

            return;
        }

        activateTab(button.dataset.tab);

        $("resultsSection").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });

});


/* SAFE DATA RENDERING */

function asList(value) {

    return Array.isArray(value)
        ? value.filter(item => typeof item === "string")
        : [];

}

function setText(id, content) {

    $(id).textContent = content ?? "";

}

function clampScore(value) {

    return Math.min(
        100,
        Math.max(0, Number(value) || 0)
    );

}

function renderTags(id, items, type) {

    const container = $(id);

    container.replaceChildren();

    items = asList(items);

    if (!items.length) {

        const message = document.createElement("p");

        message.className = "content-text";
        message.textContent = "No items identified.";

        container.appendChild(message);

        return;
    }

    items.forEach(item => {

        const tag = document.createElement("span");

        tag.className = `skill-tag ${type}`;

        tag.textContent = item;

        container.appendChild(tag);

    });

}

function renderList(id, items) {

    const container = $(id);

    container.replaceChildren();

    items = asList(items);

    if (!items.length) {

        const message = document.createElement("p");

        message.className = "content-text";
        message.textContent = "No information available.";

        container.appendChild(message);

        return;
    }

    items.forEach(item => {

        const element = document.createElement("div");

        element.className = "recommendation-item";
        element.textContent = item;

        container.appendChild(element);

    });

}


/* ANIMATED SCORES */

let scoreAnimation = null;

function animateScore(target) {

    const score = clampScore(target);

    if (scoreAnimation !== null) {
        cancelAnimationFrame(scoreAnimation);
    }

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const ring = $("scoreRing");

    function draw(value) {

        setText(
            "matchScore",
            `${Math.round(value)}%`
        );

        ring.style.setProperty(
            "--score",
            `${value}%`
        );

    }

    if (reducedMotion) {

        draw(score);

        return;
    }

    const start = performance.now();

    function update(now) {

        const progress = Math.min(
            (now - start) / 1000,
            1
        );

        const eased = 1 - Math.pow(1 - progress, 3);

        draw(score * eased);

        if (progress < 1) {

            scoreAnimation =
                requestAnimationFrame(update);

        } else {

            scoreAnimation = null;

            draw(score);

        }

    }

    scoreAnimation = requestAnimationFrame(update);

}

function setProgress(textId, barId, value) {

    const bar = $(barId);

    if (value === null || value === undefined) {

        setText(textId, "N/A");
        bar.style.width = "0%";

        return;
    }

    const score = clampScore(value);

    setText(textId, `${score}%`);

    bar.style.width = "0%";

    requestAnimationFrame(() => {

        requestAnimationFrame(() => {

            bar.style.width = `${score}%`;

        });

    });

}


/* RESUME SECTION CHECK */

function renderSections(sections) {

    const container = $("sectionList");

    container.replaceChildren();

    Object.entries(sections || {}).forEach(([name, found]) => {

        const row = document.createElement("div");

        row.className = "section-item";

        const label = document.createElement("span");

        label.textContent = name;

        const status = document.createElement("span");

        status.className = found
            ? "section-status found"
            : "section-status not-found";

        status.textContent = found
            ? "✓ Detected"
            : "Not detected";

        row.append(label, status);

        container.appendChild(row);

    });

}


/* INTERVIEW QUESTIONS */

function renderInterview(questions) {

    const container = $("interviewQuestions");

    container.replaceChildren();

    if (!Array.isArray(questions) || !questions.length) {

        const notice = document.createElement("p");

        notice.className = "notice";

        notice.textContent =
            "Enable Gemini AI insights to generate personalized interview questions.";

        container.appendChild(notice);

        return;
    }

    questions.forEach((item, index) => {

        if (!item || typeof item.question !== "string") {
            return;
        }

        const details = document.createElement("details");

        details.className = "interview-item";

        const summary = document.createElement("summary");

        summary.textContent =
            `${index + 1}. ${item.question}`;

        const answer = document.createElement("div");

        answer.className = "interview-answer";

        answer.textContent =
            typeof item.answer === "string"
                ? item.answer
                : "No suggested answer available.";

        details.append(summary, answer);

        container.appendChild(details);

    });

}


/* AI INSIGHTS */

function renderAI(data) {

    const ai = data.ai && typeof data.ai === "object"
        ? data.ai
        : null;

    $("aiNotice").hidden = Boolean(ai);

    if (!ai) {

        setText(
            "aiNotice",
            data.ai_error ||
            "Analyze again with Gemini AI insights enabled to access these features."
        );

    }

    setText(
        "aiSummary",
        ai?.summary || "AI assessment not available."
    );

    renderList("aiStrengths", ai?.strengths);

    renderList("aiImprovements", ai?.improvements);

    renderInterview(ai?.interview_questions);

    const letter = typeof ai?.cover_letter === "string"
        ? ai.cover_letter
        : "";

    setText(
        "coverLetter",
        letter ||
        "Enable Gemini AI insights to generate a tailored cover letter."
    );

    $("copyCoverButton").disabled = !letter;

}


/* DISPLAY ANALYSIS */

function renderAnalysis(data) {

    latestAnalysis = data;

    $("emptyState").hidden = true;
    $("resultsSection").hidden = false;
    $("downloadButton").disabled = false;

    activateTab("overview");

    setText("analyzedFile", data.filename || "Uploaded resume");

    animateScore(data.match_score);

    setText("matchLevel", data.match_level);

    const score = clampScore(data.match_score);

    const badge = $("matchLevel");

    badge.className = "match-badge";

    let ringColor = "#6366f1";

    if (score >= 80) {

        badge.classList.add("strong");
        ringColor = "#22c55e";

    } else if (score < 40) {

        badge.classList.add("low");
        ringColor = "#ef4444";

    } else if (score < 60) {

        badge.classList.add("moderate");
        ringColor = "#f59e0b";

    }

    $("scoreRing").style.setProperty(
        "--ring-color",
        ringColor
    );

    setProgress("skillScore", "skillBar", data.skill_score);

    setProgress("keywordScore", "keywordBar", data.keyword_score);

    setProgress(
        "similarityScore",
        "similarityBar",
        data.similarity_score
    );

    setText(
        "matchedCount",
        asList(data.matched_skills).length
    );

    setText(
        "missingCount",
        asList(data.missing_skills).length
    );

    setText(
        "keywordCount",
        asList(data.matched_keywords).length
    );

    setText("wordCount", data.word_count || 0);

    renderSections(data.sections);

    renderList("recommendations", data.recommendations);

    renderTags("matchedSkills", data.matched_skills, "matched");

    renderTags("missingSkills", data.missing_skills, "missing");

    renderTags(
        "matchedKeywords",
        data.matched_keywords,
        "matched"
    );

    renderTags(
        "missingKeywords",
        data.missing_keywords,
        "missing"
    );

    renderAI(data);

    $("resultsSection").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


/* MAIN ANALYSIS REQUEST */

form.addEventListener("submit", async event => {

    event.preventDefault();

    if (isAnalyzing) return;

    if (!resumeInput.files.length) {

        showStatus(
            "Please upload a resume first.",
            "error"
        );

        return;
    }

    if (jobDescription.value.trim().length < 30) {

        showStatus(
            "Please enter a detailed job description.",
            "error"
        );

        return;
    }

    const formData = new FormData(form);

    formData.set(
        "ai_consent",
        $("aiConsent").checked ? "true" : "false"
    );

    isAnalyzing = true;

    $("analyzeButton").disabled = true;
    $("downloadButton").disabled = true;
    $("resetButton").disabled = true;

    resumeInput.disabled = true;
    jobDescription.disabled = true;
    $("aiConsent").disabled = true;

    $("buttonLoader").hidden = false;

    setText("buttonText", "Analyzing Resume...");

    showStatus(
        "Processing your resume and comparing job requirements..."
    );

    try {

        const response = await fetch("/analyze", {

            method: "POST",

            body: formData

        });

        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.success) {

            throw new Error(
                result?.error ||
                "The server could not complete your analysis."
            );

        }

        renderAnalysis(result.analysis);

        showStatus(
            "Resume analysis completed successfully!",
            "success"
        );

    } catch (error) {

        showStatus(
            error.message || "Could not analyze the resume.",
            "error"
        );

    } finally {

        isAnalyzing = false;

        $("analyzeButton").disabled = false;
        $("resetButton").disabled = false;
        $("downloadButton").disabled = !latestAnalysis;

        resumeInput.disabled = false;
        jobDescription.disabled = false;
        $("aiConsent").disabled = false;

        $("buttonLoader").hidden = true;

        setText("buttonText", "✦ Analyze Resume");

    }

});


/* DOWNLOAD PDF REPORT */

$("downloadButton").addEventListener("click", async () => {

    if (!latestAnalysis || isAnalyzing) return;

    const button = $("downloadButton");

    button.disabled = true;

    button.textContent = "Generating PDF...";

    try {

        const response = await fetch("/download-report", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(latestAnalysis)

        });

        if (!response.ok) {

            throw new Error(
                "Could not generate the PDF report."
            );

        }

        const blob = await response.blob();

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download = "HireMatch_AI_Report.pdf";

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch (error) {

        showStatus(error.message, "error");

    } finally {

        button.disabled = !latestAnalysis || isAnalyzing;

        button.textContent = "↓ Download Report";

    }

});


/* COPY COVER LETTER */

$("copyCoverButton").addEventListener("click", async () => {

    const letter = latestAnalysis?.ai?.cover_letter;

    if (typeof letter !== "string" || !letter) return;

    try {

        await navigator.clipboard.writeText(letter);

        setText("copyCoverButton", "Copied!");

        setTimeout(() => {

            setText("copyCoverButton", "Copy Letter");

        }, 2000);

    } catch (error) {

        showStatus(
            "Clipboard unavailable. Please copy the letter manually.",
            "error"
        );

    }

});


/* RESET WORKSPACE */

$("resetButton").addEventListener("click", () => {

    if (isAnalyzing) return;

    form.reset();

    latestAnalysis = null;

    if (scoreAnimation !== null) {

        cancelAnimationFrame(scoreAnimation);

        scoreAnimation = null;

    }

    $("resultsSection").hidden = true;

    $("emptyState").hidden = false;

    $("downloadButton").disabled = true;
    $("copyCoverButton").disabled = true;

    setText("charCount", "0");

    updateFileName();

    clearStatus();

    activateTab("overview");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});
