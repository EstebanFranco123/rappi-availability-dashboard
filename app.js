//almacenamiento de datos
let allData = [];
let filteredData = [];
let availabilityChart = null;

//lectura del archivo csv
function loadData() {

    Papa.parse("data/rappi_availability_combined.csv", {

        download: true,
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,

        complete: function(results) {

            allData = results.data;

            allData = allData.filter(row =>
                row.timestamp &&
                row.visible_stores !== null &&
                row.visible_stores !== undefined &&
                Number.isFinite(Number(row.visible_stores)) &&
                !Number.isNaN(Date.parse(row.timestamp))
            );

            allData.sort((a, b) =>
                new Date(a.timestamp) - new Date(b.timestamp)
            );

            filteredData = [...allData];

            console.log("Registros cargados:", allData.length);

            initializeDashboard();
        },

        error: function(error) {

            console.error("Error leyendo el CSV:", error);

            alert("Error al cargar el archivo. Revisa la consola.");

            document.getElementById("recordCount").textContent =
                "Error al cargar el CSV. Revisa la consola del navegador.";
        }

    });

}

//Calculo de metricas

function calculateMetrics(data) {

    if (data.length === 0) {
        return null;
    }

    const values = data.map(row =>
        Number(row.visible_stores)
    );

    const average = values.reduce(
        (total, value) => total + value, 0
    ) / values.length;

    const maximum = Math.max(...values);
    const minimum = Math.min(...values);

    const latest = data[data.length - 1];

    return {
        latest: Number(latest.visible_stores),
        average: average,
        maximum: maximum,
        minimum: minimum
    };

}

//Actualizacion de metricas

function updateMetrics(data) {

    const metrics = calculateMetrics(data);

    if (!metrics) {

        document.getElementById("latestValue").textContent = "--";
        document.getElementById("averageValue").textContent = "--";
        document.getElementById("maxValue").textContent = "--";
        document.getElementById("minValue").textContent = "--";

        return;
    }

    const formatNumber = value =>
        new Intl.NumberFormat("es-CO", {
            maximumFractionDigits: 2
        }).format(value);

    document.getElementById("latestValue").textContent =
        formatNumber(metrics.latest);

    document.getElementById("averageValue").textContent =
        formatNumber(metrics.average);

    document.getElementById("maxValue").textContent =
        formatNumber(metrics.maximum);

    document.getElementById("minValue").textContent =
        formatNumber(metrics.minimum);
}

//Creacion del grafico

function updateChart(data) {

    const canvas = document.getElementById("availabilityChart");

    const maxPoints = 1200;

    const interval = Math.max(
        1,
        Math.ceil(data.length / maxPoints)
    );

    const chartData = data.filter((row, index) =>
        index % interval === 0 || index === data.length - 1
    );

    const labels = chartData.map(row =>
        new Date(row.timestamp).toLocaleString("es-CO")
    );

    const values = chartData.map(row =>
        Number(row.visible_stores)
    );

    if (availabilityChart) {
        availabilityChart.destroy();
    }

    availabilityChart = new Chart(canvas, {

        type: "line",

        data: {
            labels: labels,

            datasets: [{
                label: "Tiendas visibles",
                data: values,

                borderColor: "#ff441f",
                backgroundColor: "rgba(255, 68, 31, 0.10)",

                borderWidth: 2,
                pointRadius: 0,
                fill: true,
                tension: 0.2
            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {
                legend: {
                    display: true
                }
            },

            scales: {
                x: {
                    ticks: {
                        maxTicksLimit: 10
                    }
                },

                y: {
                    beginAtZero: false
                }
            }

        }

    });

}

// Actualizacion de la tabla

function updateTable(data) {

    const tableBody = document.getElementById("dataTable");

    tableBody.innerHTML = "";

    const recentRecords = data.slice(-100).reverse();

    recentRecords.forEach(row => {

        const tr = document.createElement("tr");

        const dateCell = document.createElement("td");
        const valueCell = document.createElement("td");

        dateCell.textContent =
            new Date(row.timestamp).toLocaleString("es-CO");

        valueCell.textContent =
            new Intl.NumberFormat("es-CO").format(
                Number(row.visible_stores)
            );

        tr.appendChild(dateCell);
        tr.appendChild(valueCell);

        tableBody.appendChild(tr);

    });

    document.getElementById("recordCount").textContent =
        `Mostrando ${recentRecords.length} de ${data.length} registros filtrados.`;

}

//Filros por fecha
function applyFilters() {

    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;

    if (startDate && endDate && startDate > endDate) {
        alert("La fecha inicial no puede ser posterior a la fecha final.");
        return;
    }

    filteredData = allData.filter(row => {

        const recordDate = new Date(row.timestamp)
            .toISOString()
            .slice(0, 10);

        const afterStart =
            !startDate || recordDate >= startDate;

        const beforeEnd =
            !endDate || recordDate <= endDate;

        return afterStart && beforeEnd;

    });

    console.log("Registros originales:", allData.length);
    console.log("Registros filtrados:", filteredData.length);

    initializeDashboard();
}

//Actualizacion del dashboard

function initializeDashboard() {

    updateMetrics(filteredData);
    updateChart(filteredData);
    updateTable(filteredData);

}

//Botones

document.getElementById("filterButton")
    .addEventListener("click", applyFilters);

document.getElementById("resetButton")
    .addEventListener("click", function() {

        document.getElementById("startDate").value = "";
        document.getElementById("endDate").value = "";

        filteredData = [...allData];

        initializeDashboard();

    });

//IA

// Dirección del backend de Node.js.
const API_URL = "http://localhost:3000/api/chat";

// Elementos del chatbot.
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");
const sendChatButton = document.getElementById("sendChatButton");

// Agregar mensajes a la conversación.
function addChatMessage(message, sender) {

    const messageContainer = document.createElement("div");
    messageContainer.classList.add("chat-message", sender);

    const senderName = document.createElement("strong");

    senderName.textContent =
        sender === "user" ? "Tú" : "Gemini";

    const messageText = document.createElement("p");

   
    messageText.textContent = message;

    messageContainer.appendChild(senderName);
    messageContainer.appendChild(messageText);

    chatMessages.appendChild(messageContainer);

   
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return messageContainer;
}

// Enviar pregunta al backend.
async function sendMessage(message) {

    addChatMessage(message, "user");

    chatInput.value = "";
    chatInput.disabled = true;
    sendChatButton.disabled = true;
    sendChatButton.textContent = "Consultando...";

    const loadingMessage = addChatMessage(
        "Analizando los datos de disponibilidad...",
        "assistant"
    );

    try {

        const response = await fetch(API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: message
            })

        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Error al consultar el asistente."
            );
        }

       
        loadingMessage.remove();

        addChatMessage(
            result.answer || "No se recibió una respuesta de Gemini.",
            "assistant"
        );

        console.log("Fuente de datos:", result.data_source);

    } catch (error) {

        console.error("Error en el chatbot:", error);

        loadingMessage.remove();

        addChatMessage(
            "No fue posible comunicarse con el asistente. " +
            "Verifica que el servidor Node.js esté ejecutándose. " +
            "Detalle: " + error.message,
            "assistant"
        );

    } finally {

        chatInput.disabled = false;
        sendChatButton.disabled = false;
        sendChatButton.textContent = "Enviar";

        chatInput.focus();

    }

}


chatForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const message = chatInput.value.trim();

    if (!message) {
        return;
    }

    sendMessage(message);

});

// Preguntas sugeridas.
document.querySelectorAll(".suggestion-btn")
    .forEach(button => {

        button.addEventListener("click", function() {

            const question = this.dataset.question;

            if (question && !chatInput.disabled) {
                sendMessage(question);
            }

        });

    });



loadData();
