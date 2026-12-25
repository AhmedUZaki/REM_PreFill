const extension = globalThis.browser ?? globalThis.chrome;
const input = document.querySelector('#catalogue');
const sessionInput = document.querySelector('#session');
const sessionHelp = document.querySelector('#session-help');
const remTabButton = document.querySelector('#rem-tab');
const saveButton = document.querySelector('#save');
const statusText = document.querySelector('#status');
const normalize = value => value.trim().toUpperCase();
const valid = value => /^[A-Z0-9]{6}$/.test(value);
const normalizeSession = label => label.trim().replace(/\s*[-–—]\s*/g, ' - ').replace(/\s+/g, ' ').toUpperCase();
const defaultSession = 'WINTER 2027 - GRADUATE STUDENTS OR OSGOODE STUDENTS';
const remUrl = 'https://wrem.sis.yorku.ca/Apps/WebObjects/REM.woa/wa/DirectAction/rem';

function renderSessions(labels, selected) {
  const options = new Map([[defaultSession, new Option('Winter 2027 Graduate / Osgoode (default)', '')]]);
  const available = Array.isArray(labels) ? labels : [];
  for (const label of available) {
    const key = normalizeSession(label);
    if (!options.has(key)) options.set(key, new Option(label, label));
  }

  const selectedKey = normalizeSession(selected) || defaultSession;
  if (!options.has(selectedKey)) {
    options.set(selectedKey, new Option(`${selected} (saved)`, selected));
  }

  sessionInput.replaceChildren(...options.values());
  sessionInput.value = options.get(selectedKey).value;
  sessionHelp.textContent = available.length
    ? 'Showing sessions from the last Academic Session page opened in REM.'
    : 'The list updates when the Academic Session page appears in the REM tab.';
}

async function refreshSessionsOnOpen() {
  // Opening REM directly creates no pending enrolment attempt.
  const tab = await extension.tabs.create({url: remUrl, active: false});
  remTabButton.addEventListener('click', async () => {
    try {
      await extension.tabs.update(tab.id, {active: true});
    } catch {
      remTabButton.hidden = true;
      sessionHelp.textContent = 'The REM tab was closed. Reopen settings to refresh the session list.';
    }
  });
  remTabButton.hidden = false;
}

async function saveSettings() {
  const catalogue = normalize(input.value);
  input.value = catalogue;
  if (!valid(catalogue)) throw Error('Enter exactly 6 letters or numbers.');
  const sessionLabel = sessionInput.value;
  await extension.storage.local.set({catalogue, sessionLabel});
}

extension.storage.local.get(['catalogue', 'sessionLabel', 'sessionLabels']).then(({catalogue, sessionLabel, sessionLabels}) => {
  if (typeof catalogue === 'string' && valid(catalogue)) input.value = catalogue;
  renderSessions(sessionLabels, typeof sessionLabel === 'string' ? sessionLabel : '');
  extension.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.sessionLabels) {
      renderSessions(changes.sessionLabels.newValue, sessionInput.value);
    }
  });
  input.disabled = false;
  sessionInput.disabled = false;
  saveButton.disabled = false;
  refreshSessionsOnOpen().catch(() => {
    sessionHelp.textContent = 'Could not open REM to refresh the session list. Reopen settings to try again.';
  });
}).catch(() => {
  statusText.textContent = 'Could not read the saved settings. Reload this page to try again.';
});

input.addEventListener('input', () => {
  input.value = input.value.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 6);
});

saveButton.addEventListener('click', async () => {
  saveButton.disabled = true;
  try {
    await saveSettings();
    statusText.textContent = 'Saved. Click the toolbar icon when you’re ready to start.';
  } catch (error) {
    statusText.textContent = error.message;
  } finally {
    saveButton.disabled = false;
  }
});
