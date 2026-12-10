// Reads what Instagram's reel rules need from an MP4 file, without ffprobe (CI's npm test installs
// nothing): the top-level box order (moov before mdat, "faststart"), edit lists, and per track its
// handler (vide/soun), codec (avc1, mp4a, ...), size, duration, frame rate and audio format. Pure:
// it takes the bytes. Instagram's reel specs (POST /<IG_ID>/media, checked 10 Dec 2026, v27.0):
// MOV or MP4, no edit lists, moov atom at the front; H.264 or HEVC, 4:2:0, 23-60 fps, at most 1920
// px wide; AAC at most 48 kHz, mono or stereo; 3 s to 15 min; 300 MB.

const CONTAINERS = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf']);

/** The boxes in buf[start, end): [{ type, start (of the header), body, end }]. Throws on a broken size. */
function boxes(buf, start = 0, end = buf.length) {
  const out = [];
  let i = start;
  while (i + 8 <= end) {
    let size = buf.readUInt32BE(i);
    const type = buf.toString('latin1', i + 4, i + 8);
    let body = i + 8;
    if (size === 1) {
      if (i + 16 > end) throw new Error('truncated box');
      size = Number(buf.readBigUInt64BE(i + 8));
      body = i + 16;
    } else if (size === 0) size = end - i;
    if (size < body - i || i + size > end) throw new Error(`box ${type} runs past the end`);
    out.push({ type, start: i, body, end: i + size });
    i += size;
  }
  return out;
}

const child = (buf, box, type) => boxes(buf, box.body, box.end).find((b) => b.type === type);
/** Throws unless the box holds `n` bytes of fields from its body on (a truncated box is not read past). */
const need = (box, n) => { if (box.end - box.body < n) throw new Error(`box ${box.type} is too short`); };

/** Duration fields of mvhd/mdhd: { timescale, duration } (version 0 or 1). */
function timeFields(buf, box) {
  need(box, 20);
  const v = buf[box.body];
  if (v === 1) need(box, 32);
  return v === 1
    ? { timescale: buf.readUInt32BE(box.body + 20), duration: Number(buf.readBigUInt64BE(box.body + 24)) }
    : { timescale: buf.readUInt32BE(box.body + 12), duration: buf.readUInt32BE(box.body + 16) };
}

function track(buf, trak) {
  const t = { handler: null, codec: null, width: null, height: null, duration: null, frames: null, fps: null, sampleRate: null, channels: null, editList: false };
  const tkhd = child(buf, trak, 'tkhd');
  if (tkhd) { need(tkhd, 84); t.width = buf.readUInt32BE(tkhd.end - 8) / 65536; t.height = buf.readUInt32BE(tkhd.end - 4) / 65536; }
  const edts = child(buf, trak, 'edts');
  if (edts && child(buf, edts, 'elst')) t.editList = true;
  const mdia = child(buf, trak, 'mdia');
  if (!mdia) return t;
  const mdhd = child(buf, mdia, 'mdhd');
  let timescale = null;
  if (mdhd) { const f = timeFields(buf, mdhd); timescale = f.timescale; t.duration = f.timescale ? f.duration / f.timescale : null; }
  const hdlr = child(buf, mdia, 'hdlr');
  if (hdlr) need(hdlr, 12);
  if (hdlr) t.handler = buf.toString('latin1', hdlr.body + 8, hdlr.body + 12);
  const stbl = (() => { const minf = child(buf, mdia, 'minf'); return minf && child(buf, minf, 'stbl'); })();
  if (!stbl) return t;
  const stsd = child(buf, stbl, 'stsd');
  if (stsd) need(stsd, 8);
  if (stsd && buf.readUInt32BE(stsd.body + 4) > 0) {
    const [entry] = boxes(buf, stsd.body + 8, stsd.end); // the first sample entry
    if (!entry) throw new Error('stsd has no entry');
    const e = entry.start;
    t.codec = entry.type;
    if (t.handler === 'vide') { need(entry, 28); t.width = buf.readUInt16BE(e + 32); t.height = buf.readUInt16BE(e + 34); }
    // the sample rate: the track's timescale (what muxers set it to; the entry's 16.16 field cannot
    // hold more than 65535 Hz), else the entry's own field
    if (t.handler === 'soun') { need(entry, 28); t.channels = buf.readUInt16BE(e + 24); t.sampleRate = timescale || buf.readUInt32BE(e + 32) / 65536; }
  }
  const stsz = child(buf, stbl, 'stsz');
  if (stsz) { need(stsz, 12); t.frames = buf.readUInt32BE(stsz.body + 8); }
  if (t.handler === 'vide' && t.frames && t.duration) t.fps = t.frames / t.duration;
  return t;
}

/**
 * { brand, faststart, editList, duration (s), video, audio } of an MP4/MOV, or null when the bytes
 * are not one (no ftyp first, or broken boxes). video/audio: the first track of that kind, or null.
 */
export function mp4Info(buf) {
  let top;
  try {
    top = boxes(buf);
    if (top[0]?.type !== 'ftyp') return null;
    const moov = top.find((b) => b.type === 'moov');
    if (!moov) return null;
    const mdat = top.findIndex((b) => b.type === 'mdat');
    if (mdat === -1) return null; // no media data: not a video (a cut-off file)
    const mvhd = child(buf, moov, 'mvhd');
    const { timescale, duration } = mvhd ? timeFields(buf, mvhd) : { timescale: 0, duration: 0 };
    const tracks = boxes(buf, moov.body, moov.end).filter((b) => b.type === 'trak').map((b) => track(buf, b));
    return {
      brand: buf.toString('latin1', top[0].body, top[0].body + 4),
      faststart: top.indexOf(moov) < mdat,
      editList: tracks.some((t) => t.editList),
      duration: timescale ? duration / timescale : null,
      video: tracks.find((t) => t.handler === 'vide') || null,
      audio: tracks.find((t) => t.handler === 'soun') || null,
    };
  } catch {
    return null;
  }
}

// Bazibo's reels: what the recorder makes (record-reel.mjs) and the queue accepts. Instagram allows
// more (up to 15 min, 300 MB); the image host (Cloudflare Pages) takes 25 MiB per file, and Mark
// asked for short reels, so the queue keeps them at 3-60 s and 20 MB.
export const REEL = { width: 1080, height: 1920, minSeconds: 3, maxSeconds: 60, maxBytes: 20 * 1024 * 1024, minFps: 23, maxFps: 60, maxAudioRate: 48000 };

/** Problems with one reel video for Instagram (empty when fine). */
export function videoProblems(buf, name) {
  const info = mp4Info(buf);
  if (!info) return [`${name}: not an MP4`];
  const out = [];
  if (buf.length > REEL.maxBytes) out.push(`${name}: ${buf.length} bytes, more than ${REEL.maxBytes / 1024 / 1024} MB`);
  if (!info.faststart) out.push(`${name}: the moov atom is not at the front (encode with -movflags +faststart)`);
  if (info.editList) out.push(`${name}: has an edit list (encode with -use_editlist 0)`);
  const v = info.video;
  if (!v) return [...out, `${name}: no video track`];
  if (!['avc1', 'hvc1', 'hev1'].includes(v.codec)) out.push(`${name}: video codec ${v.codec}, not H.264 or HEVC`);
  if (v.width !== REEL.width || v.height !== REEL.height) out.push(`${name}: ${v.width}x${v.height}, not ${REEL.width}x${REEL.height} (9:16)`);
  if (!v.fps) out.push(`${name}: no frames, or no frame rate`);
  else if (v.fps < REEL.minFps - 0.01 || v.fps > REEL.maxFps + 0.01) out.push(`${name}: ${v.fps.toFixed(1)} fps, Instagram takes ${REEL.minFps}-${REEL.maxFps}`);
  const d = info.duration ?? v.duration;
  if (!(d >= REEL.minSeconds && d <= REEL.maxSeconds)) out.push(`${name}: ${d == null ? 'no' : d.toFixed(1) + ' s'} duration, keep a reel at ${REEL.minSeconds}-${REEL.maxSeconds} s`);
  const a = info.audio;
  if (a) {
    if (a.codec !== 'mp4a') out.push(`${name}: audio codec ${a.codec}, not AAC`);
    if (!(a.sampleRate > 0)) out.push(`${name}: audio without a sample rate`);
    else if (a.sampleRate > REEL.maxAudioRate) out.push(`${name}: audio at ${a.sampleRate} Hz, at most ${REEL.maxAudioRate}`);
    if (!(a.channels === 1 || a.channels === 2)) out.push(`${name}: ${a.channels} audio channels, mono or stereo only`);
  }
  return out;
}
