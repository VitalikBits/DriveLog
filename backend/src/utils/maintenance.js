/** Pure mileage-based maintenance countdown. No DB access. */
export const MAINTENANCE_INTERVAL_KM = 10000;

export function calculateMaintenanceStatus({ initialMileage, currentMileage, lastMaintenanceMileage = null }) {
  const baseline = lastMaintenanceMileage ?? initialMileage;
  const remaining = baseline + MAINTENANCE_INTERVAL_KM - currentMileage;

  return {
    current_mileage: currentMileage,
    last_maintenance_mileage: lastMaintenanceMileage,
    interval_km: MAINTENANCE_INTERVAL_KM,
    // Zero means due now or overdue; never show a negative distance to a future service.
    km_until_next_service: Math.max(0, remaining),
    needs_service: remaining <= 0,
  };
}
