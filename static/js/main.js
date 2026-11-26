/**
 * LÓGICA DE INTERFAZ - IA DASHBOARD
 */

// MANEJO DEL SIDEBAR
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
        sidebar.classList.toggle('sidebar--hidden');
    }
}

// FUNCIÓN DE ENVÍO AL SERVIDOR
async function enviar() {
    const input = document.getElementById('user-input');
    const display = document.getElementById('chat-display');
    const texto = input.value.trim();

    if (!texto) return;

    // 1. Limpiar input y mostrar mensaje del usuario
    input.value = '';
    appendMessage(display, 'user', texto);
    
    try {
        const response = await fetch('/preguntar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mensaje: texto })
        });

        const data = await response.json();

        // 2. Mostrar respuesta de la IA
        if (data.respuesta) {
            appendMessage(display, 'ai', data.respuesta);
        }
    } catch (error) {
        console.error("Error:", error);
        appendMessage(display, 'ai', "❌ Error al conectar con el servidor.");
    }
}

// HELPER PARA CREAR BURBUJAS DE CHAT CON ESTILO IDE
function appendMessage(container, role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message message--${role}`;
    
    // Procesar Markdown si es respuesta de la IA
    let innerContent = role === 'ai' ? marked.parse(content) : content;

    messageDiv.innerHTML = `<div class="message__content">${innerContent}</div>`;
    container.appendChild(messageDiv);

    // --- LÓGICA DE ESTILO IDE PARA BLOQUES DE CÓDIGO ---
    if (role === 'ai') {
        messageDiv.querySelectorAll('pre').forEach((block) => {
            // Crear contenedor del editor
            const containerDiv = document.createElement('div');
            containerDiv.className = 'code-ide';
            
            // Crear cabecera (Header)
            const header = document.createElement('div');
            header.className = 'code-ide__header';
            
            // Detectar lenguaje
            const codeTag = block.querySelector('code');
            const lang = codeTag ? codeTag.className.replace('language-', '') : 'code';
            header.innerHTML = `<span>📄 ${lang.toUpperCase()}</span>`;

            // Botón de copiar
            const copyBtn = document.createElement('button');
            copyBtn.className = 'code-ide__copy';
            copyBtn.innerText = '📋 Copiar';
            copyBtn.onclick = () => {
                const textToCopy = block.innerText.replace('📋 Copiar', '').trim();
                navigator.clipboard.writeText(textToCopy);
                copyBtn.innerText = '✅ ¡Copiado!';
                setTimeout(() => copyBtn.innerText = '📋 Copiar', 2000);
            };

            header.appendChild(copyBtn);
            
            // Insertar el contenedor antes del bloque original y mover el bloque dentro
            block.parentNode.insertBefore(containerDiv, block);
            containerDiv.appendChild(header);
            containerDiv.appendChild(block);
        });
    }

    // Resaltar sintaxis con Prism y scroll automático
    Prism.highlightAll();
    container.scrollTop = container.scrollHeight;
}

// ESCUCHAR TECLA ENTER
document.getElementById('user-input')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') enviar();
});

/**
 * GESTIÓN DE MEMORIA Y RESÚMENES
 */

// 1. Solicitar resumen al servidor
async function crearResumen() {
    const btn = document.querySelector('button[onclick="crearResumen()"]');
    const originalText = btn.innerText;
    
    btn.innerText = "⏳ Resumiendo...";
    btn.disabled = true;

    try {
        const response = await fetch('/resumir', { method: 'POST' });
        const data = await response.json();

        if (data.status === "success") {
            renderizarResumenes(data.todos);
            alert("¡Conversación condensada! Se han extraído los conceptos base.");
        }
    } catch (error) {
        console.error("Error al resumir:", error);
    } finally {
        btn.innerText = originalText;
        btn.disabled = false;
    }
}

// 2. Renderizar lista en el Sidebar
function renderizarResumenes(resumenes) {
    const listaUI = document.getElementById('lista-resumenes');
    if (!listaUI) return;

    listaUI.innerHTML = ''; 

    resumenes.forEach((texto, index) => {
        const li = document.createElement('li');
        li.className = 'sidebar__item';
        li.innerHTML = `
            <div class="sidebar__item-content">
                <small>Concepto #${index + 1}</small>
                <p>${texto.substring(0, 60)}...</p> 
            </div>
            <button class="sidebar__item-delete" onclick="eliminarResumen(${index})">✕</button>
        `;
        
        // Ver resumen completo al hacer clic
        li.onclick = (e) => {
            if(e.target.tagName !== 'BUTTON') alert(texto);
        };
        listaUI.appendChild(li);
    });
}

// 3. Eliminar resumen
async function eliminarResumen(index) {
    if (!confirm("¿Eliminar este concepto de la memoria base?")) return;

    try {
        const response = await fetch(`/eliminar_resumen/${index}`, { method: 'DELETE' });
        if (response.ok) {
            const data = await fetch('/resumenes').then(r => r.json());
            renderizarResumenes(data.resumenes);
        }
    } catch (error) {
        console.error("Error al eliminar:", error);
    }
}

// Inicialización automática
document.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch('/resumenes');
        const data = await response.json();
        if(data.resumenes) renderizarResumenes(data.resumenes);
    } catch (e) {
        console.warn("No se pudieron cargar los resúmenes iniciales.");
    }
});