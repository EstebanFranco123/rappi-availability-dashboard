import { getAvailabilitySummary } from "./dataService.js";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Cargar las variables del archivo .env
dotenv.config();


const app = express();
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = 3000;


const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Middlewares
app.use(cors());
app.use(express.json());


app.get("/api/health", (req, res) => {

    res.json({
        status: "OK",
        message: "Servidor funcionando correctamente"
    });

});

app.get("/api/data/summary", (req, res) => {

    try {

        const summary = getAvailabilitySummary();

        res.json(summary);

    } catch (error) {

        console.error("Error procesando CSV:", error);

        res.status(500).json({
            error: "No fue posible procesar los datos."
        });

    }

});
// Endpoint para el chatbot

app.post("/api/chat", async (req, res) => {

    try {

        // 1. Recibir la pregunta del usuario
        const { message } = req.body;

        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                error: "Debes escribir una pregunta válida."
            });
        }

      
        const statistics = getAvailabilitySummary();

        // 3. Crear las instrucciones para Gemini
        const systemInstruction = `
            Eres un asistente especializado en analizar
            datos de disponibilidad de tiendas de Rappi.

            Tu trabajo es responder preguntas utilizando
            exclusivamente las estadísticas proporcionadas.

            REGLAS:

            1. No inventes cifras ni estadísticas.
            2. Utiliza los datos proporcionados para responder.
            3. Si una pregunta no puede responderse con
               estos datos, indícalo claramente.
            4. Explica los resultados de manera sencilla.
            5. Responde siempre en español.
            6. Diferencia entre promedio, máximo, mínimo
               y variación.
            7. No confundas tiendas visibles con pedidos
               realizados o tiendas existentes.

            ESTADÍSTICAS DEL DATASET:

            ${JSON.stringify(statistics, null, 2)}
        `;

        // 4. Enviar pregunta e instrucciones a Gemini
        const response = await ai.interactions.create({

            model: "gemini-3.8-flash",

            system_instruction: systemInstruction,

            input: message

        });

      
        res.json({

            answer: response.output_text,

            data_source: "rappi_availability_combined.csv"

        });

    } catch (error) {

        console.error("Error en Gemini:", error);

        res.status(500).json({
            error: "No fue posible generar una respuesta."
        });

    }

});




// Mantener el servidor local para desarrollo
if (process.env.NODE_ENV !== "production") {
    app.listen(PORT, () => {
        console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
    });
}

// Exportar la aplicación para Vercel
export default app;

