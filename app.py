from flask import Flask, render_template, request, jsonify
from src.chat_manager import ChatManager

app = Flask(__name__)

# Instancia global del chat
chat = ChatManager()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/preguntar', methods=['POST'])
def preguntar():
    data = request.json
    mensaje_usuario = data.get('mensaje')
    if not mensaje_usuario:
        return jsonify({"error": "No hay mensaje"}), 400

    respuesta = chat.obtener_respuesta(mensaje_usuario)
    return jsonify({"respuesta": respuesta})

# --- NUEVAS RUTAS PARA LA MEMORIA ---

@app.route('/resumir', methods=['POST'])
def resumir():
    # Esta ruta activa el proceso de condensar el historial al 12%
    nuevo_resumen = chat.condensar_a_conceptos_base()
    return jsonify({
        "status": "success",
        "resumen": nuevo_resumen,
        "todos": chat.obtener_todos_los_resumenes()
    })

@app.route('/resumenes', methods=['GET'])
def obtener_resumenes():
    # Devuelve todos los resúmenes guardados hasta ahora
    return jsonify({"resumenes": chat.obtener_todos_los_resumenes()})

@app.route('/eliminar_resumen/<int:indice>', methods=['DELETE'])
def eliminar_resumen(indice):
    # Borra un resumen específico de la lista
    borrado = chat.eliminar_resumen(indice)
    if borrado:
        return jsonify({"status": "deleted", "item": borrado})
    return jsonify({"status": "error", "message": "No encontrado"}), 404

if __name__ == '__main__':
    app.run(debug=True)