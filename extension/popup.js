// Default values
const DEFAULT_DISABLED = false;
const DEFAULT_ENABLED = false;
const DEFAULT_LIGHT_ACTIVE_COLOR = '#FFFFFF';
const DEFAULT_LIGHT_INACTIVE_COLOR = '#D3D3D3';
const DEFAULT_DARK_ACTIVE_COLOR = '#202124';
const DEFAULT_DARK_INACTIVE_COLOR = '#303134';
const DEFAULT_URL = '';

// UI Elements
const urlInput = document.getElementById('url-input');
const enabledCheckbox = document.getElementById('enabled-checkbox');
const autoColorCheckbox = document.getElementById('auto-color-checkbox');
const lightActiveColorInput = document.getElementById('light-active-color-input');
const lightInactiveColorInput = document.getElementById('light-inactive-color-input');
const darkActiveColorInput = document.getElementById('dark-active-color-input');
const darkInactiveColorInput = document.getElementById('dark-inactive-color-input');
const versionSpan = document.getElementById('version');

// Set version number
chrome.runtime.getManifest().version && (versionSpan.textContent = `v${chrome.runtime.getManifest().version}`);

// State
let state = {
    disabled: DEFAULT_DISABLED,
    enabled: DEFAULT_ENABLED,
    autoColor: false,
    lightActiveColor: DEFAULT_LIGHT_ACTIVE_COLOR,
    lightInactiveColor: DEFAULT_LIGHT_INACTIVE_COLOR,
    darkActiveColor: DEFAULT_DARK_ACTIVE_COLOR,
    darkInactiveColor: DEFAULT_DARK_INACTIVE_COLOR,
    url: DEFAULT_URL
};

// Update color preview when color changes
lightActiveColorInput.addEventListener('change', handleColorChange('lightActiveColor'));
lightInactiveColorInput.addEventListener('change', handleColorChange('lightInactiveColor'));
darkActiveColorInput.addEventListener('change', handleColorChange('darkActiveColor'));
darkInactiveColorInput.addEventListener('change', handleColorChange('darkInactiveColor'));

// Handle enabled checkbox
enabledCheckbox.addEventListener('change', handleEnabledChange);
autoColorCheckbox.addEventListener('change', handleAutoColorChange);

// Initialize popup
function init() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs.length === 0) return;
        
        chrome.tabs.sendMessage(
            tabs[0].id,
            { getUrl: true },
            null,
            (response) => {
                if (typeof response === 'undefined' && chrome.runtime.lastError) {
                    setState({
                        disabled: true,
                        enabled: DEFAULT_ENABLED,
                        autoColor: false,
                        lightActiveColor: DEFAULT_LIGHT_ACTIVE_COLOR,
                        lightInactiveColor: DEFAULT_LIGHT_INACTIVE_COLOR,
                        darkActiveColor: DEFAULT_DARK_ACTIVE_COLOR,
                        darkInactiveColor: DEFAULT_DARK_INACTIVE_COLOR,
                        url: DEFAULT_URL
                    });
                    return;
                }

                const url = response;
                
                chrome.storage.sync.get([url], (data) => {
                    const urlData = data[url] || {};
                    setState({
                        disabled: DEFAULT_DISABLED,
                        enabled: urlData.enabled ?? DEFAULT_ENABLED,
                        autoColor: urlData.autoColor ?? false,
                        lightActiveColor: urlData.lightActiveColor ?? urlData.activeColor ?? urlData.color ?? DEFAULT_LIGHT_ACTIVE_COLOR,
                        lightInactiveColor: urlData.lightInactiveColor ?? urlData.inactiveColor ?? urlData.color ?? DEFAULT_LIGHT_INACTIVE_COLOR,
                        darkActiveColor: urlData.darkActiveColor ?? urlData.activeColor ?? urlData.color ?? DEFAULT_DARK_ACTIVE_COLOR,
                        darkInactiveColor: urlData.darkInactiveColor ?? urlData.inactiveColor ?? urlData.color ?? DEFAULT_DARK_INACTIVE_COLOR,
                        url: url
                    });
                });
            }
        );
    });
}

// Update UI based on state
function setState(newState) {
    state = newState;
    updateUI();
}

function updateUI() {
    urlInput.value = state.url;
    urlInput.disabled = state.disabled;
    enabledCheckbox.checked = state.enabled;
    enabledCheckbox.disabled = state.disabled;
    autoColorCheckbox.checked = state.autoColor;
    autoColorCheckbox.disabled = state.disabled;
    lightActiveColorInput.value = state.lightActiveColor;
    lightActiveColorInput.disabled = state.disabled || state.autoColor;
    lightInactiveColorInput.value = state.lightInactiveColor;
    lightInactiveColorInput.disabled = state.disabled || state.autoColor;
    darkActiveColorInput.value = state.darkActiveColor;
    darkActiveColorInput.disabled = state.disabled || state.autoColor;
    darkInactiveColorInput.value = state.darkInactiveColor;
    darkInactiveColorInput.disabled = state.disabled || state.autoColor;
}

function handleColorChange(key) {
    return (event) => {
        setState({
            ...state,
            [key]: event.target.value
        });
        saveState();
    };
}

function handleEnabledChange(event) {
    setState({
        ...state,
        enabled: event.target.checked
    });
    saveState();
}

function handleAutoColorChange(event) {
    setState({
        ...state,
        autoColor: event.target.checked
    });
    saveState();
}

function saveState() {
    if (state.url !== '') {
        const settings = {
            enabled: state.enabled,
            autoColor: state.autoColor,
            lightActiveColor: state.lightActiveColor,
            lightInactiveColor: state.lightInactiveColor,
            darkActiveColor: state.darkActiveColor,
            darkInactiveColor: state.darkInactiveColor
        };
        chrome.storage.sync.set(
            {
                [state.url]: {
                    ...settings,
                    activeColor: state.lightActiveColor,
                    inactiveColor: state.lightInactiveColor,
                    color: state.lightActiveColor
                }
            },
            () => {
                chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                    if (tabs.length > 0) {
                        chrome.tabs.sendMessage(tabs[0].id, { colorChanged: true, settings });
                    }
                });
            }
        );
    }
}

// Initialize on popup open
init();
