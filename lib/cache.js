import IORedis from 'ioredis'

let redis = null
const memory = new Map()
const DEFAULT_TTL = 60 * 5

export function initRedis(url) {
  if (!url) return null
  redis = new IORedis(url)
  redis.on('error', e => console.error('Redis error', e))
  global.__REDIS_INSTANCE = redis
  return redis
}

export async function getCached(key) {
  if (redis) {
    const v = await redis.get(key)
    return v ? JSON.parse(v) : null
  }
  const entry = memory.get(key)
  if (!entry) return null
  if (entry.expiry < Date.now()) {
    memory.delete(key)
    return null
  }
  return entry.value
}

export async function setCached(key, value, ttl = DEFAULT_TTL) {
  if (redis) {
    await redis.set(key, JSON.stringify(value), 'EX', ttl)
    return
  }
  memory.set(key, { value, expiry: Date.now() + ttl * 1000 })
}
