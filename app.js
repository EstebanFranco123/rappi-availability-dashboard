// Almacenamiento de datos

let allData = [];

let filteredData = [];


let availabilityChart = null;

//funciones de lectura de archivo csv

function loadData() {

    Papa.parse("data/rappi_availability_combined.csv", {

        download: true,

        header: true,

        dynamicTyping: true,

        skipEmptyLines: true,

        complete: function(results) {

            // Guardamos los registros obtenidos.
            allData = results.data;

            // Eliminamos registros que no tengan información válida.
            allData = allData.filter(row =>
                row.timestamp &&
                row.visible_stores !== null &&
                row.visible_stores !== undefined &&
                Number.isFinite(Number(row.visible_stores)) &&
                !Number.isNaN(Date.parse(row.timestamp))
            );

            // Ordenamos los registros cronológicamente.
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

// calculo de las metricas

function calculateMetrics(data) {

    // Evitamos calcular sobre un conjunto vacío.
    if (data.length === 0) {
        return null;
    }

    // Obtenemos los valores numéricos.
    const values = data.map(row =>
        Number(row.visible_stores)
    );

    // Calculamos el promedio.
    const average = values.reduce(
        (total, value) => total + value, 0
    ) / values.length;

   const maximum = values.reduce(
    (max, value) => Math.max(max, value)
);

const minimum = values.reduce(
    (min, value) => Math.min(min, value)
);

    // Obtenemos el último registro.
    const latest = data[data.length - 1];

    return {
        latest: Number(latest.visible_stores),
        average: average,
        maximum: maximum,
        minimum: minimum
    };

}


// Actualizacion de tarjetas

function updateMetrics(data) {

    const metrics = calculateMetrics(data);

    // Si no existen datos, mostramos guiones.
    if (!metrics) {

        document.getElementById("latestValue").textContent = "--";
        document.getElementById("averageValue").textContent = "--";
        document.getElementById("maxValue").textContent = "--";
        document.getElementById("minValue").textContent = "--";

        return;
    }

    // Formateamos los números.
    const formatNumber = value =>
        new Intl.NumberFormat("es-CO", {
            maximumFractionDigits: 2
        }).format(value);

    // Actualizamos el contenido HTML.
    document.getElementById("latestValue").textContent =
        formatNumber(metrics.latest);

    document.getElementById("averageValue").textContent =
        formatNumber(metrics.average);

    document.getElementById("maxValue").textContent =
        formatNumber(metrics.maximum);

    document.getElementById("minValue").textContent =
        formatNumber(metrics.minimum);
}

// Creacion del grafico

function updateChart(data) {

    const canvas = document.getElementById("availabilityChart");

    // Reducimos los puntos mostrados para mejorar rendimiento.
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

    // Si ya existe un gráfico, lo destruimos antes de crear otro.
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


// Actualizacion de nuetra tabla 

function updateTable(data) {

    const tableBody = document.getElementById("dataTable");

    // Limpiamos el contenido anterior.
    tableBody.innerHTML = "";

    // Seleccionamos los últimos 100 registros.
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


// Filtrar registros


function applyFilters() {

    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;

    console.log("Fecha inicial:", startDate);
    console.log("Fecha final:", endDate);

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



// Actualizacion de dashboard
function initializeDashboard() {

    updateMetrics(filteredData);

    updateChart(filteredData);

    updateTable(filteredData);

}


// botones

// Botón para aplicar filtros.
document.getElementById("filterButton")
    .addEventListener("click", applyFilters);

// Botón para limpiar filtros.
document.getElementById("resetButton")
    .addEventListener("click", function() {

        document.getElementById("startDate").value = "";
        document.getElementById("endDate").value = "";

        filteredData = [...allData];

        initializeDashboard();

    });


loadData();

