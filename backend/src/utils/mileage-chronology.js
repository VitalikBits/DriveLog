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
