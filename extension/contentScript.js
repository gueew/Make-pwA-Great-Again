let url = window.location.hostname;
let backup = null;
let activeColor = null;
let inactiveColor = null;
let urlSettings = null;
let settingsRevision = 0;
let documentReady = false;
let autoColorObserver = null;
let autoColorTimer = null;
let autoColorEnabled = false;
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

function parseRgbColor(value) {
    const hex = value && value.trim().match(/^#([\da-f]{3,8})$/i);
    if (hex) {
        let digits = hex[1];
        if (digits.length === 3 || digits.length === 4) {
            digits = [...digits].map((digit) => digit + digit).join('');
        }
        if (digits.length === 6 || digits.length === 8) {
            return {
                r: parseInt(digits.slice(0, 2), 16),
                g: parseInt(digits.slice(2, 4), 16),
                b: parseInt(digits.slice(4, 6), 16),
                a: digits.length === 8 ? parseInt(digits.slice(6, 8), 16) / 255 : 1
            };
        }
    }

    const match = value && value.match(/^rgba?\(([^)]+)\)$/);
    if (!match) {
        return null;
    }

    const channels = match[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    if (channels.length < 3 || channels.slice(0, 3).some((channel) => !Number.isFinite(channel))) {
        return null;
    }

    return {
        r: channels[0],
        g: channels[1],
        b: channels[2],
        a: channels.length > 3 && Number.isFinite(channels[3]) ? channels[3] : 1
    };
}

function compositeColor(foreground, background) {
    const alpha = foreground.a + background.a * (1 - foreground.a);
    if (alpha === 0) {
        return { r: 0, g: 0, b: 0, a: 0 };
    }

    return {
        r: (foreground.r * foreground.a + background.r * background.a * (1 - foreground.a)) / alpha,
        g: (foreground.g * foreground.a + background.g * background.a * (1 - foreground.a)) / alpha,
        b: (foreground.b * foreground.a + background.b * background.a * (1 - foreground.a)) / alpha,
        a: alpha
    };
}

function getFallbackColor() {
    const originalColor = parseRgbColor(backup);
    if (originalColor) {
        return { ...originalColor, a: 1 };
    }

    return parseRgbColor(darkModeQuery.matches ? 'rgb(32, 33, 36)' : 'rgb(255, 255, 255)');
}

function getColorAtPoint(x, y, fallback) {
    const elements = document.elementsFromPoint(x, y);
    let element = elements[0];
    const backgrounds = [];

    while (element) {
        const color = parseRgbColor(getComputedStyle(element).backgroundColor);
        if (color && color.a > 0) {
            backgrounds.push(color);
        }
        element = element.parentElement;
    }

    return backgrounds.reduceRight((background, foreground) => compositeColor(foreground, background), fallback);
}

function toHexColor(color) {
    const channels = [color.r, color.g, color.b].map((channel) =>
        Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0')
    );
    return `#${channels.join('')}`;
}

function samplePageHeaderColor() {
    if (!document.documentElement) {
        return null;
    }

    const fallback = getFallbackColor();
    const colors = [];
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    if (width <= 0 || height <= 0) {
        return toHexColor(fallback);
    }
    const xPositions = [0.1, 0.3, 0.5, 0.7, 0.9];
    const yPositions = [2, 10, 22];

    for (const y of yPositions) {
        if (y >= height) {
            continue;
        }
        for (const x of xPositions) {
            colors.push(toHexColor(getColorAtPoint(Math.min(width - 1, Math.round(width * x)), y, fallback)));
        }
    }

    if (colors.length === 0) {
        return toHexColor(fallback);
    }

    const counts = new Map();
    for (const color of colors) {
        counts.set(color, (counts.get(color) || 0) + 1);
    }

    const centerColor = colors[Math.floor(colors.length / 2)];
    return [...counts.entries()]
        .sort((left, right) => right[1] - left[1] || Number(right[0] === centerColor) - Number(left[0] === centerColor))[0][0];
}

function updateAutoColor() {
    if (!autoColorEnabled) {
        return;
    }

    const color = samplePageHeaderColor();
    if (color && color !== activeColor) {
        activeColor = color;
        inactiveColor = color;
        applyWindowColor();
    }
}

function scheduleAutoColorUpdate() {
    if (!autoColorEnabled || autoColorTimer !== null) {
        return;
    }

    autoColorTimer = window.setTimeout(() => {
        autoColorTimer = null;
        updateAutoColor();
    }, 250);
}

function startAutoColorUpdates() {
    autoColorEnabled = true;
    updateAutoColor();
    if (autoColorObserver || !document.documentElement) {
        return;
    }

    autoColorObserver = new MutationObserver(scheduleAutoColorUpdate);
    autoColorObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'hidden', 'id', 'style'],
        childList: true,
        subtree: true
    });
}

function stopAutoColorUpdates() {
    autoColorEnabled = false;
    autoColorObserver?.disconnect();
    autoColorObserver = null;
    if (autoColorTimer !== null) {
        window.clearTimeout(autoColorTimer);
        autoColorTimer = null;
    }
}

function applyColorSettings() {
    if (!documentReady || urlSettings === null) {
        return;
    }

    stopAutoColorUpdates();
    const mode = darkModeQuery.matches ? 'dark' : 'light';
    const baseActive = urlSettings[`${mode}ActiveColor`] ?? urlSettings.activeColor ?? urlSettings.color;
    if (urlSettings.enabled && (urlSettings.autoColor || baseActive != null)) {
        if (urlSettings.autoColor) {
            activeColor = null;
            inactiveColor = null;
            startAutoColorUpdates();
            return;
        }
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
window.addEventListener('scroll', scheduleAutoColorUpdate, { passive: true });
window.addEventListener('resize', scheduleAutoColorUpdate, { passive: true });
window.addEventListener('load', scheduleAutoColorUpdate, { once: true });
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
