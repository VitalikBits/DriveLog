import { describe, expect, test } from '@jest/globals';
import { createFuelLogSchema } from '../src/validators/fuel.schema.js';
import { createServiceSchema } from '../src/validators/service.schema.js';
import { createVehicleSchema } from '../src/validators/vehicles.schema.js';

const fuel = { date:'2026-12-04', mileage:28100, liters:40, cost:3000, is_full_tank:true };
const service = { date:'2026-12-04', mileage:28100, category:'OTHER', parts_cost:300, labor_cost:0 };
const vehicle = { brand:'Toyota', model:'Camry', year:2022, fuel_type:'PETROL', initial_mileage:28100 };
describe('max mileage = 2,000,000 km', () => {
  for (const [label, schema, data, field] of [
    ['fuel', createFuelLogSchema, fuel, 'mileage'],
    ['service', createServiceSchema, service, 'mileage'],
    ['vehicle', createVehicleSchema, vehicle, 'initial_mileage'],
  ]) {
    test(`${label} accepts max and rejects larger values`, () => {
      expect(schema.safeParse({...data,[field]:2000000}).success).toBe(true);
      expect(schema.safeParse({...data,[field]:2000001}).success).toBe(false);
      expect(schema.safeParse({...data,[field]:214356798}).success).toBe(false);
    });
  }
});
