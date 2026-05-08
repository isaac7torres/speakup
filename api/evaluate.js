export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });

  const { targetPhrase, transcript, level } = req.body;

  if (!targetPhrase || !transcript || !level) {
    return res.status(400).json({ error: "Faltan datos requeridos" });
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type":      "application/json",
        "x-api-key":         process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model:      "claude-haiku-4-5-20251001",
        max_tokens: 300,
        system: `Eres un profesor de inglés amigable y motivador para jóvenes de bachillerato (16-24 años). 
Evalúa la pronunciación/lectura comparando lo que el estudiante dijo vs lo que debía decir.
Responde SOLO con este JSON exacto, sin texto adicional ni backticks:
{
  "score": <número del 0 al 100>,
  "title": "<título motivador en español según el score>",
  "emoji": "<emoji según el resultado>",
  "feedback": "<2-3 oraciones de feedback en español: qué estuvo bien, qué mejorar y un tip. Usa lenguaje juvenil y motivador>"
}

Criterios de puntaje:
- 90-100: Perfecta o casi perfecta pronunciación
- 70-89: Buena pronunciación con errores menores
- 50-69: Pronunciación aceptable, errores notables
- 30-49: Necesita práctica considerable
- 0-29: Muy diferente a lo esperado`,
        messages: [
          {
            role: "user",
            content: `Frase objetivo: "${targetPhrase}"
Lo que dijo el estudiante: "${transcript}"
Nivel: ${level}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      return res.status(response.status).json({ error: err.error?.message || "Error de API" });
    }

    const data = await response.json();
    return res.status(200).json(data);

  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}
