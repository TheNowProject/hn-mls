// Interactions for the static iHanoi homepage at /ihanoi: the banner and city-news
// carousels, the report category tabs, and the back-to-top button. Nothing is fetched.

const AUTOPLAY_MS = 5000
const PAUSE_ICON = '<rect x="14" y="3" width="5" height="18" rx="1"></rect><rect x="5" y="3" width="5" height="18" rx="1"></rect>'
const PLAY_ICON = '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path>'

function carouselButtons(controls) {
  const buttons = [...controls.querySelectorAll('button')]
  return {
    prev: buttons[0],
    dots: buttons.filter((button) => button.classList.contains('carousel-dot')),
    next: buttons.at(-2),
    pause: buttons.at(-1),
  }
}

function markDots(dots, index) {
  dots.forEach((dot, n) => {
    dot.classList.toggle('selected', n === index)
    dot.setAttribute('aria-current', String(n === index))
  })
}

function autoplay(pauseButton, step) {
  let timer = window.setInterval(step, AUTOPLAY_MS)
  pauseButton.addEventListener('click', () => {
    const playing = timer !== null
    if (playing) {
      window.clearInterval(timer)
      timer = null
    } else {
      timer = window.setInterval(step, AUTOPLAY_MS)
    }
    pauseButton.setAttribute('aria-label', playing ? 'Tự chạy' : 'Dừng tự chạy')
    pauseButton.querySelector('svg').innerHTML = playing ? PLAY_ICON : PAUSE_ICON
  })
}

function setupBanner(root) {
  const slides = [...root.querySelectorAll('.home-banner-slide')]
  const left = root.querySelector('.home-banner-side.left')
  const right = root.querySelector('.home-banner-side.right')
  const { prev, dots, next, pause } = carouselButtons(root.querySelector('.home-banner-controls'))
  const imageAt = (i) => slides[(i + slides.length) % slides.length].querySelector('img').src
  let index = 0

  function show(i) {
    index = (i + slides.length) % slides.length
    slides.forEach((slide, n) => {
      const selected = n === index
      slide.classList.toggle('selected', selected)
      slide.setAttribute('aria-hidden', String(!selected))
      slide.querySelector('a')?.setAttribute('tabindex', selected ? '0' : '-1')
    })
    markDots(dots, index)
    left.querySelector('img').src = imageAt(index - 1)
    right.querySelector('img').src = imageAt(index + 1)
  }

  prev.addEventListener('click', () => show(index - 1))
  next.addEventListener('click', () => show(index + 1))
  left.addEventListener('click', () => show(index - 1))
  right.addEventListener('click', () => show(index + 1))
  dots.forEach((dot, n) => dot.addEventListener('click', () => show(n)))
  autoplay(pause, () => show(index + 1))
  show(0)
}

function setupPortalCarousel(root) {
  const track = root.querySelector('.portal-track')
  const count = track.children.length
  const { prev, dots, next, pause } = carouselButtons(root.querySelector('.portal-controls'))
  const current = () => Math.round(track.scrollLeft / track.clientWidth)
  const show = (i) => track.scrollTo({ left: ((i + count) % count) * track.clientWidth, behavior: 'smooth' })

  track.addEventListener('scroll', () => markDots(dots, current()), { passive: true })
  prev.addEventListener('click', () => show(current() - 1))
  next.addEventListener('click', () => show(current() + 1))
  dots.forEach((dot, n) => dot.addEventListener('click', () => show(n)))
  autoplay(pause, () => show(current() + 1))
}

function setupScrollTabs(root) {
  const list = root.querySelector('.category-tabs')
  const tabs = [...list.querySelectorAll('[role="tab"]')]
  const updateEdges = () => {
    root.classList.toggle('at-start', list.scrollLeft <= 1)
    root.classList.toggle('at-end', list.scrollLeft + list.clientWidth >= list.scrollWidth - 1)
  }

  tabs.forEach((tab) => tab.addEventListener('click', () => {
    tabs.forEach((other) => {
      other.classList.toggle('selected', other === tab)
      other.setAttribute('aria-selected', String(other === tab))
    })
  }))
  root.querySelector('.scroll-tabs-arrow.start')?.addEventListener('click', () => list.scrollBy({ left: -240, behavior: 'smooth' }))
  root.querySelector('.scroll-tabs-arrow.end')?.addEventListener('click', () => list.scrollBy({ left: 240, behavior: 'smooth' }))
  list.addEventListener('scroll', updateEdges, { passive: true })
  window.addEventListener('resize', updateEdges)
  updateEdges()
}

function setupScrollTop(button) {
  const update = () => button.classList.toggle('visible', window.scrollY > 400)
  button.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }))
  window.addEventListener('scroll', update, { passive: true })
  update()
}

setupBanner(document.querySelector('.home-banner'))
setupPortalCarousel(document.querySelector('.portal-carousel'))
document.querySelectorAll('.scroll-tabs').forEach(setupScrollTabs)
setupScrollTop(document.querySelector('.scroll-top'))
