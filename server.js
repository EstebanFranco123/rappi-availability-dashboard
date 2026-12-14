import { getAvailabilitySummary } from "./dataService.js";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

// Cargar las variables del archivo .env
dotenv.config();

// Crear la aplicación Express
const app = express();

// Configurar el puerto
const PORT = 3000;

// Configurar Gemini
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Middlewares
app.use(cors());
app.use(express.json());

// Verificar que el servidor funciona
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

        const { message } = req.body;

        // Validar el mensaje recibido
        if (!message || !message.trim()) {

            return res.status(400).json({
                error: "Debes escribir una pregunta."
            });

        }

        // Enviar la pregunta a Gemini
        const response = await ai.interactions.create({

            model: "gemini-3.8-flash",

            input: message

        });

        // Devolver la respuesta al usuario
        res.json({

            answer: response.output_text

        });

    } catch (error) {

        console.error("Error en Gemini:", error);

        res.status(500).json({

            error: "No fue posible generar una respuesta."

        });

    }

});

// Iniciar el servidor
app.listen(PORT, () => {

    console.log(
        `Servidor ejecutándose en http://localhost:${PORT}`
    );

});
