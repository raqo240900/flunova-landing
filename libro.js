// Libro de Reclamaciones de Flunova: el formulario está en esta página (requisito de Culqi: integrado en la web) y se envía
// a app.flunova.pe/tienda/api/libro, que guarda la hoja cifrada y devuelve la constancia. Todo se pinta con textContent.
(() => {
  const form = document.querySelector("[data-libro]");
  if (!form) return;
  const alerta = document.querySelector("[data-alerta]");
  const boton = form.querySelector("[data-enviar]");
  const bloqueFormulario = document.querySelector("#libro-formulario");
  const constancia = document.querySelector("#libro-constancia");
  const hoy = new Date();
  document.querySelector("[data-fecha-hoy]").textContent = hoy.toLocaleDateString("es-PE", { day: "2-digit", month: "2-digit", year: "numeric" });

  function limpiarErrores() {
    form.querySelectorAll(".error-campo").forEach(e => e.remove());
    form.querySelectorAll("[aria-invalid]").forEach(e => e.removeAttribute("aria-invalid"));
    alerta.hidden = true;
  }

  function mostrarAlerta(texto) {
    alerta.textContent = texto;
    alerta.hidden = false;
    alerta.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function marcarError(campo, texto) {
    const contenedor = form.querySelector(`[data-campo="${campo}"]`) || form.querySelector(`[name="${campo}"]`)?.closest(".campo");
    if (!contenedor) return;
    const p = document.createElement("p");
    p.className = "error-campo";
    p.textContent = texto;
    contenedor.append(p);
    contenedor.querySelectorAll("input, select, textarea").forEach(e => e.setAttribute("aria-invalid", "true"));
  }

  function fila(dl, titulo, valor) {
    const dt = document.createElement("dt");
    dt.textContent = titulo;
    const dd = document.createElement("dd");
    dd.textContent = valor;
    dl.append(dt, dd);
  }

  function pintarConstancia(h) {
    const d = h.datos;
    const p = h.proveedor;
    constancia.replaceChildren();
    const titulo = document.createElement("h1");
    titulo.textContent = `Hoja de reclamación N.° ${h.numero}`;
    const nota = document.createElement("p");
    nota.className = "borrador no-imprimir";
    nota.textContent = "Tu hoja quedó registrada. Guarda esta constancia: usa «Imprimir» (o «Guardar como PDF») o toma una captura de pantalla. Por seguridad, no se puede volver a abrir.";
    const caja = document.createElement("div");
    caja.className = "hoja-datos";
    const dl = document.createElement("dl");
    fila(dl, "Proveedor", `${p.razon_social} · RUC ${p.ruc} · ${p.domicilio} · ${p.nombre_comercial}`);
    fila(dl, "Fecha", h.fecha);
    fila(dl, "Consumidor", `${d.nombre} · ${d.tipo_documento} ${d.numero_documento}` + (d.menor_de_edad ? ` · Menor de edad; padre, madre o apoderado: ${d.apoderado}` : ""));
    fila(dl, "Contacto", [d.correo, d.domicilio, d.telefono ? `Tel. ${d.telefono}` : ""].filter(Boolean).join(" · "));
    fila(dl, "Bien contratado", `${d.tipo_bien === "producto" ? "Producto" : "Servicio"}: ${d.descripcion_bien}` + (d.monto ? ` · Monto reclamado: S/ ${d.monto}` : ""));
    fila(dl, "Tipo", h.tipo === "reclamo" ? "Reclamo" : "Queja");
    fila(dl, "Detalle", d.detalle);
    fila(dl, "Pedido", d.pedido);
    fila(dl, "Acciones adoptadas por el proveedor", `Pendiente. Te responderemos por escrito ${d.correo ? "a " + d.correo : "a tu domicilio"} a más tardar el ${h.vence}.`);
    caja.append(dl);
    const leyendas = document.createElement("p");
    leyendas.className = "ayuda";
    leyendas.textContent = "Reclamo: disconformidad relacionada a los productos o servicios. Queja: disconformidad no relacionada a los productos o servicios; o malestar o descontento respecto a la atención al público. La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el INDECOPI. El proveedor deberá dar respuesta al reclamo o queja en un plazo no mayor a quince (15) días hábiles improrrogables.";
    const imprimir = document.createElement("button");
    imprimir.type = "button";
    imprimir.className = "button secondary no-imprimir";
    imprimir.textContent = "Imprimir o guardar como PDF";
    imprimir.addEventListener("click", () => window.print());
    caja.append(leyendas);
    constancia.append(titulo, nota, caja, imprimir);
    bloqueFormulario.hidden = true;
    constancia.hidden = false;
    constancia.focus();
    window.scrollTo({ top: 0 });
  }

  form.addEventListener("submit", async evento => {
    evento.preventDefault();
    limpiarErrores();
    boton.disabled = true;
    boton.textContent = "Enviando…";
    try {
      const respuesta = await fetch(form.action, { method: "POST", body: new FormData(form) });
      const datos = await respuesta.json().catch(() => ({}));
      if (respuesta.ok && datos.ok) {
        pintarConstancia(datos.hoja);
        return;
      }
      Object.entries(datos.errores || {}).forEach(([campo, texto]) => marcarError(campo, texto));
      mostrarAlerta(datos.mensaje || "No pudimos registrar tu hoja. Inténtalo de nuevo en unos minutos.");
    } catch (error) {
      mostrarAlerta("No pudimos conectarnos para registrar tu hoja. Revisa tu conexión e inténtalo de nuevo, o escríbenos a rquiroz@flunova.pe.");
    } finally {
      boton.disabled = false;
      boton.textContent = "Enviar mi hoja";
    }
  });
})();
