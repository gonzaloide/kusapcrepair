// ===== Año dinámico en el footer =====
document.getElementById('year').textContent = new Date().getFullYear();

// ===== Links a "#inicio" -> forzar scroll al tope =====
// El header es sticky, así que el navegador lo ve "ya visible" y no hace scroll solo con el ancla.
document.querySelectorAll('a[href="#inicio"]').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

// ===== Menú móvil =====
const navToggle = document.getElementById('navToggle');
const nav = document.getElementById('nav');

navToggle.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('is-open');
  navToggle.setAttribute('aria-expanded', isOpen);
});

nav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
  });
});

// ===== Placeholder visual para fotos de galería aún no reemplazadas =====
document.querySelectorAll('.galeria-item img').forEach(img => {
  img.addEventListener('error', () => {
    img.closest('.galeria-item').classList.add('is-placeholder');
  }, { once: true });
});

// ===== Lightbox de galería =====
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.getElementById('lightboxClose');

document.querySelectorAll('.galeria-item').forEach(item => {
  item.addEventListener('click', () => {
    if (item.classList.contains('is-placeholder')) return;

    const img = item.querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = item.dataset.caption || img.alt;
    lightbox.classList.add('is-open');
  });
});

function closeLightbox() {
  lightbox.classList.remove('is-open');
  lightboxImg.src = '';
}

lightboxClose.addEventListener('click', closeLightbox);

lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) closeLightbox();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLightbox();
});

// ===== Videos de proceso: reproducir solo mientras están a la vista =====
const procesoVideos = document.querySelectorAll('.proceso-video');

if (procesoVideos.length) {
  const videoObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const video = entry.target;
      if (entry.isIntersecting) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, { threshold: 0.5 });

  procesoVideos.forEach(video => videoObserver.observe(video));
}

// ===== Carrusel de servicios (autoplay + manual, loop circular) =====
const track = document.getElementById('carouselTrack');
const realSlides = Array.from(track.children); // solo las tarjetas reales, antes de clonar
const dotsWrap = document.getElementById('carouselDots');
const prevBtn = document.getElementById('carouselPrev');
const nextBtn = document.getElementById('carouselNext');
const carouselEl = document.getElementById('serviciosCarousel');

const total = realSlides.length;

const READING_SPEED_WPM = 200; // palabras por minuto, lectura pausada
const MIN_SLIDE_MS = 5000;
const MAX_SLIDE_MS = 10000;

// Tiempo estimado de lectura por slide, según la cantidad de palabras de cada tarjeta
const slideDurations = realSlides.map(slide => {
  const words = slide.textContent.trim().split(/\s+/).length;
  const readMs = (words / READING_SPEED_WPM) * 60000;
  return Math.min(MAX_SLIDE_MS, Math.max(MIN_SLIDE_MS, readMs + 1500));
});

// Se clona la primera tarjeta al final y la última al inicio para poder
// avanzar/retroceder de forma circular sin "devolverse" visualmente
const firstClone = realSlides[0].cloneNode(true);
const lastClone = realSlides[total - 1].cloneNode(true);
firstClone.setAttribute('aria-hidden', 'true');
lastClone.setAttribute('aria-hidden', 'true');
track.appendChild(firstClone);
track.insertBefore(lastClone, realSlides[0]);

let index = 1; // 1 = primera tarjeta real (0 es el clon de la última)
let isPaused = false;
let slideStart = 0;

function realIndex() {
  return ((index - 1) % total + total) % total;
}

dotsWrap.innerHTML = '';
for (let i = 0; i < total; i++) {
  const dot = document.createElement('button');
  dot.className = 'carousel-dot';
  dot.type = 'button';
  dot.setAttribute('role', 'tab');
  dot.setAttribute('aria-label', `Ir al servicio ${i + 1}`);
  dot.addEventListener('click', () => goToSlide(i + 1, true));
  dotsWrap.appendChild(dot);
}

const dots = Array.from(dotsWrap.children);

function render(withTransition) {
  if (!withTransition) track.style.transition = 'none';
  track.style.transform = `translateX(-${index * 100}%)`;
  if (!withTransition) {
    track.offsetHeight; // fuerza reflow para que el salto no se anime
    track.style.transition = '';
  }
  const active = realIndex();
  dots.forEach((dot, i) => dot.classList.toggle('is-active', i === active));
}

function goToSlide(i, manual) {
  index = i;
  render(true);
  slideStart = performance.now();
  if (manual) restartAutoplayPause();
}

function next() { index++; render(true); slideStart = performance.now(); }
function prev() { index--; render(true); slideStart = performance.now(); }

prevBtn.addEventListener('click', () => { prev(); restartAutoplayPause(); });
nextBtn.addEventListener('click', () => { next(); restartAutoplayPause(); });

// Al terminar la transición hacia un clon, salta sin animación a la tarjeta real equivalente
track.addEventListener('transitionend', (e) => {
  if (e.propertyName !== 'transform') return;
  if (index === total + 1) { index = 1; render(false); }
  else if (index === 0) { index = total; render(false); }
});

// Pausa el autoplay unos segundos tras una interacción manual, luego retoma
let resumeTimeout = null;
function restartAutoplayPause() {
  isPaused = true;
  clearTimeout(resumeTimeout);
  resumeTimeout = setTimeout(() => { isPaused = false; }, 2500);
}

carouselEl.addEventListener('mouseenter', () => { isPaused = true; });
carouselEl.addEventListener('mouseleave', () => { isPaused = false; slideStart = performance.now(); });
carouselEl.addEventListener('focusin', () => { isPaused = true; });
carouselEl.addEventListener('focusout', () => { isPaused = false; slideStart = performance.now(); });

document.addEventListener('visibilitychange', () => {
  isPaused = document.hidden ? true : isPaused;
});

function tick(now) {
  if (!isPaused) {
    const elapsed = now - slideStart;
    const duration = slideDurations[realIndex()];
    if (elapsed >= duration) next();
  }
  requestAnimationFrame(tick);
}

render(false);
slideStart = performance.now();
requestAnimationFrame(tick);

// ===== Captcha simple (pregunta matemática) =====
const captchaQuestionEl = document.getElementById('captchaQuestion');
const captchaInput = document.getElementById('captcha');
const captchaError = document.getElementById('captchaError');
let captchaAnswer = 0;

function newCaptcha() {
  const a = Math.floor(Math.random() * 8) + 1;
  const b = Math.floor(Math.random() * 8) + 1;
  captchaAnswer = a + b;
  captchaQuestionEl.textContent = `Verificación: ¿cuánto es ${a} + ${b}?`;
  captchaInput.value = '';
}

newCaptcha();

// ===== Formulario de contacto -> WhatsApp =====
const WHATSAPP_NUMBER = '56910122539';

const contactoForm = document.getElementById('contactoForm');

function isMobileDevice() {
  return /Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(navigator.userAgent);
}

function openWhatsApp(number, texto) {
  const encoded = encodeURIComponent(texto);
  if (isMobileDevice()) {
    // En celulares, wa.me abre directamente la app de WhatsApp (o la tienda si no está instalada)
    window.location.href = `https://wa.me/${number}?text=${encoded}`;
  } else {
    // En escritorio, abre WhatsApp Web (si el navegador tiene asociada la app de escritorio, la usará)
    window.open(`https://web.whatsapp.com/send?phone=${number}&text=${encoded}`, '_blank', 'noopener');
  }
}

contactoForm.addEventListener('submit', (e) => {
  e.preventDefault();

  if (parseInt(captchaInput.value, 10) !== captchaAnswer) {
    captchaError.hidden = false;
    newCaptcha();
    captchaInput.focus();
    return;
  }

  captchaError.hidden = true;

  const nombre = document.getElementById('nombre').value.trim();
  const email = document.getElementById('email').value.trim();
  const mensaje = document.getElementById('mensaje').value.trim();

  const texto =
    `Hola, soy ${nombre}. Mi correo es ${email}. Y a mi pc le pasa lo siguiente:\n\n` +
    `${mensaje}`;

  openWhatsApp(WHATSAPP_NUMBER, texto);
  newCaptcha();
});
