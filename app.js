// İndirme bağlantıları, sürüm ve yenilikler GitHub'daki sürümlerden gelir (sayfa her sürümde yeniden yayınlanmaz).
// JavaScript çalışmazsa düğmeler yine en son sürüm sayfasına gider.
;(function () {
  // Eski QR bağlantıları (…/karip-tv/?c=KOD) telefon sayfasına
  var q = new URLSearchParams(location.search)
  if (q.get('c')) {
    location.replace('baglan/' + location.search)
    return
  }

  var REPO = 'karip1703/iptv-player-surumler'
  var API = 'https://api.github.com/repos/' + REPO + '/releases?per_page=8'
  var CACHE = 'karip-releases'

  function mb(bytes) {
    return Math.round(bytes / 1048576) + ' MB'
  }
  function dateTr(s) {
    return new Date(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag)
    if (cls) e.className = cls
    if (text != null) e.textContent = text
    return e
  }

  function load() {
    try {
      var c = JSON.parse(sessionStorage.getItem(CACHE) || 'null')
      if (c && Date.now() - c.at < 10 * 60 * 1000) return Promise.resolve(c.data)
    } catch (e) {}
    return fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        return r.json()
      })
      .then(function (data) {
        try {
          sessionStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), data: data }))
        } catch (e) {}
        return data
      })
  }

  function fillDownloads(rel) {
    var version = rel.tag_name.replace(/^v/, '')
    var find = function (re) { return rel.assets.filter(function (a) { return re.test(a.name) })[0] }
    var assets = {
      setup: find(/Setup-.*\.exe$/i),
      portable: find(/Portable\.zip$/i),
      'mac-arm64': find(/-mac-arm64\.dmg$/i),
      'mac-x64': find(/-mac-x64\.dmg$/i)
    }
    Object.keys(assets).forEach(function (k) {
      var a = assets[k]
      if (!a) return
      document.querySelectorAll('[data-dl="' + k + '"]').forEach(function (link) {
        link.href = a.browser_download_url
      })
      document.querySelectorAll('[data-dl-size="' + k + '"]').forEach(function (s) {
        s.textContent = mb(a.size)
      })
      document.querySelectorAll('[data-dl-meta="' + k + '"]').forEach(function (s) {
        s.textContent = 'Sürüm ' + version + ' · ' + mb(a.size) + ' · Windows 10 / 11'
      })
    })
    // macOS: bu sürümde Mac dosyası varsa kart etkinleşir
    var mac = assets['mac-arm64'] || assets['mac-x64']
    if (mac) {
      document.querySelectorAll('[data-mac-pill]').forEach(function (p) { p.textContent = 'Beta · Yayında'; p.className = 'pill beta' })
      document.querySelectorAll('[data-mac-version]').forEach(function (s) { s.textContent = 'sürüm ' + version })
      ;['mac-arm64', 'mac-x64'].forEach(function (k) {
        if (assets[k]) document.querySelectorAll('[data-dl="' + k + '"]').forEach(function (l) { l.removeAttribute('aria-disabled') })
      })
    }
    // Mac'ten girene üst düğme: macOS (çip türü tarayıcıdan güvenilir anlaşılmaz; seçim karttan)
    if (mac && /Macintosh|Mac OS X/.test(navigator.userAgent) && !/iPhone|iPad/.test(navigator.userAgent)) {
      document.querySelectorAll('[data-hero]').forEach(function (b) {
        b.href = '#mac'
        var l = b.querySelector('[data-hero-label]')
        if (l) l.textContent = 'macOS için indir (beta)'
        var m = b.querySelector('[data-dl-meta]')
        if (m) m.textContent = 'Sürüm ' + version + ' · Apple Silicon ve Intel'
        b.removeAttribute('data-dl')
      })
    }
    document.querySelectorAll('[data-version]').forEach(function (s) {
      s.textContent = 'sürüm ' + version
    })
    document.querySelectorAll('[data-latest-label]').forEach(function (s) {
      s.textContent = 'Sürüm ' + version + ' yayında · ' + dateTr(rel.published_at)
    })
  }

  function fillChangelog(list) {
    var box = document.getElementById('changelog')
    box.textContent = ''
    list.slice(0, 6).forEach(function (rel, i) {
      var item = el('article', 'rel' + (i === 0 ? ' latest' : ''))
      var head = el('div', 'rel-head')
      head.appendChild(el('span', 'rel-ver', rel.tag_name.replace(/^v/, '')))
      if (i === 0) head.appendChild(el('span', 'pill ok', 'Güncel'))
      head.appendChild(el('span', 'rel-date', dateTr(rel.published_at)))
      item.appendChild(head)
      var ul = el('ul')
      ;(rel.body || '')
        .split(/\r?\n/)
        .filter(function (l) { return /^\s*[-*]\s+/.test(l) })
        .forEach(function (l) {
          var t = l.replace(/^\s*[-*]\s+/, '')
          var li = el('li')
          var m = /^(Yeni( bölüm)?( \(beta\))?|Düzeltme):\s*/.exec(t)
          if (m) {
            li.appendChild(el('b', m[1] === 'Düzeltme' ? 'fix' : 'new', m[1]))
            t = t.slice(m[0].length)
            li.appendChild(document.createTextNode(' ' + t))
          } else li.textContent = t
          ul.appendChild(li)
        })
      item.appendChild(ul)
      box.appendChild(item)
    })
  }

  load()
    .then(function (data) {
      var list = data.filter(function (r) { return !r.draft && !r.prerelease })
      if (!list.length) throw new Error('sürüm yok')
      fillDownloads(list[0])
      fillChangelog(list)
    })
    .catch(function () {
      var box = document.getElementById('changelog')
      box.textContent = ''
      box.appendChild(el('p', 'muted', 'Sürüm notları şu an yüklenemedi. Aşağıdaki bağlantıdan bütün sürümleri görebilirsiniz.'))
    })
})()
