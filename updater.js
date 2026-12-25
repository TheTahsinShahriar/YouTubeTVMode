// Keeps a copy of the newest TizenTube user script in storage. It comes from
// TizenTube's own npm package. vendor/tizentube holds a copy for when this fails.

const PACKAGE = 'https://registry.npmjs.org/@foxreis/tizentube';
const BUNDLED = 'vendor/tizentube';

export async function update() {
  const { script, badVersion } = await chrome.storage.local.get(['script', 'badVersion']);
  try {
    const latest = await (await get(`${PACKAGE}/latest`)).json();
    if (latest.version !== script?.version && latest.version !== badVersion) {
      await chrome.storage.local.set({
        script: { version: latest.version, code: await download(latest.dist) }
      });
    }
    await chrome.storage.local.set({ checkedAt: Date.now(), updateFailed: false });
  } catch (error) {
    console.warn('Update failed:', error);
    await chrome.storage.local.set({ updateFailed: true });
  }
}

export async function status() {
  const { script, badVersion, checkedAt, updateFailed } =
    await chrome.storage.local.get(['script', 'badVersion', 'checkedAt', 'updateFailed']);
  const usable = script && script.version !== badVersion;
  const version = usable
    ? script.version
    : (await (await fetch(chrome.runtime.getURL(`${BUNDLED}/package.json`))).json()).version;
  return { version, bundled: !usable, checkedAt, updateFailed };
}

export async function runBundled(tabId) {
  const page = { target: { tabId }, world: 'MAIN' };
  await chrome.scripting.executeScript({ ...page, files: [`${BUNDLED}/userScript.js`] });
  await chrome.scripting.executeScript({
    ...page,
    func: () => document.dispatchEvent(new CustomEvent('yttvm-result', { detail: '"ok"' }))
  });
}

async function get(url) {
  const response = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response;
}

async function download({ tarball, integrity }) {
  if (!tarball.startsWith(`${PACKAGE}/-/`)) throw new Error(`Unexpected address: ${tarball}`);
  const packed = await (await get(tarball)).arrayBuffer();

  const hash = new Uint8Array(await crypto.subtle.digest('SHA-512', packed));
  if (integrity !== `sha512-${btoa(String.fromCharCode(...hash))}`) {
    throw new Error('The download does not match its checksum');
  }

  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const code = readTar(await new Response(stream).arrayBuffer(), 'package/dist/userScript.js');
  // Settings are read through this name, so a file without it isn't the script we know.
  if (!code || code.length < 50000 || !code.includes('ytaf-configuration')) {
    throw new Error('The download does not look like the user script');
  }
  return code;
}

// A tar file is a row of 512-byte headers, each followed by its file.
function readTar(buffer, wanted) {
  const text = (start, length) =>
    new TextDecoder().decode(new Uint8Array(buffer, start, length)).split('\0')[0];
  for (let at = 0; at + 512 <= buffer.byteLength && text(at, 100); ) {
    const size = parseInt(text(at + 124, 12), 8);
    if (text(at, 100) === wanted) {
      return new TextDecoder().decode(new Uint8Array(buffer, at + 512, size));
    }
    at += 512 + Math.ceil(size / 512) * 512;
  }
}
