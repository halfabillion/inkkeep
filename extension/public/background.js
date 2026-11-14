// InkKeep background worker. No host permissions, no network calls.
// The selected text goes to chrome.storage.session (memory only) and is
// read once by the side panel, which then clears it.
const MENU_ID = "inkkeep-open-selection";
const SELECTION_KEY = "inkkeep:selection";

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Review in InkKeep (stays on device)",
    contexts: ["selection"],
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab) return;
  // sidePanel.open must run inside the user gesture, before any await.
  chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
  chrome.storage.session.set({
    [SELECTION_KEY]: { text: info.selectionText || "", url: tab.url || info.pageUrl || "", at: Date.now() },
  });
});
