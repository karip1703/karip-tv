// Çerez bildirimi: site çerez ve izleme kullanmaz; bildirim bunu söyler. "Tamam"a basılınca bir daha gösterilmez.
;(function () {
  // Hesap oturumu varsa menüde "Hesabım"
  try {
    var raw = localStorage.getItem('karip-web')
    if (raw && JSON.parse(raw).access_token) {
      document.querySelectorAll('[data-acct]').forEach(function (a) { a.textContent = 'Hesabım' })
      document.querySelectorAll('[data-acct-cta]').forEach(function (p) { p.hidden = true })
      document.querySelectorAll('[data-acct-primary-label]').forEach(function (l) { l.textContent = 'Hesabım' })
      document.querySelectorAll('[data-acct-primary-sub]').forEach(function (l) { l.textContent = 'Abonelik, cihazlar ve ödeme' })
      document.querySelectorAll('[data-acct-primary]').forEach(function (a) { a.href = 'hesap/' })
    }
  } catch (e) {}
})()
;(function () {
  var KEY = 'karip-cookie-ok'
  try {
    if (localStorage.getItem(KEY)) return
  } catch (e) {
    return // tarayıcı depolamayı kapatmışsa bildirim de gerekmez
  }
  var base = document.documentElement.getAttribute('data-base') || './'
  var bar = document.createElement('div')
  bar.className = 'cookie'
  bar.setAttribute('role', 'region')
  bar.setAttribute('aria-label', 'Çerez bildirimi')
  var text = document.createElement('p')
  text.appendChild(document.createTextNode('🍪 Bu site çerez, reklam ya da ziyaretçi takibi kullanmaz. Sayfayı hızlandırmak için yalnızca tarayıcınızda geçici bilgi tutar. '))
  var link = document.createElement('a')
  link.href = base + 'cerez.html'
  link.textContent = 'Ayrıntılar'
  text.appendChild(link)
  var ok = document.createElement('button')
  ok.type = 'button'
  ok.className = 'btn btn-sm'
  ok.textContent = 'Tamam'
  ok.addEventListener('click', function () {
    try {
      localStorage.setItem(KEY, String(Date.now()))
    } catch (e) {}
    bar.classList.add('hide')
    setTimeout(function () {
      bar.remove()
    }, 250)
  })
  bar.appendChild(text)
  bar.appendChild(ok)
  document.body.appendChild(bar)
  requestAnimationFrame(function () {
    bar.classList.add('show')
  })
})()
