import axios from 'axios'

const API_URL = 'https://api.whatismybrowser.com/api/v2/user_agent_database/search'

export async function searchUserAgents(apiKey, osList = [], count = 10) {
  const payload = {
    query: { match: { platform: osList } },
    limit: count
  }
  const headers = { 'X-API-KEY': apiKey, 'Content-Type': 'application/json' }
  const resp = await axios.post(API_URL, payload, { headers, timeout: 15000 })
  const data = resp.data || {}
  const rows = data.results || data.items || []
  const uagents = rows.slice(0, count).map(r => r.user_agent_string || r.ua || r.ua_string || JSON.stringify(r))
  return uagents
}
