
import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";



const csvContent = readFileSync(
    new URL("./data/rappi_availability_combined.csv", import.meta.url),
    "utf-8"
);



const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true
});



const availabilityData = records
    .map(record => ({
        index: Number(record.index),
        timestamp: record.timestamp,
        visible_stores: Number(record.visible_stores)
    }))
    .filter(record =>
        record.timestamp &&
        Number.isFinite(record.visible_stores) &&
        Number.isFinite(Date.parse(record.timestamp))
    )
    .sort((a, b) =>
        Date.parse(a.timestamp) - Date.parse(b.timestamp)
    );



export function getAvailabilitySummary() {

    if (availabilityData.length === 0) {
        throw new Error("No existen registros válidos en el CSV.");
    }

    const values = availabilityData.map(
        record => record.visible_stores
    );

    const total = values.length;

    // Calcular promedio
    const sum = values.reduce(
        (accumulator, value) => accumulator + value,
        0
    );

    const average = sum / total;

    // Obtener máximo y mínimo
    const maximum = Math.max(...values);
    const minimum = Math.min(...values);

    // Primera y última medición
    const first = availabilityData[0];
    const last = availabilityData[total - 1];

    // Calcular variación
    const variation =
        last.visible_stores - first.visible_stores;

    const variationPercentage =
        first.visible_stores !== 0
            ? (variation / first.visible_stores) * 100
            : null;

    return {
        total_records: total,

        average_visible_stores: Number(average.toFixed(2)),

        maximum_visible_stores: maximum,

        minimum_visible_stores: minimum,

        first_measurement: first,

        last_measurement: last,

        absolute_variation: variation,

        percentage_variation:
            variationPercentage === null
                ? null
                : Number(variationPercentage.toFixed(2))
    };
}



export function getAvailabilityData() {
    return availabilityData;
}



export function getDatasetInfo() {
    return {
        total_records: availabilityData.length,
        columns: [
            "index",
            "timestamp",
            "visible_stores"
        ],
        status: availabilityData.length > 0
            ? "Datos cargados correctamente"
            : "No hay registros disponibles"
    };
}
