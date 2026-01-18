javascript:(() => {
  // get selection from user
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    alert("Please select text in Confluence first.");
    return;
  }

  // get paragraph containing the selection
  const paragraph = selection.anchorNode?.parentElement?.closest("p");
  if (!paragraph) {
    alert("Please select text inside a paragraph.");
    return;
  }

  // get index of paragraph among all paragraphs on the page
  const allParagraphs = Array.from(document.querySelectorAll("p"));
  
  // get page id from URL path (backup method)
  function backupPageId() {
    const path = window.location.pathname;
    const parts = path.split("/");

    const pagesIndex = parts.indexOf("pages");
    if (pagesIndex === -1 || !parts[pagesIndex + 1]) {
      return null;
    }

    return parts[pagesIndex + 1];
  }

  // try getting page id from query params first
  let pageId = new URLSearchParams(window.location.search).get("pageId");

  // fallback to extracting page id from URL path
  if (!pageId) {
    pageId = backupPageId();
  }

  // fail if page id still cannot be determined
  if (!pageId) {
    alert("Page ID not found in URL.");
    return;
  }

  // build payload for Figma plugin
  function normalizeAnchor(text) {
    return text
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
  }

  function exactContentHash(text) {
    return btoa(
      new TextEncoder().encode(text)
        .reduce((s, b) => s + String.fromCharCode(b), "")
    );
  }

  let payload = {
    pageId: pageId,
    anchor: normalizeAnchor(paragraph.innerText),
    contentHash: exactContentHash(paragraph.innerText),
    text: paragraph.innerText
  };

  // copy payload to clipboard
  navigator.clipboard.writeText(JSON.stringify(payload, null, 2));

  // notify user
  alert("Confluence text copied to clipboard.");
})();