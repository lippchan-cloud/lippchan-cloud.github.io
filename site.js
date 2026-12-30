(() => {
  const header = document.querySelector('#topbar')
  const links = Array.from(document.querySelectorAll('nav a[href^="#"]'))
  const sections = links.map(link => document.querySelector(link.hash))
  let current = 0

  function reflectScroll() {
    const bar = header.offsetHeight
    const edge = Math.max(bar + 1, window.innerHeight * 0.32)
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3
    const target = document.getElementById(location.hash.slice(1))
    header.classList.toggle('scrolled', window.scrollY > 24)

    let index = 0
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= edge) index = i
    })
    // A short last section may share its scroll position with a preceding anchor.
    if (atEnd && window.scrollY > 0) {
      const selected = sections.findIndex(section => section.contains(target))
      index = selected >= 0 && target.getBoundingClientRect().top >= bar - 2
        ? selected : sections.length - 1
    }
    if (index === current) return
    links[current].removeAttribute('aria-current')
    links[index].setAttribute('aria-current', 'location')
    current = index
  }

  const menus = document.querySelectorAll('.downloads')
  // The menu opens above its button. Keep all choices below the fixed navigation.
  for (const menu of menus) {
    menu.addEventListener('toggle', () => {
      if (!menu.open) return
      const top = menu.querySelector('.files').getBoundingClientRect().top
      const offset = top - header.offsetHeight - 8
      if (offset < 0) window.scrollBy({top: offset, behavior: 'instant'})
    })
    menu.addEventListener('click', event => {
      if (event.target.closest('a')) menu.open = false
    })
  }
  function closeOtherMenus(event) {
    for (const menu of menus) {
      if (menu.open && !menu.contains(event.target)) menu.open = false
    }
  }
  document.addEventListener('click', closeOtherMenus)
  document.addEventListener('focusin', closeOtherMenus)
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    const menu = document.querySelector('.downloads[open]')
    if (menu) {
      menu.open = false
      menu.querySelector('summary').focus()
    }
  })
  window.addEventListener('scroll', reflectScroll, {passive: true})
  window.addEventListener('hashchange', reflectScroll)
  window.addEventListener('resize', reflectScroll)
  window.addEventListener('pageshow', reflectScroll)
  document.querySelector('#year').textContent = new Date().getFullYear()

  const stars = document.querySelector('.stars')
  const fireflies = document.querySelector('.fireflies')
  function particle(parent, type, x, y, size) {
    const pixel = document.createElement('i')
    pixel.className = type
    pixel.style.left = x + '%'
    pixel.style.top = y + '%'
    pixel.style.setProperty('--size', size + 'px')
    pixel.style.setProperty('--duration', (2 + Math.random() * 3) + 's')
    pixel.style.setProperty('--delay', -Math.random() * 5 + 's')
    parent.append(pixel)
    return pixel
  }

  // Keep the brightest stars away from the copy.
  for (const [x,y,size] of [[5,35,9],[33,22,8],[45,30,10],[53,14,7],[84,21,11],[94,31,8],[39,77,7]]) {
    particle(stars, 'spark cross', x,y,size)
  }
  for (let i = 0; i < 46; i++) {
    const x = Math.random() * 100
    const y = Math.random() * (x < 43 ? 25 : 44)
    particle(stars, 'spark', x, y, i % 3 ? 1 : 2)
  }
  for (let i = 0; i < 19; i++) {
    particle(fireflies, 'spark', 46 + Math.random() * 52, 75 + Math.random() * 21, i % 3 ? 2 : 3)
  }
  particle(stars, 'meteor', 54, 14, 0).style.animationDelay = '1s'
  particle(stars, 'meteor', 89, 18, 0).style.animationDelay = '7s'
})()
