/*
 * Chrome only runs content scripts on pages loaded after the extension is
 * installed. Hang the charm on the tabs that are already open too, so it
 * shows up everywhere straight away (and picks up new code after an update).
 */
chrome.runtime.onInstalled.addListener(async () => {
  const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
  for (const tab of tabs) {
    if (tab.discarded) continue;
    chrome.scripting
      .executeScript({ target: { tabId: tab.id }, files: ['charms.js', 'charm.js', 'content.js'] })
      .catch(() => {}); // e.g. the Chrome Web Store, where extensions can't run
  }
});
