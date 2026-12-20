// api/tiktok/creator.js
// Renvoie les infos du créateur connecté (pseudo, avatar, options de visibilité autorisées,
// interactions désactivées). Exigé par les règles Direct Post : à rappeler à chaque affichage de la page.

function parseCookies(req) {
  const header = req.headers.cookie || ''
  return Object.fromEntries(
    header.split(';').filter(Boolean).map(c => {
      const [k, ...v] = c.trim().split('=')
      return [k, decodeURIComponent(v.join('='))]
    })
  )
}

module.exports = async (req, res) => {
  const { tiktok_token: accessToken } = parseCookies(req)
  if (!accessToken) {
    res.status(401).json({ error: 'Not connected. Please connect your TikTok account first.' })
    return
  }
  try {
    const r = await fetch('https://open.tiktokapis.com/v2/post/publish/creator_info/query/', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json; charset=UTF-8' },
    })
    const data = await r.json()
    if (data.error && data.error.code && data.error.code !== 'ok') {
      res.status(400).json({ error: data.error.message || data.error.code, code: data.error.code })
      return
    }
    res.status(200).json(data.data || {})
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
