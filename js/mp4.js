// A plain MP4 file around H.264 video from the browser's own encoder (WebCodecs, "avc" format): one video track, no
// sound. The index (moov) comes before the video data, so phones can start playing before the end.
// Same writer as PMS Beta (src/booth/mp4.ts), whose videos play on iPads and phones.

export const TIMESCALE = 90_000

const text = (s) => [...s].map((c) => c.charCodeAt(0))
const u16 = (n) => [(n >>> 8) & 255, n & 255]
const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
const zeros = (n) => new Array(n).fill(0)
const MATRIX = [...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)]

function box(type, ...parts) {
  const size = 8 + parts.reduce((n, p) => n + p.length, 0)
  const out = new Uint8Array(size)
  out.set([...u32(size), ...text(type)])
  let at = 8
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}
const full = (type, version, flags, ...parts) => box(type, [version, (flags >>> 16) & 255, (flags >>> 8) & 255, flags & 255], ...parts)

// samples = [{ data: Uint8Array, duration (TIMESCALE units), key: boolean }]; avcC = the encoder's decoderConfig.description.
export function muxMp4({ width, height, avcC, samples }) {
  const total = samples.reduce((n, s) => n + s.duration, 0)
  const ms = Math.round((total * 1000) / TIMESCALE)
  const runs = []
  for (const s of samples) {
    const last = runs[runs.length - 1]
    if (last && last[1] === s.duration) last[0]++
    else runs.push([1, s.duration])
  }
  const keys = samples.flatMap((s, i) => (s.key ? [i + 1] : []))

  const moov = (dataAt) => {
    const avc1 = box('avc1', zeros(6), u16(1), zeros(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1),
      zeros(32), u16(0x18), u16(0xffff), box('avcC', avcC))
    const stbl = box('stbl',
      full('stsd', 0, 0, u32(1), avc1),
      full('stts', 0, 0, u32(runs.length), runs.flatMap(([n, d]) => [...u32(n), ...u32(d)])),
      full('stss', 0, 0, u32(keys.length), keys.flatMap(u32)),
      full('stsc', 0, 0, u32(1), u32(1), u32(samples.length), u32(1)),
      full('stsz', 0, 0, u32(0), u32(samples.length), samples.flatMap((s) => u32(s.data.length))),
      full('stco', 0, 0, u32(1), u32(dataAt)),
    )
    const minf = box('minf', full('vmhd', 0, 1, zeros(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl)
    const mdia = box('mdia',
      full('mdhd', 0, 0, u32(0), u32(0), u32(TIMESCALE), u32(total), u16(0x55c4), u16(0)),
      full('hdlr', 0, 0, u32(0), text('vide'), zeros(12), text('VideoHandler'), [0]),
      minf,
    )
    const trak = box('trak',
      full('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(ms), zeros(8), u16(0), u16(0), u16(0), u16(0), MATRIX,
        u32(width * 0x10000), u32(height * 0x10000)),
      mdia,
    )
    return box('moov', full('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(ms), u32(0x10000), u16(0x100), zeros(10), MATRIX, zeros(24), u32(2)), trak)
  }

  const ftyp = box('ftyp', text('isom'), u32(0x200), text('isom'), text('iso2'), text('avc1'), text('mp41'))
  const size = moov(0).length
  const dataSize = samples.reduce((n, s) => n + s.data.length, 0)
  const index = moov(ftyp.length + size + 8)
  const out = new Uint8Array(ftyp.length + index.length + 8 + dataSize)
  out.set(ftyp)
  out.set(index, ftyp.length)
  let at = ftyp.length + index.length
  out.set([...u32(8 + dataSize), ...text('mdat')], at)
  at += 8
  for (const s of samples) {
    out.set(s.data, at)
    at += s.data.length
  }
  return out
}

// Encodes `count` frames drawn by paint(i) on `canvas` into an MP4 Blob (fps frames a second).
export async function encodeMp4(canvas, count, fps, paint) {
  if (typeof VideoEncoder === 'undefined') throw new Error('this browser cannot make MP4 videos (use Chrome)')
  let setup = null
  for (const codec of ['avc1.42E01F', 'avc1.4D401F', 'avc1.640028']) {
    const c = { codec, width: canvas.width, height: canvas.height, bitrate: 1_400_000, framerate: fps, avc: { format: 'avc' } }
    try {
      if ((await VideoEncoder.isConfigSupported(c)).supported) {
        setup = c
        break
      }
    } catch {
      // try the next one
    }
  }
  if (!setup) throw new Error('this computer cannot make H.264 videos')
  const samples = []
  let avcC
  let failed
  const enc = new VideoEncoder({
    output: (chunk, meta) => {
      const d = meta?.decoderConfig?.description
      if (d && !avcC) avcC = ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice() : new Uint8Array(d).slice()
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      samples.push({ data, duration: TIMESCALE / fps, key: chunk.type === 'key' })
    },
    error: (e) => (failed = e),
  })
  enc.configure(setup)
  const step = Math.round(1_000_000 / fps)
  for (let i = 0; i < count && !failed; i++) {
    await paint(i)
    const f = new VideoFrame(canvas, { timestamp: i * step, duration: step })
    enc.encode(f, { keyFrame: i % fps === 0 })
    f.close()
    if (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 5))
  }
  if (!failed) await enc.flush()
  if (enc.state !== 'closed') enc.close()
  if (failed) throw failed instanceof Error ? failed : new Error(String(failed))
  if (!avcC || !samples.length) throw new Error('the video encoder gave no video')
  return new Blob([muxMp4({ width: canvas.width, height: canvas.height, avcC, samples })], { type: 'video/mp4' })
}
