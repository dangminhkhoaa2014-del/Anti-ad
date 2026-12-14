(() => {
  const STYLE_ID = "anti-ad-yt-style";
  let active = true;

  const AD_SELECTORS = [
    "ytd-ad-slot-renderer",
    "ytd-banner-promo-renderer",
    "ytd-statement-renderer",
    "ytd-in-feed-ad-layout-renderer",
    "ytd-display-ad-renderer",
    "ytd-promoted-sparkles-web-renderer",
    "#player-ads",
    ".ytp-ad-module",
    ".ytp-ad-overlay-container"
  ];

  function ensureStyle() {
    if (!active) {
      document.getElementById(STYLE_ID)?.remove();
      return;
    }
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      ${AD_SELECTORS.join(",\n      ")} {
        display: none !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function cleanYoutubeAds() {
    if (!active) return;
    ensureStyle();

    const skipBtn = document.querySelector(
      ".ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button, button[aria-label*='Skip']"
    );
    if (skipBtn && typeof skipBtn.click === "function") {
      skipBtn.click();
    }

    const video = document.querySelector("video");
    const adShowing = document.querySelector(".ad-showing, .ytp-ad-player-overlay-instream-info");
    if (video && adShowing && Number.isFinite(video.duration) && video.duration > 0) {
      if (video.currentTime < video.duration - 0.25) {
        video.currentTime = video.duration;
      }
      video.muted = true;
    }
  }

  function refreshActiveFlag(res) {
    const mainOn = res?.protectionEnabled !== false;
    const ytOn = res?.youtubeBlockEnabled !== false;
    active = mainOn && ytOn;
    ensureStyle();
    if (active) cleanYoutubeAds();
  }

  chrome.storage?.local?.get?.(["protectionEnabled", "youtubeBlockEnabled"], (res) => {
    refreshActiveFlag(res);
  });

  chrome.storage?.onChanged?.addListener?.((changes, area) => {
    if (area !== "local") return;
    chrome.storage.local.get(["protectionEnabled", "youtubeBlockEnabled"], (res) => {
      refreshActiveFlag(res);
    });
  });

  chrome.runtime?.onMessage?.addListener?.((msg) => {
    if (msg?.type === "ANTI_AD_STATE_CHANGED") {
      refreshActiveFlag(msg);
    }
  });

  const observer = new MutationObserver(() => {
    if (active) cleanYoutubeAds();
  });

  const startObserver = () => {
    cleanYoutubeAds();
    observer.observe(document.documentElement, { childList: true, subtree: true });
    setInterval(() => {
      if (active) cleanYoutubeAds();
    }, 1000);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver, { once: true });
  } else {
    startObserver();
  }
})();