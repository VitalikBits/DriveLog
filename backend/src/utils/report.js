import { Prisma } from '@prisma/client';
import { calculateFuelConsumption } from './fuel-consumption.js';
import { calculateMaintenanceStatus } from './maintenance.js';

const decimal = value => new Prisma.Decimal(value ?? 0);
export const formatReportDate = value => value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
export const displayDate = value => {
  if (!value) return '—';
  const [y, m, d] = formatReportDate(value).split('-');
  return `${d}.${m}.${y}`;
};
export const formatMoney = value => `${decimal(value).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP).toFixed(2)} грн`;
export const formatMileage = value => value == null ? '—' : `${Number(value).toLocaleString('uk-UA')} км`;
export const buildReportTitle = v => `${v.brand} ${v.model} (${v.year})`;
export const reportPeriod = ({ from, to } = {}) => from || to ? `${from ?? 'початок обліку'} — ${to ?? 'сьогодні'}` : 'За весь час';
const categories = { OIL:'Олива', BRAKES:'Гальма', SUSPENSION:'Підвіска', PARTS:'Запчастини', LABOR:'Роботи', OTHER:'Інше' };

/** All monthly spend belongs to the selected period. If there are > 8 months,
 *  consecutive months are grouped into 8 chronological buckets. */
export function expenseBuckets(fuelLogs, serviceLogs, maxBuckets = 8) {
  const byMonth = new Map();
  const add = (date, key, cost) => {
    const month = formatReportDate(date).slice(0, 7);
    const row = byMonth.get(month) ?? { month, fuel: decimal(0), service: decimal(0) };
    row[key] = row[key].plus(cost ?? 0);
    byMonth.set(month, row);
  };
  fuelLogs.forEach(log => add(log.date, 'fuel', log.cost));
  serviceLogs.forEach(log => add(log.date, 'service', decimal(log.partsCost).plus(log.laborCost)));
  const months = [...byMonth.values()].sort((a, b) => a.month.localeCompare(b.month));
  if (!months.length) return [];
  const size = Math.ceil(months.length / maxBuckets);
  const rows = [];
  for (let i=0; i<months.length; i+=size) {
    const segment = months.slice(i, i+size);
    const first = segment[0].month, last = segment.at(-1).month;
    rows.push({
      label: first === last ? first.slice(5) + '.' + first.slice(2,4) : `${first.slice(5)}.${first.slice(2,4)}–${last.slice(5)}.${last.slice(2,4)}`,
      fuel: segment.reduce((sum, x) => sum.plus(x.fuel), decimal(0)).toNumber(),
      service: segment.reduce((sum, x) => sum.plus(x.service), decimal(0)).toNumber(),
    });
  }
  return rows;
}

/** Same full-to-full logic as fuel history. For ELECTRIC, recorded quantities
 *  are treated as kWh ONLY if the team agrees on the legacy `liters` field
 *  convention and `isFullTank` means full charge. */
export function averageEnergyConsumption(logs, fuelType) {
  if (!logs.length) return null;
  const prepared = [...logs].sort((a,b) => new Date(a.date)-new Date(b.date) || a.mileage-b.mileage)
    .map(log => ({ mileage: log.mileage, liters: log.liters, isFullTank: log.isFullTank }));
  const values = calculateFuelConsumption(prepared)
    .map(x => x.consumption_l_per_100km).filter(x => Number.isFinite(x) && x > 0);
  if (!values.length) return null;
  return decimal(values.reduce((sum, n) => sum.plus(n), decimal(0)))
    .div(values.length).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP).toNumber();
}

export function normalizeReportData({ vehicle, fuelLogs, serviceLogs, analytics, period, lastService = null, lastResetMileage = null, generatedAt = new Date() }) {
  const electric = vehicle.fuelType === 'ELECTRIC';
  const maintenance = calculateMaintenanceStatus({
    initialMileage: vehicle.initialMileage ?? vehicle.currentMileage,
    currentMileage: vehicle.currentMileage,
    lastMaintenanceMileage: lastResetMileage,
  });
  const fuelCost = decimal(analytics.fuel_cost), laborCost = decimal(analytics.service_cost), partsCost = decimal(analytics.parts_cost);
  const serviceCost = laborCost.plus(partsCost);
  const total = fuelCost.plus(serviceCost);
  const fuelLabel = electric ? 'Заряджання' : 'Пальне';
  const energyUnit = electric ? 'кВт·год/100 км' : 'л/100 км';
  const consumption = averageEnergyConsumption(fuelLogs, vehicle.fuelType);
  const services = [...serviceLogs].sort((a,b) => new Date(b.date)-new Date(a.date) || b.mileage-a.mileage || String(b.id??'').localeCompare(String(a.id??'')));
  return {
    vehicle: buildReportTitle(vehicle),
    car: { brand: vehicle.brand, model: vehicle.model, year: vehicle.year, fuelType: vehicle.fuelType, currentMileage: vehicle.currentMileage },
    period: reportPeriod(period), periodFilter: period,
    createdAt: generatedAt,
    currentMileage: vehicle.currentMileage,
    maintenance,
    lastServiceDate: lastService?.date ?? null,
    fuelLabel, energyUnit, consumption,
    summary: [
      ['Загальні витрати', formatMoney(total)],
      [fuelLabel, formatMoney(fuelCost)],
      ['Робота СТО', formatMoney(laborCost)],
      ['Запчастини', formatMoney(partsCost)],
      ['Вартість 1 км', analytics.cost_per_km == null ? 'Недостатньо даних' : formatMoney(analytics.cost_per_km)],
    ],
    totals: { total: total.toNumber(), fuel: fuelCost.toNumber(), service: serviceCost.toNumber(), labor: laborCost.toNumber(), parts: partsCost.toNumber(), costPerKm: analytics.cost_per_km },
    expenseBuckets: expenseBuckets(fuelLogs, serviceLogs),
    fuelLogs: fuelLogs.map(log => ({
      date: formatReportDate(log.date), mileage: log.mileage,
      details: `${decimal(log.liters).toString()} ${electric ? 'кВт·год' : 'л'} · ${log.station || (electric ? 'Місце заряджання не зазначене' : 'АЗС не зазначена')}${log.isFullTank ? (electric ? ' · повний заряд' : ' · повний бак') : ''}`,
      amount: formatMoney(log.cost),
    })),
    serviceLogs: services.map(log => ({
      date: formatReportDate(log.date), mileage: log.mileage,
      category: log.category,
      categoryLabel: categories[log.category] ?? log.category,
      description: log.description || 'Без опису',
      serviceLocation: log.serviceLocation || 'Не зазначено',
      partsCost: formatMoney(log.partsCost),
      laborCost: formatMoney(log.laborCost),
      details: `${log.category} · ${log.description || 'Без опису'}${log.serviceLocation ? ` · ${log.serviceLocation}` : ''}`,
      amount: formatMoney(decimal(log.partsCost).plus(log.laborCost)),
    })),
  };
}
