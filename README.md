# Llama 3.3 IDE Dashboard

Dashboard interactivo de IA para aprendizaje en Python con **Python/Flask**, **Groq API (Llama 3.3 70B)**, **HTML/CSS (BEM)** y **JavaScript** (**Marked.js** y **Prism.js**).

## Ubicación

`/media/cangrejo2001/www00/www/modelo_inteligencia/groq`

## Estructura

- `app.py`: servidor Flask y rutas (`/preguntar`, `/resumir`, `/resumenes`, `/eliminar_resumen/<index>`).
- `src/chat_manager.py`: historial, contexto y compresión al 12%.
- `templates/index.html`: interfaz, `input-card` y terminal de depuración.
- `static/css/main.css`: estilos BEM, bloques IDE y consola.
- `static/js/main.js`: lógica de UI, código, consola y resúmenes.
- `docs/`, `logs/`, `backups/`: documentación, logs y respaldos.

## Ejecución

```bash
cd /media/cangrejo2001/www00/www/modelo_inteligencia/groq
source .venv/bin/activate
python3 app.py
```
