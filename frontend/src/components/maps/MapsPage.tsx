import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import MapView from './MapView';
import type { MapFocusRequest } from './MapView';
import MapFilters from './MapFilters';
import LocationSearch from './LocationSearch';
import PlacesList from './PlacesList';
import PlaceDetailsModal from './PlaceDetailsModal';

import { DEFAULT_RADIUS, isCategoryAvailable } from './mapConfig';

import { getPlaces } from '../../services/placesService';
import { getCurrentLocation } from '../../services/geolocationService';
import { searchAddress } from '../../services/geocodingService';

import styles from './MapsPage.module.css';

import type {
    Place,
    PlaceCategoryFilter,
    SearchRadius,
    SearchLocation,
    GeocodingResult,
} from '../../types/places.types';

// Головна сторінка карти
interface MapsPageProps {
    fuelType?: string | null;
}

export default function MapsPage({ fuelType }: MapsPageProps) {
    // Центр пошуку
    const [location, setLocation] =
        useState<SearchLocation | null>(null);

    // Категорія та радіус
    const [category, setCategory] =
        useState<PlaceCategoryFilter>('ALL');

    const [radius, setRadius] =
        useState<SearchRadius>(DEFAULT_RADIUS);

    // Автомобільні об'єкти
    const [places, setPlaces] = useState<Place[]>([]);
    const [searchQuery, setSearchQuery] = useState('');

    // Вибраний об'єкт та детальна інформація
    const [selectedPlaceId, setSelectedPlaceId] =
        useState<string | null>(null);

    const [detailsPlace, setDetailsPlace] =
        useState<Place | null>(null);

    // Запит на центрування карти
    const [focusRequest, setFocusRequest] =
        useState<MapFocusRequest | null>(null);

    // Ручний пошук адреси
    const [address, setAddress] = useState('');

    const [addressResults, setAddressResults] =
        useState<GeocodingResult[]>([]);

    const [isResultsOpen, setIsResultsOpen] =
        useState(false);

    // Стани завантаження
    const [isLoading, setIsLoading] = useState(false);
    const [isLocating, setIsLocating] = useState(false);
    const [isSearching, setIsSearching] = useState(false);

    // Стани помилок
    const [error, setError] = useState<string | null>(null);

    const [locationError, setLocationError] =
        useState<string | null>(null);

    const [searchError, setSearchError] =
        useState<string | null>(null);

    // Повторне завантаження об'єктів
    const [retryCount, setRetryCount] = useState(0);

    // Захист від застарілих асинхронних операцій
    const locationRequestRef = useRef(0);

    // Скидання вибраного об'єкта
    function resetSelection() {
        setSelectedPlaceId(null);
        setDetailsPlace(null);
        setFocusRequest(null);
    }

    // Отримання поточної геолокації
    async function handleUseLocation() {
        const requestId = ++locationRequestRef.current;

        setIsLocating(true);
        setLocationError(null);
        setSearchError(null);
        setIsResultsOpen(false);

        try {
            const coordinates = await getCurrentLocation();

            if (requestId !== locationRequestRef.current) {
                return;
            }

            setLocation({
                ...coordinates,
                source: 'geolocation',
                label: 'Моя локація',
            });

            setAddress('Моя локація');
            setSearchQuery('');
            resetSelection();
        } catch (err) {
            if (requestId !== locationRequestRef.current) {
                return;
            }

            const message =
                err instanceof Error
                    ? err.message
                    : 'Не вдалося визначити геолокацію.';

            setLocationError(message);
            setSearchError(location ? message : null);
        } finally {
            if (requestId === locationRequestRef.current) {
                setIsLocating(false);
            }
        }
    }

    // Ручний пошук адреси
    async function handleSearchAddress() {
        if (
            address.trim().length < 3 ||
            isSearching ||
            isLocating
        ) {
            return;
        }

        const requestId = ++locationRequestRef.current;

        setIsSearching(true);
        setSearchError(null);
        setIsResultsOpen(false);
        setAddressResults([]);

        try {
            const results = await searchAddress(address);

            if (requestId !== locationRequestRef.current) {
                return;
            }

            setAddressResults(results);
            setIsResultsOpen(true);
        } catch (err) {
            if (requestId !== locationRequestRef.current) {
                return;
            }

            setSearchError(
                err instanceof Error
                    ? err.message
                    : 'Не вдалося знайти адресу.'
            );
        } finally {
            if (requestId === locationRequestRef.current) {
                setIsSearching(false);
            }
        }
    }

    // Вибір знайденої адреси
    function handleSelectAddress(result: GeocodingResult) {
        locationRequestRef.current++;

        setLocation({
            lat: result.lat,
            lon: result.lon,
            source: 'manual',
            label: result.displayName,
        });

        setAddress(result.displayName);
        setAddressResults([]);
        setIsResultsOpen(false);
        setLocationError(null);
        setSearchError(null);
        setSearchQuery('');

        resetSelection();
    }

    // Зміна тексту адреси
    function handleAddressChange(value: string) {
        setAddress(value);
        setSearchError(null);
        setIsResultsOpen(false);
    }

    // Зміна категорії
    function handleCategoryChange(value: PlaceCategoryFilter) {
        if (value === category) {
            return;
        }

        setCategory(value);
        resetSelection();
    }

    // Зміна радіуса пошуку
    function handleRadiusChange(value: SearchRadius) {
        if (value === radius) {
            return;
        }

        setRadius(value);
        resetSelection();
    }

    // Завантаження об'єктів при зміні параметрів
    useEffect(() => {
        if (!location) {
            return;
        }

        const controller = new AbortController();

        async function loadPlaces() {
            if (!location) {
                return;
            }

            setIsLoading(true);
            setError(null);
            setPlaces([]);

            try {
                const results = await getPlaces(
                    {
                        lat: location.lat,
                        lon: location.lon,
                        radius_km: radius,

                    },
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setPlaces(results);
                }
            } catch {
                if (!controller.signal.aborted) {
                    setError(
                        'Виникла помилка. Спробуйте ще раз.'
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        }

        void loadPlaces();

        return () => controller.abort();
    }, [location, radius, retryCount]);

    // Скасування застарілих операцій при виході зі сторінки
    useEffect(() => {
        return () => {
            locationRequestRef.current++;
        };
    }, []);

    // Локальна фільтрація за назвою
    const filteredPlaces = useMemo(() => {
        const query = searchQuery.trim().toLocaleLowerCase('uk-UA');

        return places.filter((place) =>
            isCategoryAvailable(place.category, fuelType) &&
            (category === 'ALL' || place.category === category) &&
            (!query || place.name.toLocaleLowerCase('uk-UA').includes(query))
        );
    }, [places, searchQuery, fuelType, category]);

    // Зміна пошукового запиту
    function handleSearchChange(query: string) {
        setSearchQuery(query);
        resetSelection();
    }

    // Вибір об'єкта зі списку або карти
    function handlePlaceSelect(place: Place) {
        setSelectedPlaceId(place.id);
        setDetailsPlace(null);

        setFocusRequest({
            lat: place.latitude,
            lon: place.longitude,
        });
    }

    // Відкриття детальної інформації
    function handlePlaceDetails(place: Place) {
        setSelectedPlaceId(place.id);
        setDetailsPlace(place);
    }

    // Показ об'єкта на карті
    function handleShowOnMap(place: Place) {
        handlePlaceSelect(place);
    }

    // Повторний запит до бекенду
    function handleRetry() {
        resetSelection();
        setRetryCount((previous) => previous + 1);
    }

    // Перехід до поля введення адреси
    function handleEnterAddress() {
        document
            .getElementById('map-address-input')
            ?.focus();
    }

    return (
        <div className={styles.page}>
            {/* Заголовок сторінки */}
            <header className={styles.header}>
                <h1>Карта</h1>

                <p>
                    Знаходьте автомобільні об'єкти поблизу та переглядайте їх на карті
                </p>
            </header>

            {/* Верхня панель пошуку та фільтрації */}
            <section className={styles.controls}>
                <LocationSearch
                    address={address}
                    results={addressResults}
                    isSearching={isSearching}
                    isLocating={isLocating}
                    isResultsOpen={isResultsOpen}
                    searchError={searchError}
                    onAddressChange={handleAddressChange}
                    onSearch={handleSearchAddress}
                    onUseLocation={handleUseLocation}
                    onSelectAddress={handleSelectAddress}
                    onCloseResults={() => setIsResultsOpen(false)}
                />

                <div className={styles.divider} />

                <MapFilters
                    fuelType={fuelType}
                    category={category}
                    radius={radius}
                    onCategoryChange={handleCategoryChange}
                    onRadiusChange={handleRadiusChange}
                />
            </section>

            {/* Список об'єктів та інтерактивна карта */}
            <div className={styles.content}>
                <PlacesList
                    places={filteredPlaces}
                    searchQuery={searchQuery}
                    selectedPlaceId={selectedPlaceId}
                    hasLocation={location !== null}
                    isLocating={isLocating}
                    isLoading={isLoading}
                    locationError={locationError}
                    error={error}
                    onSearchChange={handleSearchChange}
                    onPlaceSelect={handlePlaceSelect}
                    onPlaceDetails={handlePlaceDetails}
                    onRetry={handleRetry}
                    onEnterAddress={handleEnterAddress}
                />

                <div className={styles.mapPanel}>
                    <MapView
                        location={location}
                        places={filteredPlaces}
                        radius={radius}
                        category={category}
                        selectedPlaceId={selectedPlaceId}
                        focusRequest={focusRequest}
                        onPlaceSelect={handlePlaceSelect}
                    />

                    {detailsPlace && (
                        <PlaceDetailsModal
                            place={detailsPlace}
                            onClose={() => setDetailsPlace(null)}
                            onShowOnMap={handleShowOnMap}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}