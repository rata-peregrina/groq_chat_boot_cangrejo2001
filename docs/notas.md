# Notas del Dashboard Llama 3.3

- Ruta del proyecto: /media/cangrejo2001/www00/www/modelo_inteligencia/groq
- Entorno virtual: .venv
- Frontend: BEM + input-card + consola de depuración


# Notas del proyecto — Chat Flask + Groq

## Estado actual
- **Aplicación:** Flask (`app.py`) corriendo en `http://127.0.0.1:5000`.
- **Cliente API:** SDK `openai` apuntando a `https://api.groq.com/openai/v1` con `GROQ_API_KEY` cargada desde `.env`.
- **Modelo activo:** `qwen/qwen3.8-27b` en `src/chat_manager.py` (`obtener_respuesta` y `condensar_a_conceptos_base`) y `test_groq.py`.

## Ajustes y límites
- **Límite de salida:** Tier `on_demand` con tope de **1000 OTPM** (tokens de salida por minuto).
- **Parámetro aplicado:** `max_tokens=512` en las llamadas a `chat.completions.create` para evitar errores `429 rate_limit_exceeded`.
- **Respaldos:** Copias `.bak` guardadas en `backups/` antes de modificar archivos con `sed`.

## Operación recomendada
- Probar consultas en el navegador (`http://127.0.0.1:5000`) tras arrancar con `set -a && source .env && set +a && python3 app.py`.
- Usar **Resumir Memoria** (`condensar_a_conceptos_base`) periódicamente para condensar el historial (~12%) y no saturar el contexto.
- Rotar/regenerar `GROQ_API_KEY` en la consola de Groq si una clave previa quedó expuesta en logs.
