(() => {
  const header = document.querySelector('#topbar')
  const links = Array.from(document.querySelectorAll('nav a[href^="#"]'))
  const sections = links.map(link => document.querySelector(link.hash))
  let current = 0

  function reflectScroll() {
    header.classList.toggle('scrolled', window.scrollY > 24)
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3
    // On tall tablets both anchors can share the same end-of-page scroll position.
    const projectsTop = sections[1].getBoundingClientRect().top
    const bothVisible = projectsTop >= header.offsetHeight - 3
    let index = 0
    if (atEnd && (window.scrollY > 0 || location.hash)) {
      index = bothVisible && location.hash === '#projects' ? 1 : 2
    } else if (sections[2].getBoundingClientRect().top <= window.innerHeight * 0.35) {
      index = 2
    } else if (projectsTop <= window.innerHeight * 0.35) {
      index = 1
    }
    if (index === current) return
    links[current].removeAttribute('aria-current')
    links[index].setAttribute('aria-current', 'location')
    current = index
  }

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
