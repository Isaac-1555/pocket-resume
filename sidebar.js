// sidebar.js
document.addEventListener('DOMContentLoaded', () => {
  const generateBtn = document.getElementById('generateBtn');
  const fillFormBtn = document.getElementById('fillFormBtn');
  const fillFormLabel = document.getElementById('fillFormLabel');
  const fillProfileCard = document.getElementById('fillProfileCard');
  const fillProfileSetupBtn = document.getElementById('fillProfileSetupBtn');
  const fillResultCard = document.getElementById('fillResultCard');
  const fillResultTitle = document.getElementById('fillResultTitle');
  const fillResultText = document.getElementById('fillResultText');
  const fillManualCount = document.getElementById('fillManualCount');
  const filesList = document.getElementById('filesList');
  const filesHint = document.getElementById('filesHint');
  const filesTitle = document.getElementById('filesTitle');
  const filesTitleText = document.getElementById('filesTitleText');
  const filesCaret = document.getElementById('filesCaret');
  const clearFilesBtn = document.getElementById('clearFilesBtn');
  const downloadOnGenerateToggle = document.getElementById('downloadOnGenerateToggle');
  const uploadResumeInput = document.getElementById('uploadResumeInput');
  const uploadResumeLabel = document.getElementById('uploadResumeLabel');
  const uploadResumeText = document.getElementById('uploadResumeText');
  const trackJobBtn = document.getElementById('trackJobBtn');
  const trackJobLabel = document.getElementById('trackJobLabel');
  let statusTimer = null;
  let letterStatusTimer = null;
  let motionPreference = true;
  let generationRequestTimer = null;
  let fillStatusTimer = null;
  let fillRunning = false;
  let lastError = '';
  let lastErrorRaw = '';
  let downloadOnGenerate = false;
  let pendingPdfSave = Promise.resolve();
  let pdfContext = { url: '', title: '', company: '' };
  let filesTitleTimer = null;
  let filesTitleValue = '';
  let filesHintTimer = null;
  let filesState = null;
  let filesSeen = false;
  let lastFilesUrlKey = '';
  let activePageUrl = '';
  let activePageTitle = '';
  let attachBusy = false;
  const settingsBtn = document.getElementById('settingsBtn');
  const resumeType = document.getElementById('resumeType');
  const resumeSelectorDiv = document.getElementById('resumeSelector');
  const coverLetterBtn = document.getElementById('coverLetterBtn');
  const coverLetterLabel = document.getElementById('coverLetterLabel');
  const generateLabel = document.getElementById('generateLabel');
  const errorInfoBtn = document.getElementById('errorInfoBtn');
  const errorModal = document.getElementById('errorModal');
  const errorBackdrop = document.getElementById('errorBackdrop');
  const errorMessageText = document.getElementById('errorMessageText');
  const errorCopyBtn = document.getElementById('errorCopyBtn');
  const errorCloseBtn = document.getElementById('errorCloseBtn');
  const errorOpenSettingsBtn = document.getElementById('errorOpenSettingsBtn');
  const setupCard = document.getElementById('setupCard');
  const setupCompact = document.getElementById('setupCompact');
  const setupSkipBtn = document.getElementById('setupSkipBtn');
  const setupDoneBtn = document.getElementById('setupDoneBtn');
  const setupDoneText = document.getElementById('setupDoneText');
  const setupVideoOffer = document.getElementById('setupVideoOffer');
  const setupWatchVideoBtn = document.getElementById('setupWatchVideoBtn');
  const setupVideoNoBtn = document.getElementById('setupVideoNoBtn');
  const featureVideoBtn = document.getElementById('featureVideoBtn');
  const setupResumeBtn = document.getElementById('setupResumeBtn');
  const accountBtn = document.getElementById('accountBtn');
  const reviewCard = document.getElementById('reviewCard');
  const accessReminder = document.getElementById('accessReminder');
  const accessReminderText = document.getElementById('accessReminderText');
  const offlineReport = document.getElementById('offlineReport');
  const offlineLetterNote = document.getElementById('offlineLetterNote');
  const offlineLetterNoteText = document.getElementById('offlineLetterNoteText');
  const offlineLetterSettingsBtn = document.getElementById('offlineLetterSettingsBtn');
  const jdReviewModal = document.getElementById('jdReviewModal');
  const jdReviewBackdrop = document.getElementById('jdReviewBackdrop');
  const jdReviewTitleInput = document.getElementById('jdTitleInput');
  const jdReviewCompanyInput = document.getElementById('jdCompanyInput');
  const jdReviewLocationInput = document.getElementById('jdLocationInput');
  const jdReviewRecipientInput = document.getElementById('jdRecipientInput');
  const jdReviewChips = document.getElementById('jdKeywordChips');
  const jdReviewEmptyHint = document.getElementById('jdReviewEmptyHint');
  const jdReviewCountdown = document.getElementById('jdReviewCountdown');
  const jdReviewSkipCheck = document.getElementById('jdReviewSkipCheck');
  const jdReviewApplyBtn = document.getElementById('jdReviewApplyBtn');
  const jdReviewCancelBtn = document.getElementById('jdReviewCancelBtn');
  const jdCompanyHint = document.getElementById('jdCompanyHint');
  const jdCompanySuggestion = document.getElementById('jdCompanySuggestion');
  const jdCompanySuggestionText = document.getElementById('jdCompanySuggestionText');
  const jdCompanyNewBtn = document.getElementById('jdCompanyNewBtn');
  const jdCompanyCandidates = document.getElementById('jdCompanyCandidates');
  const jdTitleHint = document.getElementById('jdTitleHint');
  const jdTitleSuggestion = document.getElementById('jdTitleSuggestion');
  const jdTitleSuggestionText = document.getElementById('jdTitleSuggestionText');
  const jdTitleNewBtn = document.getElementById('jdTitleNewBtn');
  const jdTitleCandidates = document.getElementById('jdTitleCandidates');
  const jdTitleNote = document.getElementById('jdTitleNote');
  const jdLocationHint = document.getElementById('jdLocationHint');
  const jdLocationSuggestion = document.getElementById('jdLocationSuggestion');
  const jdLocationSuggestionText = document.getElementById('jdLocationSuggestionText');
  const jdLocationNewBtn = document.getElementById('jdLocationNewBtn');
  const jdLocationCandidates = document.getElementById('jdLocationCandidates');
  const jdTitleTypeahead = document.getElementById('jdTitleTypeahead');
  const jdCompanyTypeahead = document.getElementById('jdCompanyTypeahead');
  const jdLocationTypeahead = document.getElementById('jdLocationTypeahead');
  const jdListingNote = document.getElementById('jdListingNote');
  const directories = {
    get company() { return window.PocketResumeCompanyDirectory || null; },
    get title() { return window.PocketResumeTitleDirectory || null; },
    get location() { return window.PocketResumeLocationDirectory || null; }
  };

  const JD_REVIEW_TIMEOUT_MS = 30000;
  const JD_DETAIL_FIELDS = ['title', 'company', 'location', 'recruiterName'];
  const JD_CORRECTIONS_LIMIT = 10;
  const JD_TRACKING_PARAMS = [
    'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
    'gh_src', 'ref', 'source', 'fbclid', 'gclid'
  ];

  let universalCoverLetter = null;
  let lastJobMeta = null;
  let lastJdCorrection = null;
  let generationActive = false;
  let gate = { state: 'loading' };

  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function motionOn() {
    return motionPreference && !prefersReducedMotion();
  }

  function applyMotionPreference(enabled) {
    motionPreference = enabled !== false;
  }

  chrome.storage.local.get('animationsEnabled', (data) => applyMotionPreference(data.animationsEnabled !== false));
  chrome.runtime.sendMessage({ type: 'ENSURE_SKILL_LEXICON' }, () => void chrome.runtime.lastError);
  chrome.runtime.sendMessage({ type: 'ENSURE_COMPANY_DIRECTORY' }, () => void chrome.runtime.lastError);
  chrome.runtime.sendMessage({ type: 'ENSURE_TITLE_DIRECTORY' }, () => void chrome.runtime.lastError);
  chrome.runtime.sendMessage({ type: 'ENSURE_LOCATION_DIRECTORY' }, () => void chrome.runtime.lastError);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.animationsEnabled) {
      applyMotionPreference(changes.animationsEnabled.newValue !== false);
    }
    if (area === 'local' && changes.downloadOnGenerate) {
      downloadOnGenerate = changes.downloadOnGenerate.newValue === true;
      if (downloadOnGenerateToggle) downloadOnGenerateToggle.checked = downloadOnGenerate;
    }
    if (area === 'local' && changes.generatedPdfs) {
      renderFiles();
    }
    if (area === 'local' && changes.applications) {
      refreshTrackButton().catch(() => {});
    }
  });

  function downloadPdfDocument(doc, filename) {
    const anchorFallback = () => {
      try {
        doc.save(filename);
        console.log('[PDF] saved via anchor download', filename);
      } catch (error) {
        console.error('[PDF] save failed', filename, error);
      }
    };

    if (!chrome.downloads || typeof chrome.downloads.download !== 'function') {
      anchorFallback();
      return;
    }

    try {
      const blob = doc.output('blob');
      const url = URL.createObjectURL(blob);
      chrome.downloads.download({ url, filename, saveAs: false }, (downloadId) => {
        if (chrome.runtime.lastError || downloadId === undefined) {
          console.warn('[PDF] downloads API failed, using anchor download:', chrome.runtime.lastError?.message);
          URL.revokeObjectURL(url);
          anchorFallback();
          return;
        }
        console.log('[PDF] saved', filename, downloadId);
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      });
    } catch (error) {
      console.warn('[PDF] blob export failed, using anchor download:', error);
      anchorFallback();
    }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('Could not read the PDF bytes'));
      reader.readAsDataURL(blob);
    });
  }

  async function storePdf(doc, filename, meta) {
    const store = window.PocketResumePdfStore;
    if (!store) return false;
    let blob;
    try {
      blob = doc.output('blob');
    } catch (error) {
      console.warn('[PDF] blob export failed:', error);
      return false;
    }
    if (blob.size > store.MAX_PDF_BYTES) {
      console.warn('[PDF] too large to keep locally:', blob.size);
      return false;
    }
    const dataUrl = await blobToDataUrl(blob);
    await store.savePdf({
      kind: meta.kind || 'resume',
      filename,
      dataUrl,
      size: blob.size,
      url: meta.url || pdfContext.url || '',
      title: meta.title || pdfContext.title || '',
      company: meta.company || pdfContext.company || '',
      resumeId: meta.resumeId || ''
    });
    return true;
  }

  function savePdfDocument(doc, filename, meta = {}) {
    pendingPdfSave = pendingPdfSave
      .then(async () => {
        const stored = await storePdf(doc, filename, meta);
        if (downloadOnGenerate) downloadPdfDocument(doc, filename);
        if (!stored) console.warn('[PDF] not kept in the panel:', filename);
        renderFiles();
      })
      .catch((error) => {
        console.error('[PDF] save failed:', filename, error);
      });
    return pendingPdfSave;
  }

  window.PocketResumeSavePdf = savePdfDocument;

  // --- Files shelf: generated PDFs kept in chrome.storage.local ---
  const FILE_DRAG_TYPE = 'application/x-pocketresume-file';
  const ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
  const ICON_ATTACH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>';
  const ICON_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
  const ICON_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>';
  const ICON_PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>';

  function formatBytes(size) {
    const bytes = Number(size) || 0;
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function fileKindLabel(kind) {
    return kind === 'cover-letter' ? 'Cover letter' : 'Resume';
  }

  function filesLabel(state) {
    return [state && state.company, state && state.title].filter(Boolean).join(' · ');
  }

  function stopFilesTitle() {
    if (filesTitleTimer) {
      clearInterval(filesTitleTimer);
      filesTitleTimer = null;
    }
  }

  function setFilesTitle(text, { flash = false } = {}) {
    const next = String(text || '').trim();
    if (!filesTitle) return;
    if (next === filesTitleValue) return;
    filesTitleValue = next;
    stopFilesTitle();
    if (!next) {
      filesTitle.classList.add('hidden');
      if (filesTitleText) filesTitleText.textContent = '';
      return;
    }
    filesTitle.classList.remove('hidden');
    if (!motionOn()) {
      if (filesTitleText) filesTitleText.textContent = next;
      if (filesCaret) filesCaret.classList.add('done');
      return;
    }
    if (filesTitleText) filesTitleText.textContent = '';
    if (filesCaret) filesCaret.classList.remove('done');
    let index = 0;
    filesTitleTimer = setInterval(() => {
      index += 1;
      if (filesTitleText) filesTitleText.textContent = next.slice(0, index);
      if (index >= next.length) {
        stopFilesTitle();
        if (filesCaret) filesCaret.classList.add('done');
      }
    }, 26);
    if (flash) {
      filesTitle.classList.remove('swap');
      void filesTitle.offsetWidth;
      filesTitle.classList.add('swap');
    }
  }

  function updateFilesHint(state) {
    if (!filesHint) return;
    const items = (state && state.items) || [];
    if (!items.length) {
      filesHint.textContent = 'Generate a resume to keep it here — then drag it onto any page or tap Attach.';
      filesHint.classList.remove('stale');
      return;
    }
    const posting = items.filter((item) => item.pinned !== true);
    if (!posting.length) {
      filesHint.textContent = 'Ready-made resume — tap Attach on any application.';
      filesHint.classList.remove('stale');
      return;
    }
    const store = window.PocketResumePdfStore;
    const storedKey = state.urlKey || '';
    const activeKey = store ? store.normalizeUrlKey(activePageUrl) : '';
    if (storedKey && activeKey && storedKey !== activeKey) {
      filesHint.textContent = 'Not this page — these files belong to the posting above.';
      filesHint.classList.add('stale');
      return;
    }
    filesHint.textContent = 'Drag it onto the page — or tap Attach.';
    filesHint.classList.remove('stale');
  }

  function flashFilesHint(text) {
    if (!filesHint) return;
    if (filesHintTimer) {
      clearTimeout(filesHintTimer);
      filesHintTimer = null;
    }
    filesHint.textContent = text;
    filesHint.classList.remove('stale');
    filesHintTimer = setTimeout(() => {
      filesHintTimer = null;
      updateFilesHint(filesState);
    }, 4000);
  }

  function fileButton(label, icon, onClick, danger) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = danger ? 'file-btn danger' : 'file-btn';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.innerHTML = icon;
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      onClick();
    });
    return button;
  }

  function buildFileCard(item, state) {
    const card = document.createElement('div');
    card.className = item.pinned === true ? 'file-card pinned' : 'file-card';
    card.draggable = true;
    card.dataset.id = item.id;
    if (item.pinned === true) card.dataset.pinned = 'true';

    const icon = document.createElement('span');
    icon.className = 'file-icon';
    icon.textContent = 'PDF';

    const meta = document.createElement('div');
    meta.className = 'file-meta';

    const name = document.createElement('p');
    name.className = 'file-name';
    name.textContent = item.filename || 'document.pdf';
    name.title = item.filename || '';

    const sub = document.createElement('p');
    sub.className = 'file-sub';
    const label = item.pinned === true ? 'Ready-made' : filesLabel(state);
    sub.textContent = [fileKindLabel(item.kind), label, formatBytes(item.size)].filter(Boolean).join(' · ');

    meta.appendChild(name);
    meta.appendChild(sub);

    const actions = document.createElement('div');
    actions.className = 'file-actions';
    actions.appendChild(fileButton('Attach to the page', ICON_ATTACH, () => attachStoredPdf(item)));
    actions.appendChild(fileButton('Download', ICON_DOWNLOAD, () => downloadStoredPdf(item)));
    actions.appendChild(fileButton('Open in a new tab', ICON_OPEN, () => openStoredPdf(item)));
    const pinButton = fileButton(item.pinned === true ? 'Unpin' : 'Keep pinned', ICON_PIN, () => togglePinStoredPdf(item));
    if (item.pinned === true) pinButton.classList.add('pin');
    actions.appendChild(pinButton);
    actions.appendChild(fileButton('Delete', ICON_TRASH, () => removeStoredPdf(item.id), true));

    card.appendChild(icon);
    card.appendChild(meta);
    card.appendChild(actions);

    card.addEventListener('dragstart', (event) => onFileDragStart(event, item, card));
    card.addEventListener('dragend', () => card.classList.remove('dragging'));
    return card;
  }

  async function togglePinStoredPdf(item) {
    const store = window.PocketResumePdfStore;
    if (!store || !item) return;
    await store.setPinned(item.id, item.pinned !== true);
    renderFiles();
    flashFilesHint(item.pinned === true
      ? `${item.filename || 'The file'} goes when the posting changes.`
      : `${item.filename || 'The file'} stays for every posting.`);
  }

  function onFileDragStart(event, item, card) {
    const store = window.PocketResumePdfStore;
    if (!store) return;
    let file;
    try {
      file = store.dataUrlToFile(item.dataUrl, item.filename);
    } catch (error) {
      console.error('[Files] could not build the drag file:', error);
      return;
    }
    event.dataTransfer.effectAllowed = 'copyMove';
    // The id and the name go on the data transfer first: some engines refuse
    // more text once a file item is in the list.
    event.dataTransfer.setData(FILE_DRAG_TYPE, item.id);
    event.dataTransfer.setData('text/plain', item.filename || 'document.pdf');
    try {
      event.dataTransfer.items.add(file);
    } catch (error) {
      console.warn('[Files] file drag unsupported:', error);
    }
    card.classList.add('dragging');
  }

  async function renderFiles() {
    const store = window.PocketResumePdfStore;
    if (!store || !filesList) return;
    let state;
    try {
      state = await store.getState();
    } catch (error) {
      console.warn('[Files] read failed:', error);
      return;
    }
    filesState = state;
    const urlKey = state.urlKey || '';
    const firstPaint = !filesSeen;
    filesSeen = true;
    const replaced = !firstPaint && !!urlKey && urlKey !== lastFilesUrlKey;
    lastFilesUrlKey = urlKey;
    filesList.innerHTML = '';
    filesList.classList.toggle('replaced', replaced);
    const items = state.items || [];
    const posting = items.filter((item) => item.pinned !== true);
    const readyMade = items.length > posting.length;
    for (const item of items) {
      filesList.appendChild(buildFileCard(item, state));
    }
    if (clearFilesBtn) clearFilesBtn.style.display = posting.length ? '' : 'none';
    const shelfLabel = posting.length ? filesLabel(state) : (readyMade ? 'Ready-made resume' : '');
    setFilesTitle(shelfLabel, { flash: replaced });
    if (replaced) flashFilesHint('Replaced the files from the previous posting.');
    else if (!filesHintTimer) updateFilesHint(state);
  }

  async function removeStoredPdf(id) {
    const store = window.PocketResumePdfStore;
    if (!store || !id) return;
    await store.removeItem(id);
    renderFiles();
  }

  function downloadStoredPdf(item) {
    const store = window.PocketResumePdfStore;
    if (!store) return;
    let blob;
    try {
      blob = store.dataUrlToBlob(item.dataUrl);
    } catch (error) {
      console.error('[Files] could not read the PDF:', error);
      return;
    }
    const url = URL.createObjectURL(blob);
    if (!chrome.downloads || typeof chrome.downloads.download !== 'function') {
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = item.filename || 'document.pdf';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return;
    }
    chrome.downloads.download({ url, filename: item.filename || 'document.pdf', saveAs: false }, (downloadId) => {
      if (chrome.runtime.lastError || downloadId === undefined) {
        console.warn('[Files] download failed:', chrome.runtime.lastError?.message);
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    });
  }

  function openStoredPdf(item) {
    const store = window.PocketResumePdfStore;
    if (!store) return;
    try {
      const blob = store.dataUrlToBlob(item.dataUrl);
      const url = URL.createObjectURL(blob);
      chrome.tabs.create({ url });
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      console.warn('[Files] could not open the PDF:', error);
    }
  }

  // Dragging a file out of the panel loses its bytes on some Chrome builds, so
  // the page can also be handed the file directly.
  async function attachStoredPdf(item) {
    const store = window.PocketResumePdfStore;
    if (!store || !item || attachBusy) return;
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) {
      flashFilesHint('No active tab found. Open the application form and try again.');
      return;
    }
    const filename = item.filename || 'document.pdf';
    attachBusy = true;
    flashFilesHint(`Attaching ${filename}...`);
    chrome.runtime.sendMessage({
      type: 'ATTACH_FILE_TO_PAGE',
      payload: {
        tabId: tab.id,
        filename,
        kind: item.kind === 'cover-letter' ? 'cover-letter' : 'resume',
        mime: 'application/pdf',
        dataUrl: item.dataUrl || ''
      }
    }, (response) => {
      attachBusy = false;
      if (chrome.runtime.lastError) {
        flashFilesHint('Could not reach the page. Reload the tab and try again.');
        return;
      }
      if (!response || response.status === 'error') {
        flashFilesHint((response && response.message) || 'Could not attach the file to this page.');
        return;
      }
      flashFilesHint(`Attached ${filename} to the page.`);
    });
  }

  function setupFiles() {
    chrome.storage.local.get('downloadOnGenerate', (data) => {
      downloadOnGenerate = data.downloadOnGenerate === true;
      if (downloadOnGenerateToggle) downloadOnGenerateToggle.checked = downloadOnGenerate;
    });
    if (downloadOnGenerateToggle) {
      downloadOnGenerateToggle.addEventListener('change', () => {
        downloadOnGenerate = downloadOnGenerateToggle.checked;
        chrome.storage.local.set({ downloadOnGenerate });
      });
    }
    if (clearFilesBtn) {
      clearFilesBtn.addEventListener('click', async () => {
        const store = window.PocketResumePdfStore;
        if (!store) return;
        await store.clearStore();
        renderFiles();
        flashFilesHint('Cleared this posting\'s files. Pinned resumes are kept.');
      });
    }
    if (uploadResumeInput) {
      uploadResumeInput.addEventListener('change', async () => {
        const file = uploadResumeInput.files && uploadResumeInput.files[0];
        uploadResumeInput.value = '';
        if (!file) return;
        if (uploadResumeLabel) uploadResumeLabel.classList.add('busy');
        if (uploadResumeText) uploadResumeText.textContent = 'Reading PDF…';
        try {
          await uploadReadyMadePdf(file);
        } catch (error) {
          console.warn('[Files] could not read the uploaded PDF:', error);
          flashFilesHint('Could not read that PDF. Try another file.');
        } finally {
          if (uploadResumeLabel) uploadResumeLabel.classList.remove('busy');
          if (uploadResumeText) uploadResumeText.textContent = 'Upload a ready-made resume (PDF)';
        }
      });
    }
    renderFiles();
  }

  async function uploadReadyMadePdf(file) {
    const store = window.PocketResumePdfStore;
    if (!store || !file) return;
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    if (!isPdf) {
      flashFilesHint('That is not a PDF — choose a .pdf file.');
      return;
    }
    if (file.size > store.MAX_PDF_BYTES) {
      flashFilesHint('That PDF is too big to keep in the panel (25 MB max).');
      return;
    }
    const dataUrl = await blobToDataUrl(file);
    await store.addPinnedPdf({
      filename: file.name || 'resume.pdf',
      dataUrl,
      size: file.size
    });
    renderFiles();
    flashFilesHint(`Pinned ${file.name || 'the resume'} for quick uploads.`);
  }

  function refreshActivePage() {
    if (!chrome.windows || typeof chrome.windows.getCurrent !== 'function') return;
    chrome.windows.getCurrent((win) => {
      const windowId = win && win.id;
      chrome.runtime.sendMessage({ type: 'GET_ACTIVE_PAGE', payload: { windowId } }, (response) => {
        if (chrome.runtime.lastError || !response || response.status !== 'success') return;
        activePageUrl = response.url || '';
        activePageTitle = response.title || '';
        renderFiles();
        refreshTrackButton().catch(() => {});
      });
    });
  }

  function setMatchReport(report, hasCoverLetter = false, extraNote = '') {
    if (!offlineReport) return;
    if (!report) {
      offlineReport.textContent = '';
      offlineReport.classList.remove('show');
      return;
    }
    const confidence = report.parseQuality === 'low' ? ' · low confidence' : '';
    const keywords = report.jdSkillCount ? ` · ${report.jdSkillCount} keywords` : '';
    const skillsAdded = report.skillsAdded && report.skillsAdded.length ? ` · +${report.skillsAdded.length} skills` : '';
    const aligned = report.termsAligned && report.termsAligned.length
      ? ` · ${report.termsAligned.length === 1 ? '1 term aligned' : `${report.termsAligned.length} terms aligned`}`
      : '';
    const emphasized = report.emphasisCount ? ` · ${report.emphasisCount} terms in bold` : '';
    const unverified = report.skillsAddedUnverified && report.skillsAddedUnverified.length
      ? ` · +${report.skillsAddedUnverified.length} from the posting (unverified)`
      : '';
    const noEvidence = (!report.skillsAdded || !report.skillsAdded.length) && report.skillsSkippedNoEvidence && report.skillsSkippedNoEvidence.length
      ? ` · ${report.skillsSkippedNoEvidence.length} JD skills not in your resume`
      : '';
    const noMasterSkills = report.masterSkillCount === 0 ? ' · your resume has no skills — add them in Settings' : '';
    const missing = report.missingRequired && report.missingRequired.length
      ? ` · missing: ${report.missingRequired.slice(0, 3).join(', ')}`
      : '';
    const letter = hasCoverLetter ? ' · cover letter' : '';
    const noKeywords = report.jdWarnings && report.jdWarnings.length
      ? ' · no JD keywords found — reload the posting and try again'
      : '';
    const note = extraNote ? ` · ${extraNote}` : '';
    offlineReport.textContent = `JD match ${report.score}%${keywords}${skillsAdded}${aligned}${emphasized}${unverified}${noEvidence}${noMasterSkills}${confidence}${missing}${noKeywords}${letter}${note}`;
    offlineReport.classList.add('show');
  }

  function layoutNote(result) {
    if (!result) return '';
    if (result.layout === 'pocketresume') {
      return result.pages > 1 ? `${result.pages} pages` : '';
    }
    if (result.layout !== 'deedy') return '';
    if (!result.fitted) return 'Double Sided could not fit one page — saved the tightest version';
    const dropped = Array.isArray(result.dropped) ? result.dropped : [];
    if (dropped.length > 3) return `Double Sided fit to one page (trimmed ${dropped.length} sections)`;
    if (dropped.length) return `Double Sided fit to one page (trimmed ${dropped.join(', ')})`;
    if (result.bulletsReduced) return 'Double Sided fit to one page (shortened bullets)';
    return '';
  }

  function coverLetterFor(list, legacy, resumeId) {
    const items = Array.isArray(list) ? list : [];
    const resume = items.find((item) => item && item.id === resumeId) || items[0] || null;
    const letter = resume?.coverLetter;
    if (letter && String(letter.body || '').trim()) return letter;
    return legacy && String(legacy.body || '').trim() ? legacy : null;
  }

  function currentCoverLetter() {
    const list = Array.isArray(gate.list) && gate.list.length ? gate.list : loadedResumes;
    return coverLetterFor(list, universalCoverLetter, selectedResumeId);
  }

  function hasCoverLetter() {
    return !!currentCoverLetter();
  }

  function setOfflineLetterNote(visible, reason = 'Cover letter not set up —') {
    if (!offlineLetterNote) return;
    offlineLetterNote.style.display = visible ? 'block' : 'none';
    if (visible && offlineLetterNoteText) offlineLetterNoteText.textContent = reason;
  }

  function openUniversalLetterSettings() {
    chrome.storage.local.set({ openCoverLetterSection: { resumeId: selectedResumeId } }, () => {
      chrome.runtime.openOptionsPage();
    });
  }

  if (offlineLetterSettingsBtn) {
    offlineLetterSettingsBtn.addEventListener('click', openUniversalLetterSettings);
  }

  let trackerCaptureEnabled = true;
  chrome.storage.local.get(['trackerCaptureEnabled'], (data) => {
    trackerCaptureEnabled = data.trackerCaptureEnabled !== false;
  });

  // --- Resume selector state ---
  let loadedResumes = [];
  let selectedResumeId = null;
  // Custom Select Logic
  const customSelect = document.querySelector('.custom-select');
  const customOptions = document.querySelectorAll('.custom-option');
  const customSelectText = document.getElementById('customSelectText');
  const arrow = document.querySelector('.arrow');

  function normalizeResumeStyle(selectedStyle) {
    switch (selectedStyle) {
      case 'deedy':
      case 'academic-cv':
      case 'professional':
        return selectedStyle;
      default:
        return 'professional';
    }
  }

  function getResumeStyleConfig(selectedStyle) {
    switch (normalizeResumeStyle(selectedStyle)) {
      case 'deedy':
        return { layout: 'deedy' };
      case 'academic-cv':
        return { layout: 'academic-cv' };
      case 'professional':
      default:
        return { layout: 'pocketresume' };
    }
  }

  function resolveStoredResumeStyle(storedStyle, storedLayout) {
    if (storedLayout === 'deedy') return 'deedy';
    if (storedLayout === 'academic-cv') return 'academic-cv';
    return normalizeResumeStyle(storedStyle);
  }

  if (customSelect && customSelectText) {
      // Toggle dropdown
      document.querySelector('.custom-select__trigger').addEventListener('click', function(e) {
        customSelect.classList.toggle('open');
        e.stopPropagation();
      });

      // Handle option selection
      customOptions.forEach(option => {
        option.addEventListener('click', function(e) {
          if (!this.classList.contains('selected')) {
            // Update selected class
            customOptions.forEach(opt => opt.classList.remove('selected'));
            this.classList.add('selected');
            
            // Update text
            customSelectText.textContent = this.textContent;
            
            // Update hidden select
            const value = this.getAttribute('data-value');
            resumeType.value = value;

            // Persist selection
            chrome.storage.local.set({ resumeType: value }, () => {
              chrome.storage.local.remove('resumeLayout');
            });
          }
          // Close dropdown
          customSelect.classList.remove('open');
          e.stopPropagation();
        });
      });

      // Close when clicking outside
      window.addEventListener('click', function(e) {
        if (!customSelect.contains(e.target)) {
          customSelect.classList.remove('open');
        }
      });
  }


  // Load settings + resumes
  chrome.storage.local.get(['resumes', 'userProfile', 'resumeType', 'resumeLayout', 'selectedResumeId', 'onboarding', 'onboardingCompleted', 'universalCoverLetter'], (data) => {
    universalCoverLetter = data.universalCoverLetter || null;
    // Migrate legacy profile
    if (data.userProfile && (!data.resumes || data.resumes.length === 0)) {
      loadedResumes = [{ id: 'migrated_1', label: 'Resume 1', content: data.userProfile }];
    } else if (data.resumes && data.resumes.length > 0) {
      loadedResumes = data.resumes;
    }

    const hasResumes = loadedResumes.some((resume) => (resume.jsonContent || resume.content || '').trim());
    if (hasResumes && !data.onboardingCompleted) {
      renderSetupCompleteCard();
    }

    // Set selected resume
    if (data.selectedResumeId && loadedResumes.find(r => r.id === data.selectedResumeId)) {
      selectedResumeId = data.selectedResumeId;
    } else if (loadedResumes.length > 0) {
      selectedResumeId = loadedResumes[0].id;
    }

    // Render resume selector (only if 2+ resumes)
    renderResumeSelector();

    // Restore persisted resume style
    const storedResumeStyle = resolveStoredResumeStyle(data.resumeType, data.resumeLayout);
    if (storedResumeStyle) {
      resumeType.value = storedResumeStyle;
      // Update custom dropdown UI to match
      if (customSelectText) {
        customOptions.forEach(opt => {
          if (opt.getAttribute('data-value') === storedResumeStyle) {
            customOptions.forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            customSelectText.textContent = opt.textContent;
          }
        });
      }
    }

    if (data.resumeLayout || data.resumeType !== storedResumeStyle) {
      chrome.storage.local.set({ resumeType: storedResumeStyle }, () => {
        chrome.storage.local.remove('resumeLayout');
      });
    }
  });

  // --- Resume Selector Rendering ---
  function renderResumeSelector() {
    if (loadedResumes.length < 2) {
      resumeSelectorDiv.style.display = 'none';
      return;
    }

    resumeSelectorDiv.style.display = 'flex';
    resumeSelectorDiv.innerHTML = '';

    loadedResumes.forEach((resume, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'glass style-btn' + (resume.id === selectedResumeId ? ' active' : '');
      btn.title = resume.label || `Resume ${index + 1}`;
      btn.innerHTML = `${resumeIconSvg(resume.icon)}<span class="rs-label">${escapeHtml(resume.label || `Resume ${index + 1}`)}</span>`;
      btn.addEventListener('click', () => {
        selectedResumeId = resume.id;
        chrome.storage.local.set({ selectedResumeId: resume.id });
        // Update active state
        resumeSelectorDiv.querySelectorAll('.style-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
      resumeSelectorDiv.appendChild(btn);
    });
  }

  const RESUME_ICONS = {
    doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    pen: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/>',
    data: '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>'
  };

  function resumeIconSvg(iconId) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RESUME_ICONS[iconId] || RESUME_ICONS.doc}</svg>`;
  }

  function escapeHtml(str) {
    return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function sanitizeJsonControlChars(text) {
    let out = '';
    let inString = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (!inString) {
        if (ch === '"') inString = true;
        out += ch;
        continue;
      }
      if (ch === '\\') {
        out += ch + (text[i + 1] || '');
        i++;
        continue;
      }
      if (ch === '"') {
        inString = false;
        out += ch;
        continue;
      }
      const code = ch.charCodeAt(0);
      if (code < 0x20) {
        if (code === 0x0A) out += '\\n';
        else if (code === 0x0D) out += '\\r';
        else if (code === 0x09) out += '\\t';
        else out += '\\u' + code.toString(16).padStart(4, '0');
        continue;
      }
      out += ch;
    }
    return out;
  }

  settingsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  if (trackJobBtn) {
    trackJobBtn.addEventListener('click', () => {
      trackCurrentJob();
    });
  }


  // --- Setup / onboarding card ---
  function setSetupStepDone(stepId, done) {
    const row = document.getElementById(stepId);
    if (row) row.classList.toggle('done', done);
  }

  function renderSetupCard() {
    if (!setupCard) return;
    hideGateCards();
    setSetupStepDone('setupStepResume', false);
    setSetupStepDone('setupStepCover', hasCoverLetter());
    setSetupStepDone('setupStepSave', false);
    setupCard.style.display = 'block';
  }

  function renderSetupCompleteCard() {
    if (!setupCard) return;
    if (setupCompact) setupCompact.style.display = 'none';
    const stepsEl = document.getElementById('setupSteps');
    const doneEl = document.getElementById('setupDoneState');
    const skipBtn = document.getElementById('setupSkipBtn');
    const titleEl = document.getElementById('setupTitle');
    if (stepsEl) stepsEl.style.display = 'none';
    if (skipBtn) skipBtn.style.display = 'none';
    if (doneEl) doneEl.style.display = 'block';
    if (titleEl) titleEl.textContent = 'Setup complete';
    if (setupDoneText) setupDoneText.innerHTML = "You're all set. Visit a job posting and click <strong>Generate Resume</strong>. Want a quick tour of every feature first?";
    setupCard.style.display = 'block';
    chrome.storage.local.set({ onboardingCompleted: true });
  }

  function startFeatureVideo() {
    // The tour frames are being re-captured for the new UI.
  }

  function startSetupTour(step) {
    chrome.storage.local.set({ onboarding: { step, dismissed: false } }, () => {
      chrome.runtime.openOptionsPage();
    });
  }

  document.querySelectorAll('#setupCard .setup-goto[data-tour-step]').forEach((btn) => {
    btn.addEventListener('click', () => startSetupTour(parseInt(btn.dataset.tourStep, 10) || 1));
  });
  if (setupSkipBtn) {
    setupSkipBtn.addEventListener('click', () => {
      chrome.storage.local.set({ onboarding: { step: null, dismissed: true } });
      setupCard.style.display = 'none';
      if (setupCompact) setupCompact.style.display = 'block';
    });
  }
  if (setupDoneBtn) {
    setupDoneBtn.addEventListener('click', () => {
      if (setupCard) setupCard.style.display = 'none';
    });
  }
  if (setupWatchVideoBtn) {
    setupWatchVideoBtn.addEventListener('click', () => startFeatureVideo(false));
  }
  if (setupVideoNoBtn) {
    setupVideoNoBtn.addEventListener('click', () => {
      chrome.storage.local.set({ featureVideoDeclined: true });
      if (setupVideoOffer) setupVideoOffer.style.display = 'none';
      if (setupDoneText) {
        setupDoneText.innerHTML = "You're all set. You can watch the <strong>feature tour</strong> anytime — the ▶ Feature tour button in the header above.";
      }
    });
  }
  if (featureVideoBtn) {
    featureVideoBtn.addEventListener('click', () => startFeatureVideo(true));
  }
  if (setupResumeBtn) {
    setupResumeBtn.addEventListener('click', () => startSetupTour(1));
  }

  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise((resolve) => setTimeout(() => resolve(null), ms)),
    ]);
  }

  function localAccessState() {
    const cloudSync = window.CloudSync;
    if (!cloudSync || typeof cloudSync.getAccessState !== 'function') return Promise.resolve(null);
    if (typeof cloudSync.isConfigured === 'function' && !cloudSync.isConfigured()) return Promise.resolve(null);
    return withTimeout(cloudSync.getAccessState().catch(() => null), 2500);
  }

  function requestBackgroundAccess(retried) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: 'CHECK_PRO_ACCESS' }, (response) => {
        if (chrome.runtime.lastError) {
          console.warn('[Sidebar] CHECK_PRO_ACCESS failed:', chrome.runtime.lastError.message);
          if (!retried) {
            setTimeout(() => resolve(requestBackgroundAccess(true)), 300);
            return;
          }
          resolve({ signedIn: false, isSupporter: false, error: true });
          return;
        }
        resolve(response || { signedIn: false, isSupporter: false, error: true });
      });
    });
  }

  // The side panel holds a real Clerk session, so its own copy is authoritative.
  // The service worker only has the page-published snapshot, used when the page
  // client cannot resolve.
  async function currentAccess() {
    const local = await localAccessState();
    if (local && local.healthy) {
      return {
        signedIn: !!local.signedIn,
        isSupporter: !!local.isSupporter,
        planPeriod: local.planPeriod || '',
        source: 'page',
      };
    }
    const background = await requestBackgroundAccess(false);
    return {
      signedIn: !!background.signedIn,
      isSupporter: !!background.isSupporter,
      planPeriod: background.planPeriod || '',
      error: !!background.error,
      source: background.source || 'sw',
    };
  }

  async function updateAccountButton() {
    if (!accountBtn) return;
    const access = await currentAccess();
    console.log('[Sidebar] access', {
      source: access.source,
      signedIn: !!access.signedIn,
      isSupporter: !!access.isSupporter,
      error: !!access.error,
    });
    const ACCOUNT_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';
    const setAccountLabel = (label) => { accountBtn.innerHTML = ACCOUNT_ICON + '<span>' + label + '</span>'; };
    accountBtn.style.display = 'inline-flex';
    if (!access.signedIn) {
      accountBtn.classList.remove('pro');
      setAccountLabel('Sign in');
      accountBtn.dataset.target = 'auth';
      return;
    }
    if (access.isSupporter) {
      accountBtn.classList.add('pro');
      setAccountLabel(access.planPeriod === 'year' ? 'Supporter · Yearly' : 'Supporter');
      accountBtn.dataset.target = 'options';
      return;
    }
    accountBtn.classList.remove('pro');
    setAccountLabel('Account');
    accountBtn.dataset.target = 'options';
  }

  if (accountBtn) {
    accountBtn.addEventListener('click', () => {
      if (accountBtn.dataset.target === 'auth') {
        openAccountAuth('signIn');
        return;
      }
      const target = accountBtn.dataset.target === 'pricing' ? 'options.html#cloud-pricing' : 'options.html';
      chrome.tabs.create({ url: chrome.runtime.getURL(target) });
    });
    updateAccountButton();
  }

  function showResumeFitWarning(pages) {
    return new Promise((resolve) => {
      const modal = document.getElementById('fitWarningModal');
      if (!modal) {
        resolve(true);
        return;
      }
      const pagesEl = document.getElementById('fitWarningPages');
      if (pagesEl) pagesEl.textContent = String(pages);
      const continueBtn = document.getElementById('fitWarningContinueBtn');
      const neverBtn = document.getElementById('fitWarningNeverBtn');
      const cancelBtn = document.getElementById('fitWarningCancelBtn');
      const backdrop = document.getElementById('fitWarningBackdrop');
      const finish = (proceed, hideForever = false) => {
        modal.style.display = 'none';
        if (hideForever) chrome.storage.local.set({ resumeFitWarningHidden: true });
        resolve(proceed);
      };
      if (continueBtn) continueBtn.onclick = () => finish(true);
      if (neverBtn) neverBtn.onclick = () => finish(true, true);
      if (cancelBtn) cancelBtn.onclick = () => finish(false);
      if (backdrop) backdrop.onclick = () => finish(false);
      modal.style.display = 'flex';
    });
  }

  async function confirmLongResume(pages) {
    if (!(pages > 1)) return true;
    const data = await chrome.storage.local.get('resumeFitWarningHidden');
    if (data.resumeFitWarningHidden) return true;
    return showResumeFitWarning(pages);
  }

  function jdMemory() {
    return window.PocketResumeJdCorrections || null;
  }

  function correctionFields(entry) {
    if (!entry || typeof entry !== 'object') return null;
    if (entry.fields && typeof entry.fields === 'object') return entry.fields;
    return entry;
  }

  function rawJdDetails(jobMeta) {
    const meta = jobMeta && typeof jobMeta === 'object' ? jobMeta : {};
    return {
      title: String((meta.titleMeta && meta.titleMeta.originalValue) || meta.title || '').trim(),
      company: String((meta.companyMeta && meta.companyMeta.originalValue) || meta.company || '').trim(),
      location: String((meta.locationMeta && meta.locationMeta.originalValue) || meta.location || '').trim()
    };
  }

  function legacyJdUrlKey(rawUrl) {
    const value = String(rawUrl || '').trim();
    if (!value) return '';
    try {
      const url = new URL(value);
      const params = new URLSearchParams(url.search);
      JD_TRACKING_PARAMS.forEach((name) => params.delete(name));
      url.search = params.toString();
      url.hash = '';
      return `${url.origin.toLowerCase()}${url.pathname}${url.search ? `?${url.search}` : ''}`;
    } catch {
      return value.toLowerCase();
    }
  }

  function jdUrlKey(rawUrl) {
    const memory = jdMemory();
    if (memory && typeof memory.normalizeUrlKey === 'function') return memory.normalizeUrlKey(rawUrl);
    const store = window.PocketResumePdfStore;
    if (store && typeof store.normalizeUrlKey === 'function') return store.normalizeUrlKey(rawUrl);
    return legacyJdUrlKey(rawUrl);
  }

  function jdLooseUrlKey(rawUrl) {
    const memory = jdMemory();
    if (memory && typeof memory.looseUrlKey === 'function') return memory.looseUrlKey(rawUrl);
    return legacyJdUrlKey(rawUrl).split('?')[0];
  }

  function jdSignature(raw) {
    const memory = jdMemory();
    if (memory && typeof memory.postingSignature === 'function') return memory.postingSignature(raw);
    return '';
  }

  function mergeJdCorrections(jobMeta, corrections) {
    const memory = jdMemory();
    const fields = correctionFields(corrections);
    if (memory && typeof memory.mergeFields === 'function') return memory.mergeFields(jobMeta, fields);
    const meta = jobMeta && typeof jobMeta === 'object' ? jobMeta : {};
    const values = {};
    JD_DETAIL_FIELDS.forEach((field) => {
      if (fields && Object.prototype.hasOwnProperty.call(fields, field)) {
        values[field] = String(fields[field] || '').trim();
        return;
      }
      values[field] = String(meta[field] || '').trim();
    });
    return values;
  }

  function rememberJdCorrection(url, raw, entry) {
    const fields = correctionFields(entry);
    if (!fields) return;
    const clean = {};
    JD_DETAIL_FIELDS.forEach((field) => {
      if (!Object.prototype.hasOwnProperty.call(fields, field)) return;
      clean[field] = String(fields[field] || '').trim();
    });
    if (!Object.keys(clean).length) return;
    lastJdCorrection = {
      fields: clean,
      urlKey: jdUrlKey(url),
      looseKey: jdLooseUrlKey(url),
      signature: jdSignature(raw)
    };
  }

  function sessionJdCorrection(url, raw) {
    if (!lastJdCorrection) return null;
    const looseKey = jdLooseUrlKey(url);
    const signature = jdSignature(raw);
    const samePath = !!looseKey && looseKey === lastJdCorrection.looseKey;
    const samePosting = !!signature && signature === lastJdCorrection.signature;
    if (!samePath && !samePosting) return null;
    return { fields: { ...lastJdCorrection.fields }, updatedAt: Date.now(), source: 'session' };
  }

  async function legacyReadJdCorrections(url) {
    const key = jdUrlKey(url);
    if (!key) return null;
    const data = await chrome.storage.local.get('jdCorrections');
    const store = data.jdCorrections && typeof data.jdCorrections === 'object' ? data.jdCorrections : {};
    let entry = store[key];
    if (!entry) {
      const legacyKey = legacyJdUrlKey(url);
      if (legacyKey && legacyKey !== key) entry = store[legacyKey];
    }
    return entry && typeof entry === 'object' ? entry : null;
  }

  async function readJdCorrections(url, jobMeta) {
    const key = jdUrlKey(url);
    if (!key) return null;
    const raw = rawJdDetails(jobMeta);
    const memory = jdMemory();
    let entry = null;
    try {
      entry = memory && typeof memory.read === 'function'
        ? await memory.read(url, raw)
        : await legacyReadJdCorrections(url);
    } catch (error) {
      console.warn('[JdReview] could not read the remembered corrections:', error);
    }
    const resolved = entry || sessionJdCorrection(url, raw);
    if (entry) rememberJdCorrection(url, raw, entry);
    return resolved;
  }

  async function saveJdCorrections(url, extracted, values) {
    if (extracted && extracted.listing) return;
    const key = jdUrlKey(url);
    if (!key || !values) return;
    const raw = rawJdDetails(extracted);
    const memory = jdMemory();
    if (memory && typeof memory.save === 'function') {
      try {
        const entry = await memory.save(url, extracted, values, raw);
        rememberJdCorrection(url, raw, entry);
        return;
      } catch (error) {
        console.warn('[JdReview] could not save the corrections:', error);
      }
    }

    const base = extracted && typeof extracted === 'object' ? extracted : {};
    const delta = {};
    JD_DETAIL_FIELDS.forEach((field) => {
      const before = String(base[field] || '').trim();
      const after = String(values[field] || '').trim();
      if (after !== before) delta[field] = after;
    });

    const data = await chrome.storage.local.get('jdCorrections');
    const store = data.jdCorrections && typeof data.jdCorrections === 'object' ? { ...data.jdCorrections } : {};
    if (!Object.keys(delta).length) {
      if (!(key in store)) return;
      delete store[key];
    } else {
      store[key] = { ...delta, updatedAt: Date.now() };
    }

    const pruned = {};
    Object.entries(store)
      .sort((a, b) => (Number(b[1] && b[1].updatedAt) || 0) - (Number(a[1] && a[1].updatedAt) || 0))
      .slice(0, JD_CORRECTIONS_LIMIT)
      .forEach(([entryKey, entryValue]) => { pruned[entryKey] = entryValue; });
    await chrome.storage.local.set({ jdCorrections: pruned });
    rememberJdCorrection(url, raw, Object.keys(delta).length ? { ...delta } : null);
  }

  function jdReviewChipsFromReport(report) {
    const chips = [];
    const seen = new Set();
    const push = (name, added) => {
      const label = String(name || '').trim();
      const key = label.toLowerCase();
      if (!label || seen.has(key)) return;
      seen.add(key);
      chips.push({ label, added });
    };
    const list = report && typeof report === 'object' ? report : {};
    (Array.isArray(list.matched) ? list.matched : []).forEach((name) => push(name, false));
    (Array.isArray(list.skillsAdded) ? list.skillsAdded : []).forEach((name) => push(name, true));
    (Array.isArray(list.skillsAddedUnverified) ? list.skillsAddedUnverified : []).forEach((name) => push(name, true));
    return chips.slice(0, 16);
  }

  function directoryLearner(directory) {
    if (!directory) return null;
    const names = ['learnCorrection', 'learnTitleCorrection', 'learnLocationCorrection'];
    for (const name of names) {
      if (typeof directory[name] === 'function') return directory[name].bind(directory);
    }
    return null;
  }

  function saveDirectoryCorrection(directory, original, corrected, options = {}) {
    const learn = directoryLearner(directory);
    if (!learn) return;
    learn({
      original: String(original || '').trim(),
      corrected: String(corrected || '').trim(),
      confirmed: options.confirmed !== false,
      forceNew: options.forceNew === true
    })
      .then((result) => {
        if (result && result.action && result.action !== 'none' && result.action !== 'skipped') {
          console.info('[Directory]', result.message);
        }
      })
      .catch((error) => console.warn('[Directory] could not save the correction:', error));
  }

  function entryName(entry) {
    if (!entry) return '';
    return entry.canonicalName || entry.displayName || '';
  }

  function createFieldAnalyzer(config) {
    const {
      input, hint, suggestion, suggestionText, newBtn,
      directory, analyze, rawValue, prefix, newMessage
    } = config;
    let edited = false;
    let forceNew = false;
    // The value an edit started from. A value picked from the page replaces
    // it, so only what the user typed against that value is ever learned.
    let base = String(rawValue || '').trim();
    let picked = false;
    let timer = null;
    let token = 0;

    const clear = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (hint) {
        hint.textContent = '';
        hint.className = 'jd-company-hint';
        hint.style.display = 'none';
      }
      if (suggestion) suggestion.style.display = 'none';
    };

    const setHint = (tone, text) => {
      if (!hint) return;
      hint.textContent = text;
      hint.className = `jd-company-hint ${tone || ''}`.trim();
      hint.style.display = text ? 'block' : 'none';
    };

    const render = (analysis) => {
      if (!analysis) return;
      const message = analysis.message || { tone: 'muted', text: '' };
      const leading = typeof prefix === 'function' ? prefix() : '';
      const quiet = picked && !edited;
      const text = quiet
        ? (analysis.status === 'known' ? message.text : '')
        : (!edited && analysis.status === 'new' ? '' : message.text);
      setHint(message.tone, `${leading}${text}`);
      const canSuggest = !quiet && analysis.status === 'suggest' && analysis.entry && !forceNew;
      if (suggestion && suggestionText) {
        const target = entryName(analysis.entry);
        suggestionText.textContent = canSuggest ? `Saved as an alias of ${target} when you save.` : '';
        suggestion.style.display = canSuggest ? 'flex' : 'none';
      }
    };

    const schedule = () => {
      if (timer) clearTimeout(timer);
      const value = (input?.value || '').trim();
      if (!value || !directory || typeof analyze !== 'function') {
        clear();
        return;
      }
      timer = setTimeout(async () => {
        timer = null;
        const current = ++token;
        try {
          const analysis = await analyze(base, value);
          if (current !== token) return;
          render(analysis);
        } catch (error) {
          console.warn('[Directory] analysis failed:', error);
        }
      }, 250);
    };

    const markEdited = () => {
      edited = true;
      picked = false;
      forceNew = false;
      schedule();
    };

    const pick = (value) => {
      edited = false;
      picked = true;
      forceNew = false;
      if (String(value || '').trim()) base = String(value).trim();
      schedule();
    };

    const onInput = () => {
      markEdited();
      if (typeof config.onInput === 'function') config.onInput();
    };

    if (input) input.addEventListener('input', onInput);
    if (newBtn) {
      newBtn.onclick = () => {
        forceNew = true;
        if (suggestion) suggestion.style.display = 'none';
        setHint('muted', newMessage || 'Will be added to your directory as a new entry.');
      };
    }

    return {
      schedule,
      clear,
      setHint,
      markEdited,
      pick,
      cleanup: () => {
        if (timer) clearTimeout(timer);
        clear();
        if (input) input.removeEventListener('input', onInput);
      },
      learn: (corrected) => {
        const value = String(corrected || '').trim();
        if (!edited || !value || value === base) return;
        saveDirectoryCorrection(directory, base, value, { forceNew });
      }
    };
  }

  function dedupeSuggestionCards(cards, pick, contextOf) {
    const map = new Map();
    (Array.isArray(cards) ? cards : []).forEach((card) => {
      const value = String(pick(card) || '').replace(/\s+/g, ' ').trim();
      if (!value) return;
      const key = value.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        return;
      }
      map.set(key, { value, context: contextOf(card), count: 1, card });
    });
    return [...map.values()];
  }

  // One typeahead list under a field: the page's own values, filtered by what
  // is typed and otherwise in on-screen order. Tab or Enter fills the field.
  function createTypeahead(config) {
    const { input, list, getEntries, onPick } = config;
    let items = [];
    let highlighted = -1;

    const close = () => {
      highlighted = -1;
      items = [];
      if (!list) return;
      list.textContent = '';
      list.hidden = true;
    };

    const highlight = (index) => {
      highlighted = index;
      if (!list) return;
      [...list.querySelectorAll('.jd-typeahead-option')].forEach((option, position) => {
        option.setAttribute('aria-selected', position === index ? 'true' : 'false');
      });
      const active = list.querySelector('.jd-typeahead-option[aria-selected="true"]');
      if (active) active.scrollIntoView({ block: 'nearest' });
    };

    const open = (query) => {
      if (!list || !input) return;
      const entries = getEntries() || [];
      const tools = window.PocketResumeJobCards;
      const ranked = tools && typeof tools.rankSuggestions === 'function'
        ? tools.rankSuggestions(entries, query)
        : entries.filter((entry) => !String(query || '').trim() || entry.value.toLowerCase().includes(String(query).trim().toLowerCase()));
      const current = String(input.value || '').trim().toLowerCase();
      items = ranked.slice(0, 8);
      list.textContent = '';
      if (!items.length) {
        if (!entries.length || !String(query || '').trim()) {
          list.hidden = true;
          return;
        }
        const empty = document.createElement('div');
        empty.className = 'jd-typeahead-empty';
        empty.textContent = 'No match on this page.';
        list.appendChild(empty);
        list.hidden = false;
        return;
      }
      items.forEach((entry, index) => {
        const option = document.createElement('div');
        option.className = 'jd-typeahead-option';
        option.setAttribute('role', 'option');
        option.id = `${list.id}Option${index}`;
        option.setAttribute('aria-selected', 'false');
        if (entry.value.toLowerCase() === current) option.classList.add('current');
        const label = document.createElement('span');
        label.textContent = entry.value;
        option.appendChild(label);
        const context = [entry.context, entry.count > 1 ? `${entry.count} jobs` : ''].filter(Boolean).join(' · ');
        if (context) {
          const detail = document.createElement('small');
          detail.textContent = context;
          option.appendChild(detail);
        }
        option.addEventListener('mousedown', (event) => {
          event.preventDefault();
          commit(index);
        });
        list.appendChild(option);
      });
      list.hidden = false;
    };

    const commit = (index) => {
      const entry = items[index];
      if (!entry || !input) return;
      input.value = entry.value;
      close();
      onPick(entry);
    };

    // 'prevent' when the key is fully handled, 'pass' when the field is filled
    // and the key should still do its normal work (Tab moves on), else false.
    const handleKey = (event) => {
      if (!input || !list || document.activeElement !== input) return false;
      if (event.key === 'Escape') {
        if (list.hidden) return false;
        close();
        return 'prevent';
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (list.hidden) open('');
        if (!items.length) return 'prevent';
        const step = event.key === 'ArrowDown' ? 1 : -1;
        highlight((highlighted + step + items.length) % items.length);
        return 'prevent';
      }
      if ((event.key === 'Tab' || event.key === 'Enter') && !list.hidden && items.length) {
        commit(highlighted >= 0 ? highlighted : 0);
        return event.key === 'Tab' ? 'pass' : 'prevent';
      }
      return false;
    };

    if (input) {
      input.addEventListener('input', () => open(input.value));
      input.addEventListener('focus', () => {
        if (!String(input.value || '').trim()) open('');
      });
      input.addEventListener('blur', () => setTimeout(close, 120));
    }

    return { open, close, handleKey };
  }

  function showJdReview(jobMeta, report, prefill) {
    return new Promise((resolve) => {
      if (!jdReviewModal) {
        resolve({ values: null, changed: false });
        return;
      }
      const meta = jobMeta && typeof jobMeta === 'object' ? jobMeta : {};
      const extracted = {
        title: String(meta.title || '').trim(),
        company: String(meta.company || '').trim(),
        location: String(meta.location || '').trim(),
        recruiterName: String(meta.recruiterName || '').trim()
      };
      const filled = prefill && typeof prefill === 'object'
        ? {
          title: String(prefill.title !== undefined ? prefill.title : extracted.title).trim(),
          company: String(prefill.company !== undefined ? prefill.company : extracted.company).trim(),
          location: String(prefill.location !== undefined ? prefill.location : extracted.location).trim(),
          recruiterName: String(prefill.recruiterName !== undefined ? prefill.recruiterName : extracted.recruiterName).trim()
        }
        : extracted;

      if (jdReviewTitleInput) jdReviewTitleInput.value = filled.title;
      if (jdReviewCompanyInput) jdReviewCompanyInput.value = filled.company;
      if (jdReviewLocationInput) jdReviewLocationInput.value = filled.location;
      if (jdReviewRecipientInput) jdReviewRecipientInput.value = filled.recruiterName;
      if (jdReviewSkipCheck) jdReviewSkipCheck.checked = false;

      if (jdReviewChips) {
        jdReviewChips.textContent = '';
        jdReviewChipsFromReport(report).forEach((chip) => {
          const tag = document.createElement('span');
          tag.className = chip.added ? 'jd-chip added' : 'jd-chip';
          tag.textContent = chip.added ? `+ ${chip.label}` : chip.label;
          jdReviewChips.appendChild(tag);
        });
      }

      const nothingFound = !filled.title && !filled.company && !filled.location && !filled.recruiterName;
      if (jdReviewEmptyHint) jdReviewEmptyHint.style.display = nothingFound ? 'block' : 'none';

      let remaining = Math.ceil(JD_REVIEW_TIMEOUT_MS / 1000);
      let timer = null;
      let settled = false;
      const rawCompany = String((meta.companyMeta && meta.companyMeta.originalValue) || extracted.company || '').trim();
      const rawTitle = String((meta.titleMeta && meta.titleMeta.originalValue) || extracted.title || '').trim();
      const rawLocation = String((meta.locationMeta && meta.locationMeta.originalValue) || extracted.location || '').trim();
      const locationCandidates = meta.locationMeta && Array.isArray(meta.locationMeta.candidates)
        ? meta.locationMeta.candidates.map((value) => String(value || '').trim()).filter(Boolean)
        : [];

      const readValues = () => ({
        title: (jdReviewTitleInput?.value || '').trim(),
        company: (jdReviewCompanyInput?.value || '').trim(),
        location: (jdReviewLocationInput?.value || '').trim(),
        recruiterName: (jdReviewRecipientInput?.value || '').trim()
      });

      const pageCards = (Array.isArray(meta.jobCards) ? meta.jobCards : [])
        .filter((card) => card && typeof card === 'object');
      const isListing = meta.listing === true && pageCards.length > 0;
      const metaCandidates = (metaValue) => (
        metaValue && Array.isArray(metaValue.candidates)
          ? metaValue.candidates.map((item) => String((item && item.value) || item || '').trim()).filter(Boolean)
          : []
      );

      const collectSuggestions = (entries) => {
        const seen = new Set();
        const out = [];
        (Array.isArray(entries) ? entries : []).forEach((entry) => {
          if (!entry) return;
          const value = String(entry.value || '').replace(/\s+/g, ' ').trim();
          const key = value.toLowerCase();
          if (!value || seen.has(key)) return;
          seen.add(key);
          out.push({ ...entry, value });
        });
        return out;
      };

      const markActiveCandidate = (container, current) => {
        if (!container) return;
        const active = String(current || '').trim().toLowerCase();
        container.querySelectorAll('.jd-location-candidate').forEach((chip) => {
          chip.classList.toggle('active', chip.dataset.value.toLowerCase() === active);
        });
      };

      const renderCandidateRow = (container, entries, current, onPick) => {
        if (!container) return;
        container.textContent = '';
        if (entries.length < 2) {
          container.style.display = 'none';
          return;
        }
        entries.forEach((entry) => {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = entry.directory ? 'jd-location-candidate directory' : 'jd-location-candidate';
          chip.dataset.value = entry.value;
          if (entry.title) chip.title = entry.title;
          chip.textContent = entry.label || entry.value;
          chip.onclick = () => onPick(entry);
          container.appendChild(chip);
        });
        container.style.display = 'flex';
        markActiveCandidate(container, current);
      };

      const directorySuggestion = (metaValue, preferDisplay) => {
        const suggestion = metaValue && metaValue.suggestion;
        if (!suggestion) return '';
        const value = preferDisplay
          ? suggestion.displayName || suggestion.canonicalName
          : suggestion.canonicalName || suggestion.displayName;
        return String(value || '').trim();
      };

      const locationDirectoryPick = directorySuggestion(meta.locationMeta, true);
      const companyDirectoryPick = directorySuggestion(meta.companyMeta, false);
      const companyDirectoryEntry = companyDirectoryPick
        ? { value: companyDirectoryPick, directory: true, title: 'From your company directory' }
        : null;
      const locationDirectoryEntry = locationDirectoryPick
        ? { value: locationDirectoryPick, directory: true, title: 'From the location list' }
        : null;

      // With job cards on the page the suggestions are the cards themselves,
      // already in on-screen order; without them they are the posting's own
      // candidates as before.
      const suggestions = pageCards.length
        ? {
          title: collectSuggestions(pageCards.filter((card) => card.title).map((card) => ({
            value: card.title,
            context: card.company || card.location,
            card
          }))),
          company: collectSuggestions([
            ...dedupeSuggestionCards(pageCards, (card) => card.company, (card) => card.title),
            companyDirectoryEntry
          ]),
          location: collectSuggestions([
            ...dedupeSuggestionCards(pageCards, (card) => card.location, () => ''),
            locationDirectoryEntry
          ])
        }
        : {
          title: collectSuggestions([
            { value: filled.title },
            ...metaCandidates(meta.titleMeta).map((value) => ({ value }))
          ]).slice(0, 6),
          company: collectSuggestions([
            { value: filled.company },
            ...metaCandidates(meta.companyMeta).map((value) => ({ value })),
            companyDirectoryEntry
          ]).slice(0, 8),
          location: collectSuggestions([
            { value: filled.location },
            ...locationCandidates.map((value) => ({ value })),
            locationDirectoryEntry
          ]).slice(0, 8)
        };
      const chipLimit = { title: 5, company: 5, location: 6 };

      const hideTitleNote = () => {
        if (jdTitleNote) jdTitleNote.style.display = 'none';
      };

      let activeCard = pageCards[0] || null;
      const fieldInputs = {
        title: jdReviewTitleInput,
        company: jdReviewCompanyInput,
        location: jdReviewLocationInput
      };
      const fieldChips = {
        title: jdTitleCandidates,
        company: jdCompanyCandidates,
        location: jdLocationCandidates
      };
      const analyzers = {};

      const renderChips = () => {
        ['title', 'company', 'location'].forEach((field) => {
          const input = fieldInputs[field];
          renderCandidateRow(fieldChips[field], suggestions[field].slice(0, chipLimit[field]), input?.value, (entry) => applyPick(field, entry));
        });
      };

      // A value picked from the page changes only its own field: fixing the
      // location must never rewrite the company, and vice versa. It is a
      // choice, not a correction, so it teaches the directories nothing.
      const applyPick = (field, entry) => {
        const input = fieldInputs[field];
        if (!input) return;
        input.value = entry.value;
        stopTimerOnEdit();
        if (field === 'title') hideTitleNote();
        if (entry.directory) {
          analyzers[field].markEdited();
        } else {
          analyzers[field].pick(entry.value);
          if (entry.card) activeCard = entry.card;
        }
        renderChips();
      };

      analyzers.company = createFieldAnalyzer({
        input: jdReviewCompanyInput,
        hint: jdCompanyHint,
        suggestion: jdCompanySuggestion,
        suggestionText: jdCompanySuggestionText,
        newBtn: jdCompanyNewBtn,
        directory: directories.company,
        analyze: directories.company && typeof directories.company.analyzeCorrection === 'function'
          ? (original, corrected) => directories.company.analyzeCorrection(original, corrected)
          : null,
        rawValue: rawCompany,
        newMessage: 'Will be added to your directory as a new company.'
      });

      analyzers.title = createFieldAnalyzer({
        input: jdReviewTitleInput,
        hint: jdTitleHint,
        suggestion: jdTitleSuggestion,
        suggestionText: jdTitleSuggestionText,
        newBtn: jdTitleNewBtn,
        directory: directories.title,
        analyze: directories.title && typeof directories.title.analyzeTitleCorrection === 'function'
          ? (original, corrected) => directories.title.analyzeTitleCorrection(original, corrected)
          : null,
        rawValue: rawTitle,
        newMessage: 'Will be added to your job title directory.'
      });

      analyzers.location = createFieldAnalyzer({
        input: jdReviewLocationInput,
        hint: jdLocationHint,
        suggestion: jdLocationSuggestion,
        suggestionText: jdLocationSuggestionText,
        newBtn: jdLocationNewBtn,
        directory: directories.location,
        analyze: directories.location && typeof directories.location.analyzeLocationCorrection === 'function'
          ? (original, corrected) => directories.location.analyzeLocationCorrection(original, corrected)
          : null,
        rawValue: rawLocation,
        prefix: () => {
          if (isListing || locationCandidates.length < 2) return '';
          const current = (jdReviewLocationInput?.value || '').trim();
          return `${locationCandidates.length} locations on this page — using ${current}. `;
        },
        newMessage: 'Will be added to your location directory.',
        onInput: () => markActiveCandidate(jdLocationCandidates, jdReviewLocationInput?.value)
      });

      // On a listing the fields start from a card, so that card's values are
      // what any later edit is measured against.
      if (isListing) {
        ['title', 'company', 'location'].forEach((field) => {
          if (filled[field]) analyzers[field].pick(filled[field]);
        });
      }

      const typeaheads = [
        createTypeahead({
          input: jdReviewTitleInput,
          list: jdTitleTypeahead,
          getEntries: () => suggestions.title,
          onPick: (entry) => applyPick('title', entry)
        }),
        createTypeahead({
          input: jdReviewCompanyInput,
          list: jdCompanyTypeahead,
          getEntries: () => suggestions.company,
          onPick: (entry) => applyPick('company', entry)
        }),
        createTypeahead({
          input: jdReviewLocationInput,
          list: jdLocationTypeahead,
          getEntries: () => suggestions.location,
          onPick: (entry) => applyPick('location', entry)
        })
      ];

      const showTitleNote = () => {
        if (!jdTitleNote) return;
        const confidence = Number((meta.titleMeta && meta.titleMeta.extractionConfidence) || 0);
        const source = String((meta.titleMeta && meta.titleMeta.source) || '');
        const needsCheck = !!filled.title && confidence > 0 && confidence < 0.6 && source !== 'jsonld';
        jdTitleNote.style.display = needsCheck ? 'block' : 'none';
      };

      const stopTimer = () => {
        if (!timer) return;
        clearInterval(timer);
        timer = null;
      };

      const renderCountdown = () => {
        if (!jdReviewCountdown) return;
        jdReviewCountdown.textContent = remaining > 0 ? `Auto-saving in ${remaining}s` : 'Saving…';
      };

      const cleanup = () => {
        stopTimer();
        Object.values(analyzers).forEach((analyzer) => analyzer.cleanup());
        typeaheads.forEach((typeahead) => typeahead.close());
        [jdTitleCandidates, jdCompanyCandidates, jdLocationCandidates].forEach((row) => {
          if (row) row.style.display = 'none';
        });
        if (jdTitleNote) jdTitleNote.style.display = 'none';
        if (jdListingNote) jdListingNote.style.display = 'none';
        document.removeEventListener('keydown', onKeyDown, true);
        jdReviewModal.style.display = 'none';
      };

      const finish = (proceed) => {
        if (settled) return;
        settled = true;
        const values = readValues();
        cleanup();
        if (!proceed) {
          resolve(null);
          return;
        }
        if (jdReviewSkipCheck && jdReviewSkipCheck.checked) {
          chrome.storage.local.set({ jdReviewDisabled: true });
        }
        analyzers.company.learn(values.company);
        analyzers.title.learn(values.title);
        analyzers.location.learn(values.location);
        const changed = ['title', 'company', 'location', 'recruiterName']
          .some((key) => values[key] !== extracted[key]);
        resolve({
          values,
          changed,
          listing: isListing,
          cardUrl: isListing && activeCard ? String(activeCard.url || '') : ''
        });
      };

      const onKeyDown = (event) => {
        for (const typeahead of typeaheads) {
          const handled = typeahead.handleKey(event);
          if (!handled) continue;
          if (handled === 'prevent') event.preventDefault();
          return;
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          finish(false);
          return;
        }
        if (event.key === 'Enter') {
          event.preventDefault();
          finish(true);
        }
      };

      const stopTimerOnEdit = () => {
        if (!timer) return;
        stopTimer();
        if (jdReviewCountdown) jdReviewCountdown.textContent = 'Timer stopped — check your edits, then save.';
      };

      [jdReviewTitleInput, jdReviewCompanyInput, jdReviewLocationInput, jdReviewRecipientInput].forEach((input) => {
        if (!input) return;
        input.addEventListener('input', stopTimerOnEdit, { once: true });
      });

      ['title', 'company', 'location'].forEach((field) => {
        const input = fieldInputs[field];
        if (!input) return;
        input.addEventListener('input', () => {
          if (field === 'title') hideTitleNote();
          markActiveCandidate(fieldChips[field], input.value);
        });
      });

      if (jdListingNote) {
        jdListingNote.textContent = isListing
          ? `${pageCards.length} jobs on this page — the suggestions follow what is on screen. Type or press ↓, then Tab to fill.`
          : '';
        jdListingNote.style.display = isListing ? 'block' : 'none';
      }

      renderChips();
      showTitleNote();

      if (jdReviewApplyBtn) jdReviewApplyBtn.onclick = () => finish(true);
      if (jdReviewCancelBtn) jdReviewCancelBtn.onclick = () => finish(false);
      if (jdReviewBackdrop) jdReviewBackdrop.onclick = () => finish(false);

      document.addEventListener('keydown', onKeyDown, true);

      try {
        window.scrollTo(0, 0);
        const scroller = document.querySelector('.main-scroll');
        if (scroller) scroller.scrollTop = 0;
      } catch (error) {
        console.warn('[JdReview] could not reset panel scroll:', error);
      }

      renderCountdown();
      jdReviewModal.style.display = 'flex';
      if (filled.company) analyzers.company.schedule();
      if (filled.title) analyzers.title.schedule();
      if (filled.location) analyzers.location.schedule();
      timer = setInterval(() => {
        remaining -= 1;
        renderCountdown();
        if (remaining <= 0) {
          stopTimer();
          finish(true);
        }
      }, 1000);

      if (jdReviewTitleInput) jdReviewTitleInput.focus();
    });
  }

  async function maybeShowJdReview(jobMeta, report, url, options = {}) {
    // A listing page holds many jobs under one URL, so a fix remembered for
    // that URL belongs to whichever card was on screen before, not this one.
    const listing = !!(jobMeta && jobMeta.listing);
    const [data, corrections] = await Promise.all([
      chrome.storage.local.get('jdReviewDisabled'),
      listing ? Promise.resolve(null) : readJdCorrections(url, jobMeta)
    ]);
    const fields = correctionFields(corrections);
    const values = mergeJdCorrections(jobMeta, fields);
    const hasCorrections = !!fields && JD_DETAIL_FIELDS.some((field) => (
      Object.prototype.hasOwnProperty.call(fields, field)
    ));
    if (data.jdReviewDisabled === true && options.force !== true) {
      const extracted = {
        title: String((jobMeta && jobMeta.title) || '').trim(),
        company: String((jobMeta && jobMeta.company) || '').trim(),
        location: String((jobMeta && jobMeta.location) || '').trim()
      };
      const raws = rawJdDetails(jobMeta);
      if (values.title && values.title !== extracted.title) saveDirectoryCorrection(directories.title, raws.title, values.title);
      if (values.company && values.company !== extracted.company) saveDirectoryCorrection(directories.company, raws.company, values.company);
      if (values.location && values.location !== extracted.location) saveDirectoryCorrection(directories.location, raws.location, values.location);
      const firstCard = listing && Array.isArray(jobMeta.jobCards) ? jobMeta.jobCards[0] : null;
      return {
        values,
        changed: hasCorrections,
        skipped: true,
        listing,
        cardUrl: firstCard ? String(firstCard.url || '') : ''
      };
    }
    return showJdReview(jobMeta, report, values);
  }

  function swapContactLocation(contact, oldLocation, newLocation) {
    const segments = String(contact || '').split('|').map((part) => part.trim()).filter(Boolean);
    if (!segments.length) return String(contact || '');
    const oldValue = String(oldLocation || '').trim();
    const newValue = String(newLocation || '').trim();
    if (oldValue) {
      const index = segments.indexOf(oldValue);
      if (index >= 0) {
        if (!newValue) {
          segments.splice(index, 1);
          return segments.join(' | ');
        }
        segments[index] = newValue;
        return segments.join(' | ');
      }
    }
    if (!newValue) return segments.join(' | ');
    return [newValue, ...segments].join(' | ');
  }

  function applyJdOverrides(resumeData, values, previousMeta) {
    if (!resumeData || !values) return;
    const prev = previousMeta && typeof previousMeta === 'object' ? previousMeta : {};

    const apply = (key, next, previous, extraKey) => {
      const value = String(next || '').trim();
      if (value) {
        resumeData[key] = value;
        if (extraKey) resumeData[extraKey] = value;
        return;
      }
      const previousValue = String(previous || '').trim();
      if (!previousValue) return;
      if (String(resumeData[key] || '').trim() === previousValue) resumeData[key] = '';
      if (extraKey && String(resumeData[extraKey] || '').trim() === previousValue) resumeData[extraKey] = '';
    };

    apply('position', values.title, prev.title, 'subtitle');
    apply('company', values.company, prev.company);
    apply('location', values.location, prev.location);
    apply('recruiterName', values.recruiterName, prev.recruiterName);

    const location = String(values.location || '').trim();
    if (location) resumeData.contact = swapContactLocation(resumeData.contact, prev.location, location);
  }

  function setPdfContext(pageUrl, review, jobMeta) {
    const meta = jobMeta && typeof jobMeta === 'object' ? jobMeta : {};
    const values = (review && review.values) || {};
    pdfContext = {
      url: String(pageUrl || '').trim(),
      title: String(values.title || meta.title || '').trim(),
      company: String(values.company || meta.company || '').trim()
    };
  }

  function rebuildCoverLetter(values, resumeData) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({
        type: 'BUILD_COVER_LETTER',
        payload: {
          resumeId: selectedResumeId,
          company: values.company,
          role: values.title,
          recipientName: values.recruiterName,
          applicantName: resumeData?.name || '',
          applicantContact: resumeData?.contact || ''
        }
      }, (response) => {
        if (chrome.runtime.lastError || !response || response.status !== 'success') {
          console.warn('[JdReview] cover letter rebuild failed:', chrome.runtime.lastError?.message || response?.message || 'unknown');
          resolve(null);
          return;
        }
        resolve(response.data || null);
      });
    });
  }

  function patchLetterPayload(data, values) {
    const letter = data && typeof data === 'object' ? data : null;
    if (!letter || !values) return letter;
    const swap = (text, from, to) => {
      if (!text || !from || !to || from === to || from.length < 2) return text;
      return String(text).split(from).join(to);
    };

    const oldCompany = String(letter.company_name || '').trim();
    const newCompany = String(values.company || '').trim();
    const oldRecipient = String(letter.recipient_name || '').trim();
    const newRecipient = String(values.recruiterName || '').trim();
    const recipientGiven = Object.prototype.hasOwnProperty.call(values, 'recruiterName');

    if (newCompany) letter.company_name = newCompany;
    if (recipientGiven && newRecipient !== oldRecipient) {
      letter.recipient_name = newRecipient;
      const greeting = String(letter.greeting || '').trim();
      if (!newRecipient) {
        if (oldRecipient && greeting.includes(oldRecipient)) letter.greeting = 'Dear Hiring Manager,';
      } else if (oldRecipient && greeting.includes(oldRecipient)) {
        letter.greeting = swap(greeting, oldRecipient, newRecipient);
      } else if (!oldRecipient && /^dear hiring manager/i.test(greeting)) {
        letter.greeting = `Dear ${newRecipient},`;
      }
    }

    if (newCompany && oldCompany && newCompany !== oldCompany) {
      ['opening_paragraph', 'closing_paragraph', 'sign_off'].forEach((key) => {
        letter[key] = swap(letter[key], oldCompany, newCompany);
      });
      if (Array.isArray(letter.body_paragraphs)) {
        letter.body_paragraphs = letter.body_paragraphs.map((paragraph) => swap(paragraph, oldCompany, newCompany));
      }
    }
    return letter;
  }

  async function coverLetterPayload(review, resumeData, existingData) {
    let data = existingData || null;
    if (review && review.changed && review.values) {
      const rebuilt = await rebuildCoverLetter(review.values, resumeData);
      if (rebuilt) data = rebuilt;
    }
    if (!data) return null;
    let parsed = null;
    try {
      parsed = JSON.parse(sanitizeJsonControlChars(String(data)));
    } catch (error) {
      console.warn('[JdReview] could not parse cover letter payload:', error);
      return null;
    }
    return patchLetterPayload(parsed, review && review.values);
  }

  window.PocketResumeJdReview = {
    show: showJdReview,
    maybe: maybeShowJdReview,
    apply: applyJdOverrides,
    swap: swapContactLocation,
    merge: mergeJdCorrections,
    read: readJdCorrections,
    save: saveJdCorrections,
    key: jdUrlKey
  };

  async function renderResumePdf(resumeData, selectedStyle, styleConfig) {
    if (styleConfig.layout === 'pocketresume') {
      const built = buildProfessionalPdf(resumeData);
      const proceed = await confirmLongResume(built.pages);
      if (!proceed) return { layout: 'pocketresume', pages: built.pages, cancelled: true };
      await savePdfDocument(built.doc, built.filename, { kind: 'resume' });
      return { layout: 'pocketresume', pages: built.pages };
    }
    if (window.ResumeRenderers && typeof window.ResumeRenderers.generateResumePDF === 'function') {
      const result = window.ResumeRenderers.generateResumePDF(resumeData, selectedStyle, styleConfig.layout);
      await pendingPdfSave;
      return result;
    }
    throw new Error('Resume renderer module failed to load.');
  }

  function setGenerateEnabled(enabled) {
    if (generateBtn) generateBtn.disabled = !enabled;
    if (coverLetterBtn) coverLetterBtn.disabled = !enabled;
  }

  function syncGenerateEnabled() {
    if (gate.state !== 'ready') return;
    const busy = generationActive
      || document.body.dataset.status === 'generating'
      || document.body.dataset.letterStatus === 'generating';
    setGenerateEnabled(!busy);
  }

  function hideGateCards() {
    [reviewCard, setupCard, setupCompact].forEach((card) => {
      if (card) card.style.display = 'none';
    });
  }

  async function refreshGate() {
    const access = await currentAccess();
    const data = await chrome.storage.local.get(['resumes', 'userProfile', 'selectedResumeId', 'onboarding']);
    let list = Array.isArray(data.resumes) ? data.resumes : [];
    if (!list.length && data.userProfile) {
      list = [{ id: 'migrated_1', label: 'Resume 1', content: data.userProfile }];
    }
    const resume = list.find((item) => item.id === data.selectedResumeId) || list[0] || null;
    const hasResume = !!(resume && (resume.jsonContent || '').trim());
    const signedIn = !!access.signedIn;
    const reviewNeeded = !!(resume && resume.parseReview && !resume.parseConfirmedAt);

    let state = 'ready';
    if (!hasResume) state = 'setup';
    else if (reviewNeeded) state = 'review';

    gate = { state, resume, list, signedIn, access };
    applyGateUi();
    return gate;
  }

  function applyGateUi() {
    hideGateCards();
    hideFillCards();
    if (gate.state === 'review') {
      if (reviewCard) reviewCard.style.display = 'block';
      setGenerateEnabled(false);
      return;
    }
    if (gate.state === 'setup') {
      renderSetupCard();
      setGenerateEnabled(false);
      return;
    }
    syncGenerateEnabled();
  }

  // Signing in happens in the Settings tab (the panel bundle has no Clerk UI).
  function openAccountAuth(mode) {
    const next = mode === 'signUp' ? 'signUp' : 'signIn';
    chrome.storage.local.set({ openAuth: next }, () => {
      chrome.runtime.openOptionsPage();
    });
  }

  function openSettings(hash = '') {
    if (hash) {
      chrome.tabs.create({ url: chrome.runtime.getURL(`options.html${hash}`) });
      return;
    }
    chrome.runtime.openOptionsPage();
  }

  function openPricing() {
    chrome.tabs.create({ url: chrome.runtime.getURL('options.html#cloud-pricing') });
  }

  function maybeShowSupporterNudge(access) {
    if (!accessReminder) return;
    if (access && access.isSupporter) {
      accessReminder.style.display = 'none';
      return;
    }
    chrome.storage.local.get(['supporterNudgeSeen', 'generatedPdfs'], (data) => {
      if (data.supporterNudgeSeen) return;
      const generated = !!(data.generatedPdfs && Array.isArray(data.generatedPdfs.items) && data.generatedPdfs.items.length);
      if (!generated) return;
      chrome.storage.local.set({ supporterNudgeSeen: true });
      if (accessReminderText) accessReminderText.textContent = 'PocketResume is free forever. If it saved you time, you can support it — $4/month, nothing locked.';
      accessReminder.style.display = 'flex';
    });
  }

  if (accessReminder) {
    const dismiss = document.getElementById('reminderDismissBtn');
    const plans = document.getElementById('reminderPlansBtn');
    if (dismiss) {
      dismiss.addEventListener('click', () => {
        chrome.storage.local.set({ supporterNudgeSeen: true });
        accessReminder.style.display = 'none';
      });
    }
    if (plans) plans.addEventListener('click', openPricing);
  }

  const reviewOpenSettingsBtn = document.getElementById('reviewOpenSettingsBtn');

  if (reviewOpenSettingsBtn) reviewOpenSettingsBtn.addEventListener('click', () => openSettings());

  /* ---------------------------------------------------------------------
     Swarm build — the agent-build simulation runs inside swarm.html, an
     iframe whose body holds nothing but the rendered sheet. The panel only
     posts the HTML and waits for the run to end.
     ------------------------------------------------------------------ */

  const swarmOverlay = document.getElementById('swarmOverlay');
  const swarmFrame = document.getElementById('swarmFrame');
  const swarmSkipBtn = document.getElementById('swarmSkipBtn');
  const swarmTitle = document.getElementById('swarmTitle');
  const filesSection = document.getElementById('filesSection');

  const SWARM_WATCHDOG_MS = 30000;
  const SWARM_HOLD_MS = 2000;

  let swarmResolve = null;
  let swarmReady = false;
  let swarmReadyResolvers = [];

  function markSwarmReady() {
    swarmReady = true;
    const waiting = swarmReadyResolvers;
    swarmReadyResolvers = [];
    waiting.forEach((resolve) => resolve(true));
  }

  function whenSwarmReady() {
    if (swarmReady) return Promise.resolve(true);
    return new Promise((resolve) => {
      swarmReadyResolvers.push(resolve);
      let attempts = 0;
      const ping = () => {
        if (swarmReady) return;
        const frameWindow = swarmWindow();
        if (frameWindow) {
          try {
            frameWindow.postMessage({ type: 'PR_PING' }, '*');
          } catch (error) {
            /* the frame is still navigating */
          }
        }
        attempts += 1;
        if (attempts >= 30) {
          resolve(swarmReady);
          return;
        }
        setTimeout(ping, 100);
      };
      ping();
    });
  }

  function swarmWindow() {
    try {
      return swarmFrame && swarmFrame.contentWindow ? swarmFrame.contentWindow : null;
    } catch (error) {
      return null;
    }
  }

  if (swarmFrame) {
    swarmFrame.addEventListener('load', markSwarmReady);
  }

  window.addEventListener('message', (event) => {
    const source = swarmWindow();
    if (!source || event.source !== source) return;
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'PR_READY') {
      markSwarmReady();
      return;
    }
    if (data.type === 'PR_BUILT' && swarmResolve) {
      const resolve = swarmResolve;
      swarmResolve = null;
      resolve({ skipped: data.skipped === true, built: data.built || 0 });
    }
  });

  if (swarmSkipBtn) {
    swarmSkipBtn.addEventListener('click', () => {
      const frameWindow = swarmWindow();
      if (frameWindow && frameWindow.AgentBuild && frameWindow.AgentBuild.stop()) return;
      if (swarmResolve) {
        const resolve = swarmResolve;
        swarmResolve = null;
        resolve({ skipped: true, built: 0 });
      }
    });
  }

  function closeSwarmOverlay() {
    if (!swarmOverlay) return;
    swarmOverlay.hidden = true;
  }

  function scrollToShelf() {
    if (!filesSection || typeof filesSection.scrollIntoView !== 'function') return;
    try {
      filesSection.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    } catch (error) {
      filesSection.scrollIntoView();
    }
  }

  function buildSwarmSheet(kind, payload) {
    const api = window.PocketResumeHtml;
    if (!api) return '';
    try {
      return kind === 'cover-letter'
        ? api.buildCoverLetterSheetHtml(payload)
        : api.buildResumeSheetHtml(payload);
    } catch (error) {
      console.error('Swarm sheet error:', error);
      return '';
    }
  }

  async function playSwarmSheet(kind, payload) {
    if (!swarmOverlay || !swarmFrame || !motionOn() || document.hidden) return { skipped: true };
    const html = buildSwarmSheet(kind, payload);
    if (!html) return { skipped: true };

    const ready = await whenSwarmReady();
    const target = swarmWindow();
    if (!ready || !target) return { skipped: true };

    if (swarmTitle) {
      swarmTitle.textContent = kind === 'cover-letter' ? 'Building your cover letter' : 'Building your resume';
    }
    swarmOverlay.hidden = false;

    const outcome = await new Promise((resolve) => {
      const watchdog = setTimeout(() => {
        if (!swarmResolve) return;
        swarmResolve = null;
        resolve({ skipped: true, built: 0 });
      }, SWARM_WATCHDOG_MS);
      swarmResolve = (value) => {
        clearTimeout(watchdog);
        resolve(value);
      };
      target.postMessage(
        {
          type: 'PR_BUILD',
          html,
          theme: document.documentElement.dataset.theme === 'ink' ? 'ink' : 'paper'
        },
        '*'
      );
    });

    if (!outcome.skipped) {
      await new Promise((resolve) => setTimeout(resolve, SWARM_HOLD_MS));
    }
    closeSwarmOverlay();
    scrollToShelf();
    return outcome;
  }

  async function runGeneration(output = 'resume') {
    if (generationActive) return;
    generationActive = true;
    setGenerateEnabled(false);
    const letterRun = output === 'cover-letter';
    const errorTarget = letterRun ? 'letter' : 'resume';
    let checked;
    try {
      checked = await refreshGate();
    } catch (error) {
      generationActive = false;
      syncGenerateEnabled();
      setError(error.message || 'Could not check your plan. Please try again.', errorTarget);
      return;
    }
    if (checked.state !== 'ready') {
      generationActive = false;
      syncGenerateEnabled();
      return;
    }

    const selectedStyle = normalizeResumeStyle(resumeType.value || 'professional');
    const styleConfig = getResumeStyleConfig(selectedStyle);

    let tab;
    try {
      [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    } catch (error) {
      generationActive = false;
      setError('No active tab found. Open the job posting and try again.', errorTarget);
      return;
    }
    if (!tab || !tab.id) {
      generationActive = false;
      setError('No active tab found. Open the job posting and try again.', errorTarget);
      return;
    }

    lastError = '';
    lastErrorRaw = '';
    if (errorInfoBtn) errorInfoBtn.style.display = 'none';
    closeErrorModal();
    setFillStatus(null);
    if (letterRun) {
      setLetterStatus('generating');
    } else {
      setStatus('generating');
      if (generateLabel) generateLabel.textContent = 'Matching job description\u2026';
    }

    const request = {
      type: 'GENERATE',
      payload: {
        tabId: tab.id,
        resumeStyle: selectedStyle,
        resumeId: selectedResumeId,
        output
      }
    };

    try {
      chrome.runtime.sendMessage(request, handleGenerationResponse);
    } catch (error) {
      generationActive = false;
      setError(error.message || 'Could not reach the background service. Please try again.', errorTarget);
      return;
    }
    if (generationRequestTimer) clearTimeout(generationRequestTimer);
    generationRequestTimer = setTimeout(() => {
      generationRequestTimer = null;
      if (!generationActive) return;
      generationActive = false;
      setError('The job page took too long to read. Reload it and try again.', errorTarget);
    }, GENERATION_TIMEOUT_MS);

    async function handleGenerationResponse(response) {
      if (generationRequestTimer) {
        clearTimeout(generationRequestTimer);
        generationRequestTimer = null;
      }
      generationActive = false;

      if (chrome.runtime.lastError) {
        setError(chrome.runtime.lastError.message || 'Could not reach the background service. Please try again.', errorTarget);
        setGenerateEnabled(true);
        return;
      }

      if (response && (response.status === 'signin_required' || response.status === 'plan_required' || response.status === 'review_required')) {
        if (letterRun) setLetterStatus('idle'); else setStatus('idle');
        await refreshGate();
        return;
      }
      if (response && (response.status === 'needs_resume' || response.status === 'needs_json')) {
        if (letterRun) setLetterStatus('idle'); else setStatus('idle');
        await refreshGate();
        setError(response.message || 'Build your resume in Settings first.', errorTarget);
        return;
      }
      if (!response || response.status !== 'success') {
        setError(response?.message || 'Generation failed. Please try again.', errorTarget);
        setGenerateEnabled(true);
        return;
      }

      try {
        const resumeData = JSON.parse(sanitizeJsonControlChars(String(response.data || '')));
        lastJobMeta = response.jobMeta || null;
        const pageUrl = response.pageUrl || tab.url || '';
        const pageTitle = response.pageTitle || tab.title || '';
        activePageUrl = pageUrl;
        activePageTitle = pageTitle;
        const trackerTab = { ...tab, url: pageUrl, title: pageTitle };

        if (!letterRun) {
          playResumeLoop(async () => {
            try {
              const review = await maybeShowJdReview(response.jobMeta, response.report, pageUrl);
              if (!review) {
                setStatus('idle');
                if (generateLabel) generateLabel.textContent = 'Generate Resume';
                setGenerateEnabled(true);
                return;
              }
              if (review.values) applyJdOverrides(resumeData, review.values, response.jobMeta || {});
              if (!review.skipped) await saveJdCorrections(pageUrl, response.jobMeta || {}, review.values);
              setPdfContext(pageUrl, review, response.jobMeta);

              if (trackerCaptureEnabled && tab) {
                saveApplicationToTracker(resumeData, { ...trackerTab, url: review.cardUrl || trackerTab.url }, selectedResumeId, selectedStyle)
                  .then(() => refreshTrackButton())
                  .catch((error) => console.warn('[Tracker] capture failed:', error));
              }

              if (response.coverLetterData) {
                const coverParsed = await coverLetterPayload(review, resumeData, response.coverLetterData);
                if (coverParsed) {
                  generateCoverLetterPDF(coverParsed);
                  setOfflineLetterNote(false);
                }
              }
              const layoutResult = await renderResumePdf(resumeData, selectedStyle, styleConfig);
              if (layoutResult && layoutResult.cancelled) {
                setStatus('idle');
                if (generateLabel) generateLabel.textContent = 'Generate Resume';
                setGenerateEnabled(true);
                return;
              }
              await playSwarmSheet('resume', resumeData);
              setMatchReport(response.report || null, !!response.coverLetterData, layoutNote(layoutResult));
              setStatus('success');
              if (generateLabel) generateLabel.textContent = 'Generate Resume';
              setGenerateEnabled(true);
            } catch (error) {
              console.error('Generation parse error:', error);
              setError(error.message || 'Could not read the generated resume. Please try again.');
              if (generateLabel) generateLabel.textContent = 'Generate Resume';
              setGenerateEnabled(true);
            }
          });
          return;
        }

        setMatchReport(response.report || null, !!response.coverLetterData);

        playCoverLetterLoop(async () => {
          try {
            const review = await maybeShowJdReview(response.jobMeta, response.report, pageUrl);
            if (!review) {
              setLetterStatus('idle');
              setGenerateEnabled(true);
              return;
            }
            if (review.values) applyJdOverrides(resumeData, review.values, response.jobMeta || {});
            if (!review.skipped) await saveJdCorrections(pageUrl, response.jobMeta || {}, review.values);
            setPdfContext(pageUrl, review, response.jobMeta);

            if (trackerCaptureEnabled && tab) {
              saveApplicationToTracker(resumeData, { ...trackerTab, url: review.cardUrl || trackerTab.url }, selectedResumeId, selectedStyle)
                .then(() => refreshTrackButton())
                .catch((error) => console.warn('[Tracker] capture failed:', error));
            }

            let letterSheet = null;
            if (response.coverLetterData) {
              const coverParsed = await coverLetterPayload(review, resumeData, response.coverLetterData);
              if (coverParsed) {
                generateCoverLetterPDF(coverParsed);
                setOfflineLetterNote(false);
                letterSheet = coverParsed;
              }
            } else {
              const data = await chrome.storage.local.get(['resumes', 'universalCoverLetter']);
              universalCoverLetter = data.universalCoverLetter || null;
              const letter = coverLetterFor(data.resumes, universalCoverLetter, selectedResumeId);
              setOfflineLetterNote(true, letter
                ? 'Cover letter could not be built —'
                : 'No cover letter for this resume —');
            }
            if (letterSheet) await playSwarmSheet('cover-letter', letterSheet);
            setLetterStatus('success');
            setGenerateEnabled(true);
          } catch (error) {
            console.error('Cover letter error:', error);
            setError(error.message || 'Could not build the cover letter. Please try again.', 'letter');
            setGenerateEnabled(true);
          }
        });
      } catch (error) {
        console.error('Generation parse error:', error);
        setError(error.message || 'Could not read the generated resume. Please try again.', errorTarget);
        if (generateLabel) generateLabel.textContent = 'Generate Resume';
        setGenerateEnabled(true);
      }
    }
  }

  if (coverLetterBtn) {
    coverLetterBtn.addEventListener('click', () => runGeneration('cover-letter'));
  }

  const trackerBtn = document.getElementById('trackerBtn');
  if (trackerBtn) {
    trackerBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('tracker.html') });
    });
  }

  function hideFillCards() {
    if (fillProfileCard) fillProfileCard.style.display = 'none';
    if (fillResultCard) fillResultCard.style.display = 'none';
  }

  function showFillProfileCard() {
    hideFillCards();
    if (fillProfileCard) fillProfileCard.style.display = '';
  }

  function renderFillResult(response) {
    hideFillCards();
    if (!fillResultCard) return;
    const filled = Number(response?.filled) || 0;
    const total = Number(response?.total) || 0;
    const unanswered = Array.isArray(response?.unresolved) ? response.unresolved : [];
    if (fillResultTitle) {
      fillResultTitle.textContent = total ? `Filled ${filled} of ${total} fields` : 'No fields to fill';
    }
    if (fillResultText) {
      if (total) {
        fillResultText.textContent = response?.reloaded
          ? 'The page was reloaded first, then every field PocketResume knew the answer to was filled.'
          : 'Every empty field PocketResume knew the answer to was filled.';
      } else {
        fillResultText.textContent = 'No application form was found on this page. Open the Apply form, then run Fill Form again.';
      }
    }
    if (fillManualCount) {
      if (unanswered.length) {
        fillManualCount.textContent = `${unanswered.length} field${unanswered.length === 1 ? '' : 's'} need${unanswered.length === 1 ? 's' : ''} you`;
        fillManualCount.style.display = '';
      } else {
        fillManualCount.style.display = 'none';
      }
    }
    fillResultCard.style.display = '';
  }

  async function runFillForm() {
    if (fillRunning) return;
    fillRunning = true;
    hideFillCards();
    try {
      const stored = await chrome.storage.local.get('applicationProfile');
      const profile = stored.applicationProfile;
      if (!profile || !String(profile.firstName || '').trim() || !String(profile.lastName || '').trim()) {
        fillRunning = false;
        showFillProfileCard();
        return;
      }
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.id) {
        fillRunning = false;
        setError('No active tab found. Open the application form and try again.', 'fill');
        return;
      }
      setFillStatus('filling');
      if (fillFormLabel) fillFormLabel.textContent = 'Filling\u2026';
      chrome.runtime.sendMessage({
        type: 'FILL_APPLICATION_FORM',
        payload: { tabId: tab.id }
      }, (response) => {
        fillRunning = false;
        if (chrome.runtime.lastError) {
          setError(chrome.runtime.lastError.message || 'Could not reach the background service.', 'fill');
          return;
        }
        if (!response) {
          setError('Form Filler did not answer.', 'fill');
          return;
        }
        if (response.status === 'profile_incomplete') {
          setFillStatus(null);
          if (fillFormLabel) fillFormLabel.textContent = 'Fill Form';
          showFillProfileCard();
          return;
        }
        if (response.status === 'error') {
          if (fillFormLabel) fillFormLabel.textContent = 'Fill Form';
          setError(response.message || 'Form Filler failed.', 'fill');
          return;
        }
        setFillStatus('fill-success');
        if (fillFormLabel) fillFormLabel.textContent = `Filled ${response.filled}/${response.total}`;
        renderFillResult(response);
      });
    } catch (error) {
      fillRunning = false;
      setError(error.message || 'Form Filler failed.', 'fill');
    }
  }

  if (fillFormBtn) {
    fillFormBtn.addEventListener('click', (event) => {
      event.preventDefault();
      runFillForm();
    });
  }

  if (fillProfileSetupBtn) {
    fillProfileSetupBtn.addEventListener('click', () => {
      chrome.storage.local.set({ appProfileOnboarding: { active: true } }, () => {
        chrome.runtime.openOptionsPage();
      });
    });
  }

  // --- NEW badge on Job Tracker (permanently dismissed after first hover) ---
  const trackerNewBadge = document.getElementById('trackerNewBadge');
  chrome.storage.local.get('trackerNewBadgeDismissed', (data) => {
    if (data.trackerNewBadgeDismissed) {
      if (trackerNewBadge) trackerNewBadge.remove();
    } else if (trackerNewBadge) {
      const dismiss = () => {
        trackerNewBadge.classList.add('gone');
        trackerNewBadge.addEventListener('transitionend', () => trackerNewBadge.remove(), { once: true });
        chrome.storage.local.set({ trackerNewBadgeDismissed: true });
      };
      trackerBtn.addEventListener('mouseenter', dismiss, { once: true });
      trackerBtn.addEventListener('focus', dismiss, { once: true });
    }
  });

  // --- NEW badge on Fill Form (permanently dismissed after first hover) ---
  const fillFormNewBadge = document.getElementById('fillFormNewBadge');
  chrome.storage.local.get('fillFormNewBadgeDismissed', (data) => {
    if (data.fillFormNewBadgeDismissed) {
      if (fillFormNewBadge) fillFormNewBadge.remove();
    } else if (fillFormNewBadge) {
      const dismiss = () => {
        fillFormNewBadge.classList.add('gone');
        fillFormNewBadge.addEventListener('transitionend', () => fillFormNewBadge.remove(), { once: true });
        chrome.storage.local.set({ fillFormNewBadgeDismissed: true });
      };
      fillFormBtn.addEventListener('mouseenter', dismiss, { once: true });
      fillFormBtn.addEventListener('focus', dismiss, { once: true });
    }
  });

  // --- What's New modal (once per version) ---
  const whatsNewModal = document.getElementById('whatsNewModal');
  const whatsNewGotBtn = document.getElementById('whatsNewGotBtn');
  const whatsNewPlansBtn = document.getElementById('whatsNewPlansBtn');
  const whatsNewVersionEl = document.getElementById('whatsNewVersion');
  const ANNOUNCEMENT_VERSION = '11.5.0';
  const ANNOUNCEMENT_SEEN_VALUE = '11.5.0';

  function dismissWhatsNew() {
    chrome.storage.local.set({ lastSeenAnnouncement: ANNOUNCEMENT_SEEN_VALUE });
    if (whatsNewModal) whatsNewModal.style.display = 'none';
  }

  chrome.storage.local.get(['lastSeenAnnouncement'], (data) => {
    if (!whatsNewModal) return;
    if (data.lastSeenAnnouncement === ANNOUNCEMENT_SEEN_VALUE) return;
    if (whatsNewVersionEl) whatsNewVersionEl.textContent = ANNOUNCEMENT_VERSION;
    whatsNewModal.style.display = 'flex';
  });
  if (whatsNewGotBtn) whatsNewGotBtn.addEventListener('click', dismissWhatsNew);
  if (whatsNewPlansBtn) {
    whatsNewPlansBtn.addEventListener('click', () => {
      dismissWhatsNew();
      openSettings();
    });
  }
  if (whatsNewModal) {
    const backdrop = whatsNewModal.querySelector('.onboarding-backdrop');
    if (backdrop) backdrop.addEventListener('click', dismissWhatsNew);
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (whatsNewModal.style.display !== 'flex') return;
      event.preventDefault();
      dismissWhatsNew();
    }, true);
  }

  function parseJobFromTitle(title) {
    const t = (title || '').trim();
    if (!t) return { company: '', role: '' };
    const match = t.match(/^(.*?)\s+(?:at|@)\s+(.+?)(?:\s*[|·–—-]\s*.*)?$/);
    if (match && match[1] && match[2]) {
      return { company: match[2].trim(), role: match[1].trim() };
    }
    return { company: '', role: t };
  }

  function urlKeyOf(url) {
    const store = window.PocketResumePdfStore;
    const value = String(url || '').trim();
    if (!value) return '';
    return store && typeof store.normalizeUrlKey === 'function' ? store.normalizeUrlKey(value) : value;
  }

  let trackingBusy = false;

  function setTrackState(tracked, busy) {
    if (!trackJobBtn) return;
    const isBusy = busy === true;
    trackJobBtn.classList.toggle('tracked', !isBusy && tracked === true);
    trackJobBtn.dataset.tracked = !isBusy && tracked === true ? 'true' : 'false';
    trackJobBtn.disabled = isBusy;
    if (trackJobLabel) {
      trackJobLabel.textContent = isBusy ? 'Tracking…' : (tracked === true ? 'Tracked' : 'Track');
    }
  }

  async function refreshTrackButton() {
    if (!trackJobBtn || trackingBusy) return;
    const key = urlKeyOf(activePageUrl);
    if (!key) {
      setTrackState(false, false);
      return;
    }
    const data = await chrome.storage.local.get('applications');
    const apps = Array.isArray(data.applications) ? data.applications : [];
    const tracked = apps.some((app) => app && urlKeyOf(app.url) === key);
    setTrackState(tracked, false);
  }

  async function trackCurrentJob() {
    if (!trackJobBtn || trackingBusy) return;
    trackingBusy = true;
    setTrackState(false, true);
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.id) {
        setError('Open the job posting tab first.', 'resume');
        return;
      }
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: 'TRACK_JOB', payload: { tabId: tab.id } }, (reply) => {
          if (chrome.runtime.lastError) {
            resolve({ status: 'error', message: chrome.runtime.lastError.message });
            return;
          }
          resolve(reply || { status: 'error', message: 'No reply from the page reader.' });
        });
      });
      if (!response || response.status !== 'success') {
        setError(response?.message || 'Could not read this posting. Reload it and try again.', 'resume');
        return;
      }
      const pageUrl = response.pageUrl || tab.url || '';
      const pageTitle = response.pageTitle || tab.title || '';
      activePageUrl = pageUrl;
      activePageTitle = pageTitle;
      lastJobMeta = response.jobMeta || null;
      const review = await maybeShowJdReview(response.jobMeta || {}, response.report || null, pageUrl, { force: true });
      if (!review) return;
      if (!review.skipped) await saveJdCorrections(pageUrl, response.jobMeta || {}, review.values || {});
      const values = review.values || {};
      await saveApplicationToTracker({
        company: values.company || '',
        position: values.title || '',
        location: values.location || '',
        recruiterName: values.recruiterName || ''
      }, { ...tab, url: review.cardUrl || pageUrl, title: pageTitle }, null, null, 'tracked');
      renderFiles();
    } catch (error) {
      console.error('[Tracker] Track failed:', error);
      setError(error.message || 'Could not add this posting to the tracker.', 'resume');
    } finally {
      trackingBusy = false;
      refreshTrackButton().catch(() => {});
    }
  }

  async function saveApplicationToTracker(resumeData, tab, resumeIdUsed, resumeStyle, sourceOverride) {
    if (!tab) return null;

    const aiCompany = typeof resumeData?.company === 'string' ? resumeData.company.trim() : '';
    const aiRole = typeof resumeData?.position === 'string' && resumeData.position.trim()
      ? resumeData.position.trim()
      : (typeof resumeData?.subtitle === 'string' ? resumeData.subtitle.trim() : '');
    const aiRecruiterName = typeof resumeData?.recruiterName === 'string' ? resumeData.recruiterName.trim() : '';
    const aiRecruiterEmail = typeof resumeData?.recruiterEmail === 'string' ? resumeData.recruiterEmail.trim() : '';

    const titleParsed = parseJobFromTitle(tab.title);
    const company = aiCompany || titleParsed.company;
    const role = aiRole || titleParsed.role;
    let sourceTag = 'ai';
    if (!aiCompany && !aiRole) {
      sourceTag = titleParsed.company || titleParsed.role ? 'title-heuristic' : 'fallback';
    }
    if (sourceOverride) sourceTag = sourceOverride;
    console.info('[Tracker] Captured application', { company, role, recruiterName: aiRecruiterName, sourceTag });
    if (!company && !role) {
      console.warn('[Tracker] Capture fallback: no company/role available', {
        title: tab.title,
        url: tab.url,
        resumeData: resumeData
      });
    }

    const application = {
      id: 'a_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7),
      company: company || '',
      role: role || '',
      url: tab.url || '',
      recruiterName: aiRecruiterName || '',
      recruiterEmail: aiRecruiterEmail || '',
      status: 'saved',
      dateSaved: Date.now(),
      appliedDate: null,
      interviewDate: null,
      notes: '',
      resumeIdUsed: resumeIdUsed || null,
      resumeStyle: resumeStyle || null,
      source: sourceTag,
      updatedAt: Date.now()
    };

    const data = await chrome.storage.local.get('applications');
    const apps = Array.isArray(data.applications) ? data.applications : [];
    const applicationKey = urlKeyOf(application.url);
    const existingIdx = applicationKey
      ? apps.findIndex((app) => app && urlKeyOf(app.url) === applicationKey)
      : -1;
    if (existingIdx >= 0) {
      const current = apps[existingIdx] || {};
      apps[existingIdx] = {
        ...current,
        id: current.id || application.id,
        company: application.company || current.company || '',
        role: application.role || current.role || '',
        url: application.url || current.url || '',
        recruiterName: application.recruiterName || current.recruiterName || '',
        recruiterEmail: application.recruiterEmail || current.recruiterEmail || '',
        resumeIdUsed: current.resumeIdUsed || application.resumeIdUsed,
        resumeStyle: current.resumeStyle || application.resumeStyle,
        source: current.source || application.source,
        status: current.status || application.status,
        dateSaved: current.dateSaved || application.dateSaved,
        updatedAt: Date.now()
      };
    } else {
      apps.push(application);
    }
    await chrome.storage.local.set({ applications: apps });
    return apps;
  }

  generateBtn.addEventListener('click', () => runGeneration('resume'));

  const GENERATION_TIMEOUT_MS = 60000;

  function playResumeLoop(done) {
    done();
  }

  function playCoverLetterLoop(done) {
    done();
  }

  function setLetterStatus(state) {
    if (letterStatusTimer) {
      clearTimeout(letterStatusTimer);
      letterStatusTimer = null;
    }
    const uiState = state === 'error' ? 'failure' : state;
    if (!uiState || uiState === 'idle') {
      delete document.body.dataset.letterStatus;
      if (coverLetterLabel) coverLetterLabel.textContent = 'Generate Cover Letter';
      syncGenerateEnabled();
      return;
    }
    document.body.dataset.letterStatus = uiState;
    if (coverLetterLabel && uiState === 'generating') {
      coverLetterLabel.textContent = 'Building cover letter…';
    }
    if (uiState === 'generating') return;
    if (coverLetterLabel) {
      coverLetterLabel.textContent =
        uiState === 'success' ? 'Cover letter ready'
          : 'Failed \u2014 try again';
    }
    syncGenerateEnabled();
    if (uiState === 'failure') return;
    letterStatusTimer = setTimeout(() => {
      setLetterStatus('idle');
      letterStatusTimer = null;
    }, 4000);
  }

  function setFillStatus(state, persist = false) {
    if (fillStatusTimer) {
      clearTimeout(fillStatusTimer);
      fillStatusTimer = null;
    }
    if (state) {
      document.body.dataset.fillStatus = state;
    } else {
      delete document.body.dataset.fillStatus;
    }
    if (persist || state === 'filling' || state === 'fill-failure' || !state) return;
    fillStatusTimer = setTimeout(() => {
      delete document.body.dataset.fillStatus;
      fillStatusTimer = null;
    }, 4000);
  }

  function setStatus(state, persist = false) {
    const uiState = state === 'error' ? 'failure' : state;
    document.body.dataset.status = uiState;

    if (uiState === 'generating') {
      if (generateLabel) generateLabel.textContent = 'Generating…';
    } else {
      if (generateLabel) {
        generateLabel.textContent =
          uiState === 'success' ? 'Done \u2014 PDF ready'
            : uiState === 'failure' ? 'Failed \u2014 try again'
              : 'Generate Resume';
      }
      syncGenerateEnabled();
    }

    if (statusTimer) {
      clearTimeout(statusTimer);
      statusTimer = null;
    }
    if (persist || uiState === 'generating' || uiState === 'failure') return;
    statusTimer = setTimeout(() => {
      setStatus('idle');
      statusTimer = null;
    }, 4000);
  }

  function mapErrorMessage(raw) {
    const msg = (raw || '').trim();
    if (!msg) return 'Something went wrong. Please try again.';
    const lower = msg.toLowerCase();

    if (/sign in|signed out|session/i.test(lower)) {
      return 'Sign in to sync your resumes across devices. Generation works without an account.';
    }
    if (/confirm your|parsed resume/i.test(lower)) {
      return 'Confirm your parsed resume in Settings first.';
    }
    if (/build your resume|add your resume|no resume/i.test(lower)) {
      return 'No resume saved yet. Open Settings and build one.';
    }
    if (/failed to fetch|network|connection|timeout|unable to connect/i.test(lower)) {
      return 'Network error. Check your connection and try again.';
    }
    if (/no active tab/i.test(lower)) {
      return 'No active tab found. Open the job posting and try again.';
    }
    if (/quick download|export|settings|cover letter/i.test(lower)) {
      return msg;
    }
    if (/parse|invalid json|unexpected token|json/i.test(lower)) {
      return 'Could not read the saved resume. Open Settings and check the form.';
    }
    if (msg.length > 200) {
      return msg.slice(0, 200) + '\u2026';
    }
    return msg;
  }

  function setError(message, target = 'resume') {
    lastErrorRaw = message || '';
    lastError = mapErrorMessage(message);
    if (errorInfoBtn) errorInfoBtn.style.display = 'flex';
    if (target === 'letter') setLetterStatus('failure');
    else if (target === 'fill') setFillStatus('fill-failure');
    else setStatus('error');
  }

  function openErrorModal() {
    if (!errorModal || !lastError) return;
    if (errorMessageText) errorMessageText.textContent = lastError;
    const needsSettings = /settings/i.test(lastError);
    if (errorOpenSettingsBtn) errorOpenSettingsBtn.style.display = needsSettings ? 'inline-block' : 'none';
    errorModal.style.display = 'flex';
  }

  function closeErrorModal() {
    if (errorModal) errorModal.style.display = 'none';
  }

  if (errorInfoBtn && errorModal) {
    errorInfoBtn.addEventListener('click', () => {
      if (lastError) openErrorModal();
    });
    if (errorBackdrop) errorBackdrop.addEventListener('click', closeErrorModal);
    if (errorCloseBtn) errorCloseBtn.addEventListener('click', closeErrorModal);
    if (errorOpenSettingsBtn) {
      errorOpenSettingsBtn.addEventListener('click', () => {
        closeErrorModal();
        chrome.runtime.openOptionsPage();
      });
    }
    if (errorCopyBtn) {
      errorCopyBtn.addEventListener('click', async () => {
        const text = lastErrorRaw || lastError;
        try {
          await navigator.clipboard.writeText(text);
          const COPY_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
          const CHECK_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
          const original = errorCopyBtn.innerHTML;
          errorCopyBtn.innerHTML = CHECK_ICON + '<span>Copied!</span>';
          setTimeout(() => { errorCopyBtn.innerHTML = original; }, 1500);
        } catch (e) {
          console.error('Copy failed:', e);
        }
      });
    }
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeErrorModal();
    });
  }

  function buildProfessionalPdf(data) {
    const api = window.PocketResumePdf;
    if (!api || typeof api.buildProfessionalPdf !== 'function') {
      throw new Error('Resume PDF renderer failed to load.');
    }
    return api.buildProfessionalPdf(data);
  }

  function generateCoverLetterPDF(data) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'letter'
    });

    const margin = 60;
    const pageWidth = doc.internal.pageSize.getWidth();
    const contentWidth = pageWidth - (margin * 2);
    const lineHeight = 1.4;
    let y = 60;

    // --- Helper: Sanitize text for standard fonts ---
    function sanitize(text) {
      if (!text) return "";
      return text.replace(/[^\x00-\x7F]/g, (char) => {
        if (char === '\u2018' || char === '\u2019') return "'";
        if (char === '\u201C' || char === '\u201D') return '"';
        if (char === '\u2013' || char === '\u2014') return '-';
        return " ";
      });
    }

    // --- Helper: Add text block ---
    function addTextBlock(text, fontSize, fontStyle, options = {}) {
      if (!text) return;

      const align = options.align || 'left';
      const bottomSpacing = options.bottomSpacing || 0;
      const maxWidth = options.maxWidth || contentWidth;

      doc.setFontSize(fontSize);
      doc.setFont("helvetica", fontStyle);
      doc.setTextColor("#000000");

      const cleanText = sanitize(text);
      const lines = doc.splitTextToSize(cleanText, maxWidth);
      const height = lines.length * fontSize * lineHeight;

      // Page break check
      if (y + height > doc.internal.pageSize.getHeight() - margin) {
        doc.addPage();
        y = 60;
      }

      if (align === 'center') {
        doc.text(lines, pageWidth / 2, y, { align: 'center' });
      } else {
        doc.text(lines, margin, y);
      }

      y += height + bottomSpacing;
    }

    // --- Rendering ---

    // 1. Applicant Name (header)
    addTextBlock(data.applicant_name, 14, 'bold', { align: 'center', bottomSpacing: 4 });

    // 2. Contact Info
    addTextBlock(data.applicant_contact, 10, 'normal', { align: 'center', bottomSpacing: 6 });

    // 3. Horizontal rule
    doc.setLineWidth(0.5);
    doc.setDrawColor(180, 180, 180);
    doc.line(margin, y, pageWidth - margin, y);
    y += 18;

    // 4. Date
    addTextBlock(data.date, 11, 'normal', { bottomSpacing: 10 });

    // 5. Recipient block
    if (data.recipient_name && data.recipient_name !== 'Hiring Manager') {
      addTextBlock(data.recipient_name, 11, 'normal', { bottomSpacing: 2 });
      if (data.recipient_title) {
        addTextBlock(data.recipient_title, 11, 'normal', { bottomSpacing: 2 });
      }
    }
    if (data.company_name) {
      addTextBlock(data.company_name, 11, 'normal', { bottomSpacing: 2 });
    }
    if (data.company_address) {
      addTextBlock(data.company_address, 11, 'normal', { bottomSpacing: 2 });
    }
    y += 6;

    // 6. Greeting
    addTextBlock(data.greeting, 11, 'normal', { bottomSpacing: 8 });

    // 7. Opening paragraph
    addTextBlock(data.opening_paragraph, 11, 'normal', { bottomSpacing: 8 });

    // 8. Body paragraphs
    if (data.body_paragraphs && Array.isArray(data.body_paragraphs)) {
      data.body_paragraphs.forEach(paragraph => {
        addTextBlock(paragraph, 11, 'normal', { bottomSpacing: 8 });
      });
    }

    // 9. Closing paragraph
    addTextBlock(data.closing_paragraph, 11, 'normal', { bottomSpacing: 14 });

    // 10. Sign-off
    addTextBlock(data.sign_off, 11, 'normal', { bottomSpacing: 6 });

    // 11. Signature (applicant name)
    addTextBlock(data.applicant_name, 11, 'bold', { bottomSpacing: 0 });

    // Save
    const clFilename = `CoverLetter_${(data.applicant_name || 'Generated').replace(/\s+/g, '_')}.pdf`;
    savePdfDocument(doc, clFilename, { kind: 'cover-letter' });
  }

  // --- Growth Prompts (Rating & Share) ---
  const STORE_URL = 'https://chromewebstore.google.com/detail/pocketresume/mdplmgfkpgalajmchilemiamifoaneip';
  const WEBSITE_URL = 'https://pocket-resume.xyz';
  const PROMPT_REPEAT_MS = 7 * 24 * 60 * 60 * 1000;

  const ratingModal = document.getElementById('ratingPromptModal');
  const ratingActionBtn = document.getElementById('ratingActionBtn');
  const ratingCloseBtn = document.getElementById('ratingCloseBtn');
  const shareModal = document.getElementById('sharePromptModal');
  const shareActionBtn = document.getElementById('shareActionBtn');
  const shareCloseBtn = document.getElementById('shareCloseBtn');
  let pendingShare = false;

  function getPromptState(key, callback) {
    chrome.storage.local.get([key], (data) => callback(data[key] || {}));
  }

  function setPromptState(key, patch) {
    chrome.storage.local.get([key], (data) => {
      const state = data[key] || {};
      chrome.storage.local.set({ [key]: Object.assign(state, patch) });
    });
  }

  function shouldShowPrompt(state) {
    if (state.converted) return false;
    if (state.actionTs && !state.dismissedTs) return true;
    if (!state.dismissedTs) return true;
    return Date.now() - state.dismissedTs >= PROMPT_REPEAT_MS;
  }

  function showPrompt(modal) {
    if (modal) modal.style.display = 'flex';
  }

  function hidePrompt(modal) {
    if (modal) modal.style.display = 'none';
  }

  function closePrompt(key, modal) {
    getPromptState(key, (state) => {
      if (state.actionTs) {
        setPromptState(key, { converted: true });
      } else {
        setPromptState(key, { dismissedTs: Date.now() });
      }
      hidePrompt(modal);
    });
  }

  function isOverlayVisible() {
    const whatsNew = document.getElementById('whatsNewModal');
    return (whatsNew && whatsNew.style.display === 'flex') ||
      (errorModal && errorModal.style.display === 'flex') ||
      (jdReviewModal && jdReviewModal.style.display === 'flex');
  }

  function maybeShowPrompts() {
    getPromptState('growthRatingPrompt', (ratingState) => {
      getPromptState('growthSharePrompt', (shareState) => {
        const ratingDue = shouldShowPrompt(ratingState);
        const shareDue = shouldShowPrompt(shareState);
        pendingShare = shareDue;
        if (isOverlayVisible()) return;
        if (ratingDue) {
          showPrompt(ratingModal);
        } else if (shareDue) {
          showPrompt(shareModal);
          pendingShare = false;
        }
      });
    });
  }

  if (ratingActionBtn) {
    ratingActionBtn.addEventListener('click', () => {
      setPromptState('growthRatingPrompt', { actionTs: Date.now() });
      chrome.tabs.create({ url: STORE_URL });
    });
  }

  if (ratingCloseBtn) {
    ratingCloseBtn.addEventListener('click', () => {
      closePrompt('growthRatingPrompt', ratingModal);
      if (pendingShare && !isOverlayVisible()) {
        showPrompt(shareModal);
        pendingShare = false;
      }
    });
  }

  async function sharePocketResume() {
    const shareData = {
      title: 'PocketResume',
      text: 'PocketResume — one-click tailored resume from any job description. Free!',
      url: WEBSITE_URL
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareData.text + ' ' + WEBSITE_URL);
      const original = shareActionBtn.innerHTML;
      const CHECK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
      shareActionBtn.innerHTML = CHECK_SVG + '<span>Link Copied!</span>';
      setTimeout(() => { shareActionBtn.innerHTML = original; }, 2000);
    } catch (clipError) {
      chrome.tabs.create({ url: WEBSITE_URL });
    }
  }

  if (shareActionBtn) {
    shareActionBtn.addEventListener('click', () => {
      setPromptState('growthSharePrompt', { actionTs: Date.now() });
      sharePocketResume();
    });
  }

  if (shareCloseBtn) {
    shareCloseBtn.addEventListener('click', () => {
      closePrompt('growthSharePrompt', shareModal);
    });
  }

  const openWebsite = () => {
    chrome.tabs.create({ url: WEBSITE_URL });
  };

  const logoLink = document.getElementById('logoLink');
  if (logoLink) {
    logoLink.addEventListener('click', openWebsite);
  }

  /* Theme: paper (default) or ink, shared with Settings and the Tracker. */
  const themeToggleBtn = document.getElementById('themeToggleBtn');

  function applyTheme(value) {
    const theme = value === 'ink' ? 'ink' : 'paper';
    document.documentElement.dataset.theme = theme;
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-pressed', theme === 'ink' ? 'true' : 'false');
      themeToggleBtn.title = theme === 'ink' ? 'Switch to paper' : 'Switch to ink';
    }
  }

  chrome.storage.local.get('theme', (stored) => applyTheme(stored.theme));
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'ink' ? 'paper' : 'ink';
      applyTheme(next);
      chrome.storage.local.set({ theme: next });
    });
  }

  let gateRefreshAt = 0;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.theme) applyTheme(changes.theme.newValue);
    if (changes.universalCoverLetter) {
      universalCoverLetter = changes.universalCoverLetter.newValue || null;
    }
    if (changes.resumes) {
      loadedResumes = Array.isArray(changes.resumes.newValue) ? changes.resumes.newValue : [];
      if (!loadedResumes.some((resume) => resume.id === selectedResumeId)) {
        selectedResumeId = loadedResumes[0]?.id || null;
      }
      renderResumeSelector();
    }
    if (changes.resumes || changes.selectedResumeId || changes.proAccessCache) {
      if (changes.proAccessCache) {
        if (Date.now() - gateRefreshAt < 1500) return;
        gateRefreshAt = Date.now();
      }
      refreshGate().catch(() => {});
      updateAccountButton();
    }
  });

  refreshGate().then((state) => {
    maybeShowSupporterNudge(state.access);
    updateAccountButton();
  });

  setupFiles();
  refreshActivePage();
  refreshTrackButton().catch(() => {});
  chrome.tabs.onActivated.addListener(() => refreshActivePage());
  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo && changeInfo.status === 'complete') refreshActivePage();
  });

  setTimeout(maybeShowPrompts, 400);
});
