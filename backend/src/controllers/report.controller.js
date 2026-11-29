import { vehicleIdSchema } from '../validators/vehicles.schema.js';
import { analyticsQuerySchema } from '../validators/analytics.schema.js';
import { getReportData } from '../services/report.service.js';
import { createReportPdf, findReportFont } from '../utils/report-pdf.js';

export async function downloadReport(req, res, next) {
  const id = vehicleIdSchema.safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Invalid vehicle ID' } });
  const period = analyticsQuerySchema.safeParse(req.query);
  if (!period.success) return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Invalid report date range' } });

  try {
    // Verify the font before sending any headers; missing font stays a normal 500 error.
    const fontPath = findReportFont();
    const data = await getReportData(req.userId, id.data, period.data);
    if (!data) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Vehicle not found' } });

    const pdf = createReportPdf(data, { fontPath });
    res.status(200);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="drivelog-report.pdf"',
      'Cache-Control': 'private, no-store',
    });
    pdf.on('error', error => {
      if (!res.headersSent) next(error);
      else res.destroy(error);
    });
    pdf.pipe(res);
    pdf.end();
  } catch (error) { next(error); }
}
