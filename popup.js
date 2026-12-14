document.addEventListener("DOMContentLoaded", () => {
  const homeTabBtn = document.getElementById("homeTabBtn");
  const ytTabBtn = document.getElementById("ytTabBtn");
  const tabHome = document.getElementById("tab-home");
  const tabYoutube = document.getElementById("tab-youtube");

  const powerBtn = document.getElementById("powerBtn");
  const statusText = document.getElementById("statusText");
  const pageBlockedCount = document.getElementById("pageBlockedCount");
  const totalBlockedCount = document.getElementById("totalBlockedCount");

  const ytToggleBtn = document.getElementById("ytToggleBtn");
  const ytStatusDesc = document.getElementById("ytStatusDesc");

  let protectionEnabled = true;
  let youtubeBlockEnabled = true;

  function switchTab(target) {
    const isYt = target === "youtube";
    if (tabHome) tabHome.classList.toggle("active", !isYt);
    if (tabYoutube) tabYoutube.classList.toggle("active", isYt);
    if (homeTabBtn) homeTabBtn.classList.toggle("active", !isYt);
    if (ytTabBtn) ytTabBtn.classList.toggle("active", isYt);
  }

  function renderMainState(isOn) {
    protectionEnabled = Boolean(isOn);
    if (powerBtn) {
      powerBtn.classList.toggle("off", !protectionEnabled);
      powerBtn.classList.toggle("active", protectionEnabled);
      powerBtn.setAttribute("aria-pressed", String(protectionEnabled));
    }
    if (statusText) {
      statusText.textContent = protectionEnabled ? "Protection enabled" : "Protection paused";
      statusText.classList.toggle("paused", !protectionEnabled);
    }
  }

  function renderYoutubeState(isOn) {
    youtubeBlockEnabled = Boolean(isOn);
    if (ytToggleBtn) {
      ytToggleBtn.textContent = youtubeBlockEnabled ? "ON" : "OFF";
      ytToggleBtn.classList.toggle("off", !youtubeBlockEnabled);
      ytToggleBtn.classList.toggle("active", youtubeBlockEnabled);
      ytToggleBtn.setAttribute("aria-pressed", String(youtubeBlockEnabled));
    }
    if (ytStatusDesc) {
      ytStatusDesc.textContent = youtubeBlockEnabled
        ? "Đang bật ẩn banner, thẻ tài trợ và bỏ qua quảng cáo video."
        : "Đã tắt tính năng dọn quảng cáo trên YouTube.";
    }
  }

  function broadcastState() {
    const payload = {
      type: "ANTI_AD_STATE_CHANGED",
      protectionEnabled,
      youtubeBlockEnabled
    };
    chrome.runtime?.sendMessage?.(payload).catch(() => {});
    chrome.tabs?.query?.({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs?.[0]?.id;
      if (tabId) {
        chrome.tabs.sendMessage(tabId, payload, () => {
          void chrome.runtime.lastError;
        });
      }
    });
  }

  function loadStats() {
    chrome.storage?.local?.get(["totalBlocked", "tabBlocked"], (res) => {
      const allTime = Number(res?.totalBlocked || 0);
      if (totalBlockedCount) totalBlockedCount.textContent = String(allTime);

      chrome.tabs?.query?.({ active: true, currentWindow: true }, (tabs) => {
        const activeTabId = tabs?.[0]?.id;
        const perTab = activeTabId ? Number(res?.tabBlocked?.[activeTabId] || 0) : 0;
        if (pageBlockedCount) pageBlockedCount.textContent = String(perTab);
      });
    });
  }

  if (homeTabBtn) {
    homeTabBtn.addEventListener("click", () => switchTab("home"));
  }
  if (ytTabBtn) {
    ytTabBtn.addEventListener("click", () => switchTab("youtube"));
  }

  chrome.storage?.local?.get(["protectionEnabled", "youtubeBlockEnabled"], (res) => {
    renderMainState(res?.protectionEnabled !== false);
    renderYoutubeState(res?.youtubeBlockEnabled !== false);
  });

  loadStats();

  if (powerBtn) {
    powerBtn.addEventListener("click", () => {
      const nextState = !protectionEnabled;
      renderMainState(nextState);
      chrome.storage?.local?.set({ protectionEnabled: nextState });
      broadcastState();
    });
  }

  if (ytToggleBtn) {
    ytToggleBtn.addEventListener("click", () => {
      const nextYtState = !youtubeBlockEnabled;
      renderYoutubeState(nextYtState);
      chrome.storage?.local?.set({ youtubeBlockEnabled: nextYtState });
      broadcastState();
    });
  }
});