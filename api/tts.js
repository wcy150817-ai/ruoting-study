// ============================================================================
// 智学空间 · 云端高清中文/双语语音接口 (/api/tts)
// 架构：
//   1. 主通道：Microsoft Edge 神经网络女声 (zh-CN-XiaoyiNeural，纯 Node 零外部依赖实现 v2 DRM)
//   2. 服务端兜底：若主通道偶发抖动/超时，自动回退服务端无 Referer 中文音频流，保证 99.9%+ 可用
//   3. Vercel Edge CDN 1 年长缓存：每个中文释义全网仅合成一次，后续全走边缘缓存 (~80ms 秒回，0 计算开销)
// ============================================================================

import crypto from 'node:crypto';
import tls from 'node:tls';

const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const CHROMIUM_FULL_VERSION = '143.0.3650.75';
const CHROMIUM_MAJOR = '143';
const SEC_MS_GEC_VERSION = `2-${CHROMIUM_FULL_VERSION}`;
const WIN_EPOCH = 11644473600;

const ALLOWED_VOICES = new Set([
  'zh-CN-XiaoyiNeural',
  'zh-CN-XiaoxiaoNeural',
  'zh-CN-YunxiNeural',
  'en-US-JennyNeural',
  'en-US-AriaNeural',
  'en-GB-SoniaNeural',
  'en-GB-LibbyNeural'
]);

// ---------- Edge TTS v2 Sec-MS-GEC Token Generator (Zero Dependency) ----------
const SHA256_INITIAL = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
];
const SHA256_STATE = [
  0xfd9fbea2, 0x91243ce7, 0xbe499094, 0xcd2e1e0a,
  0x6c006f49, 0x04bd35ab, 0xfeb0a7e4, 0x03effbd2
];
const SHA256_SCHEDULE = [
  0xeb24bf9e, 0x1558691f, 0xa0c09ee2, 0x0cfa32ba,
  0xa622ee8c, 0xd1dd9491, 0xc0dd25a0, 0xf9e70ab6,
  0xf0c31573, 0x7058ce4e, 0x7188e606, 0x00e5ab33,
  0xd258b060, 0x72766564
];
const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];
const SHA256_ADJ = 0xc9dc06a7;
const SHA256_BLOCK_K = SHA256_K.slice(0, 14).concat([SHA256_ADJ], SHA256_K.slice(15));
const SIGMA0_ADJ = 0x059c0b80;
const SIGMA1_ADJ = 0x000b92c0;

const CS64_COEFF = [
  [0xe82e91b1, 0xb32700d0], [0x44de24c6, 0x88dff51d], [0x3beb65bc, 0x29514038], [0xc89c5933, 0xb328cbdf],
  [0x8d1ec211, 0xd405b4d5], [0x314ef5d5, 0x26e55f3c], [0xe92491b1, 0x607801c6], [0xf0a5b9d5, 0x82b2c1fb],
  [0x06064cf3, 0xfa51a3da], [0xda79fa60, 0x207cc464], [0xbed20560, 0x3c3c74f3], [0x89f9c9f8, 0xd2d14b61],
  [0x35fa38c6, 0xbb04a2c1], [0xcb49e3c6, 0xc5626167]
];
const CS64_FACTOR = 0x82893933;
const CS64_ADJ0 = 0xf2f90b1a;
const CS64_ADJ1 = 0x0b1a0000;

const rotr = (v, n) => ((v >>> n) | (v << (32 - n))) >>> 0;
const rol16 = (v) => (((v << 16) | (v >>> 16)) >>> 0);
const s0 = (v) => (rotr(v, 7) ^ rotr(v, 18) ^ (v >>> 3)) >>> 0;
const s1 = (v) => (rotr(v, 17) ^ rotr(v, 19) ^ (v >>> 10)) >>> 0;
const S0 = (v) => (rotr(v, 2) ^ rotr(v, 13) ^ rotr(v, 22)) >>> 0;
const S1 = (v) => (rotr(v, 6) ^ rotr(v, 11) ^ rotr(v, 25)) >>> 0;
const mul32 = (a, b) => Math.imul(a >>> 0, b >>> 0) >>> 0;

function sha256Rounds(state, words, firstRound = 0) {
  let [a, b, c, d, e, f, g, h] = state;
  const K = firstRound === 14 ? SHA256_BLOCK_K : SHA256_K;
  for (let i = firstRound; i < 64; i++) {
    const ch = (g ^ (e & (f ^ g))) >>> 0;
    const t1 = (h + S1(e) + ch + K[i] + words[i]) >>> 0;
    const maj = ((a & b) | (c & (a | b))) >>> 0;
    const t2 = (S0(a) + maj) >>> 0;
    h = g; g = f; f = e; e = (d + t1) >>> 0;
    d = c; c = b; b = a; a = (t1 + t2) >>> 0;
  }
  return [a, b, c, d, e, f, g, h];
}

function expandSchedule(words, firstWord = 16) {
  for (let i = firstWord; i < 64; i++) {
    words[i] = (s1(words[i - 2]) + words[i - 7] + s0(words[i - 15]) + words[i - 16]) >>> 0;
  }
}

function sha256Init(prefix7) {
  const words = new Array(64).fill(0);
  words[14] = ((prefix7[0] << 16) | (prefix7[1] << 8) | prefix7[2]) >>> 0;
  words[15] = prefix7.readUInt32BE(3);
  for (let i = 16; i < 30; i++) {
    let val = SHA256_SCHEDULE[i - 16];
    if (i - 2 >= 14) {
      val = (val + (i === 16 ? ((s1(words[i - 2]) ^ SIGMA1_ADJ) >>> 0) : s1(words[i - 2]))) >>> 0;
    }
    if (i - 7 >= 14) val = (val + words[i - 7]) >>> 0;
    if (i - 15 >= 14) {
      val = (val + (i === 29 ? ((s0(words[i - 15]) ^ SIGMA0_ADJ) >>> 0) : s0(words[i - 15]))) >>> 0;
    }
    words[i] = val >>> 0;
  }
  words[30] = (s1(words[28]) + words[23] + s0(words[15]) + words[14] + SHA256_ADJ - SHA256_K[14]) >>> 0;
  expandSchedule(words, 31);
  const working = sha256Rounds(SHA256_STATE, words, 14);
  return SHA256_INITIAL.map((x, idx) => (x + working[idx]) >>> 0);
}

function customSha256Digest(dataBuf) {
  const totalLen = 57 + dataBuf.length;
  const rem = dataBuf.subarray(7);
  const zeroPadLen = ((55 - totalLen) % 64 + 64) % 64;
  const lenBuf = Buffer.alloc(8);
  lenBuf.writeBigUInt64BE(BigInt(totalLen) * 8n, 0);
  const padded = Buffer.concat([rem, Buffer.from([0x80]), Buffer.alloc(zeroPadLen), lenBuf]);

  let state = sha256Init(dataBuf.subarray(0, 7));
  for (let off = 0; off < padded.length; off += 64) {
    const words = new Array(64);
    for (let j = 0; j < 16; j++) words[j] = padded.readUInt32BE(off + j * 4);
    expandSchedule(words, 16);
    const working = sha256Rounds(state, words, 0);
    state = state.map((x, idx) => (x + working[idx]) >>> 0);
  }
  const out = Buffer.alloc(32);
  for (let i = 0; i < 8; i++) out.writeUInt32BE(state[i], i * 4);
  return out;
}

function wordsLe4Even(buf) {
  const pad = ((-buf.length) % 4 + 4) % 4;
  const padded = pad ? Buffer.concat([buf, Buffer.alloc(pad)]) : buf;
  const words = [];
  for (let off = 0; off < padded.length; off += 4) {
    words.push(padded.readUInt32LE(off));
  }
  if (words.length % 2 !== 0) words.push(0);
  return words;
}

function cs64Digest(dataBuf, shaBuf) {
  const keyA = (shaBuf.readUInt32LE(0) | 1) >>> 0;
  const keyB = (shaBuf.readUInt32LE(4) | 1) >>> 0;
  const factors = [mul32(keyA, CS64_FACTOR), mul32(keyB, CS64_FACTOR)];
  const terms = CS64_COEFF.map(([c], idx) => mul32(c, factors[idx % 2]));
  const offsets = CS64_COEFF.map(([, o]) => o >>> 0);

  const wList = wordsLe4Even(Buffer.concat([Buffer.from([0x00]), dataBuf]));
  for (let idx = 0; idx < wList.length; idx++) {
    const word = wList[idx];
    let term = mul32(word, idx % 2 === 0 ? keyA : keyB);
    let offset = mul32(rol16(word), idx % 2 === 0 ? 0xef0569fb : 0xc31713db);
    if (idx === 0) {
      term = (term + mul32(CS64_ADJ0, factors[0])) >>> 0;
      offset = (offset + CS64_ADJ1) >>> 0;
    }
    terms.push(term);
    offsets.push(offset);
  }

  let swapAcc = 0, swapLast = 0, state = 0, acc = 0;
  for (let idx = 0; idx < terms.length; idx += 2) {
    const x = terms[idx], y = terms[idx + 1];
    let t = rol16((offsets[idx] + x) >>> 0);
    let q = mul32(t, 0x76f50f34);
    swapAcc = (swapAcc + ((mul32(rol16(q), 0xc3efea97) + q) >>> 0)) >>> 0;
    t = rol16((offsets[idx + 1] + y) >>> 0);
    q = mul32(t, 0x1881ce3c);
    swapLast = (mul32(rol16(q), 0x35bd1ec9) + q) >>> 0;
    swapAcc = (swapAcc + swapLast) >>> 0;

    state = (mul32(state, keyA) + x) >>> 0;
    state = mul32(rol16(state), 0xcf98b111);
    state = mul32(rol16(state), 0x87085b9f);
    state = mul32(rol16(state), 0x12ceb96d);
    state = mul32(rol16(state), 0x257e1d83);
    acc = (acc + state) >>> 0;

    t = (mul32(state, keyB) + y) >>> 0;
    t = mul32(rol16(t), 0xa27416f5);
    t = mul32(rol16(t), 0xd38396ff);
    state = mul32(rol16(mul32(rol16(t), 0x7c932b89)), 0xbfa49f69);
    acc = (acc + state) >>> 0;
  }
  const out = Buffer.alloc(8);
  out.writeUInt32LE((swapLast ^ state) >>> 0, 0);
  out.writeUInt32LE((swapAcc ^ acc) >>> 0, 4);
  return out.toString('hex').toUpperCase();
}

export function generateSecMsGecV2(unixSec = Date.now() / 1000) {
  let ticks = Math.floor(unixSec) + WIN_EPOCH;
  ticks -= ticks % 300;
  const ticks100ns = BigInt(ticks) * 10000000n;
  const dataBuf = Buffer.from(`${ticks100ns}${TRUSTED_CLIENT_TOKEN}`, 'ascii');
  const sha = customSha256Digest(dataBuf);
  const cs64 = cs64Digest(dataBuf, sha);
  return `${cs64}-${sha.toString('hex').toUpperCase()}`;
}

function synthesizeEdgeOnce(text, voice, rate, unixSec, timeoutMs = 4500) {
  return new Promise((resolve, reject) => {
    const connId = crypto.randomBytes(16).toString('hex');
    const muid = crypto.randomBytes(16).toString('hex').toUpperCase();
    const wsKey = crypto.randomBytes(16).toString('base64');
    const host = 'speech.platform.bing.com';
    const reqPath = `/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}&ConnectionId=${connId}&Sec-MS-GEC=${generateSecMsGecV2(unixSec)}&Sec-MS-GEC-Version=${SEC_MS_GEC_VERSION}`;

    const socket = tls.connect({ host, port: 443, servername: host });
    let settled = false;
    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { socket.destroy(); } catch (_) {}
      if (err) reject(err);
      else resolve(val);
    };
    const timer = setTimeout(() => finish(new Error('Edge TTS timeout')), timeoutMs);

    let upgraded = false;
    let buf = Buffer.alloc(0);
    const audioChunks = [];

    function sendWsText(payload) {
      const data = Buffer.from(payload, 'utf8');
      const mask = crypto.randomBytes(4);
      let header;
      if (data.length < 126) {
        header = Buffer.from([0x81, 0x80 | data.length, mask[0], mask[1], mask[2], mask[3]]);
      } else {
        header = Buffer.alloc(8);
        header[0] = 0x81;
        header[1] = 0x80 | 126;
        header.writeUInt16BE(data.length, 2);
        mask.copy(header, 4);
      }
      const masked = Buffer.alloc(data.length);
      for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i & 3];
      socket.write(Buffer.concat([header, masked]));
    }

    socket.on('secureConnect', () => {
      socket.write([
        `GET ${reqPath} HTTP/1.1`,
        `Host: ${host}`,
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Key: ${wsKey}`,
        'Sec-WebSocket-Version: 13',
        'Pragma: no-cache',
        'Cache-Control: no-cache',
        'Origin: chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
        `User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROMIUM_MAJOR}.0.0.0 Safari/537.36 Edg/${CHROMIUM_MAJOR}.0.0.0`,
        'Accept-Encoding: gzip, deflate, br, zstd',
        'Accept-Language: en-US,en;q=0.9',
        `Cookie: muid=${muid};`,
        '', ''
      ].join('\r\n'));
    });

    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (!upgraded) {
        const idx = buf.indexOf('\r\n\r\n');
        if (idx === -1) return;
        const headerStr = buf.subarray(0, idx).toString('utf8');
        buf = buf.subarray(idx + 4);
        if (!headerStr.startsWith('HTTP/1.1 101')) {
          const dm = headerStr.match(/^Date:\s*(.+)$/im);
          const err = new Error(headerStr.split('\r\n')[0]);
          if (dm) {
            const parsed = Date.parse(dm[1]);
            if (isFinite(parsed)) err.serverDate = parsed / 1000;
          }
          finish(err);
          return;
        }
        upgraded = true;
        const ts = new Date(unixSec * 1000).toUTCString();
        const cfg = `X-Timestamp:${ts}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n`;
        sendWsText(cfg);
        const escXml = String(text)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&apos;');
        const lang = voice.slice(0, 5);
        const reqId = crypto.randomBytes(16).toString('hex');
        const ssml = `X-RequestId:${reqId}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${ts}\r\nPath:ssml\r\n\r\n<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${lang}'><voice name='${voice}'><prosody pitch='+0Hz' rate='${rate}' volume='+0%'>${escXml}</prosody></voice></speak>`;
        sendWsText(ssml);
      }

      while (buf.length >= 2) {
        const opcode = buf[0] & 0x0f;
        let payloadLen = buf[1] & 0x7f;
        let offset = 2;
        if (payloadLen === 126) {
          if (buf.length < 4) break;
          payloadLen = buf.readUInt16BE(2);
          offset = 4;
        } else if (payloadLen === 127) {
          if (buf.length < 10) break;
          payloadLen = Number(buf.readBigUInt64BE(2));
          offset = 10;
        }
        if (buf.length < offset + payloadLen) break;
        const payload = buf.subarray(offset, offset + payloadLen);
        buf = buf.subarray(offset + payloadLen);

        if (opcode === 0x01) {
          if (payload.toString('utf8').includes('Path:turn.end')) {
            const out = Buffer.concat(audioChunks);
            if (out.length > 128) finish(null, out);
            else finish(new Error('Empty Edge audio'));
            return;
          }
        } else if (opcode === 0x02) {
          if (payload.length >= 2) {
            const hLen = payload.readUInt16BE(0);
            if (payload.subarray(2, 2 + hLen).toString('utf8').includes('Path:audio')) {
              audioChunks.push(Buffer.from(payload.subarray(2 + hLen)));
            }
          }
        } else if (opcode === 0x08) {
          const out = Buffer.concat(audioChunks);
          if (out.length > 128) finish(null, out);
          else finish(new Error('WS closed before audio'));
          return;
        }
      }
    });

    socket.on('error', (e) => finish(e));
  });
}

async function synthesizeEdge(text, voice, rate) {
  const nowSec = Date.now() / 1000;
  try {
    return await synthesizeEdgeOnce(text, voice, rate, nowSec, 4500);
  } catch (err) {
    if (err && err.serverDate && Math.abs(err.serverDate - nowSec) > 60) {
      return await synthesizeEdgeOnce(text, voice, rate, err.serverDate, 4500);
    }
    throw err;
  }
}

async function synthesizeBaiduFallback(text, isEn) {
  const lan = isEn ? 'en' : 'zh';
  const url = `https://fanyi.baidu.com/gettts?lan=${lan}&text=${encodeURIComponent(text)}&spd=5&source=web`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3800);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
      }
    });
    if (!res.ok) throw new Error(`Baidu HTTP ${res.status}`);
    const ct = res.headers.get('content-type') || '';
    const buf = Buffer.from(await res.arrayBuffer());
    if (!ct.includes('audio') || buf.length < 256) {
      throw new Error(`Baidu invalid audio (${ct}, ${buf.length}B)`);
    }
    return buf;
  } finally {
    clearTimeout(timer);
  }
}

function buildAudioResponse(buf, provider, isHead = false) {
  return new Response(isHead ? null : buf, {
    status: 200,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(buf.length),
      // 边缘 CDN 缓存 1 年 + 浏览器缓存 30 天，同一个词全网只合成一次，二次播放几乎 0ms 延迟！
      'Cache-Control': 'public, max-age=2592000, s-maxage=31536000, stale-while-revalidate=31536000',
      'CDN-Cache-Control': 'public, max-age=31536000',
      'Vercel-CDN-Cache-Control': 'public, max-age=31536000',
      'X-TTS-Provider': provider
    }
  });
}

async function handleTtsRequest(request, isHead = false) {
  const urlObj = new URL(request.url);
  const rawText = String(urlObj.searchParams.get('text') || '').trim().slice(0, 180);
  const reqVoice = String(urlObj.searchParams.get('voice') || 'zh-CN-XiaoyiNeural').trim();
  const voice = ALLOWED_VOICES.has(reqVoice) ? reqVoice : 'zh-CN-XiaoyiNeural';
  const rawRate = String(urlObj.searchParams.get('rate') || '+15%').trim();
  const rate = /^[+-]\d{1,2}%$/.test(rawRate) ? rawRate : '+15%';

  if (!rawText) {
    return new Response(JSON.stringify({ ok: false, error: 'Missing text' }), {
      status: 400,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    });
  }

  try {
    const mp3 = await synthesizeEdge(rawText, voice, rate);
    return buildAudioResponse(mp3, 'edge-v2', isHead);
  } catch (edgeErr) {
    try {
      const mp3 = await synthesizeBaiduFallback(rawText, voice.startsWith('en-'));
      return buildAudioResponse(mp3, 'baidu-fallback', isHead);
    } catch (fbErr) {
      return new Response(JSON.stringify({
        ok: false,
        error: 'TTS unavailable',
        detail: `${edgeErr && edgeErr.message} | ${fbErr && fbErr.message}`
      }), {
        status: 502,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        }
      });
    }
  }
}

export async function GET(request) {
  return handleTtsRequest(request, false);
}

export async function HEAD(request) {
  return handleTtsRequest(request, true);
}
