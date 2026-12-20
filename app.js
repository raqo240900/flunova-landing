const examples = {
  citas: {
    name: "Sonrisa Dental",
    initials: "SD",
    messages: [
      "Hola, ¿tienen limpieza dental el sábado a las 3 p. m.?",
      "Sí, ese horario está libre. ¿Te lo agendo?",
      "Sí, por favor.",
      "Listo, quedó agendada tu cita #F3A21.",
    ],
    caption: "El asistente consulta la disponibilidad y confirma la cita en el mismo chat.",
  },
  pedidos: {
    name: "Pastelería Dulce Miga",
    initials: "DM",
    messages: [
      "¿Puedo pedir una torta de chocolate para el sábado?",
      "Sí, está en nuestro catálogo. ¿La quieres para 8 o para 12 personas?",
      "Para 12, por favor.",
      "Anoté tu pedido para el sábado: una torta de chocolate para 12 personas.",
    ],
    caption: "El asistente usa el catálogo del negocio y registra el pedido anticipado.",
  },
  consultas: {
    name: "Estudio Salón",
    initials: "ES",
    messages: [
      "Hola, ¿cuánto cuesta el corte y hasta qué hora atienden hoy?",
      "El corte cuesta S/ 45 y hoy atendemos hasta las 7 p. m.",
      "¿Tienen turno a las 6?",
      "Sí, hay un turno a las 6 p. m. ¿Te gustaría reservarlo?",
    ],
    caption: "Los precios y horarios son ilustrativos. El asistente usa los que configuras para tu negocio.",
  },
};

const buttons = document.querySelectorAll("[data-example-option]");
const board = document.querySelector(".demo-board");
const title = document.querySelector("#chat-title");
const avatar = document.querySelector("#chat-avatar");
const messages = document.querySelectorAll("[data-message]");
const caption = document.querySelector("#chat-caption");

buttons.forEach(button => {
  button.addEventListener("click", () => {
    const option = button.dataset.exampleOption;
    const example = examples[option];
    if (board.dataset.example === option) return;

    board.dataset.example = option;
    buttons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    title.textContent = example.name;
    avatar.textContent = example.initials;
    const motion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    messages.forEach((message, index) => {
      const bubble = message.parentElement;
      bubble.getAnimations?.().forEach(animation => animation.cancel());
      message.textContent = example.messages[index];
      if (motion) bubble.animate?.([
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "translateY(0)" }
      ], { duration: 220, delay: index * 110, easing: "ease-out", fill: "backwards" });
    });
    caption.textContent = example.caption;
    refreshShortcut();
  });
});

const floatingWhatsApp = document.querySelector(".floating-whatsapp");
const heroWhatsApp = document.querySelector(".hero .primary");
const closingWhatsApp = document.querySelector(".contact .primary");

const demoVideo = document.querySelector("#demostracion video");
const checkout = document.querySelector("#compra");

// Keep a compact shortcut only where there is space beside the content.
const protectedAreas = document.querySelectorAll(
  "main section :is(h2,h3,h4,p,li,dt,dd,summary,button,video,img), .demo-board"
);
const textRange = document.createRange();
let scheduled = false;

function positionShortcut() {
  scheduled = false;
  const link = floatingWhatsApp;
  const box = link.getBoundingClientRect();
  const eligible = heroWhatsApp.getBoundingClientRect().bottom <= 0 &&
    closingWhatsApp.getBoundingClientRect().top >= window.innerHeight &&
    demoVideo.paused && !checkout.open;
  let available = Infinity;
  if (eligible) {
    for (const item of protectedAreas) {
      const rect = item.getBoundingClientRect();
      if (!rect.width || rect.bottom < box.top - 6 || rect.top > box.bottom + 6 ||
          rect.right < box.right - 270) continue;
      const isText = item.matches("h2,h3,h4,p,li,dt,dd");
      if (isText) textRange.selectNodeContents(item);
      for (const line of isText ? textRange.getClientRects() : [rect]) {
        if (line.bottom >= box.top - 6 && line.top <= box.bottom + 6) {
          available = Math.min(available, box.right - line.right - 6);
        }
      }
      if (available < 54) break;
    }
  }
  link.classList.toggle("is-visible", eligible && available >= 54);
  link.classList.toggle("can-expand", eligible && available >= 264);
}

function refreshShortcut() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(positionShortcut);
}

floatingWhatsApp.hidden = false;
window.addEventListener("scroll", refreshShortcut, { passive: true });
window.addEventListener("resize", refreshShortcut);
window.addEventListener("pageshow", refreshShortcut);
document.addEventListener("toggle", refreshShortcut, true);
for (const event of ["play", "pause", "ended"]) demoVideo.addEventListener(event, refreshShortcut);
new MutationObserver(refreshShortcut).observe(checkout, { attributes: true, attributeFilter: ["open"] });
if ("ResizeObserver" in window) new ResizeObserver(refreshShortcut).observe(document.body);
refreshShortcut();

const demoPlay = document.querySelector(".demo-play");
if (demoPlay && !demoVideo.error && demoVideo.paused) {
  function enableVideoControls() {
    const transferFocus = document.activeElement === demoPlay;
    demoVideo.controls = true;
    demoPlay.hidden = true;
    if (transferFocus) demoVideo.focus();
  }

  demoVideo.addEventListener("play", enableVideoControls);
  demoVideo.addEventListener("error", enableVideoControls);
  demoPlay.addEventListener("click", () => {
    enableVideoControls();
    demoVideo.play().catch(enableVideoControls);
  });
  demoPlay.hidden = false;
  demoVideo.controls = false;
}

function setupNavigation(header) {
  const toggle = header.querySelector(".nav-toggle");
  const sections = Array.from(header.querySelectorAll('a[href^="#"]'), link => ({
    link,
    section: document.getElementById(link.hash.slice(1))
  })).filter(item => item.section);
  const compact = window.matchMedia("(max-width: 1200px)");
  const isOpen = () => toggle.getAttribute("aria-expanded") === "true";
  const setOpen = open => toggle.setAttribute("aria-expanded", String(open));

  toggle.hidden = false;
  header.classList.add("is-ready");
  toggle.addEventListener("click", () => setOpen(!isOpen()));
  document.addEventListener("click", event => {
    if (!toggle.contains(event.target) && isOpen()) setOpen(false);
  });
  document.addEventListener("focusin", event => {
    if (!header.contains(event.target) && isOpen()) setOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });
  compact.addEventListener("change", () => setOpen(false));

  let current = null;
  let queued = false;
  function updateSection() {
    queued = false;
    const marker = header.getBoundingClientRect().bottom + 32;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const active = atEnd ? sections[sections.length - 1] : sections.find(({ section }) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= marker && rect.bottom > marker;
    });
    if (active === current) return;
    current?.link.removeAttribute("aria-current");
    active?.link.setAttribute("aria-current", "location");
    current = active;
  }
  function scheduleSection() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(updateSection);
  }
  window.addEventListener("scroll", scheduleSection, { passive: true });
  window.addEventListener("resize", scheduleSection);
  window.addEventListener("pageshow", scheduleSection);
  if ("ResizeObserver" in window) new ResizeObserver(scheduleSection).observe(document.body);
  scheduleSection();
}

const landingHeader = document.querySelector(".landing .top");
if (landingHeader) setupNavigation(landingHeader);

// Medición por carga de página. Sin cookies, direcciones, texto del chat ni datos de compra.
// Un clic de WhatsApp indica intención, no un mensaje enviado ni una demo confirmada.
function recordInteraction(action, source) {
  const name = `flunova:${action}:${source}`;
  window.performance?.mark?.(name);
  document.dispatchEvent(new CustomEvent("flunova:interaccion", { detail: { action, source } }));
}

document.addEventListener("click", event => {
  const target = event.target.closest("a, button");
  if (!target) return;
  if (target.matches(".hero .primary")) recordInteraction("demo_whatsapp", "portada");
  else if (target.matches(".contact .primary")) recordInteraction("demo_whatsapp", "contacto");
  else if (target.matches(".floating-whatsapp")) recordInteraction("demo_whatsapp", "flotante");
  else if (target.matches(".top-cta")) recordInteraction("ir_contacto", "menu");
  else if (target.matches('a[href="#demostracion"]')) {
    const source = target.closest(".top") ? "menu" : target.closest(".faq") ? "preguntas" : "portada";
    recordInteraction("ver_ejemplo", source);
  } else if (target.matches("[data-comprar]")) {
    recordInteraction("abrir_compra", target.dataset.comprar);
  }
});

let started = false;
demoVideo.addEventListener("playing", () => {
  if (!started) recordInteraction("reproduccion", "ejemplo");
  started = true;
});
demoVideo.addEventListener("ended", () => {
  started = false;
  recordInteraction("video_completo", "ejemplo");
});
