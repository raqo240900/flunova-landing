// Servicios y precios: los botones de compra.
// Fase 1: el pago con tarjeta todavía no está activo; el botón abre un aviso con el contacto por WhatsApp.
// Fase 2: el botón abrirá el Checkout de Culqi en esta misma página (el monto lo decide el servidor de Flunova).
(() => {
  const aviso = document.querySelector("#aviso-compra");
  if (!aviso) return;
  const nombre = aviso.querySelector("[data-aviso-servicio]");
  const whatsapp = aviso.querySelector("[data-aviso-whatsapp]");
  document.querySelectorAll("[data-comprar]").forEach(boton => {
    boton.addEventListener("click", () => {
      const servicio = boton.dataset.nombre;
      nombre.textContent = servicio;
      whatsapp.href = "https://wa.me/51920435276?text=" + encodeURIComponent(`Hola, quiero contratar ${servicio} de Flunova.`);
      if (typeof aviso.showModal === "function") aviso.showModal(); else window.open(whatsapp.href, "_blank", "noopener");
    });
  });
  aviso.querySelector("[data-cerrar-aviso]").addEventListener("click", () => aviso.close());
})();
