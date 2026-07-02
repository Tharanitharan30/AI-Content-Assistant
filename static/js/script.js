function getElement(id) {
    return document.getElementById(id);
}

function showToast(message, isError = false) {
    const toast = getElement("toast");
    if (!toast) {
        return;
    }

    toast.textContent = message;
    toast.style.borderColor = isError
        ? "rgba(248, 113, 113, 0.28)"
        : "rgba(37, 99, 235, 0.28)";
    toast.classList.add("show");

    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => {
        toast.classList.remove("show");
    }, 2400);
}

function setLoadingState(isLoading, title = "AI is working", message = "Generating content...") {
    const loader = getElement("floatingLoader");
    const loadingTitle = getElement("loadingTitle");
    const loadingText = getElement("loadingText");
    const spinner = getElement("generateSpinner");
    const buttonLabel = document.querySelector(".button-label");
    const generateBtn = getElement("generateBtn");
    const skeleton = getElement("responseSkeleton");
    const composerSkeleton = getElement("composerSkeleton");
    const toolsSkeleton = getElement("toolsSkeleton");
    const editor = getElement("content");
    const messageState = getElement("messageState");
    const prompt = getElement("prompt");
    const tone = getElement("tone");
    const length = getElement("length");

    if (loadingTitle) {
        loadingTitle.textContent = title;
    }

    if (loadingText) {
        loadingText.textContent = message;
    }

    if (loader) {
        loader.classList.toggle("hidden", !isLoading);
    }

    if (spinner) {
        spinner.classList.toggle("hidden", !isLoading);
    }

    if (buttonLabel) {
        buttonLabel.textContent = isLoading ? "Generating..." : "Generate Content";
    }

    if (generateBtn) {
        generateBtn.disabled = isLoading;
    }

    if (skeleton) {
        skeleton.classList.toggle("hidden", !isLoading);
    }

    if (composerSkeleton) {
        composerSkeleton.classList.toggle("hidden", !isLoading);
    }

    if (toolsSkeleton) {
        toolsSkeleton.classList.toggle("hidden", !isLoading);
    }

    if (editor) {
        editor.classList.toggle("hidden", isLoading);
    }

    if (prompt) {
        prompt.classList.toggle("hidden", isLoading);
    }

    if (tone) {
        tone.classList.toggle("hidden", isLoading);
    }

    if (length) {
        length.classList.toggle("hidden", isLoading);
    }

    if (messageState) {
        messageState.textContent = isLoading ? message : (editor && editor.value.trim() ? "Draft ready" : "Waiting for your prompt");
    }
}

async function parseJsonResponse(response) {
    const rawText = await response.text();

    try {
        return JSON.parse(rawText);
    } catch (error) {
        throw new Error(`Server returned a non-JSON response (${response.status}).`);
    }
}

async function postJson(url, payload) {
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify(payload),
    });

    const data = await parseJsonResponse(response);

    if (!response.ok || !data.success) {
        throw new Error(data.error || "Request failed.");
    }

    return data;
}

function slugify(value) {
    return (value || "content")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60) || "content";
}

function formatContentTypeLabel(contentType) {
    const labels = {
        blog: "Blog",
        instagram: "Instagram",
        twitter: "Twitter / X",
        linkedin: "LinkedIn",
        prompt: "Prompt Result",
    };

    return labels[contentType] || "Ready";
}

function updateContentBadge(label) {
    const badge = getElement("contentTypeBadge");
    if (badge) {
        badge.textContent = label;
    }
}

function updateLanguagePreview() {
    const language = getElement("language");
    const preview = getElement("languagePreview");

    if (language && preview) {
        preview.textContent = language.value;
    }
}

function setActiveConvertButton(type) {
    document.querySelectorAll(".convert-button").forEach((button) => {
        button.classList.toggle("is-active", button.dataset.type === type);
    });
}

function updateMessageState(text) {
    const state = getElement("messageState");
    if (state) {
        state.textContent = text;
    }
}

async function handleGenerate() {
    const prompt = getElement("prompt");
    const tone = getElement("tone");
    const length = getElement("length");
    const content = getElement("content");

    if (!prompt || !tone || !length || !content) {
        return;
    }

    if (!prompt.value.trim()) {
        showToast("Please enter a prompt first.", true);
        return;
    }

    setLoadingState(true, "AI is writing", "Generating content...");

    try {
        const data = await postJson("/generate/", {
            prompt: prompt.value.trim(),
            tone: tone.value,
            length: length.value,
        });

        content.value = data.content || "";
        updateContentBadge(formatContentTypeLabel(data.content_type));
        setActiveConvertButton(data.content_type);
        updateMessageState("Draft ready");
        showToast("Content generated successfully.");
    } catch (error) {
        updateMessageState("Something went wrong");
        showToast(error.message || "Something went wrong.", true);
    } finally {
        setLoadingState(false);
    }
}

async function handleConvert(type) {
    const prompt = getElement("prompt");
    const tone = getElement("tone");
    const length = getElement("length");
    const content = getElement("content");

    if (!prompt || !tone || !length || !content) {
        return;
    }

    if (!content.value.trim()) {
        showToast("Generate content before converting it.", true);
        return;
    }

    setLoadingState(true, "AI is converting", `Converting to ${formatContentTypeLabel(type)}...`);
    setActiveConvertButton(type);

    try {
        const data = await postJson("/convert/", {
            prompt: prompt.value.trim(),
            content: content.value.trim(),
            tone: tone.value,
            length: length.value,
            type,
        });

        content.value = data.content || "";
        updateContentBadge(formatContentTypeLabel(data.content_type));
        updateMessageState(`${formatContentTypeLabel(type)} version ready`);
        showToast(`${formatContentTypeLabel(type)} content ready.`);
    } catch (error) {
        updateMessageState("Something went wrong");
        showToast(error.message || "Conversion failed.", true);
    } finally {
        setLoadingState(false);
    }
}

async function handleCopy() {
    const content = getElement("content");

    if (!content || !content.value.trim()) {
        showToast("There is no content to copy.", true);
        return;
    }

    try {
        await navigator.clipboard.writeText(content.value);
        showToast("Content copied to clipboard.");
    } catch (error) {
        showToast("Copy failed. Please try again.", true);
    }
}

function handleClear() {
    const prompt = getElement("prompt");
    const content = getElement("content");

    if (prompt) {
        prompt.value = "";
    }

    if (content) {
        content.value = "";
        content.classList.remove("hidden");
    }

    updateContentBadge("Ready");
    updateMessageState("Waiting for your prompt");
    setActiveConvertButton("");
    showToast("Prompt and output cleared.");
}

function downloadTextFile() {
    const content = getElement("content");
    const prompt = getElement("prompt");

    if (!content || !content.value.trim()) {
        showToast("There is no content to download.", true);
        return;
    }

    const blob = new Blob([content.value], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slugify(prompt ? prompt.value : "ai-content")}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("TXT downloaded.");
}

function downloadPdfFile() {
    const content = getElement("content");
    const prompt = getElement("prompt");

    if (!content || !content.value.trim()) {
        showToast("There is no content to download.", true);
        return;
    }

    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) {
        showToast("PDF library is unavailable.", true);
        return;
    }

    const doc = new jsPDF({
        unit: "pt",
        format: "a4",
    });

    const title = (prompt && prompt.value.trim()) || "AI Content Studio";
    const margin = 48;
    const width = 500;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(title, margin, 60);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    const lines = doc.splitTextToSize(content.value, width);
    doc.text(lines, margin, 92);
    doc.save(`${slugify(title)}.pdf`);
    showToast("PDF downloaded.");
}

function bindSidebar() {
    const sidebar = getElement("sidebar");
    const overlay = getElement("sidebarOverlay");
    const openButton = getElement("mobileMenuButton");
    const closeButton = getElement("sidebarToggle");

    function openSidebar() {
        if (sidebar && overlay) {
            sidebar.classList.add("is-open");
            overlay.classList.add("is-open");
        }
    }

    function closeSidebar() {
        if (sidebar && overlay) {
            sidebar.classList.remove("is-open");
            overlay.classList.remove("is-open");
        }
    }

    if (openButton) {
        openButton.addEventListener("click", openSidebar);
    }

    if (closeButton) {
        closeButton.addEventListener("click", closeSidebar);
    }

    if (overlay) {
        overlay.addEventListener("click", closeSidebar);
    }
}

function bindAssistantTools() {
    document.querySelectorAll(".assistant-tool").forEach((button) => {
        button.addEventListener("click", () => {
            showToast(`${button.textContent.trim()} is ready for frontend integration.`);
        });
    });
}

function bindDashboardActions() {
    const generateBtn = getElement("generateBtn");
    const copyBtn = getElement("copyBtn");
    const clearBtn = getElement("clearBtn");
    const downloadTxtBtn = getElement("downloadTxtBtn");
    const downloadPdfBtn = getElement("downloadPdfBtn");
    const language = getElement("language");
    const content = getElement("content");

    if (generateBtn) {
        generateBtn.addEventListener("click", handleGenerate);
    }

    document.querySelectorAll(".convert-button").forEach((button) => {
        button.addEventListener("click", () => handleConvert(button.dataset.type));
    });

    if (copyBtn) {
        copyBtn.addEventListener("click", handleCopy);
    }

    if (clearBtn) {
        clearBtn.addEventListener("click", handleClear);
    }

    if (downloadTxtBtn) {
        downloadTxtBtn.addEventListener("click", downloadTextFile);
    }

    if (downloadPdfBtn) {
        downloadPdfBtn.addEventListener("click", downloadPdfFile);
    }

    if (language) {
        language.addEventListener("change", updateLanguagePreview);
    }

    updateLanguagePreview();

    if (content && content.value.trim()) {
        updateMessageState("Draft ready");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    bindSidebar();
    bindAssistantTools();
    bindDashboardActions();
});

