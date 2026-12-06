import type { VehicleInput } from '../../types/vehicle.types';
import React, { useState, useEffect } from 'react';
import { ChevronDown, Plus, Check, Fuel, Wrench, BarChart2, Car } from 'lucide-react';
import { VehicleCard } from './VehicleCard';
import { VehicleStats } from './VehicleStats';
import { AddEditVehicleModal } from './AddEditVehicleModal';
import { vehicleService } from '../../services/vehicleService';
import { fuelService } from '../../services/fuelService';
import { serviceService } from '../../services/serviceService';
import type {
  MaintenanceStatus,
  ServiceLog
} from '../../types/service.types';
import styles from './GaragePage.module.css';

interface GaragePageProps {
  cars?: any[];
  setCars?: React.Dispatch<React.SetStateAction<any[]>>;
  selectedCarId?: string | null;
  setSelectedCarId?: React.Dispatch<React.SetStateAction<string | null>>;
  primaryCarId: string | null;
  setPrimaryCarId: React.Dispatch<React.SetStateAction<string | null>>;
}

export const GaragePage: React.FC<GaragePageProps> = ({
  cars: externalCars,
  setCars: externalSetCars,
  selectedCarId: externalSelectedId,
  setSelectedCarId: externalSetSelectedId,
  primaryCarId,
  setPrimaryCarId,
}) => {
  const [localCars, setLocalCars] = useState<any[]>([]);
  const [localSelectedId, setLocalSelectedId] = useState<any>(null);

  // Стан для заправок поточного авто, щоб виводити реальну статистику
  const [refuelData, setRefuelData] = useState<{
    vehicleId: string;
    logs: any[];
  } | null>(null);

  const [isRefuelsLoading, setIsRefuelsLoading] = useState(false);
  const [refuelsError, setRefuelsError] = useState(false);

  // Стан технічного обслуговування автомобіля
  const [maintenanceData, setMaintenanceData] = useState<{
    vehicleId: string;
    status: MaintenanceStatus | null;
    hasServiceLogs: boolean;
    serviceLogs: ServiceLog[];
  } | null>(null);

  const [isMaintenanceLoading, setIsMaintenanceLoading] = useState(false);
  const [maintenanceError, setMaintenanceError] = useState(false);

  const cars = externalCars !== undefined ? externalCars : localCars;
  const setCars = externalSetCars !== undefined ? externalSetCars : setLocalCars;
  const selectedCarId = externalSelectedId !== undefined ? externalSelectedId : localSelectedId;
  const setSelectedCarId = externalSetSelectedId !== undefined ? externalSetSelectedId : setLocalSelectedId;

  const [isCarDropdownOpen, setIsCarDropdownOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Завантаження автомобілів з бекенду при монтуванні сторінки


  const currentCar = cars.find(c => String(c.id) === String(selectedCarId)) || cars[0];

  const currentVehicleId = currentCar ? String(currentCar.id) : null;
  const currentVehicleMileage = currentCar?.current_mileage;

  // Завантаження заправок поточного автомобіля
  useEffect(() => {
    let cancelled = false;

    setRefuelData(null);
    setRefuelsError(false);

    if (!currentVehicleId) {
      setIsRefuelsLoading(false);
      return;
    }

    setIsRefuelsLoading(true);

    const fetchRefuelsForStats = async () => {
      try {
        const logs = await fuelService.getFuelLogs(currentVehicleId);

        if (!cancelled) {
          setRefuelData({
            vehicleId: currentVehicleId,
            logs
          });
        }
      } catch (error) {
        if (!cancelled) {
          console.error(
            'Помилка при завантаженні заправок для статистики:',
            error
          );

          setRefuelsError(true);
        }
      } finally {
        if (!cancelled) {
          setIsRefuelsLoading(false);
        }
      }
    };

    fetchRefuelsForStats();

    return () => {
      cancelled = true;
    };
  }, [currentVehicleId, currentVehicleMileage]);

  // Використовуємо лише заправки поточного автомобіля
  const carRefuels =
    refuelData?.vehicleId === currentVehicleId
      ? refuelData.logs
      : [];

  // Завантаження статистики ТО для поточного автомобіля
  useEffect(() => {
    let cancelled = false;

    setMaintenanceData(null);
    setMaintenanceError(false);

    if (!currentVehicleId) {
      setIsMaintenanceLoading(false);
      return;
    }

    setIsMaintenanceLoading(true);

    const fetchMaintenanceForStats = async () => {
      try {
        const [status, logs] = await Promise.all([
          serviceService.getMaintenanceStatus(currentVehicleId),
          serviceService.getServiceLogs(currentVehicleId)
        ]);

        if (!cancelled) {
          setMaintenanceData({
            vehicleId: currentVehicleId,
            status,
            hasServiceLogs: logs.length > 0,
            serviceLogs: logs
          });
        }
      } catch (error) {
        if (!cancelled) {
          console.error(
            'Помилка при завантаженні статистики ТО:',
            error
          );

          setMaintenanceError(true);
        }
      } finally {
        if (!cancelled) {
          setIsMaintenanceLoading(false);
        }
      }
    };

    fetchMaintenanceForStats();

    return () => {
      cancelled = true;
    };
  }, [currentVehicleId, currentVehicleMileage]);

  const currentMaintenance =
    maintenanceData?.vehicleId === currentVehicleId &&
      maintenanceData?.hasServiceLogs
      ? maintenanceData.status
      : null;

  // Розрахунок статистики на основі реальних заправок
  const refuelsCount = carRefuels.length;

  const currentMonthIdx = new Date().getMonth();
  const currentYear = new Date().getFullYear();


  // Сума витрат на пальне за поточний місяць
  // Перевірка належності запису до поточного місяця
  const isCurrentMonth = (date: string) => {
    if (!date) return false;

    const [year, month] = date
      .slice(0, 10)
      .split('-')
      .map(Number);

    return year === currentYear &&
      month === currentMonthIdx + 1;
  };

  // Заправки або зарядки за поточний місяць
  const monthlyRefuels = carRefuels.filter(item =>
    isCurrentMonth(item.date)
  );

  // Записи обслуговування лише поточного автомобіля
  const currentServiceLogs =
    maintenanceData?.vehicleId === currentVehicleId
      ? maintenanceData.serviceLogs
      : [];

  // Записи обслуговування за поточний місяць
  const monthlyServiceLogs = currentServiceLogs.filter(item =>
    isCurrentMonth(item.date)
  );

  // Витрати на пальне або електроенергію
  const fuelSpentThisMonth = monthlyRefuels.reduce(
    (sum, item) => sum + Number(item.cost || 0),
    0
  );

  // Витрати на запчастини та сервісні роботи
  const serviceSpentThisMonth = monthlyServiceLogs.reduce(
    (sum, item) => sum + Number(item.total_cost || 0),
    0
  );

  // Загальні витрати автомобіля за поточний місяць
  const totalSpentThisMonth =
    Math.round(
      (fuelSpentThisMonth + serviceSpentThisMonth) * 100
    ) / 100;

  // Наявність записів за поточний місяць
  const hasMonthlyExpenses =
    monthlyRefuels.length > 0 ||
    monthlyServiceLogs.length > 0;

  // Сортування заправок за датою та пробігом
  const sortedRefuels = [...carRefuels].sort((a, b) => {
    return (
      b.date.localeCompare(a.date) ||
      Number(b.mileage) - Number(a.mileage)
    );
  });

  const lastRefuel = sortedRefuels.length > 0 ? sortedRefuels[0] : null;

  const isElectricCar = currentCar?.fuel_type === 'ELECTRIC';

  const lastRefuelInfo = lastRefuel
    ? `${Number(lastRefuel.liters).toLocaleString('uk-UA')} ${isElectricCar ? 'кВт·год' : 'л'} • ${Number(lastRefuel.cost).toLocaleString('uk-UA')} грн`
    : undefined;



  const handleAddCar = async (newCarData: any) => {
    const fuelTypeMap: Record<string, VehicleInput['fuel_type']> = {
      'Бензин': 'PETROL',
      'Дизель': 'DIESEL',
      'Газ / Бензин': 'LPG',
      'Електро': 'ELECTRIC',
      'Гібрид': 'HYBRID',
    };


    const payload: VehicleInput = {
      brand: newCarData.brand.trim(),
      model: newCarData.model.trim(),
      year: Number(newCarData.year),
      fuel_type: fuelTypeMap[newCarData.fuelType],
      engine_volume: Number(
        String(newCarData.engineVolume).replace(',', '.')
      ),
      initial_mileage: Number(newCarData.mileage),

      // Постійне посилання на фотографію з Cloudinary
      photo_url: newCarData.imageUrl || null,
    };


    const createdCar = await vehicleService.createVehicle(payload);

    const updatedCars = [...cars, createdCar];

    setCars(updatedCars);
    setSelectedCarId(String(createdCar.id));
  };


  const handleEditCar = async (updatedData: any) => {
    if (!selectedCarId) {
      throw new Error('Автомобіль не вибрано');
    }

    const fuelTypes: Record<string, string> = {
      'Бензин': 'PETROL',
      'Дизель': 'DIESEL',
      'Газ / Бензин': 'LPG',
      'Електро': 'ELECTRIC',
      'Гібрид': 'HYBRID',
    };


    const requestData = {
      brand: updatedData.brand,
      model: updatedData.model,
      year: Number(updatedData.year),
      fuel_type: fuelTypes[updatedData.fuelType],
      engine_volume: Number(
        String(updatedData.engineVolume).replace(',', '.')
      ),

      // Зберігаємо нову або вже наявну фотографію
      photo_url: updatedData.imageUrl || null,
    };


    try {
      const updatedCar = await vehicleService.updateVehicle(
        String(selectedCarId),
        requestData as any
      );

      setCars(prevCars =>
        prevCars.map(car =>
          String(car.id) === String(selectedCarId)
            ? updatedCar
            : car
        )
      );
    } catch (error) {
      console.error('Помилка при оновленні автомобіля:', error);
      throw error;
    }
  };


  const handleDeleteCar = async (id: string | number) => {
    const carId = String(id);

    const carToDelete = cars.find(
      car => String(car.id) === carId
    );

    if (!carToDelete) return;

    const confirmed = window.confirm(
      `Ви впевнені, що хочете видалити ${carToDelete.brand} ${carToDelete.model}?\n\n` +
      'Ця дія може призвести до втрати пов’язаних даних автомобіля.'
    );

    if (!confirmed) return;

    try {
      await vehicleService.deleteVehicle(carId);

      const updatedCars = cars.filter(
        car => String(car.id) !== carId
      );

      setCars(updatedCars);

      // Змінюємо вибране авто, тільки якщо видалили саме його
      if (String(selectedCarId) === carId) {
        setSelectedCarId(
          updatedCars.length > 0
            ? String(updatedCars[0].id)
            : null
        );
      }

      // Якщо видалили основне авто, прибираємо його статус
      if (String(primaryCarId) === carId) {
        setPrimaryCarId(null);
      }

    } catch (error) {
      console.error('Помилка при видаленні автомобіля:', error);

      window.alert(
        'Не вдалося видалити автомобіль. Спробуйте ще раз.'
      );
    }
  };

  const handleMakePrimary = (carId: string | number) => {
    setPrimaryCarId(String(carId));
  };


  return (
    <div className={styles.pageContainer}>
      <div className={styles.contentWrapper}>

        {cars.length === 0 ? (
          /* СТАН 1: ПУСТИЙ ГАРАЖ */
          <div className={styles.emptyContainer}>
            <div className={styles.pageHeader}>
              <h1 className={styles.pageTitle}>Гараж</h1>
              <p className={styles.pageSubtitle}>Ваш центр керування автомобілями</p>
            </div>

            <div className={styles.emptyTopBanner}>
              <h2>Вітаємо в DriveLog!</h2>
              <p>Відстежуйте кожні витрати на авто - паливо, сервіс, страхування та багато іншого в одному місці.</p>
            </div>

            <div className={styles.emptyHeroSection}>
              <div className={styles.emptyCarIcon}>
                <Car size={36} />
              </div>
              <h3>Автомобілів не знайдено</h3>
              <p>Додайте свій перший автомобіль, щоб почати ведення обліку.</p>
              <button className={styles.emptyAddBtn} onClick={() => setIsAddModalOpen(true)}>
                <Plus size={16} /> Додати авто
              </button>
            </div>

            <div className={styles.emptyFeaturesRow}>
              <div className={styles.featureCard}>
                <div className={styles.featureIconWrapper}>
                  <Fuel size={20} />
                </div>
                <div>
                  <h4>Контроль пального</h4>
                  <p>Фіксуйте кожну заправку та розхід.</p>
                </div>
              </div>

              <div className={styles.featureCard}>
                <div className={styles.featureIconWrapper}>
                  <Wrench size={20} />
                </div>
                <div>
                  <h4>Нагадування про ТО</h4>
                  <p>Не пропускайте заміну мастила та техогляд.</p>
                </div>
              </div>

              <div className={styles.featureCard}>
                <div className={styles.featureIconWrapper}>
                  <BarChart2 size={20} />
                </div>
                <div>
                  <h4>Наочні звіти</h4>
                  <p>Аналізуйте графіки витрат за будь-який період.</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* СТАН 2: ЗАПОВНЕНИЙ ГАРАЖ */
          <div className={styles.filledContainer}>
            <div className={styles.pageHeader}>
              <h1 className={styles.pageTitle}>Гараж</h1>
              <p className={styles.pageSubtitle}>Ваш центр керування автомобілями</p>
            </div>

            <div className={styles.topBar}>
              <div className={styles.dropdownContainer}>
                <button
                  className={styles.carDropdown}
                  onClick={() => setIsCarDropdownOpen(!isCarDropdownOpen)}
                >
                  <span>{currentCar ? `${currentCar.brand || ''} ${currentCar.model || ''}` : 'Виберіть авто'}</span>
                  <ChevronDown size={16} />
                </button>

                {isCarDropdownOpen && (
                  <div className={styles.carDropdownMenu}>
                    {cars.map(car => (
                      <div
                        key={car.id}
                        className={car.id === selectedCarId ? styles.carDropdownItemActive : styles.carDropdownItem}
                        onClick={() => {
                          setSelectedCarId(car.id);
                          setIsCarDropdownOpen(false);
                        }}
                      >
                        <span>{car.brand} {car.model}</span>
                        {car.id === selectedCarId && <Check size={16} />}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button className={styles.addCarBtn} onClick={() => setIsAddModalOpen(true)}>
                <Plus size={16} /> Додати авто
              </button>
            </div>

            {currentCar && (
              <main className={styles.mainContent}>


                <VehicleCard
                  brand={currentCar.brand}
                  model={currentCar.model}
                  year={currentCar.year}
                  fuelType={currentCar.fuel_type}
                  engineVolume={currentCar.engine_volume ?? 0}
                  mileage={currentCar.current_mileage}
                  imageUrl={currentCar.photo_url ?? undefined}
                  lastUpdated={currentCar.updated_at}
                  isPrimary={String(currentCar.id) === String(primaryCarId)}
                  onEdit={() => setIsEditModalOpen(true)}
                  onDelete={() => handleDeleteCar(currentCar.id)}
                  onMakePrimary={() => handleMakePrimary(currentCar.id)}
                />



                {/* Передаємо реальні дані в блок статистики */}
                {/* Передаємо реальні дані в блок статистики */}
                <VehicleStats
                  fuelType={currentCar.fuel_type}
                  refuelsCount={refuelsCount}
                  totalSpentThisMonth={totalSpentThisMonth}
                  hasMonthlyExpenses={hasMonthlyExpenses}
                  lastRefuelInfo={lastRefuelInfo}
                  maintenanceStatus={currentMaintenance}
                  isMaintenanceLoading={
                    isMaintenanceLoading ||
                    (!maintenanceError &&
                      maintenanceData?.vehicleId !== currentVehicleId)
                  }
                  maintenanceError={maintenanceError}
                  isRefuelsLoading={
                    isRefuelsLoading ||
                    (!refuelsError &&
                      refuelData?.vehicleId !== currentVehicleId)
                  }
                  refuelsError={refuelsError}
                />
              </main>
            )}
          </div>
        )}

      </div>

      <AddEditVehicleModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleAddCar}
      />

      {currentCar && (
        <AddEditVehicleModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleEditCar}
          initialData={currentCar}
          isEditMode={true}
        />
      )}
    </div>
  );
};