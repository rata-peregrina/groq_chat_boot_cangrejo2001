import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(
    api_key=os.getenv("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
)

try:
    print("🤖 Consultando a Qwen 3.8 27B...")
    response = client.chat.completions.create(
        messages=[{"role": "user", "content": "¿Quién decidió agregar un día más cada cuatro años?"}],
        model="qwen/qwen3.8-27b",
        max_tokens=512,
    )
    print("\n✅ IA dice:", response.choices[0].message.content)
except Exception as e:
    print(f"\n❌ Error: {e}")
