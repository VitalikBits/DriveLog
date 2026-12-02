import L from 'leaflet';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { PLACE_CATEGORIES } from './mapConfig';
import type { PlaceCategory } from '../../types/places.types';

// Створення кастомного маркера автомобільного об'єкта
export function createPlaceMarker(
  category: PlaceCategory,
  isSelected = false
): L.DivIcon {
  const config = PLACE_CATEGORIES[category];

  const size = isSelected ? 44 : 36;

  // Перетворення Lucide-іконки на SVG
  const icon = renderToStaticMarkup(
    createElement(config.icon, {
      size: isSelected ? 22 : 18,
      color: '#FFFFFF',
      strokeWidth: 2,
    })
  );

  return L.divIcon({
    className: 'drivelog-place-marker',

    html: `
      <div style="
        width: ${size}px;
        height: ${size}px;
        background: ${config.color};
        border: 2px solid #FFFFFF;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.25);
      ">
        <div style="
          transform: rotate(45deg);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          ${icon}
        </div>
      </div>
    `,

    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
  });
}

// Маркер центру пошуку
export function createLocationMarker(): L.DivIcon {
  return L.divIcon({
    className: 'drivelog-location-marker',

    html: `
      <div style="
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: rgba(37, 99, 235, 0.20);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="
          width: 16px;
          height: 16px;
          background: #2563EB;
          border: 3px solid #FFFFFF;
          border-radius: 50%;
          box-sizing: border-box;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.20);
        "></div>
      </div>
    `,

    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}