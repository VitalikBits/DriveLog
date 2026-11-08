import React, { useState } from 'react';
import { ChevronDown, Plus, Check, Fuel, Wrench, BarChart2, Car } from 'lucide-react';
import { VehicleCard } from './VehicleCard';
import { VehicleStats } from './VehicleStats';
import { AddEditVehicleModal } from './AddEditVehicleModal';
import styles from './GaragePage.module.css';

interface GaragePageProps {
  cars?: any[];
  setCars?: React.Dispatch<React.SetStateAction<any[]>>;
  selectedCarId?: number;
  setSelectedCarId?: (id: number) => void;
}

export const GaragePage: React.FC<GaragePageProps> = ({
  cars: externalCars,
  setCars: externalSetCars,
  selectedCarId: externalSelectedId,
  setSelectedCarId: externalSetSelectedId,
}) => {
  // Локальний фолбек, якщо раптом викликається без пропсів
  const [localCars, setLocalCars] = useState<any[]>([
    {
      id: 1,
      brand: 'Volkswagen',
      model: 'Passat B8',
      year: 2020,
      fuelType: 'Бензин',
      engineVolume: '2',
      mileage: '65432',
      imageUrl: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=600&q=80',
      lastUpdated: 'щойно',
      isActive: true,
    }
  ]);
  const [localSelectedId, setLocalSelectedId] = useState<number>(1);

  const cars = externalCars !== undefined ? externalCars : localCars;
  const setCars = externalSetCars !== undefined ? externalSetCars : setLocalCars;
  const selectedCarId = externalSelectedId !== undefined ? externalSelectedId : localSelectedId;
  const setSelectedCarId = externalSetSelectedId !== undefined ? externalSetSelectedId : setLocalSelectedId;

  const [isCarDropdownOpen, setIsCarDropdownOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const currentCar = cars.find(c => c.id === selectedCarId) || cars[0];

  const handleAddCar = (newCarData: any) => {
    const newCar = {
      id: Date.now(),
      ...newCarData,
      imageUrl: newCarData.imageUrl || '', // Якщо фото не вибрано — залишаємо порожнім
      lastUpdated: 'щойно',
      isActive: cars.length === 0,
    };
    setCars([...cars, newCar]);
    setSelectedCarId(newCar.id);
  };

  const handleEditCar = (updatedData: any) => {
    setCars(cars.map(c => c.id === selectedCarId ? { ...c, ...updatedData } : c));
  };

  const handleDeleteCar = (id: number) => {
    const updated = cars.filter(c => c.id !== id);
    setCars(updated);
    if (updated.length > 0) {
      setSelectedCarId(updated[0].id);
    }
  };

  const handleMakePrimary = (carId: number) => {
    setCars(cars.map(car => ({
      ...car,
      isActive: car.id === carId
    })));
    setSelectedCarId(carId);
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
                  fuelType={currentCar.fuelType}
                  engineVolume={currentCar.engineVolume}
                  mileage={currentCar.mileage}
                  imageUrl={currentCar.imageUrl}
                  lastUpdated={currentCar.lastUpdated}
                  isActive={currentCar.isActive}
                  onEdit={() => setIsEditModalOpen(true)}
                  onDelete={() => handleDeleteCar(currentCar.id)}
                  onMakePrimary={() => handleMakePrimary(currentCar.id)}
                />
                
                <VehicleStats fuelType={currentCar.fuelType} />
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