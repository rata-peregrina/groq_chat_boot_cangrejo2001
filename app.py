import os
from functools import wraps
from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from dotenv import load_dotenv
from src.chat_manager import ChatManager

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "dev-secret-key-cambiame-en-vercel")

chat = ChatManager()

def login_requerido(f):
    @wraps(f)
    def decorador(*args, **kwargs):
        if not session.get("user_id"):
            if request.is_json or request.path in ("/preguntar", "/resumir", "/resumenes") or request.path.startswith("/eliminar_resumen"):
                return jsonify({"error": "No autorizado"}), 401
            return redirect(url_for("login"))
        return f(*args, **kwargs)
    return decorador

@app.route('/login')
def login():
    if session.get("user_id"):
        return redirect(url_for("index"))
    return render_template('login.html')

@app.route('/auth/callback', methods=['POST'])
def auth_callback():
    data = request.get_json() or {}
    token = data.get("access_token")
    if not token:
        return jsonify({"error": "Token faltante"}), 400
    try:
        user_res = chat.supabase.auth.get_user(token)
        if user_res and user_res.user:
            session["user_id"] = user_res.user.id
            session["user_email"] = user_res.user.email
            return jsonify({"status": "ok"})
    except Exception as e:
        return jsonify({"error": str(e)}), 401
    return jsonify({"error": "Token inválido"}), 401

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for("login"))

@app.route('/')
@login_requerido
def index():
    return render_template('index.html')

@app.route('/preguntar', methods=['POST'])
@login_requerido
def preguntar():
    data = request.json
    mensaje_usuario = data.get('mensaje')
    if not mensaje_usuario:
        return jsonify({"error": "No hay mensaje"}), 400
    respuesta = chat.obtener_respuesta(mensaje_usuario)
    return jsonify({"respuesta": respuesta})

@app.route('/resumir', methods=['POST'])
@login_requerido
def resumir():
    nuevo_resumen = chat.condensar_a_conceptos_base()
    return jsonify({
        "status": "success",
        "resumen": nuevo_resumen,
        "todos": chat.obtener_todos_los_resumenes()
    })

@app.route('/resumenes', methods=['GET'])
@login_requerido
def obtener_resumenes():
    return jsonify({"resumenes": chat.obtener_todos_los_resumenes()})

@app.route('/eliminar_resumen/<int:indice>', methods=['DELETE'])
@login_requerido
def eliminar_resumen(indice):
    borrado = chat.eliminar_resumen(indice)
    if borrado:
        return jsonify({"status": "deleted", "item": borrado})
    return jsonify({"status": "error", "message": "No encontrado"}), 404

if __name__ == '__main__':
    app.run(debug=True)
