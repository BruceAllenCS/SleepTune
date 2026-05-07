const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');

const rootDir = path.resolve(__dirname, '..');
const audioDir = path.join(rootDir, 'media', 'audio');
const sourcesPath = path.join(rootDir, 'media', 'audio-sources.json');
const sources = JSON.parse(fs.readFileSync(sourcesPath, 'utf8'));

fs.mkdirSync(audioDir, { recursive: true });

function curl(args) {
  return new Promise((resolve, reject) => {
    execFile('curl', args, { maxBuffer: 20 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(stderr || error.message));
        return;
      }
      resolve(stdout);
    });
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withRetry(action, label) {
  let lastError;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      return await action();
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes('429') || attempt === 4) break;
      const delay = attempt * 8000;
      console.log(`retry ${label} after ${delay / 1000}s`);
      await sleep(delay);
    }
  }
  throw lastError;
}

async function download(url, destination) {
  await curl([
    '-L',
    '--fail',
    '--silent',
    '--show-error',
    '--connect-timeout',
    '30',
    '--max-time',
    '180',
    '-A',
    'SleepTune-MVP/0.1',
    '-o',
    destination,
    url,
  ]);
}

async function getCommonsFileUrl(source) {
  if (!source.commonsTitle) return source.downloadUrl;
  const apiUrl = new URL('https://commons.wikimedia.org/w/api.php');
  apiUrl.searchParams.set('action', 'query');
  apiUrl.searchParams.set('titles', source.commonsTitle);
  apiUrl.searchParams.set('prop', 'imageinfo');
  apiUrl.searchParams.set('iiprop', 'url');
  apiUrl.searchParams.set('format', 'json');
  const data = JSON.parse(await withRetry(
    () => curl(['-L', '--fail', '--silent', '--show-error', '-A', 'SleepTune-MVP/0.1', apiUrl.toString()]),
    source.fileName,
  ));
  const pages = data?.query?.pages;
  const page = pages ? Object.values(pages)[0] : null;
  const fileUrl = page?.imageinfo?.[0]?.url;
  if (!fileUrl) {
    throw new Error(`Could not resolve Wikimedia file URL for ${source.commonsTitle}`);
  }
  return fileUrl;
}

function writeBreathingGuide() {
  const sampleRate = 22050;
  const seconds = 76;
  const sampleCount = sampleRate * seconds;
  const dataSize = sampleCount * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  const cueStarts = new Set();
  let cursor = 0;
  for (let cycle = 0; cycle < 4; cycle += 1) {
    cueStarts.add(cursor);
    cursor += 4;
    cueStarts.add(cursor);
    cursor += 7;
    cueStarts.add(cursor);
    cursor += 8;
  }

  for (let i = 0; i < sampleCount; i += 1) {
    const t = i / sampleRate;
    let sample = 0;
    for (const cue of cueStarts) {
      const dt = t - cue;
      if (dt >= 0 && dt < 0.45) {
        const envelope = Math.sin(Math.PI * (dt / 0.45));
        sample += Math.sin(2 * Math.PI * 432 * t) * envelope * 0.22;
      }
    }
    buffer.writeInt16LE(Math.max(-1, Math.min(1, sample)) * 32767, 44 + i * 2);
  }

  fs.writeFileSync(path.join(audioDir, 'breathing-478.wav'), buffer);
}

async function main() {
  for (const source of sources) {
    const destination = path.join(audioDir, source.fileName);
    if (fs.existsSync(destination) && fs.statSync(destination).size > 0) {
      console.log(`skip ${source.fileName}`);
      continue;
    }
    console.log(`download ${source.fileName}`);
    const fileUrl = await getCommonsFileUrl(source);
    await withRetry(() => download(fileUrl, destination), source.fileName);
    await sleep(1500);
  }

  writeBreathingGuide();
  console.log(`ready ${audioDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
