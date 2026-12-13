import { useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import styles from './LocationSearch.module.css';

import {
    Search,
    MapPin,
    LocateFixed,
    ChevronRight,
    LoaderCircle,
    X,
} from 'lucide-react';

import type {
    GeocodingResult,
} from '../../types/places.types';

// Вхідні параметри компонента
interface LocationSearchProps {
    address: string;
    results: GeocodingResult[];
    isSearching: boolean;
    isLocating: boolean;
    isResultsOpen: boolean;
    searchError: string | null;
    onAddressChange: (address: string) => void;
    onSearch: () => void;
    onUseLocation: () => void;
    onSelectAddress: (result: GeocodingResult) => void;
    onCloseResults: () => void;
}

// Компонент пошуку місцеперебування
export default function LocationSearch({
    address,
    results,
    isSearching,
    isLocating,
    isResultsOpen,
    searchError,
    onAddressChange,
    onSearch,
    onUseLocation,
    onSelectAddress,
    onCloseResults,
}: LocationSearchProps) {
    const searchRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const isBusy = isSearching || isLocating;

    // Пошук після натискання кнопки або Enter
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (address.trim().length < 3 || isBusy) {
            return;
        }

        onSearch();
    }

    // Закриття результатів при натисканні поза панеллю
    useEffect(() => {
        if (!isResultsOpen) {
            return;
        }

        function handleOutsideClick(event: PointerEvent) {
            if (
                searchRef.current &&
                event.target instanceof Node &&
                !searchRef.current.contains(event.target)
            ) {
                onCloseResults();
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                onCloseResults();
                inputRef.current?.focus();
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
    }, [isResultsOpen, onCloseResults]);

    return (
        <div className={styles.locationSearch} ref={searchRef}>
            <form
                className={styles.searchForm}
                onSubmit={handleSubmit}
            >
                {/* Поле введення адреси */}
                <div className={styles.inputWrapper}>
                    <MapPin size={20} aria-hidden="true" />

                    <input
                        ref={inputRef}
                        id="map-address-input"
                        type="text"
                        value={address}
                        placeholder="Введіть місто або адресу..."
                        aria-label="Місто або адреса"
                        autoComplete="off"
                        maxLength={200}
                        disabled={isBusy}
                        onChange={(event) => {
                            onAddressChange(event.target.value);
                            onCloseResults();
                        }}
                    />

                    {/* Очищення адреси */}
                    {address && !isBusy && (
                        <button
                            type="button"
                            className={styles.clearButton}
                            aria-label="Очистити адресу"
                            onClick={() => {
                                onAddressChange('');
                                onCloseResults();
                                inputRef.current?.focus();
                            }}
                        >
                            <X size={16} />
                        </button>
                    )}

                    {/* Результати геокодування */}
                    {isResultsOpen && (
                        <div className={styles.results}>
                            {results.length > 0 ? (
                                <>
                                    <div className={styles.resultsHeader}>
                                        Знайдено адрес: {results.length}
                                    </div>

                                    <ul className={styles.resultsList}>
                                        {results.map((result) => (
                                            <li key={result.id}>
                                                <button
                                                    type="button"
                                                    className={styles.result}
                                                    onClick={() => {
                                                        onSelectAddress(result);
                                                        onCloseResults();
                                                    }}
                                                >
                                                    <MapPin
                                                        size={20}
                                                        aria-hidden="true"
                                                    />

                                                    <span className={styles.resultText}>
                                                        <strong>{result.name}</strong>

                                                        {result.name !== result.displayName && (
                                                            <span>{result.displayName}</span>
                                                        )}
                                                    </span>

                                                    <ChevronRight
                                                        size={16}
                                                        aria-hidden="true"
                                                    />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            ) : (
                                <div
                                    className={styles.resultsEmpty}
                                    role="status"
                                >
                                    Адрес не знайдено. Спробуйте уточнити
                                    пошуковий запит.
                                </div>
                            )}

                            <div className={styles.resultsFooter}>
                                Дані адрес: ©{' '}
                                <a
                                    href="https://www.openstreetmap.org/copyright"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    OpenStreetMap contributors
                                </a>
                            </div>
                        </div>
                    )}
                </div>

                {/* Кнопка пошуку адреси */}
                <button
                    type="submit"
                    className={styles.searchButton}
                    disabled={address.trim().length < 3 || isBusy}
                >
                    {isSearching ? (
                        <LoaderCircle
                            size={18}
                            className={styles.spinner}
                            aria-hidden="true"
                        />
                    ) : (
                        <Search size={18} aria-hidden="true" />
                    )}

                    {isSearching ? 'Пошук...' : 'Знайти'}
                </button>

                {/* Кнопка поточної геолокації */}
                <button
                    type="button"
                    className={styles.currentButton}
                    disabled={isBusy}
                    onClick={onUseLocation}
                >
                    {isLocating ? (
                        <LoaderCircle
                            size={18}
                            className={styles.spinner}
                            aria-hidden="true"
                        />
                    ) : (
                        <LocateFixed size={18} aria-hidden="true" />
                    )}

                    {isLocating
                        ? 'Визначення...'
                        : 'Моя локація'}
                </button>
            </form>

            {/* Помилка пошуку адреси */}
            {searchError && (
                <div className={styles.searchError} role="alert">
                    {searchError}
                </div>
            )}
        </div>
    );
}