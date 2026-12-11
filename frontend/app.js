const DEFAULT_API_BASE_URL =
  "https://projecto-fullstack-pareja-caso-6-ir3k.onrender.com";
const API_BASE_URL = (
  window.MOTORTECH_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, "");

const API_ORDENES = `${API_BASE_URL}/ordenes_servicio`;
const API_REPUESTOS = `${API_BASE_URL}/repuestos_usados`;
const API_STATS = `${API_BASE_URL}/estadisticas`;

const DEFAULT_API_ALIADO_URL = "https://proyecto-nube-grupo-12-1.onrender.com";
const API_ALIADO_URL = (
  window.MOTORTECH_API_ALIADO_URL ||
  "https://proyecto-nube-grupo-12-1.onrender.com"
).replace(/\/+$/, "");

const CLAVE_ADMINISTRADOR = "admin2026";
const IMAGEN_POR_DEFECTO =
  "https://images.unsplash.com/photo-1493238792000-8113da705763";

const PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180">
       <rect width="100%" height="100%" fill="#e8eef6"/>
       <text x="50%" y="50%" fill="#64748b" font-family="sans-serif"
             font-size="16" text-anchor="middle" dominant-baseline="middle">Sin imagen</text>
     </svg>`,
  );

function normalizarUrlHttps(url, fallback = IMAGEN_POR_DEFECTO) {
  const limpia = String(url || "").trim();
  if (!limpia) return fallback;
  try {
    const parsed = new URL(limpia);
    if (parsed.protocol === "https:") return parsed.href;
  } catch {
    return fallback;
  }
  return fallback;
}

function obtenerImagenAliado(item) {
  const src = String(
    item.imagen_url || item.imagen || item.foto || item.image || "",
  ).trim();

  if (!src) return PLACEHOLDER_IMG;
  if (/^https?:\/\//i.test(src)) return src;

  if (src.startsWith("/")) {
    try {
      return new URL(src, API_ALIADO_URL).href;
    } catch {
      return PLACEHOLDER_IMG;
    }
  }

  return PLACEHOLDER_IMG;
}

let todasLasOrdenes = [];
let filtroActual = "todos";
let modoGestion = false;

const contenedorTarjetas = document.getElementById("contenedor-tarjetas");
const contadorOrdenes = document.getElementById("contador-ordenes");
const formOrden = document.getElementById("form-orden");
const formMovimiento = document.getElementById("form-movimiento");
const formEditarOrden = document.getElementById("form-editar-orden");
const tituloVista = document.getElementById("titulo-vista");
const navButtons = document.querySelectorAll(".nav-btn[data-filter]");
const panelGestion = document.getElementById("panel-gestion");
const botonModoGestion = document.getElementById("btn-modo-gestion");
const dialogoEditarOrden = document.getElementById("dialogo-editar-orden");
const estadoEstadisticas = document.getElementById("estado-estadisticas");
const movimientoOrden = document.getElementById("movimiento-orden");

document.addEventListener("DOMContentLoaded", () => {
  obtenerOrdenes();
  cargarServiciosAliados();

  botonModoGestion.addEventListener("click", cambiarModoGestion);
  const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
  if (btnRecargarAliados) {
    btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
  }

  document
    .getElementById("btn-cerrar-edicion")
    .addEventListener("click", () => dialogoEditarOrden.close());
});

async function obtenerOrdenes() {
  try {
    contenedorTarjetas.innerHTML = `
      <p class="mensaje-carga" style="text-align:center; padding: 20px; color: #64748b;">
        <i class="fa-solid fa-spinner fa-spin"></i> Conectando con el servidor...
        <br><small>(Si es la primera vez, puede tardar hasta 50 segundos)</small>
      </p>`;

    const respuesta = await fetch(API_ORDENES);

    if (!respuesta.ok) {
      throw new Error(`Error HTTP ${respuesta.status}`);
    }

    const ordenes = await respuesta.json();
    if (!Array.isArray(ordenes)) {
      throw new Error("La API no devolvió una lista válida de órdenes");
    }

    todasLasOrdenes = ordenes;
    actualizarContador();
    actualizarSelectorOrdenes();
    renderizarTarjetas();
  } catch (error) {
    console.error("Error al obtener órdenes:", error);

    const esErrorDeRed =
      error.message === "Failed to fetch" || error.name === "TypeError";

    let mensajeHTML = `
      <div style="text-align: center; padding: 30px; background: #fff3f3; border-radius: 8px; border: 1px solid #ffcdd2; margin: 20px auto; max-width: 600px;">
        <h3 style="color: #d32f2f; margin-bottom: 10px;">No se pudieron cargar las órdenes</h3>`;

    if (esErrorDeRed) {
      mensajeHTML += `
        <p>Error al conectar con la API. Verifica tu conexión o que el servidor esté en línea.</p>
        <button type="button" onclick="obtenerOrdenes()" style="margin-top: 15px; padding: 10px 20px; background: #1976d2; color: white; border: none; border-radius: 5px; cursor: pointer; font-weight: bold;">
          <i class="fa-solid fa-rotate-right"></i> Reintentar conexión
        </button>`;
    } else {
      mensajeHTML += `<p><small>Detalle: ${escapeHtml(error.message)}</small></p>
        <button type="button" onclick="obtenerOrdenes()" style="margin-top: 15px; padding: 10px 20px; background: #1976d2; color: white; border: none; border-radius: 5px; cursor: pointer;">
          Reintentar
        </button>`;
    }

    mensajeHTML += `</div>`;
    contenedorTarjetas.innerHTML = mensajeHTML;
  }
}

async function cambiarModoGestion() {
  if (modoGestion) {
    cerrarModoGestion();
    return;
  }

  const clave = prompt("Ingresa la clave de acceso administrativo:");
  if (clave === null) return;
  if (clave !== CLAVE_ADMINISTRADOR) {
    alert("Clave administrativa incorrecta.");
    return;
  }

  modoGestion = true;
  panelGestion.classList.remove("oculto");
  panelGestion.setAttribute("aria-hidden", "false");
  botonModoGestion.textContent = "Cerrar Modo Gestión";
  botonModoGestion.setAttribute("aria-pressed", "true");
  actualizarDisponibilidadFormularios();
  renderizarTarjetas();
  await cargarEstadisticas();
}

function cerrarModoGestion() {
  modoGestion = false;
  panelGestion.classList.add("oculto");
  panelGestion.setAttribute("aria-hidden", "true");
  botonModoGestion.textContent = "Modo Gestión / Admin";
  botonModoGestion.setAttribute("aria-pressed", "false");
  if (dialogoEditarOrden.open) dialogoEditarOrden.close();
  formOrden.reset();
  formMovimiento.reset();
  actualizarDisponibilidadFormularios();
  renderizarTarjetas();
}

function actualizarDisponibilidadFormularios() {
  [
    ...panelGestion.querySelectorAll(
      "form input, form textarea, form select, form button",
    ),
    ...formEditarOrden.querySelectorAll("input, textarea, select, button"),
  ].forEach((control) => {
    control.disabled = !modoGestion;
  });
  movimientoOrden.disabled = !modoGestion || todasLasOrdenes.length === 0;
  formMovimiento.querySelector('[type="submit"]').disabled =
    !modoGestion || todasLasOrdenes.length === 0;
}

function actualizarSelectorOrdenes() {
  const seleccionActual = movimientoOrden.value;
  movimientoOrden.replaceChildren();

  if (todasLasOrdenes.length === 0) {
    movimientoOrden.add(new Option("No hay órdenes disponibles", ""));
    actualizarDisponibilidadFormularios();
    return;
  }

  movimientoOrden.add(new Option("Selecciona una orden", ""));
  todasLasOrdenes.forEach((orden) => {
    const id = String(orden._id || orden.id || "");
    if (!id) return;
    movimientoOrden.add(
      new Option(`${orden.placa} - ${orden.vehiculo_modelo}`, id),
    );
  });
  if (
    [...movimientoOrden.options].some(
      (option) => option.value === seleccionActual,
    )
  ) {
    movimientoOrden.value = seleccionActual;
  }
  actualizarDisponibilidadFormularios();
}

async function cargarEstadisticas() {
  estadoEstadisticas.textContent = "Cargando indicadores...";
  estadoEstadisticas.classList.remove("error");

  try {
    const respuesta = await fetch(API_STATS);
    if (!respuesta.ok) {
      throw new Error(`La API respondió con estado HTTP ${respuesta.status}`);
    }
    const datos = await respuesta.json();
    const indicadores = [
      ["estadistica-total", datos.total_catalogo],
      ["estadistica-activos", datos.activos_disponibles],
      ["estadistica-inactivos", datos.inactivos_agotados],
      ["estadistica-movimientos", datos.total_operaciones],
    ];

    indicadores.forEach(([id, valor]) => {
      if (!Number.isFinite(valor)) {
        throw new Error(
          `La respuesta de estadísticas no incluye un valor válido para ${id}`,
        );
      }
      document.getElementById(id).textContent = String(valor);
    });
    estadoEstadisticas.textContent = "Indicadores actualizados.";
  } catch (error) {
    console.error("Error al cargar estadísticas:", error);
    estadoEstadisticas.textContent =
      "No se pudieron cargar los indicadores. Intenta de nuevo al volver a abrir el modo gestión.";
    estadoEstadisticas.classList.add("error");
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderizarTarjetas() {
  contenedorTarjetas.innerHTML = "";

  const ordenesFiltradas = todasLasOrdenes.filter((orden) => {
    if (filtroActual === "reparacion") return orden.reparado === false;
    if (filtroActual === "listos") return orden.reparado === true;
    return true;
  });

  if (ordenesFiltradas.length === 0) {
    contenedorTarjetas.innerHTML = `<p class="empty-message">No hay vehículos registrados en esta sección.</p>`;
    return;
  }

  ordenesFiltradas.forEach((orden) => {
    const idOrden = String(orden._id || orden.id || "");
    const card = document.createElement("article");
    card.className = `card ${orden.reparado ? "reparado" : ""}`;
    const imagen = normalizarUrlHttps(orden.imagen_url, PLACEHOLDER_IMG);
    const accionesGestion = modoGestion
      ? `
        <div class="card-actions">
          <button type="button" class="btn-action btn-editar" data-action="edit" data-id="${escapeHtml(idOrden)}">
            <i class="fa-solid fa-pen"></i> Editar
          </button>
          <button type="button" class="btn-action ${orden.reparado ? "btn-toggle-pendiente" : "btn-toggle-listo"}"
                  data-action="toggle" data-id="${escapeHtml(idOrden)}" data-state="${!orden.reparado}">
            ${orden.reparado ? "Reabrir" : "Marcar Listo"}
          </button>
          <button type="button" class="btn-action btn-delete" data-action="delete" data-id="${escapeHtml(idOrden)}">
            <i class="fa-solid fa-trash"></i> Eliminar
          </button>
        </div>`
      : "";

    card.innerHTML = `
            <img class="card-image" src="${escapeHtml(imagen)}"
                 alt="${escapeHtml(orden.vehiculo_modelo)}"
                 onerror="this.onerror=null;this.src='${PLACEHOLDER_IMG}'">
            <div class="card-header">
                <span class="placa-badge">${escapeHtml(String(orden.placa).toUpperCase())}</span>
                <span class="status-badge ${orden.reparado ? "status-listo" : "status-pendiente"}">
                    ${orden.reparado ? "Listo para Entrega" : "En Reparación"}
                </span>
            </div>
            <div class="card-body">
                <h3><i class="fa-solid fa-car"></i> ${escapeHtml(orden.vehiculo_modelo)}</h3>
                <p><strong>Falla:</strong> ${escapeHtml(orden.falla_reportada)}</p>
            </div>
            ${accionesGestion}
        `;

    contenedorTarjetas.appendChild(card);
  });
}

formOrden.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!modoGestion) return;

  const imagenRaw = document.getElementById("imagen_url").value.trim();
  if (!imagenRaw.startsWith("https://")) {
    alert("La URL de la imagen debe comenzar con https://");
    return;
  }

  const nuevaOrden = {
    placa: document.getElementById("placa").value.trim().toUpperCase(),
    vehiculo_modelo: document.getElementById("vehiculo_modelo").value.trim(),
    falla_reportada: document.getElementById("falla_reportada").value.trim(),
    reparado: false,
    imagen_url: normalizarUrlHttps(imagenRaw),
  };

  try {
    const respuesta = await fetch(API_ORDENES, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevaOrden),
    });

    if (!respuesta.ok) {
      throw new Error(`No se pudo guardar la orden (HTTP ${respuesta.status})`);
    }

    formOrden.reset();
    await obtenerOrdenes();
    await cargarEstadisticas();
  } catch (error) {
    console.error("Error al crear:", error);
    alert(error.message || "Hubo un problema al registrar la orden.");
  }
});

formMovimiento.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!modoGestion) return;

  const ordenIdSeleccionada = movimientoOrden.value;

  if (!ordenIdSeleccionada || !/^[0-9a-fA-F]{24}$/.test(ordenIdSeleccionada)) {
    alert(
      "Por favor, selecciona una orden válida antes de registrar el repuesto.",
    );
    return;
  }

  const movimiento = {
    orden_id: ordenIdSeleccionada,
    repuesto: document.getElementById("movimiento-repuesto").value.trim(),
    cantidad: Number(document.getElementById("movimiento-cantidad").value),
    costo: Number(document.getElementById("movimiento-costo").value),
  };

  try {
    const respuesta = await fetch(API_REPUESTOS, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(movimiento),
    });
    if (!respuesta.ok) {
      throw new Error(
        `No se pudo registrar el movimiento (HTTP ${respuesta.status})`,
      );
    }
    formMovimiento.reset();
    await cargarEstadisticas();
  } catch (error) {
    console.error("Error al registrar movimiento:", error);
    alert(error.message || "Hubo un problema al registrar el movimiento.");
  }
});

formEditarOrden.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!modoGestion) return;

  const id = document.getElementById("editar-id").value;
  const imagenRaw = document.getElementById("editar-imagen").value.trim();
  if (!imagenRaw.startsWith("https://")) {
    alert("La URL de la imagen debe comenzar con https://");
    return;
  }

  const datosActualizados = {
    placa: document.getElementById("editar-placa").value.trim().toUpperCase(),
    vehiculo_modelo: document.getElementById("editar-vehiculo").value.trim(),
    falla_reportada: document.getElementById("editar-falla").value.trim(),
    imagen_url: normalizarUrlHttps(imagenRaw),
    reparado: document.getElementById("editar-estado").value === "true",
  };

  try {
    const respuesta = await fetch(`${API_ORDENES}/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datosActualizados),
    });
    if (!respuesta.ok) {
      throw new Error(
        `No se pudo actualizar la orden (HTTP ${respuesta.status})`,
      );
    }
    dialogoEditarOrden.close();
    await obtenerOrdenes();
    await cargarEstadisticas();
  } catch (error) {
    console.error("Error al editar orden:", error);
    alert(error.message || "Hubo un problema al actualizar la orden.");
  }
});

contenedorTarjetas.addEventListener("click", async (e) => {
  if (!modoGestion) return;
  const boton = e.target.closest("button[data-action]");
  if (!boton) return;

  if (boton.dataset.action === "edit") {
    abrirEdicion(boton.dataset.id);
  } else if (boton.dataset.action === "toggle") {
    await cambiarEstado(boton.dataset.id, boton.dataset.state === "true");
  } else if (boton.dataset.action === "delete") {
    await eliminarOrden(boton.dataset.id);
  }
});

function abrirEdicion(id) {
  if (!modoGestion) return;
  const orden = todasLasOrdenes.find(
    (item) => String(item._id || item.id) === String(id),
  );
  if (!orden) {
    alert("No se encontró la orden seleccionada.");
    return;
  }

  document.getElementById("editar-id").value = id;
  document.getElementById("editar-placa").value = orden.placa || "";
  document.getElementById("editar-vehiculo").value =
    orden.vehiculo_modelo || "";
  document.getElementById("editar-falla").value = orden.falla_reportada || "";
  document.getElementById("editar-imagen").value = normalizarUrlHttps(
    orden.imagen_url,
  );
  document.getElementById("editar-estado").value = String(
    Boolean(orden.reparado),
  );
  dialogoEditarOrden.showModal();
}

async function cambiarEstado(id, nuevoEstado) {
  if (!modoGestion) return;
  const ordenActual = todasLasOrdenes.find(
    (o) => String(o._id || o.id) === String(id),
  );
  if (!ordenActual) return;

  try {
    const respuesta = await fetch(`${API_ORDENES}/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reparado: nuevoEstado }),
    });

    if (!respuesta.ok) throw new Error("Error al actualizar estado");
    await obtenerOrdenes();
    await cargarEstadisticas();
  } catch (error) {
    console.error("Error al actualizar:", error);
    alert(error.message || "No se pudo actualizar el estado del vehículo.");
  }
}

async function eliminarOrden(id) {
  if (!modoGestion) return;
  if (!confirm("¿Seguro que deseas eliminar esta orden del taller?")) return;

  try {
    const respuesta = await fetch(`${API_ORDENES}/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!respuesta.ok) throw new Error("Error al eliminar");
    await obtenerOrdenes();
    await cargarEstadisticas();
  } catch (error) {
    console.error("Error al eliminar:", error);
    alert(error.message || "No se pudo eliminar la orden.");
  }
}

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    navButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    filtroActual = btn.dataset.filter;

    if (filtroActual === "todos") tituloVista.textContent = "Órdenes (Todas)";
    if (filtroActual === "reparacion")
      tituloVista.textContent = "Activos / Disponibles";
    if (filtroActual === "listos")
      tituloVista.textContent = "Inactivos / Agotados";
    renderizarTarjetas();
  });
});

function actualizarContador() {
  const total = todasLasOrdenes.length;
  contadorOrdenes.textContent = `${total} ${total === 1 ? "Orden" : "Órdenes"}`;
}

async function cargarServiciosAliados() {
  const contenedorAliados = document.getElementById("contenedor-aliados");
  const estadoAliados = document.getElementById("estado-aliados");

  if (!contenedorAliados || !estadoAliados) return;

  estadoAliados.style.display = "block";
  estadoAliados.textContent =
    "Consultando catálogo en vivo del servidor aliado...";
  contenedorAliados.innerHTML = "";

  try {
    const respuesta = await fetch(API_ALIADO_URL);

    if (!respuesta.ok) {
      throw new Error(
        `El servidor aliado respondió con estado HTTP ${respuesta.status}`,
      );
    }

    const datosExternos = await respuesta.json();

    if (!Array.isArray(datosExternos) || datosExternos.length === 0) {
      estadoAliados.textContent =
        "El servicio aliado está en línea, pero aún no tiene registros publicados.";
      return;
    }

    estadoAliados.style.display = "none";

    const muestraAliados = datosExternos.slice(0, 4);

    muestraAliados.forEach((item) => {
      const titulo = item.placa || "Sin placa";
      const detalle = item.tipo_vehiculo || "No especificado";
      const valor = item.tarifa_hora || "";
      const imagen = obtenerImagenAliado(item);

      const tarjeta = document.createElement("article");
      tarjeta.className = "card tarjeta-aliada";

      tarjeta.innerHTML = `
        <span class="etiqueta-origen">Aliado Externo</span>
        <img class="card-image" src="${escapeHtml(imagen)}"
             alt="${escapeHtml(titulo)}">
        <div class="card-body">
          <h3>${escapeHtml(titulo)}</h3>
          <p>${escapeHtml(detalle)}</p>
          <p><strong>ID:</strong> ${escapeHtml(item._id || "No disponible")}</p>
          <p><strong>Fecha de ingreso:</strong> ${escapeHtml(item.fecha_ingreso || "No disponible")}</p>
          <p><strong>Estado de pago:</strong> ${item.pagado ? "Pagado" : "Pendiente"}</p>
          ${valor ? `<p class="precio"><strong>Tarifa por hora:</strong> $${escapeHtml(valor)}</p>` : ""}
        </div>
      `;

      const imgEl = tarjeta.querySelector("img");
      imgEl.addEventListener(
        "error",
        () => {
          imgEl.src = PLACEHOLDER_IMG;
        },
        { once: true },
      );

      contenedorAliados.appendChild(tarjeta);
    });
  } catch (error) {
    console.error("Error de interoperabilidad con API aliada:", error);

    estadoAliados.style.display = "block";
    estadoAliados.innerHTML = `
      <p style="color: #64748b; font-size: 0.9em;">
        <i class="fa-solid fa-circle-info"></i> No hay servicios aliados disponibles en este momento.
      </p>
    `;
  }
}
