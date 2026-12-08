import { mkdir, copyFile, writeFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';

for (const browser of ['chrome', 'firefox']) {
  const output = join('dist', browser);
  await mkdir(output, { recursive: true });
  for (const file of ['background.js', 'popup.html', 'popup.js', 'popup.css', 'README.md']) {
    await copyFile(file, join(output, file));
  }
  if (browser === 'chrome') {
    for (const file of ['audio.html', 'audio.js']) await copyFile(file, join(output, file));
  }
  await copyFile('manifest.' + browser + '.json', join(output, 'manifest.json'));
  await writeFile(join(output, 'icon.png'), await readFile('../app/src-tauri/icons/128x128.png'));
  const sampleRate = 22050;
  const samples = Math.floor(sampleRate * 0.55);
  const wave = Buffer.alloc(44 + samples * 2);
  wave.write('RIFF', 0); wave.writeUInt32LE(wave.length - 8, 4);
  wave.write('WAVEfmt ', 8); wave.writeUInt32LE(16, 16);
  wave.writeUInt16LE(1, 20); wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(sampleRate, 24); wave.writeUInt32LE(sampleRate * 2, 28);
  wave.writeUInt16LE(2, 32); wave.writeUInt16LE(16, 34);
  wave.write('data', 36); wave.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    const t = i / sampleRate;
    const envelope = Math.min(1, t * 120) * (1 - i / samples) ** 2;
    wave.writeInt16LE(Math.round(7000 * envelope * Math.sin(2 * Math.PI * 660 * t)), 44 + i * 2);
  }
  await writeFile(join(output, 'chime.wav'), wave);
}