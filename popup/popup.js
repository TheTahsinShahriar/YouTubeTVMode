const tvMode = document.getElementById('tvMode');
const statusLine = document.getElementById('status');
const check = document.getElementById('check');

chrome.storage.local.get({ tvModeEnabled: true }).then(({ tvModeEnabled }) => {
  tvMode.checked = tvModeEnabled;
});
tvMode.addEventListener('change', () => chrome.storage.local.set({ tvModeEnabled: tvMode.checked }));

function showStatus({ version, checkedAt, updateFailed }) {
  let checked = 'Not checked for updates yet';
  if (updateFailed) checked = 'The last update check failed';
  else if (checkedAt) checked = `Checked ${new Date(checkedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}`;
  statusLine.textContent = `Features ${version}. ${checked}.`;
}
chrome.runtime.sendMessage('status').then(showStatus);

check.addEventListener('click', async () => {
  check.disabled = true;
  statusLine.textContent = 'Checking for updates…';
  showStatus(await chrome.runtime.sendMessage('update'));
  check.disabled = false;
});
