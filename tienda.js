// Servicios y precios: compra en esta misma página con el Checkout de Culqi (requisito de Culqi Online: el pago integrado en la web).
// 1) El formulario se envía a app.flunova.pe/tienda/api/preparar, que valida los datos, guarda la compra y devuelve el folio, el
//    total con IGV (el precio lo decide el servidor, no esta página) y la llave pública de Flunova.
// 2) Se abre el Checkout de Culqi aquí (solo tarjeta). Culqi devuelve un token; esta página nunca ve los datos de la tarjeta.
// 3) El token va a app.flunova.pe/tienda/api/cargo, que cobra (pago único) o crea la suscripción (planes mensuales). Si el banco
//    pide autenticación, se abre Culqi 3DS y se vuelve a enviar.
// Todo lo que viene del servidor se pinta con textContent.
(() => {
  const API = "https://app.flunova.pe/tienda/api";
  const WHATSAPP = "https://wa.me/51920435276";
  const dialogo = document.querySelector("#compra");
  if (!dialogo) return;
  const form = dialogo.querySelector("[data-compra-form]");
  const alerta = dialogo.querySelector("[data-compra-alerta]");
  const textoEstado = dialogo.querySelector("[data-compra-estado]");
  const accionesEstado = dialogo.querySelector("[data-compra-acciones-estado]");
  const botonContinuar = dialogo.querySelector("[data-compra-continuar]");

  let compra = null;      // {folio, total, tipo, producto, llave_publica}
  let tokenActual = null;
  let correoActual = "";
  let deviceId = null;
  let servicioActual = "";

  function paso(nombre) {
    dialogo.querySelectorAll("[data-paso]").forEach(p => { p.hidden = p.dataset.paso !== nombre; });
  }

  function estado(texto, conAcciones = false) {
    paso("estado");
    textoEstado.textContent = texto;
    accionesEstado.hidden = !conAcciones;
  }

  // Nuestro diálogo es modal: mientras está abierto, el navegador bloquea todo lo demás de la página, también las ventanas de
  // Culqi (Checkout y 3DS). Por eso se cierra antes de abrirlas y se vuelve a abrir con el resultado.
  function volverAlDialogo() {
    if (!dialogo.open && typeof dialogo.showModal === "function") dialogo.showModal();
  }

  function aWhatsapp(texto) {
    paso("whatsapp");
    dialogo.querySelector("[data-compra-whatsapp-texto]").textContent = texto;
    dialogo.querySelector("[data-compra-whatsapp]").href =
      WHATSAPP + "?text=" + encodeURIComponent(`Hola, quiero contratar ${servicioActual} de Flunova.`);
  }

  function limpiarErrores() {
    form.querySelectorAll(".error-campo").forEach(e => e.remove());
    form.querySelectorAll("[aria-invalid]").forEach(e => {
      e.removeAttribute("aria-invalid");
      e.removeAttribute("aria-describedby");
    });
    alerta.hidden = true;
  }

  function marcarError(campo, texto) {
    const contenedor = form.querySelector(`[data-campo="${campo}"]`) || form.querySelector(`[name="${campo}"]`)?.closest(".campo");
    if (!contenedor) return;
    const p = document.createElement("p");
    p.className = "error-campo";
    p.id = `error-compra-${campo}`;
    p.textContent = texto;
    contenedor.append(p);
    contenedor.querySelectorAll("input").forEach(e => {
      e.setAttribute("aria-invalid", "true");
      e.setAttribute("aria-describedby", p.id);
    });
  }

  function cargarScript(src) {
    return new Promise((resolver, fallar) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolver();
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolver;
      s.onerror = fallar;
      document.head.append(s);
    });
  }

  async function prepararCulqi(llave) {
    await cargarScript("https://js.culqi.com/checkout-js");
    await cargarScript("https://3ds.culqi.com");
    try {
      Culqi3DS.publicKey = llave;
      deviceId = await Culqi3DS.generateDevice();
    } catch (e) { deviceId = null; }
  }

  // Abrir el diálogo desde una ficha
  document.querySelectorAll("[data-comprar]").forEach(boton => {
    boton.addEventListener("click", () => {
      servicioActual = boton.dataset.nombre;
      compra = null;
      form.reset();
      limpiarErrores();
      form.elements.producto.value = boton.dataset.comprar;
      dialogo.querySelector("[data-compra-servicio]").textContent = servicioActual;
      dialogo.querySelector("[data-compra-total]").textContent = boton.dataset.total;
      dialogo.querySelector("[data-compra-periodo]").textContent = boton.dataset.periodo;
      dialogo.querySelector("[data-ayuda-mensual]").hidden = boton.dataset.periodo !== "al mes";
      paso("datos");
      if (typeof dialogo.showModal === "function") dialogo.showModal();
      else window.open(WHATSAPP + "?text=" + encodeURIComponent(`Hola, quiero contratar ${servicioActual} de Flunova.`), "_blank", "noopener");
    });
  });
  dialogo.querySelectorAll("[data-compra-cerrar]").forEach(b => b.addEventListener("click", () => dialogo.close()));

  // 1) Datos del comprador
  form.addEventListener("submit", async evento => {
    evento.preventDefault();
    limpiarErrores();
    botonContinuar.disabled = true;
    try {
      const r = await fetch(`${API}/preparar`, { method: "POST", body: new FormData(form) });
      const datos = await r.json();
      if (datos.ok) {
        compra = datos;
        await prepararCulqi(datos.llave_publica);
        abrirCheckout();
      } else if (datos.sin_pago) {
        aWhatsapp(datos.mensaje);
      } else {
        Object.entries(datos.errores || {}).forEach(([campo, texto]) => marcarError(campo, texto));
        alerta.textContent = datos.mensaje || "No pudimos preparar tu compra. Inténtalo de nuevo.";
        alerta.hidden = false;
        form.querySelector('[aria-invalid="true"]')?.focus();
      }
    } catch (e) {
      aWhatsapp("No pudimos conectarnos con el servidor de pagos. Inténtalo en unos minutos o escríbenos por WhatsApp.");
    } finally {
      botonContinuar.disabled = false;
    }
  });

  // 2) Checkout de Culqi (solo tarjeta). En los planes mensuales solo guarda la tarjeta (amount 0, como indica Culqi para
  //    suscripciones): el monto mensual lo cobra la suscripción.
  function abrirCheckout() {
    estado("Completa los datos de tu tarjeta en la ventana de Culqi…");
    let respondio = false;
    const mensual = compra.tipo === "mensual";
    const checkout = new CulqiCheckout(compra.llave_publica, {
      settings: { title: "Flunova", currency: "PEN", amount: mensual ? 0 : compra.total },
      options: { lang: "auto", installments: false, modal: true, paymentMethodsSort: ["tarjeta"],
                 paymentMethods: { tarjeta: true, yape: false, billetera: false, bancaMovil: false, agente: false, cuotealo: false } },
    });
    checkout.culqi = () => {
      respondio = true;
      volverAlDialogo();
      if (checkout.token) {
        tokenActual = checkout.token.id;
        correoActual = checkout.token.email || "";
        checkout.close();
        estado("Procesando tu pago, un momento…");
        enviarCargo(null);
      } else {
        checkout.close();
        const mensaje = checkout.error ? (checkout.error.user_message || "intenta de nuevo.") : "intenta de nuevo.";
        estado("Hubo un problema con tu tarjeta: " + mensaje, true);
      }
    };
    checkout.closeCheckout = () => {
      // La persona cerró la ventana de Culqi sin pagar.
      if (respondio) return;
      estado("Cerraste la ventana de pago. No se hizo ningún cobro.", true);
      volverAlDialogo();
    };
    dialogo.close();
    checkout.open();
  }

  dialogo.querySelector("[data-compra-reintentar]").addEventListener("click", () => {
    if (compra) abrirCheckout(); else paso("datos");
  });

  // 3) Cobro en el servidor
  async function enviarCargo(parametros3ds) {
    try {
      const r = await fetch(`${API}/cargo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folio: compra.folio, token_id: tokenActual, device_id: deviceId, parameters_3ds: parametros3ds }),
      });
      const datos = await r.json();
      if (datos.ok) {
        pintarConstancia(datos.constancia);
      } else if (datos.requiere_3ds && !parametros3ds) {
        iniciar3DS();
      } else if (datos.no_reintentar) {
        estado(datos.mensaje);
      } else {
        estado(datos.mensaje || "El pago no se pudo procesar. Intenta de nuevo.", true);
      }
    } catch (e) {
      estado("No pudimos confirmar el resultado de tu pago por un problema de conexión. No lo intentes de nuevo todavía: escríbenos por WhatsApp y lo revisamos.");
    }
  }

  function iniciar3DS() {
    estado("Tu banco necesita confirmar que eres tú. Sigue las indicaciones en pantalla…");
    Culqi3DS.settings = {
      charge: { totalAmount: compra.total, returnUrl: window.location.href, currency: "PEN" },
      card: { email: correoActual || form.elements.correo.value },
    };
    Culqi3DS.options = { showModal: true, showLoading: true, showIcon: true,
                         closeModalAction: () => { estado("Se cerró la verificación de tu banco. No se hizo ningún cobro.", true); volverAlDialogo(); },
                         style: { btnColor: "#2D5BF6", btnTextColor: "#FFFFFF" } };
    dialogo.close();
    Culqi3DS.initAuthentication(tokenActual);
  }

  // Resultado de la autenticación 3DS (la librería lo envía con postMessage a esta misma página)
  window.addEventListener("message", evento => {
    if (evento.origin !== window.location.origin || !compra) return;
    const r = evento.data || {};
    if (r.parameters3DS || r.error) volverAlDialogo();
    if (r.parameters3DS) {
      estado("Autenticación confirmada. Procesando tu pago…");
      enviarCargo(r.parameters3DS);
    }
    if (r.error) {
      estado("No se pudo autenticar tu tarjeta: " + r.error + ".", true);
      try { Culqi3DS.reset(); } catch (e) { /* nada */ }
    }
  });

  function fila(dl, titulo, valor) {
    const dt = document.createElement("dt");
    dt.textContent = titulo;
    const dd = document.createElement("dd");
    dd.textContent = valor;
    dl.append(dt, dd);
  }

  function pintarConstancia(c) {
    paso("constancia");
    const mensual = c.tipo === "mensual";
    dialogo.querySelector("[data-constancia-mensaje]").textContent = mensual
      ? (c.estado === "pagada" ? "Tu suscripción quedó activa y el primer mes ya está pagado."
                               : "Tu suscripción quedó registrada. Culqi hará el cobro del primer mes en breve.")
      : "Tu pago fue aprobado.";
    const dl = dialogo.querySelector("[data-constancia-datos]");
    dl.replaceChildren();
    fila(dl, "Compra", `T-${c.folio}`);
    fila(dl, "Servicio", `${c.producto} (${c.periodo})`);
    fila(dl, "Subtotal", `S/ ${c.subtotal}`);
    fila(dl, "IGV (18 %)", `S/ ${c.igv}`);
    fila(dl, "Total", `S/ ${c.total}` + (mensual ? " al mes" : ""));
    fila(dl, "Fecha", c.fecha);
  }
})();
