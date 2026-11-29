import { apiClient } from '../api/client';

// Параметри звітного періоду
export interface ReportParams {
    from?: string;
    to?: string;
}

// Завантаження PDF-звіту автомобіля
export async function downloadVehicleReport(
    vehicleId: string,
    params: ReportParams = {}
): Promise<void> {
    const response = await apiClient.get<Blob>(
        `/vehicles/${vehicleId}/report`,
        {
            params,
            responseType: 'blob',
        }
    );

    // Перевіряємо, чи сервер повернув PDF
    const blob = response.data;

    if (blob.type !== 'application/pdf' || blob.size === 0) {
        throw new Error('Не вдалося отримати PDF-звіт');
    }

    // Створюємо тимчасове посилання на файл
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'drivelog-report.pdf';

    // Запускаємо завантаження
    document.body.appendChild(link);

    try {
        link.click();
    } finally {
        link.remove();

        // Звільняємо пам'ять після завантаження
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
}