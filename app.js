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
    messages.forEach((message, index) => { message.textContent = example.messages[index]; });
    caption.textContent = example.caption;
  });
});

const floatingWhatsApp = document.querySelector(".floating-whatsapp");
const heroWhatsApp = document.querySelector(".hero .primary");
const closingWhatsApp = document.querySelector(".contact .primary");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(() => {
    const passedHero = heroWhatsApp.getBoundingClientRect().bottom <= 0;
    const beforeClosing = closingWhatsApp.getBoundingClientRect().top >= window.innerHeight;
    floatingWhatsApp.hidden = !(passedHero && beforeClosing);
  });

  observer.observe(heroWhatsApp);
  observer.observe(closingWhatsApp);
}
