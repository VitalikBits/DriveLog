import { useEffect, useMemo } from 'react';

import {
    MapContainer,
    TileLayer,
    Marker,
    Circle,
    Tooltip,
    useMap,
} from 'react-leaflet';

import { latLng } from 'leaflet';

import type {
    Place,
    SearchLocation,
    SearchRadius,
    PlaceCategoryFilter,
} from '../../types/places.types';

import {
    createPlaceMarker,
    createLocationMarker,
} from './mapMarkers';

import 'leaflet/dist/leaflet.css';
import styles from './MapView.module.css';

// Запит на центрування карти
export interface MapFocusRequest {
    lat: number;
    lon: number;
}

// Вхідні параметри компонента карти
interface MapViewProps {
    location: SearchLocation | null;
    places: Place[];
    radius: SearchRadius;
    category: PlaceCategoryFilter;
    selectedPlaceId: string | null;
    focusRequest?: MapFocusRequest | null;
    onPlaceSelect: (place: Place) => void;
}

// Початковий центр карти — Україна
const DEFAULT_CENTER: [number, number] = [
    48.3794,
    31.1656,
];

// Початковий масштаб карти
const DEFAULT_ZOOM = 6;

// Мінімальний масштаб при фокусуванні на об'єкті
const PLACE_FOCUS_ZOOM = 16;

// Керування центром та масштабом карти
function MapController({
    location,
    radius,
    category,
    focusRequest,
}: {
    location: SearchLocation | null;
    radius: SearchRadius;
    category: PlaceCategoryFilter;
    focusRequest: MapFocusRequest | null;
}) {
    const map = useMap();

    // Масштабування при зміні адреси, радіуса або категорії
    useEffect(() => {
        // Зупиняємо попередню анімацію наближення
        map.stop();

        if (!location) {
            map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
            return;
        }

        const radiusMeters = radius * 1000;

        const searchBounds = latLng(
            location.lat,
            location.lon
        ).toBounds(radiusMeters * 2);

        map.fitBounds(searchBounds, {
            padding: [30, 30],
            maxZoom: 16,
            animate: false,
        });
    }, [map, location, radius, category]);

    // Плавне наближення до вибраного автомобільного об'єкта
    useEffect(() => {
        if (!focusRequest) {
            return;
        }

        // Зупиняємо попередню анімацію карти
        map.stop();

        // Зберігаємо поточний масштаб, якщо він більший
        const targetZoom = Math.max(
            map.getZoom(),
            PLACE_FOCUS_ZOOM
        );

        // Плавно переміщуємо та наближаємо карту
        map.flyTo(
            [focusRequest.lat, focusRequest.lon],
            targetZoom,
            {
                animate: true,
                duration: 0.8,
            }
        );
    }, [map, focusRequest]);

    // Оновлення розмірів карти при зміні контейнера
    useEffect(() => {
        const observer = new ResizeObserver(() => {
            map.invalidateSize({ pan: false });
        });

        observer.observe(map.getContainer());

        return () => observer.disconnect();
    }, [map]);

    return null;
}

// Основний компонент інтерактивної карти
export default function MapView({
    location,
    places,
    radius,
    category,
    selectedPlaceId,
    focusRequest = null,
    onPlaceSelect,
}: MapViewProps) {
    const locationIcon = useMemo(
        () => createLocationMarker(),
        []
    );

    // Кешування іконок автомобільних об'єктів
    const placeIcons = useMemo(() => {
        const categories = [
            'SERVICE',
            'GAS_STATION',
            'CHARGING_STATION',
            'CAR_WASH',
            'PARTS_SHOP',
        ] as const;

        return Object.fromEntries(
            categories.map((category) => [
                category,
                {
                    normal: createPlaceMarker(category),
                    selected: createPlaceMarker(category, true),
                },
            ])
        );
    }, []);

    return (
        <div className={styles.mapWrapper}>
            <MapContainer
                center={DEFAULT_CENTER}
                zoom={DEFAULT_ZOOM}
                minZoom={3}
                maxZoom={19}
                scrollWheelZoom
                zoomControl
                className={styles.map}
            >
                {/* Картографічна підкладка OpenStreetMap */}
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    maxZoom={19}
                />

                {/* Керування центром та масштабом */}
                <MapController
                    location={location}
                    radius={radius}
                    category={category}
                    focusRequest={focusRequest}
                />

                {/* Радіус пошуку */}
                {location && (
                    <Circle
                        center={[location.lat, location.lon]}
                        radius={radius * 1000}
                        interactive={false}
                        pathOptions={{
                            color: '#2563EB',
                            weight: 2,
                            opacity: 0.6,
                            fillColor: '#2563EB',
                            fillOpacity: 0.05,
                            dashArray: '6 6',
                        }}
                    />
                )}

                {/* Маркер центру пошуку */}
                {location && (
                    <Marker
                        position={[location.lat, location.lon]}
                        icon={locationIcon}
                        zIndexOffset={500}
                        title={location.label}
                    >
                        <Tooltip
                            direction="top"
                            offset={[0, -15]}
                        >
                            {location.source === 'geolocation'
                                ? 'Ваша локація'
                                : 'Обрана адреса'}
                        </Tooltip>
                    </Marker>
                )}

                {/* Маркери автомобільних об'єктів */}
                {places.map((place) => {
                    const isSelected =
                        place.id === selectedPlaceId;

                    const icons = placeIcons[place.category];

                    return (
                        <Marker
                            key={place.id}
                            position={[
                                place.latitude,
                                place.longitude,
                            ]}
                            icon={
                                isSelected
                                    ? icons.selected
                                    : icons.normal
                            }
                            title={place.name}
                            zIndexOffset={isSelected ? 1000 : 0}
                            eventHandlers={{
                                click: () => onPlaceSelect(place),
                            }}
                        >
                            <Tooltip
                                direction="top"
                                offset={[0, -36]}
                            >
                                {place.name}
                            </Tooltip>
                        </Marker>
                    );
                })}
            </MapContainer>
        </div>
    );
}