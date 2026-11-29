// Makes voiceover MP3s with ElevenLabs. Needs ELEVENLABS_API_KEY.
// node voice/tts.mjs voices                 -> writes voice/voices.txt (Hindi voices)
// node voice/tts.mjs <script.json> [voiceId] -> writes voice/out/<name>/<id>.mp3
import fs from 'node:fs';
import path from 'node:path';

// The repo secret may be spelled a few ways (e.g. ELAVANLAB_API_KEY), so pick any secret named like "el...lab".
function findKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY;
  const all = JSON.parse(process.env.ALL_SECRETS || '{}');
  const names = Object.keys(all);
  console.log('Secrets this job can see:', names.join(', ') || '(none)');
  const name = names.find(n => /^EL.*LAB/i.test(n));
  if (name) console.log('Using secret', name);
  return name ? all[name].trim() : '';
}
const KEY = findKey();
const API = 'https://api.elevenlabs.io';
if (!KEY) { console.error('ELEVENLABS_API_KEY is missing'); process.exit(1); }
const h = { 'xi-api-key': KEY };

async function get(url) {
  const r = await fetch(API + url, { headers: h });
  if (!r.ok) throw new Error(`${url} ${r.status} ${await r.text()}`);
  return r.json();
}

const [cmd, voiceArg] = process.argv.slice(2);
if (cmd === 'voices') {
  const mine = await get('/v1/voices');
  const shared = await get('/v1/shared-voices?language=hi&page_size=40');
  const rows = [
    '# Your voices', ...mine.voices.map(v => `${v.voice_id}\t${v.name}\t${v.category ?? ''}`),
    '', '# Hindi voices in the library', ...shared.voices.map(v => `${v.voice_id}\t${v.name}\t${v.gender ?? ''}\t${v.accent ?? ''}\t${(v.description ?? '').replace(/\s+/g, ' ').slice(0, 80)}`),
  ];
  fs.writeFileSync('voice/voices.txt', rows.join('\n') + '\n');
  console.log(rows.join('\n'));
} else {
  const script = JSON.parse(fs.readFileSync(cmd, 'utf8'));
  const voice = voiceArg || script.voice;
  if (!voice) throw new Error('No voice id given');
  const dir = path.join('voice/out', path.basename(cmd, '.json'));
  fs.mkdirSync(dir, { recursive: true });
  for (const line of script.lines) {
    const r = await fetch(`${API}/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
      method: 'POST', headers: { ...h, 'content-type': 'application/json' },
      body: JSON.stringify({ text: line.text, model_id: script.model || 'eleven_multilingual_v2',
        voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true, ...(script.settings || {}) } }),
    });
    if (!r.ok) throw new Error(`${line.id} ${r.status} ${await r.text()}`);
    fs.writeFileSync(path.join(dir, line.id + '.mp3'), Buffer.from(await r.arrayBuffer()));
    console.log('saved', line.id);
  }
}
