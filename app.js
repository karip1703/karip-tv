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
  // Herkese açık Supabase adresi ve yayınlanabilir anahtar (yalnızca herkese açık fonksiyonlar çağrılır)
  var SB = 'https://addybsbajyvbdebibltc.supabase.co'
  var SB_KEY = 'sb_publishable_lmkfMQuLEUhgQdfkx_xpIg_lCN3iWNw'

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
    // Dosya doğrulama: GitHub her dosyanın SHA-256 değerini verir
    document.querySelectorAll('[data-sums]').forEach(function (box) {
      var dl = box.querySelector('[data-sum-list]')
      dl.textContent = ''
      box.getAttribute('data-sums').split(' ').forEach(function (k) {
        var a = assets[k]
        if (!a || !/^sha256:[0-9a-f]{64}$/.test(a.digest || '')) return
        dl.appendChild(el('dt', null, a.name))
        var dd = el('dd')
        dd.appendChild(el('code', null, a.digest.slice(7)))
        dl.appendChild(dd)
      })
      if (dl.children.length) box.hidden = false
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
    updateLd(function (ld) { ld.softwareVersion = version })
  }

  // Sürüm notlarında yalnızca yöneticiyi ilgilendiren kısımlar sitede gösterilmez
  // ("Yönetici:" ile başlayan maddeler ve yönetim panelinden söz eden cümle parçaları)
  function forUsers(t) {
    if (/^Yönetici:/i.test(t)) return ''
    return t
      .split(/;\s+/)
      .filter(function (part) { return !/yönetim|yöneticiler/i.test(part) })
      .join('; ')
  }

  function release(rel, latest) {
    var item = el('article', 'rel' + (latest ? ' latest' : ''))
    var head = el('div', 'rel-head')
    head.appendChild(el('span', 'rel-ver', rel.tag_name.replace(/^v/, '')))
    if (latest) head.appendChild(el('span', 'pill ok', 'Güncel'))
    head.appendChild(el('span', 'rel-date', dateTr(rel.published_at)))
    item.appendChild(head)
    var ul = el('ul')
    ;(rel.body || '')
      .split(/\r?\n/)
      .filter(function (l) { return /^\s*[-*]\s+/.test(l) })
      .forEach(function (l) {
        var t = forUsers(l.replace(/^\s*[-*]\s+/, ''))
        if (!t) return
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
    return item
  }

  // Son iki sürüm açık, öncekiler katlanmış
  function fillChangelog(list) {
    var box = document.getElementById('changelog')
    box.textContent = ''
    list.slice(0, 2).forEach(function (rel, i) { box.appendChild(release(rel, i === 0)) })
    var older = list.slice(2, 8)
    if (older.length) {
      var more = el('details', 'older')
      more.appendChild(el('summary', null, 'Önceki sürümler (' + older.length + ')'))
      older.forEach(function (rel) { more.appendChild(release(rel, false)) })
      box.appendChild(more)
    }
  }

  // JSON-LD uygulama bilgisini güncel değerlerle yeniler
  function updateLd(fn) {
    var tag = document.getElementById('ld-app')
    if (!tag) return
    try {
      var ld = JSON.parse(tag.textContent)
      fn(ld)
      tag.textContent = JSON.stringify(ld)
    } catch (e) {}
  }

  function rpc(name, args) {
    return fetch(SB + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args || {})
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error((j && j.message) || 'HTTP ' + r.status)
        return j
      })
    })
  }

  // Fiyat, deneme süresi ve cihaz hakları yönetim panelindeki ayarlardan gelir
  function fillPrice(info) {
    if (!info || typeof info.price_text !== 'string' || !info.price_text) return
    var price = info.price_text
    document.querySelectorAll('[data-price]').forEach(function (e) {
      // Cümle içindekiler küçük harfle başlar ("sonra aylık 100 TL")
      e.textContent = e.classList.contains('price-big') ? price : price.charAt(0).toLocaleLowerCase('tr') + price.slice(1)
    })
    if (info.trial_days > 0)
      document.querySelectorAll('[data-trial]').forEach(function (e) { e.textContent = info.trial_days + ' gün' })
    var parts = []
    if (info.max_desktop !== 0) parts.push(info.max_desktop == null ? 'sınırsız bilgisayar' : info.max_desktop + ' bilgisayar')
    if (info.max_tv !== 0) parts.push(info.max_tv == null ? 'sınırsız televizyon' : info.max_tv + ' televizyon')
    if (parts.length)
      document.querySelectorAll('[data-devices]').forEach(function (e) {
        e.textContent = 'Bir hesapla ' + parts.join(' + ') + ' kullanılabilir. Televizyon sürümü yakında.'
      })
    var n = /(\d+(?:[.,]\d+)?)/.exec(price)
    updateLd(function (ld) {
      ld.offers.description = price + ', ' + (info.trial_days || 7) + ' gün ücretsiz deneme'
      if (n) ld.offers.price = n[1].replace(',', '.')
    })
  }

  rpc('public_site_info').then(fillPrice).catch(function () {})

  // Telefonda: indirme bağlantısını kendine gönder (paylaşım menüsü; yoksa panoya kopyala)
  document.querySelectorAll('[data-share]').forEach(function (btn) {
    var url = 'https://karip1703.github.io/karip-tv/#indir'
    btn.addEventListener('click', function () {
      var done = function (t) {
        btn.textContent = t
        setTimeout(function () { btn.textContent = 'İndirme bağlantısını kendime gönder' }, 3000)
      }
      if (navigator.share) {
        navigator.share({ title: 'KaripTV indir', text: 'KaripTV: bilgisayarda indirilecek', url: url }).catch(function () {})
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () { done('✓ Bağlantı kopyalandı') }, function () { done(url) })
      } else done(url)
    })
  })

  // Android TV: çıkınca haber ver
  document.querySelectorAll('[data-notify]').forEach(function (form) {
    var msg = form.querySelector('[data-notify-msg]')
    form.addEventListener('submit', function (ev) {
      ev.preventDefault()
      var input = form.querySelector('input[type=email]')
      var btn = form.querySelector('button')
      var email = input.value.trim()
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) {
        msg.className = 'small err'
        msg.textContent = 'Geçerli bir e-posta adresi yazın.'
        input.focus()
        return
      }
      btn.disabled = true
      rpc('tv_waitlist_join', { p_email: email })
        .then(function () {
          form.classList.add('done')
          form.textContent = ''
          form.appendChild(el('p', 'ok-msg', '✓ Teşekkürler! Android TV sürümü çıktığında ' + email + ' adresine haber vereceğiz.'))
        })
        .catch(function (e) {
          btn.disabled = false
          msg.className = 'small err'
          msg.textContent = /busy/.test(e.message)
            ? 'Şu an çok fazla istek var, biraz sonra tekrar deneyin.'
            : /invalid_email/.test(e.message)
              ? 'Geçerli bir e-posta adresi yazın.'
              : 'Kaydedilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.'
        })
    })
  })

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
