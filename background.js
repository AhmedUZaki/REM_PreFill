'use strict';
const extension = globalThis.browser ?? globalThis.chrome;
const REM = 'https://wrem.sis.yorku.ca/Apps/WebObjects/REM.woa/wa/DirectAction/rem';
const WAIT_MS = 5 * 60 * 1000;
const SETTINGS_MENU = 'rem-catalogue-settings';
const keyFor = id => 'pending-rem-' + id;
const isRem = url => {
  try {
    const u = new URL(url);
    return u.origin === 'https://wrem.sis.yorku.ca' && u.pathname.startsWith('/Apps/WebObjects/REM.woa/');
  } catch { return false; }
};
const busy = new Set();
const validCatalogue = value => typeof value === 'string' && /^[A-Z0-9]{6}$/.test(value);
async function openRem(catalogue, sessionLabel) {
  if (!validCatalogue(catalogue)) throw Error('Save a valid 6-character catalogue number first.');
  // Create a blank tab first, record the one-shot request, then navigate.
  const tab = await extension.tabs.create({url:'about:blank', active:true});
  if (typeof tab.id !== 'number') throw Error('Could not create tab.');
  const key = keyFor(tab.id);
  try {
    await extension.storage.session.set({[key]:{expires:Date.now() + WAIT_MS, catalogue, sessionLabel}});
    await extension.tabs.update(tab.id, {url:REM});
  } catch (e) {
    await extension.storage.session.remove(key);
    throw e;
  }
}
async function claim(tabId) {
  if (busy.has(tabId)) return {start:false};
  busy.add(tabId);
  try {
    const key = keyFor(tabId);
    const item = await extension.storage.session.get(key);
    // Claim once. It can never launch a retry loop.
    await extension.storage.session.remove(key);
    const pending = item[key];
    const start = pending && pending.expires >= Date.now() && validCatalogue(pending.catalogue);
    if (!start) return {start:false};
    return {start:true, catalogue:pending.catalogue, sessionLabel:pending.sessionLabel};
  } finally {
    busy.delete(tabId);
  }
}
async function rememberSessions(labels) {
  if (!Array.isArray(labels) || !labels.length) return;
  const sessionLabels = [...new Set(labels.filter(label => typeof label === 'string').map(label => label.trim()).filter(Boolean))];
  if (sessionLabels.length) await extension.storage.local.set({sessionLabels});
}

extension.runtime.onMessage.addListener((msg,sender,respond)=>{
  const id = sender.tab?.id;
  if (typeof id !== 'number' || !isRem(sender.url) || sender.frameId !== 0) return;
  if (msg?.type === 'rem-ready') {
    rememberSessions(msg.sessionLabels)
      .catch(error => console.error('Could not update the REM session list:', error))
      .then(() => claim(id))
      .then(respond, () => respond({start:false}));
    return true;
  }
  if (msg?.type === 'rem-cancel') {
    extension.storage.session.remove(keyFor(id))
      .then(() => respond({ok:true}), () => respond({ok:false}));
    return true;
  }
});
extension.tabs.onRemoved.addListener(id => {
  extension.storage.session.remove(keyFor(id)).catch(console.error);
});

extension.runtime.onInstalled.addListener(() => {
  extension.contextMenus.create({
    id: SETTINGS_MENU,
    title: 'Change catalogue number',
    contexts: ['action']
  });
});

extension.contextMenus.onClicked.addListener(({menuItemId}) => {
  if (menuItemId === SETTINGS_MENU) {
    extension.runtime.openOptionsPage().catch(console.error);
  }
});

extension.action.onClicked.addListener(async () => {
  try {
    const {catalogue, sessionLabel = ''} = await extension.storage.local.get(['catalogue', 'sessionLabel']);
    if (validCatalogue(catalogue)) {
      await openRem(catalogue, sessionLabel);
    } else {
      await extension.runtime.openOptionsPage();
    }
  } catch (error) {
    console.error('REM PreFill could not handle the toolbar click:', error);
  }
});
