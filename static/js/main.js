/**
 * LÓGICA DE INTERFAZ - IA DASHBOARD
 */

// MANEJO DEL SIDEBAR
function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  if (sidebar) {
    sidebar.classList.toggle("sidebar--hidden");
    logConsola("Sidebar alternado");
  }
}

// --- FUNCIONES DE TERMINAL DE DEPURACIÓN Y TOOLBAR ---

function logConsola(mensaje, tipo = "info") {
  const consoleLog = document.getElementById("console-log");
  if (!consoleLog) return;

  const hora = new Date().toLocaleTimeString("es-UY", { hour12: false });
  const linea = document.createElement("div");
  linea.className = `console__line console__line--${tipo}`;
  linea.textContent = `[${hora}] > ${mensaje}`;

  consoleLog.appendChild(linea);
  consoleLog.scrollTop = consoleLog.scrollHeight;
}

function limpiarConsola() {
  const consoleLog = document.getElementById("console-log");
  if (consoleLog) {
    consoleLog.innerHTML =
      '<div class="console__line">> Terminal limpia. Esperando eventos...</div>';
  }
}

function limpiarPantalla() {
  const display = document.getElementById("chat-display");
  if (display) {
    display.innerHTML = "";
    logConsola(
      "Pantalla de chat limpiada (la memoria del servidor sigue activa)",
    );
  }
}

function copiarUltimaRespuesta() {
  const respuestasIA = document.querySelectorAll(
    ".message--ai .message__content",
  );
  if (respuestasIA.length === 0) {
    logConsola("No hay respuestas de la IA para copiar", "warn");
    return;
  }

  const ultima = respuestasIA[respuestasIA.length - 1];
  const textoLimpio = ultima.innerText
    .replace(/📋 Copiar|✅ ¡Copiado!/g, "")
    .trim();

  navigator.clipboard
    .writeText(textoLimpio)
    .then(() => logConsola("Última respuesta copiada al portapapeles"))
    .catch((err) => logConsola(`Error al copiar: ${err}`, "error"));
}

// FUNCIÓN DE ENVÍO AL SERVIDOR
async function enviar() {
  const input = document.getElementById("user-input");
  const display = document.getElementById("chat-display");
  const texto = input.value.trim();

  if (!texto) return;

  // 1. Limpiar input, resetear altura y mostrar mensaje del usuario
  input.value = "";
  input.style.height = "auto";
  appendMessage(display, "user", texto);
  logConsola(`Enviando consulta (${texto.length} caracteres)...`);

  try {
    const response = await fetch("/preguntar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mensaje: texto }),
    });

    const data = await response.json();

    // 2. Mostrar respuesta de la IA
    if (data.respuesta) {
      appendMessage(display, "ai", data.respuesta);
      logConsola("Respuesta recibida y renderizada correctamente");
    } else if (data.error) {
      logConsola(`Error del servidor: ${data.error}`, "error");
    }
  } catch (error) {
    console.error("Error:", error);
    appendMessage(display, "ai", "❌ Error al conectar con el servidor.");
    logConsola(`Fallo de red: ${error.message}`, "error");
  }
}

// HELPER PARA CREAR BURBUJAS DE CHAT CON ESTILO IDE
function appendMessage(container, role, content) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `message message--${role}`;

  // Procesar Markdown si es respuesta de la IA
  let innerContent = role === "ai" ? marked.parse(content) : content;

  messageDiv.innerHTML = `<div class="message__content">${innerContent}</div>`;
  container.appendChild(messageDiv);

  // --- LÓGICA DE ESTILO IDE PARA BLOQUES DE CÓDIGO ---
  if (role === "ai") {
    messageDiv.querySelectorAll("pre").forEach((block) => {
      const containerDiv = document.createElement("div");
      containerDiv.className = "code-ide";

      const header = document.createElement("div");
      header.className = "code-ide__header";

      // Detectar lenguaje con fallback a TEXT si viene vacío
      const codeTag = block.querySelector("code");
      const rawLang = codeTag
        ? codeTag.className.replace("language-", "").trim()
        : "";
      const lang = rawLang || "text";
      header.innerHTML = `<span>📄 ${lang.toUpperCase()}</span>`;

      // Botón de copiar
      const copyBtn = document.createElement("button");
      copyBtn.className = "code-ide__copy";
      copyBtn.innerText = "📋 Copiar";
      copyBtn.onclick = () => {
        const textToCopy = (
          codeTag ? codeTag.innerText : block.innerText
        ).trim();
        navigator.clipboard.writeText(textToCopy);
        copyBtn.innerText = "✅ ¡Copiado!";
        logConsola(`Bloque [${lang.toUpperCase()}] copiado`);
        setTimeout(() => (copyBtn.innerText = "📋 Copiar"), 2000);
      };

      header.appendChild(copyBtn);

      block.parentNode.insertBefore(containerDiv, block);
      containerDiv.appendChild(header);
      containerDiv.appendChild(block);
    });
  }

  // Resaltar sintaxis con Prism y scroll automático
  Prism.highlightAll();
  container.scrollTop = container.scrollHeight;
}

// ESCUCHAR TECLA ENTER (permite salto de línea con Shift+Enter)
document.getElementById("user-input")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    enviar();
  }
});

/**
 * GESTIÓN DE MEMORIA Y RESÚMENES
 */

// 1. Solicitar resumen al servidor
async function crearResumen() {
  const btn = document.querySelector('button[onclick="crearResumen()"]');
  const originalText = btn ? btn.innerText : "🧠 Resumir Memoria";

  if (btn) {
    btn.innerText = "⏳ Resumiendo...";
    btn.disabled = true;
  }
  logConsola("Condensando historial al 12%...");

  try {
    const response = await fetch("/resumir", { method: "POST" });
    const data = await response.json();

    if (data.status === "success") {
      renderizarResumenes(data.todos);
      logConsola(
        `Memoria condensada. Total conceptos guardados: ${data.todos.length}`,
      );
    }
  } catch (error) {
    console.error("Error al resumir:", error);
    logConsola(`Error al resumir memoria: ${error.message}`, "error");
  } finally {
    if (btn) {
      btn.innerText = originalText;
      btn.disabled = false;
    }
  }
}

// 2. Renderizar lista en el Sidebar
function renderizarResumenes(resumenes) {
  const listaUI = document.getElementById("lista-resumenes");
  if (!listaUI) return;

  listaUI.innerHTML = "";

  resumenes.forEach((item, index) => {
    const texto = typeof item === "string" ? item : item.contenido;
    const idBorrar = typeof item === "string" ? index : item.id;

    const li = document.createElement("li");
    li.className = "sidebar__item";
    li.innerHTML = `
            <div class="sidebar__item-content">
                <small>Concepto #${index + 1}</small>
                <p>${texto.substring(0, 60)}...</p> 
            </div>
            <button class="sidebar__item-delete" onclick="eliminarResumen(${idBorrar})">✕</button>
        `;

    li.onclick = (e) => {
      if (e.target.tagName !== "BUTTON") alert(texto);
    };
    listaUI.appendChild(li);
  });
}


// 3. Eliminar resumen
async function eliminarResumen(index) {
  if (!confirm("¿Eliminar este concepto de la memoria base?")) return;

  try {
    const response = await fetch(`/eliminar_resumen/${index}`, {
      method: "DELETE",
    });
    if (response.ok) {
      const data = await fetch("/resumenes").then((r) => r.json());
      renderizarResumenes(data.resumenes);
      logConsola(`Concepto #${index + 1} eliminado de la memoria`);
    }
  } catch (error) {
    console.error("Error al eliminar:", error);
    logConsola(`Error al eliminar resumen: ${error.message}`, "error");
  }
}

// Inicialización automática
document.addEventListener("DOMContentLoaded", async () => {
  try {
    const response = await fetch("/resumenes");
    const data = await response.json();
    if (data.resumenes) {
      renderizarResumenes(data.resumenes);
      logConsola(
        `Sincronizados ${data.resumenes.length} conceptos desde el servidor`,
      );
    }
  } catch (e) {
    logConsola("No se pudieron cargar los resúmenes iniciales", "warn");
  }
});
