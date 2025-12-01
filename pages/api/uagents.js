import { searchUserAgents } from '../../lib/wimb'
import { initRedis, getCached, setCached } from '../../lib/cache'

const API_KEY = process.env.WIMB_API_KEY
const REDIS_URL = process.env.REDIS_URL || ''

if (!global.redisInited) {
  initRedis(REDIS_URL)
  global.redisInited = true
}

function generateLocalUAs(osList = [], count = 10, specific = true, usOnly = true) {
  const randInt = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a
  const pick = arr => arr[Math.floor(Math.random() * arr.length)]

  const MODELS_US = {
    android: [
      ['SM-S918B','Galaxy S23 Ultra'],
      ['SM-S916B','Galaxy S23'],
      ['SM-G991B','Galaxy S21'],
      ['Pixel 8 Pro','Pixel 8 Pro'],
      ['Pixel 8','Pixel 8'],
      ['Pixel 7','Pixel 7'],
      ['moto g(2023)','Moto G (2023)'],
      ['OnePlus11','OnePlus 11']
    ],
    ios: [
      ['iPhone16,1','iPhone 15 Pro'],
      ['iPhone15,2','iPhone 14 Pro'],
      ['iPhone14,4','iPhone 13 mini']
    ],
    mac: [
      ['Intel Mac OS X 10_15_7','MacBookPro'],
      ['Macintosh; Intel Mac OS X 13_0_0','MacBookAir']
    ],
    windows: [
      ['Windows NT 10.0; Win64; x64','Windows PC']
    ],
    linux: [
      ['X11; Linux x86_64','Linux Desktop']
    ]
  }

  const MODELS_GLOBAL = {
    android: [
      ['SM-G991B','Galaxy S21'],
      ['SM-S918B','Galaxy S23 Ultra'],
      ['Pixel 8 Pro','Pixel 8 Pro'],
      ['X6858','Infinix NOTE 50'],
      ['A536','Galaxy A53']
    ],
    ios: MODELS_US.ios,
    mac: MODELS_US.mac,
    windows: MODELS_US.windows,
    linux: MODELS_US.linux
  }

  const MODELS = usOnly ? MODELS_US : MODELS_GLOBAL

  const out = []
  for (let i = 0; i < count; i++) {
    const os = osList.length ? pick(osList) : pick(Object.keys(MODELS))
    let ua = ''

    if (os.includes('android')) {
      const model = specific ? MODELS.android[Math.floor(Math.random()*MODELS.android.length)] : pick(MODELS.android)
      const code = model[0]
      const androidVer = randInt(11, 15)
      const chromeMajor = randInt(115, 125)
      const chromeFull = `${chromeMajor}.0.${randInt(1000,6000)}.${randInt(10,300)}`
      ua = `Mozilla/5.0 (Linux; Android ${androidVer}; ${code}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeFull} Mobile Safari/537.36`
    } else if (os.includes('ios')) {
      const model = specific ? MODELS.ios[Math.floor(Math.random()*MODELS.ios.length)] : pick(MODELS.ios)
      const code = model[0]
      const iosMajor = randInt(15, 17)
      const iosMinor = randInt(0, 5)
      const safariVer = `${randInt(16,18)}.0`
      ua = `Mozilla/5.0 (${code}; CPU iPhone OS ${iosMajor}_${iosMinor} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${safariVer} Mobile/15E148 Safari/604.1`
    } else if (os.includes('mac')) {
      const model = pick(MODELS.mac)
      const code = model[0]
      const chromeMaj = randInt(120, 126)
      const chromeFull = `${chromeMaj}.0.${randInt(1000,6000)}.${randInt(10,300)}`
      ua = `Mozilla/5.0 (Macintosh; ${code}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeFull} Safari/537.36`
    } else if (os.includes('windows')) {
      const model = pick(MODELS.windows)
      const code = model[0]
      const chromeMaj = randInt(120, 126)
      const chromeFull = `${chromeMaj}.0.${randInt(1000,6000)}.${randInt(10,300)}`
      if (Math.random() < 0.35) {
        const edgeVer = chromeMaj
        ua = `Mozilla/5.0 (${code}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeFull} Safari/537.36 Edg/${edgeVer}.0.0.0`
      } else {
        ua = `Mozilla/5.0 (${code}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeFull} Safari/537.36`
      }
    } else {
      const ff = randInt(100, 120)
      ua = `Mozilla/5.0 (X11; Linux x86_64; rv:${ff}.0) Gecko/20100101 Firefox/${ff}.0`
    }

    out.push(ua)
  }

  return out
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end('Method not allowed')
  try {
    const body = req.body || {}
    const os = Array.isArray(body.os) ? body.os : []
    const count = Math.min(500, Number(body.count) || 10)
    const specific = !!body.specific
    const usOnly = body.usOnly === undefined ? true : !!body.usOnly
    const normalized = os.map(s => String(s).toLowerCase())
    const cacheKey = `uagents:${normalized.join(',')}:count:${count}:specific:${specific}:usOnly:${usOnly}`

    const cached = await getCached(cacheKey)
    if (cached) return res.json({ uagents: cached, cached: true })

    let final = []
    let usedApi = false
    if (API_KEY) {
      try {
        const uagents = await searchUserAgents(API_KEY, normalized, count)
        if (Array.isArray(uagents) && uagents.length > 0) final = uagents.slice(0, count)
        else final = generateLocalUAs(normalized, count, specific, usOnly)
        usedApi = true
      } catch (err) {
        console.error('WIMB fetch failed, falling back to local', err)
        final = generateLocalUAs(normalized, count, specific, usOnly)
      }
    } else {
      final = generateLocalUAs(normalized, count, specific, usOnly)
    }

    // increment Redis metrics if available
    try {
      const r = global.__REDIS_INSTANCE
      if (r) {
        r.incr('metrics:api_requests_total').catch(()=>{})
        const osKey = `metrics:api_requests_by_os:${normalized.join('|') || 'all'}`
        r.incr(osKey).catch(()=>{})
      }
    } catch(e){}

    await setCached(cacheKey, final, 60 * 10)
    return res.json({ uagents: final, cached: false, used_api: usedApi })
  } catch (err) {
    console.error('API error', err)
    return res.status(500).send(err.message || 'Internal error')
  }
}
