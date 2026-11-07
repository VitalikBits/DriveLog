/** Calculate full-to-full consumption on chronologically ordered fuel logs.
 * The first full tank is a baseline. Subsequent full tanks close an interval.
 * Partial fills contribute liters but do not produce a consumption reading.
 * A zero-distance interval is not measurable and resets the baseline.
 */
export function calculateFuelConsumption(logs) {
  let baselineMileage = null;
  let litersSinceBaseline = 0;
  return logs.map(log => {
    let consumption = null;
    if (baselineMileage !== null) litersSinceBaseline += Number(log.liters);
    if (log.isFullTank) {
      if (baselineMileage !== null && log.mileage > baselineMileage) {
        consumption = Math.round((litersSinceBaseline * 100 / (log.mileage - baselineMileage)) * 100) / 100;
      }
      baselineMileage = log.mileage;
      litersSinceBaseline = 0;
    }
    return { ...log, consumption_l_per_100km: consumption };
  });
}
