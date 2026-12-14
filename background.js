async function applyRulesetEnabled(enabled) {
  if (!chrome.declarativeNetRequest?.updateEnabledRulesets) return;
  try {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: enabled ? ["ruleset_1"] : [],
      disableRulesetIds: enabled ? [] : ["ruleset_1"]
    });
  } catch (err) {
    console.error("Failed to toggle ruleset_1:", err);
  }
}

function updateBadge(tabId, count, enabled) {
  if (!enabled) {
    chrome.action.setBadgeText({ tabId, text: "OFF" });
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#64748b" });
    return;
  }
  const text = count > 0 ? String(count) : "";
  chrome.action.setBadgeText({ tabId, text });
  chrome.action.setBadgeBackgroundColor({ tabId, color: "#0095ff" });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(["protectionEnabled", "youtubeBlockEnabled", "totalBlocked"], (res) => {
    const enabled = res?.protectionEnabled !== false;
    const ytEnabled = res?.youtubeBlockEnabled !== false;
    const totalBlocked = Number(res?.totalBlocked || 0);

    chrome.storage.local.set({
      protectionEnabled: enabled,
      youtubeBlockEnabled: ytEnabled,
      totalBlocked,
      tabBlocked: {}
    });
    applyRulesetEnabled(enabled);
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.protectionEnabled) {
    const enabled = changes.protectionEnabled.newValue !== false;
    applyRulesetEnabled(enabled);
    chrome.tabs.query({}, (tabs) => {
      for (const tab of tabs) {
        if (typeof tab.id === "number") {
          updateBadge(tab.id, 0, enabled);
        }
      }
    });
  }
});

if (chrome.declarativeNetRequest?.onRuleMatchedDebug) {
  chrome.declarativeNetRequest.onRuleMatchedDebug.addListener((info) => {
    const tabId = info?.request?.tabId;
    if (typeof tabId !== "number" || tabId < 0) return;

    chrome.storage.local.get(["protectionEnabled", "totalBlocked", "tabBlocked"], (res) => {
      if (res?.protectionEnabled === false) return;

      const totalBlocked = Number(res?.totalBlocked || 0) + 1;
      const tabBlocked = res?.tabBlocked || {};
      const nextTabCount = Number(tabBlocked[tabId] || 0) + 1;
      tabBlocked[tabId] = nextTabCount;

      chrome.storage.local.set({ totalBlocked, tabBlocked }, () => {
        updateBadge(tabId, nextTabCount, true);
      });
    });
  });
}

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.local.get(["tabBlocked"], (res) => {
    const tabBlocked = res?.tabBlocked || {};
    if (tabId in tabBlocked) {
      delete tabBlocked[tabId];
      chrome.storage.local.set({ tabBlocked });
    }
  });
});