import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

class ChatManager:
    def __init__(self):
        self.client = OpenAI(
            api_key=os.getenv("GROQ_API_KEY"),
            base_url="https://api.groq.com/openai/v1",
        )
        self.system_prompt = "Eres un tutor de programación experto en Python 3. Tu objetivo es ayudar a Víctor Manuel."
        self.history = [{"role": "system", "content": self.system_prompt}]
        
        # Aquí guardaremos los resúmenes de conceptos base
        self.resumenes_base = []

    def obtener_respuesta(self, texto_usuario):
        self.history.append({"role": "user", "content": texto_usuario})

        try:
            response = self.client.chat.completions.create(
                messages=self.history,
                model="qwen/qwen3.8-27b",
                max_tokens=512,
            )
            respuesta_ia = response.choices[0].message.content
            self.history.append({"role": "assistant", "content": respuesta_ia})
            
            # Verificación automática: Si el historial es muy largo, sugerir o auto-resumir
            # Por ahora lo dejaremos manual o activado por una función
            return respuesta_ia
        except Exception as e:
            return f"Error en la comunicación: {str(e)}"

    def condensar_a_conceptos_base(self):
        """
        Toma el historial actual, extrae el 10-12% en conceptos base,
        lo guarda en la lista de resúmenes y limpia el historial activo.
        """
        if len(self.history) <= 1:
            return "No hay suficiente historial para resumir."

        # Preparamos los mensajes para pedir el resumen (sin el mensaje de sistema)
        conversacion_pura = [m for m in self.history if m["role"] != "system"]
        
        prompt_resumen = (
            "Actúa como un archivista técnico. Resume la conversación anterior extrayendo "
            "únicamente los conceptos base y técnicos aprendidos. El resumen debe ocupar "
            "máximo el 12% del tamaño original. Sé conciso y directo."
        )

        try:
            # Pedimos a la IA que genere el resumen técnico
            resumen_req = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": prompt_resumen},
                    {"role": "user", "content": str(conversacion_pura)}
                ],
                model="qwen/qwen3.8-27b",
                max_tokens=512,
            )
            
            nuevo_resumen = resumen_req.choices[0].message.content
            
            # 1. Guardamos el resumen en nuestra lista persistente
            self.resumenes_base.append(nuevo_resumen)
            
            # 2. Limpiamos el historial de mensajes detallados (borramos el resto)
            # Pero mantenemos el system prompt y le inyectamos los resúmenes acumulados
            contexto_acumulado = " ".join(self.resumenes_base)
            self.history = [
                {"role": "system", "content": f"{self.system_prompt} Contexto técnico acumulado: {contexto_acumulado}"}
            ]
            
            return nuevo_resumen

        except Exception as e:
            return f"Error al crear resumen: {str(e)}"

    def eliminar_resumen(self, indice):
        """Permite eliminar un resumen específico de la lista"""
        if 0 <= indice < len(self.resumenes_base):
            return self.resumenes_base.pop(indice)
        return None

    def obtener_todos_los_resumenes(self):
        """Devuelve la lista de resúmenes para mostrar en el sidebar"""
        return self.resumenes_base