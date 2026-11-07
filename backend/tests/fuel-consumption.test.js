
import { test, expect } from '@jest/globals';
import { calculateFuelConsumption } from '../src/utils/fuel-consumption.js';

// Допоміжна функція для створення тестових заправок
const f = (mileage, liters, isFullTank) => ({
  mileage,
  liters,
  isFullTank
});

// Тест 1: Повні заправки з проміжною частковою
test('full-to-full with partial refill', () => {
  const logs = [
    f(100000, 40, true),
    f(100200, 15, false),
    f(100500, 25, true)
  ];

  const result = calculateFuelConsumption(logs);

  expect(result.map(x => x.consumption_l_per_100km))
    .toEqual([null, null, 8]);
});

// Тест 2: Недостатньо повних заправок
test('insufficient full fills', () => {
  const logs = [
    f(100, 10, false),
    f(200, 20, true)
  ];

  const result = calculateFuelConsumption(logs);

  expect(result.map(x => x.consumption_l_per_100km))
    .toEqual([null, null]);
});

// Тест 3: Нульова відстань між заправками
test('zero distance does not divide by zero', () => {
  const logs = [
    f(100, 10, true),
    f(100, 5, true),
    f(200, 8, true)
  ];

  const result = calculateFuelConsumption(logs);

  expect(result.map(x => x.consumption_l_per_100km))
    .toEqual([null, null, 8]);
});

// Тест 4: Дві послідовні повні заправки
test('successive full fills', () => {
  const logs = [
    f(100, 20, true),
    f(300, 12, true)
  ];

  const result = calculateFuelConsumption(logs);

  expect(result.map(x => x.consumption_l_per_100km))
    .toEqual([null, 6]);
});
