import os
from typing import Any, cast
from openai import OpenAI
from openai.types.chat import ChatCompletionMessageParam
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()


class ChatManager:
    def __init__(self, session_id: str = "victor_default"):
        self.session_id = session_id
        self.client = OpenAI(
            api_key=os.getenv("GROQ_API_KEY"),
            base_url="https://api.groq.com/openai/v1",
        )
        supabase_url = os.getenv("SUPABASE_URL") or ""
        supabase_key = os.getenv("SUPABASE_KEY") or ""
        self.supabase: Client = create_client(supabase_url, supabase_key)

        self.system_prompt = (
            "Eres un tutor de programación experto en Python 3. "
            "Tu objetivo es ayudar a Víctor Manuel."
        )
        self.model = "qwen/qwen3.8-27b"

    def _construir_contexto(self) -> list[ChatCompletionMessageParam]:
        """Reconstruye el system prompt con resúmenes y el historial desde Supabase."""
        res_data = (
            self.supabase.table("resumenes")
            .select("contenido")
            .eq("session_id", self.session_id)
            .order("id", desc=False)
            .execute()
        )
        filas_resumen = cast(list[dict[str, Any]], res_data.data or [])
        resumenes = [str(r["contenido"]) for r in filas_resumen]

        system_content = self.system_prompt
        if resumenes:
            system_content += f" Contexto técnico acumulado: {' '.join(resumenes)}"

        mensajes: list[ChatCompletionMessageParam] = [
            {"role": "system", "content": system_content}
        ]

        msg_data = (
            self.supabase.table("mensajes")
            .select("role, content")
            .eq("session_id", self.session_id)
            .order("id", desc=False)
            .execute()
        )
        filas_msg = cast(list[dict[str, Any]], msg_data.data or [])
        for m in filas_msg:
            rol = str(m["role"])
            contenido = str(m["content"])
            if rol == "user":
                mensajes.append({"role": "user", "content": contenido})
            elif rol == "assistant":
                mensajes.append({"role": "assistant", "content": contenido})

        return mensajes

    def obtener_respuesta(self, texto_usuario: str) -> str:
        self.supabase.table("mensajes").insert({
            "session_id": self.session_id,
            "role": "user",
            "content": texto_usuario,
        }).execute()

        try:
            historial = self._construir_contexto()
            response = self.client.chat.completions.create(
                messages=historial,
                model=self.model,
                max_tokens=1024,
            )
            respuesta_ia = response.choices[0].message.content or ""

            self.supabase.table("mensajes").insert({
                "session_id": self.session_id,
                "role": "assistant",
                "content": respuesta_ia,
            }).execute()

            return respuesta_ia
        except Exception as e:
            return f"Error en la comunicación: {str(e)}"

    def condensar_a_conceptos_base(self) -> str:
        """Condensa los mensajes activos de Supabase al 12%, guarda el resumen y limpia mensajes."""
        msg_data = (
            self.supabase.table("mensajes")
            .select("role, content")
            .eq("session_id", self.session_id)
            .order("id", desc=False)
            .execute()
        )
        conversacion_pura = cast(list[dict[str, Any]], msg_data.data or [])

        if not conversacion_pura:
            return "No hay suficiente historial para resumir."

        prompt_resumen = (
            "Actúa como un archivista técnico. Resume la conversación anterior extrayendo "
            "únicamente los conceptos base y técnicos aprendidos. El resumen debe ocupar "
            "máximo el 12% del tamaño original. Sé conciso y directo."
        )

        try:
            mensajes_resumen: list[ChatCompletionMessageParam] = [
                {"role": "system", "content": prompt_resumen},
                {"role": "user", "content": str(conversacion_pura)},
            ]
            resumen_req = self.client.chat.completions.create(
                messages=mensajes_resumen,
                model=self.model,
                max_tokens=512,
            )
            nuevo_resumen = resumen_req.choices[0].message.content or ""

            self.supabase.table("resumenes").insert({
                "session_id": self.session_id,
                "contenido": nuevo_resumen,
            }).execute()

            self.supabase.table("mensajes").delete().eq(
                "session_id", self.session_id
            ).execute()

            return nuevo_resumen
        except Exception as e:
            return f"Error al crear resumen: {str(e)}"

    def eliminar_resumen(self, resumen_id: int) -> dict[str, Any] | None:
        """Elimina un resumen de Supabase usando su ID real en base de datos."""
        res = (
            self.supabase.table("resumenes")
            .delete()
            .eq("id", resumen_id)
            .eq("session_id", self.session_id)
            .execute()
        )
        filas = cast(list[dict[str, Any]], res.data or [])
        return filas[0] if filas else None

    def obtener_todos_los_resumenes(self) -> list[dict[str, Any]]:
        """Devuelve lista de objetos {'id': int, 'contenido': str} ordenados."""
        res = (
            self.supabase.table("resumenes")
            .select("id, contenido")
            .eq("session_id", self.session_id)
            .order("id", desc=False)
            .execute()
        )
        return cast(list[dict[str, Any]], res.data or [])
