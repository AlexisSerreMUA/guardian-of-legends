// api/tiktok/status.js
// Interroge TikTok sur l'état d'une publication (PROCESSING_UPLOAD, PUBLISH_COMPLETE, FAILED...).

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
  const publishId = req.query && req.query.publish_id
  if (!accessToken) { res.status(401).json({ error: 'Not connected.' }); return }
  if (!publishId) { res.status(400).json({ error: 'publish_id missing.' }); return }
  try {
    const r = await fetch('https://open.tiktokapis.com/v2/post/publish/status/fetch/', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ publish_id: publishId }),
    })
    const data = await r.json()
    res.status(200).json({ status: data.data && data.data.status, fail_reason: data.data && data.data.fail_reason, error: data.error })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
