function getElement(id) {
    return document.getElementById(id);
}

function showToast(message, isError = false) {
    const toast = getElement("toast");
    if (!toast) {
        return;
    }

    toast.textContent = message;
    toast.style.borderColor = isError ? "rgba(255, 127, 143, 0.28)" : "rgba(126, 220, 187, 0.22)";
    toast.classList.add("show");

    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => {
        toast.classList.remove("show");
    }, 2400);
}

function setOverlayLoading(isLoading, message = "Working...") {
    const overlay = getElement("loadingOverlay");
    const loadingText = getElement("loadingText");

    if (loadingText) {
        loadingText.textContent = message;
    }

    if (overlay) {
        overlay.classList.toggle("hidden", !isLoading);
    }
}

function setResponseLoading(isLoading, message = "Thinking...") {
    const skeleton = getElement("responseSkeleton");
    const composerSkeleton = getElement("composerSkeleton");
    const toolsSkeleton = getElement("toolsSkeleton");
    const output = getElement("content");
    const messageState = getElement("messageState");
    const prompt = getElement("prompt");
    const tone = getElement("tone");
    const length = getElement("length");

    if (messageState) {
        messageState.textContent = isLoading ? message : (output && output.value.trim() ? "Draft ready" : "Waiting for your prompt");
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

    if (output) {
        output.classList.toggle("hidden", isLoading);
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

function updateMessageState(text) {
    const messageState = getElement("messageState");
    if (messageState) {
        messageState.textContent = text;
    }
}

function setBusyButtons(isBusy) {
    const generateBtn = getElement("generateBtn");
    const actionButtons = document.querySelectorAll(".convert-button, #copyBtn, #clearBtn, #downloadTxtBtn, #downloadPdfBtn");

    if (generateBtn) {
        generateBtn.disabled = isBusy;
    }

    actionButtons.forEach((button) => {
        if (button.classList.contains("convert-button")) {
            button.disabled = isBusy;
        }
    });
}

async function handleGenerate() {
    const promptInput = getElement("prompt");
    const toneSelect = getElement("tone");
    const lengthSelect = getElement("length");
    const output = getElement("content");

    if (!promptInput || !toneSelect || !lengthSelect || !output) {
        return;
    }

    const prompt = promptInput.value.trim();
    if (!prompt) {
        showToast("Please enter a prompt first.", true);
        return;
    }

    setBusyButtons(true);
    setOverlayLoading(true, "Generating content...");
    setResponseLoading(true, "Generating draft...");

    try {
        const data = await postJson("/generate/", {
            prompt,
            tone: toneSelect.value,
            length: lengthSelect.value,
        });

        output.value = data.content || "";
        updateContentBadge(formatContentTypeLabel(data.content_type));
        updateMessageState("Draft ready");
        showToast("Content generated successfully.");
    } catch (error) {
        updateMessageState("Something went wrong");
        showToast(error.message, true);
    } finally {
        setResponseLoading(false);
        setOverlayLoading(false);
        setBusyButtons(false);
    }
}

async function handleConvert(targetType) {
    const promptInput = getElement("prompt");
    const toneSelect = getElement("tone");
    const lengthSelect = getElement("length");
    const output = getElement("content");

    if (!promptInput || !toneSelect || !lengthSelect || !output) {
        return;
    }

    const currentContent = output.value.trim();
    if (!currentContent) {
        showToast("Generate content before converting it.", true);
        return;
    }

    setBusyButtons(true);
    setOverlayLoading(true, `Converting to ${formatContentTypeLabel(targetType)}...`);
    setResponseLoading(true, `Converting to ${formatContentTypeLabel(targetType)}...`);

    try {
        const data = await postJson("/convert/", {
            prompt: promptInput.value.trim(),
            content: currentContent,
            tone: toneSelect.value,
            length: lengthSelect.value,
            type: targetType,
        });

        output.value = data.content || "";
        updateContentBadge(formatContentTypeLabel(data.content_type));
        updateMessageState(`${formatContentTypeLabel(targetType)} version ready`);
        showToast(`${formatContentTypeLabel(targetType)} content ready.`);
    } catch (error) {
        updateMessageState("Something went wrong");
        showToast(error.message, true);
    } finally {
        setResponseLoading(false);
        setOverlayLoading(false);
        setBusyButtons(false);
    }
}

async function handleCopy() {
    const output = getElement("content");
    if (!output || !output.value.trim()) {
        showToast("There is no content to copy.", true);
        return;
    }

    try {
        await navigator.clipboard.writeText(output.value);
        showToast("Content copied to clipboard.");
    } catch (error) {
        showToast("Copy failed. Please try again.", true);
    }
}

function handleClear() {
    const promptInput = getElement("prompt");
    const output = getElement("content");

    if (promptInput) {
        promptInput.value = "";
    }

    if (output) {
        output.value = "";
        output.classList.remove("hidden");
    }

    updateContentBadge("Ready");
    updateMessageState("Waiting for your prompt");
    showToast("Prompt and output cleared.");
}

function downloadTextFile() {
    const output = getElement("content");
    const promptInput = getElement("prompt");

    if (!output || !output.value.trim()) {
        showToast("There is no content to download.", true);
        return;
    }

    const blob = new Blob([output.value], { type: "text/plain;charset=utf-8" });
    const fileName = `${slugify(promptInput ? promptInput.value : "content")}.txt`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("TXT downloaded.");
}

function downloadPdfFile() {
    const output = getElement("content");
    const promptInput = getElement("prompt");

    if (!output || !output.value.trim()) {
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

    const title = (promptInput && promptInput.value.trim()) || "AI Content Studio";
    const margin = 48;
    const maxWidth = 500;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(title, margin, 60);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    const lines = doc.splitTextToSize(output.value, maxWidth);
    doc.text(lines, margin, 90);
    doc.save(`${slugify(title)}.pdf`);
    showToast("PDF downloaded.");
}

async function handleHistoryDelete(button) {
    const rowId = button.dataset.id;
    const url = button.dataset.url;

    if (!url || !rowId) {
        return;
    }

    button.disabled = true;

    try {
        await postJson(url, {});
        const row = getElement(`history-row-${rowId}`);
        if (row) {
            row.remove();
        }
        showToast("History item deleted.");
    } catch (error) {
        showToast(error.message, true);
        button.disabled = false;
    }
}

function bindDashboardActions() {
    const generateBtn = getElement("generateBtn");
    const copyBtn = getElement("copyBtn");
    const clearBtn = getElement("clearBtn");
    const downloadTxtBtn = getElement("downloadTxtBtn");
    const downloadPdfBtn = getElement("downloadPdfBtn");
    const convertButtons = document.querySelectorAll(".convert-button");
    const content = getElement("content");

    if (generateBtn) {
        generateBtn.addEventListener("click", handleGenerate);
    }

    convertButtons.forEach((button) => {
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

    if (content && content.value.trim()) {
        updateMessageState("Draft ready");
    }
}

function bindHistoryActions() {
    const deleteButtons = document.querySelectorAll(".delete-history-btn");
    deleteButtons.forEach((button) => {
        button.addEventListener("click", () => handleHistoryDelete(button));
    });
}

document.addEventListener("DOMContentLoaded", () => {
    bindDashboardActions();
    bindHistoryActions();
});

