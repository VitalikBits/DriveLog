
import { useEffect, useRef, useState } from 'react';

import {
    ChevronDown,
    Layers,
    Check,
} from 'lucide-react';

import {
    CATEGORY_FILTERS,
    PLACE_CATEGORIES,
    SEARCH_RADII,
    isCategoryAvailable,
} from './mapConfig';

import type {
    PlaceCategoryFilter,
    SearchRadius,
} from '../../types/places.types';

import styles from './MapFilters.module.css';

// Вхідні параметри компонента фільтрації
interface MapFiltersProps {
    category: PlaceCategoryFilter;
    fuelType?: string | null;
    radius: SearchRadius;
    onCategoryChange: (category: PlaceCategoryFilter) => void;
    onRadiusChange: (radius: SearchRadius) => void;
}

// Панель фільтрації автомобільних об'єктів
export default function MapFilters({
    category,
    radius,
    fuelType,
    onCategoryChange,
    onRadiusChange,
}: MapFiltersProps) {
    // Стан випадаючого списку радіуса
    const [isRadiusOpen, setIsRadiusOpen] = useState(false);

    const radiusRef = useRef<HTMLDivElement>(null);
    const radiusButtonRef = useRef<HTMLButtonElement>(null);

    // Закриття списку при кліку поза ним або Escape
    useEffect(() => {
        if (!isRadiusOpen) {
            return;
        }

        function handleOutsideClick(event: PointerEvent) {
            if (
                radiusRef.current &&
                event.target instanceof Node &&
                !radiusRef.current.contains(event.target)
            ) {
                setIsRadiusOpen(false);
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setIsRadiusOpen(false);
                radiusButtonRef.current?.focus();
            }
        }

        document.addEventListener(
            'pointerdown',
            handleOutsideClick
        );

        document.addEventListener(
            'keydown',
            handleKeyDown
        );

        return () => {
            document.removeEventListener(
                'pointerdown',
                handleOutsideClick
            );

            document.removeEventListener(
                'keydown',
                handleKeyDown
            );
        };
    }, [isRadiusOpen]);

    // Вибір нового радіуса
    function handleRadiusSelect(value: SearchRadius) {
        setIsRadiusOpen(false);

        if (value !== radius) {
            onRadiusChange(value);
        }

        radiusButtonRef.current?.focus();
    }

    return (
        <div className={styles.filters}>
            {/* Фільтрація за категоріями */}
            <div
                className={styles.categories}
                role="group"
                aria-label="Категорії автомобільних об'єктів"
            >
                {CATEGORY_FILTERS
                    .filter((filter) =>
                        isCategoryAvailable(filter.value, fuelType)
                    )
                    .map((filter) => {
                        const Icon =
                            filter.value === 'ALL'
                                ? Layers
                                : PLACE_CATEGORIES[filter.value].icon;

                        const isActive = category === filter.value;

                        return (
                            <button
                                key={filter.value}
                                type="button"
                                className={`${styles.filterButton} ${isActive ? styles.active : ''
                                    }`}
                                aria-pressed={isActive}
                                onClick={() => onCategoryChange(filter.value)}
                            >
                                <Icon size={16} aria-hidden="true" />
                                <span>{filter.label}</span>
                            </button>
                        );
                    })}
            </div>

            {/* Кастомний вибір радіуса пошуку */}
            <div
                className={styles.radiusWrapper}
                ref={radiusRef}
                onBlur={(event) => {
                    if (
                        !event.currentTarget.contains(
                            event.relatedTarget
                        )
                    ) {
                        setIsRadiusOpen(false);
                    }
                }}
            >
                {/* Кнопка відкриття списку */}
                <button
                    ref={radiusButtonRef}
                    type="button"
                    className={`${styles.radiusButton} ${isRadiusOpen ? styles.radiusButtonOpen : ''
                        }`}
                    aria-expanded={isRadiusOpen}
                    aria-controls={
                        isRadiusOpen ? 'map-radius-options' : undefined
                    }
                    onClick={() =>
                        setIsRadiusOpen((previous) => !previous)
                    }
                >
                    <span>Радіус: {radius} км</span>

                    <ChevronDown
                        size={16}
                        className={`${styles.radiusChevron} ${isRadiusOpen ? styles.chevronOpen : ''
                            }`}
                        aria-hidden="true"
                    />
                </button>

                {/* Випадаючий список значень */}
                {isRadiusOpen && (
                    <div
                        id="map-radius-options"
                        className={styles.radiusDropdown}
                        role="group"
                        aria-label="Доступні радіуси пошуку"
                    >
                        {SEARCH_RADII.map((item) => {
                            const isSelected = item === radius;

                            return (
                                <button
                                    key={item}
                                    type="button"
                                    className={`${styles.radiusOption} ${isSelected ? styles.radiusOptionActive : ''
                                        }`}
                                    aria-pressed={isSelected}
                                    onClick={() => handleRadiusSelect(item)}
                                >
                                    <span>{item} км</span>

                                    {isSelected && (
                                        <Check
                                            size={16}
                                            aria-hidden="true"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
