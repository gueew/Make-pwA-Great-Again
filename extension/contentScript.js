let url = window.location.hostname;
let backup = null;
let activeColor = null;
let inactiveColor = null;
let urlSettings = null;
let settingsRevision = 0;
let documentReady = false;
const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');

function getThemeMetas() {
    return Array.from(document.querySelectorAll('meta[name=theme-color]'));
}

function ensureMetaColor(color) {
    const metas = getThemeMetas();
    if (metas.length === 0) {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'theme-color');
        meta.setAttribute('content', color);
        document.getElementsByTagName('head')[0].appendChild(meta);
        return;
    }

    metas.forEach((m) => {
        if (m.getAttribute('content') !== color) {
            m.setAttribute('content', color);
        }
    });
}

function setMeta(color) {
    ensureMetaColor(color);
}

function unsetMeta() {
    const metas = getThemeMetas();
    if (backup === null) {
        metas.forEach((m) => m.remove());
    } else {
        metas.forEach((m) => m.setAttribute('content', backup));
    }
}

function applyWindowColor() {
    if (!activeColor) {
        return;
    }

    if (document.hasFocus()) {
        setMeta(activeColor);
    } else {
        setMeta(inactiveColor || activeColor);
    }
}

function handleWindowFocus() {
    if (activeColor) {
        setMeta(activeColor);
    }
}

function handleWindowBlur() {
    if (activeColor) {
        setMeta(inactiveColor || activeColor);
    }
}

function applyColorSettings() {
    if (!documentReady || urlSettings === null) {
        return;
    }

    const mode = darkModeQuery.matches ? 'dark' : 'light';
    const baseActive = urlSettings[`${mode}ActiveColor`] ?? urlSettings.activeColor ?? urlSettings.color;
    if (urlSettings.enabled && baseActive != null) {
        activeColor = baseActive;
        inactiveColor = urlSettings[`${mode}InactiveColor`] ?? urlSettings.inactiveColor ?? urlSettings.color ?? baseActive;
        applyWindowColor();
    } else {
        activeColor = null;
        inactiveColor = null;
        unsetMeta();
    }
}

function loadColorSettings() {
    const revision = ++settingsRevision;
    chrome.storage.sync.get([url], (data) => {
        if (revision !== settingsRevision) {
            return;
        }
        urlSettings = data[url] || {};
        applyColorSettings();
    });
}

chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync' && Object.prototype.hasOwnProperty.call(changes, url)) {
        settingsRevision += 1;
        urlSettings = changes[url].newValue || {};
        applyColorSettings();
    }
});

function backupColor() {
    let meta = document.querySelector('meta[name=theme-color]');
    if (meta !== null) {
        backup = meta.getAttribute('content');
    }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.getUrl) {
        sendResponse(url);
    } else if (request.colorChanged) {
        if (request.settings) {
            settingsRevision += 1;
            urlSettings = request.settings;
            applyColorSettings();
        } else {
            loadColorSettings();
        }
        sendResponse();
    }
    return true;
});

window.addEventListener('focus', handleWindowFocus);
window.addEventListener('blur', handleWindowBlur);
darkModeQuery.addEventListener('change', applyColorSettings);

function initializeColor() {
    if (documentReady) {
        return;
    }
    documentReady = true;
    backupColor();
    applyColorSettings();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeColor, { once: true });
} else {
    initializeColor();
}

loadColorSettings();
