// api/tiktok/publish.js
// Publie le carrousel de DÉMONSTRATION (images statiques servies par ce site, aucun coût IA).
//  - mode "direct" : Direct Post, avec les choix faits par le créateur sur /publish.html
//  - sinon         : brouillon dans la boîte de réception (comportement d'origine)
// Rien n'est envoyé sans clic explicite du créateur sur le bouton de /publish.html.

function parseCookies(req) {
  const header = req.headers.cookie || ''
  return Object.fromEntries(
    header.split(';').filter(Boolean).map(c => {
      const [k, ...v] = c.trim().split('=')
      return [k, decodeURIComponent(v.join('='))]
    })
  )
}

const BASE_URL = 'https://guardian-of-legends-fp8r.vercel.app'
const demoImages = [0, 1, 2, 3, 4].map(i => `${BASE_URL}/demo/slide_${i}.jpg`)
const PRIVACY = ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'FOLLOWER_OF_CREATOR', 'SELF_ONLY']

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return }

  const { tiktok_token: accessToken } = parseCookies(req)
  if (!accessToken) { res.status(401).json({ error: 'Not connected. Please connect your TikTok account first.' }); return }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const direct = body.mode === 'direct'

  let postInfo, postMode
  if (direct) {
    // Choix du créateur : jamais de valeur par défaut côté serveur.
    if (!PRIVACY.includes(body.privacy_level)) { res.status(400).json({ error: 'Please choose a privacy level.' }); return }
    const brandOrganic = !!body.brand_organic_toggle, brandContent = !!body.brand_content_toggle
    if (body.commercial_toggle && !brandOrganic && !brandContent) { res.status(400).json({ error: 'Select at least one commercial content option.' }); return }
    if (brandContent && body.privacy_level === 'SELF_ONLY') { res.status(400).json({ error: 'Branded content cannot be private.' }); return }
    postInfo = {
      title: String(body.title || '').slice(0, 90),
      description: String(body.description || '').slice(0, 4000),
      privacy_level: body.privacy_level,
      disable_comment: !body.allow_comment,
      auto_add_music: !!body.auto_add_music,
      brand_content_toggle: brandContent,
      brand_organic_toggle: brandOrganic,
      is_aigc: true, // les carrousels sont générés par IA : toujours déclaré
    }
    postMode = 'DIRECT_POST'
  } else {
    postInfo = {
      description: 'Guardian of Legends demo #ai #history',
      privacy_level: 'SELF_ONLY',
      disable_comment: false,
      auto_add_music: true,
    }
    postMode = 'MEDIA_UPLOAD'
  }

  try {
    const initRes = await fetch('https://open.tiktokapis.com/v2/post/publish/content/init/', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({
        post_info: postInfo,
        source_info: { source: 'PULL_FROM_URL', photo_images: demoImages, photo_cover_index: 0 },
        post_mode: postMode,
        media_type: 'PHOTO',
      }),
    })
    const data = await initRes.json()
    if (!data.data || !data.data.publish_id) {
      res.status(400).json({ error: (data.error && data.error.message) || 'Publication failed', details: data })
      return
    }
    res.status(200).json({ success: true, publish_id: data.data.publish_id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
