/**
 * Chronological odometer guard across BOTH service and fuel records.
 * Current API contract additionally requires mileage >= vehicle.currentMileage;
 * this check does not relax that restriction.
 * Date is a UTC calendar day. Multiple readings on the same day have no
 * defined intra-day order, so only strictly earlier/later dates are compared.
 * Call inside the same transaction that creates the log and updates vehicle.
 */
export async function isMileageChronologicallyValid(tx, vehicleId, date, mileage) {
  const models = [tx.fuelLog, tx.serviceLog];
  for (const model of models) {
    const [prior, next] = await Promise.all([
      model.findFirst({
        where: { vehicleId, date: { lt: date } },
        orderBy: [{ mileage: 'desc' }, { date: 'desc' }],
        select: { mileage: true },
      }),
      model.findFirst({
        where: { vehicleId, date: { gt: date } },
        orderBy: [{ mileage: 'asc' }, { date: 'asc' }],
        select: { mileage: true },
      }),
    ]);
    if (prior && prior.mileage > mileage) return false;
    if (next && next.mileage < mileage) return false;
  }
  return true;
}

/**
 * Per-module date guard. Latest date in the SAME module only.
 * A matching calendar day is allowed; a past day is not.
 * A future date in the Europe/Kyiv calendar is never allowed.
 * `today` is injectable for deterministic tests.
 */
export async function isRecordDateChronologicallyValid(tx, vehicleId, date, module, today = new Date()) {
  if (module !== 'fuel' && module !== 'service') throw new Error('Invalid log module');
  const requestedDay = date.toISOString().slice(0, 10);
  const currentKyivDay = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(today);
  if (requestedDay > currentKyivDay) return false;
  const model = module === 'fuel' ? tx.fuelLog : tx.serviceLog;
  const last = await model.findFirst({
    where: { vehicleId },
    orderBy: { date: 'desc' },
    select: { date: true },
  });
  return last == null || requestedDay >= last.date.toISOString().slice(0, 10);
}
