
export interface CarImage {
    imageUrl: string;
    attribution: string;
    license: string;
    author: string;
    licenseUrl: string;
    sourceUrl: string;
}

interface WikiMetadata {
    value?: string;
}

interface WikiImageInfo {
    thumburl?: string;
    descriptionurl?: string;
    extmetadata?: {
        Artist?: WikiMetadata;
        LicenseShortName?: WikiMetadata;
        LicenseUrl?: WikiMetadata;
    };
}

interface WikiPage {
    title: string;
    imageinfo?: WikiImageInfo[];
}

interface WikiResponse {
    query?: {
        pages?: Record<string, WikiPage>;
    };
}

// Прибираємо HTML-теги з інформації про автора
const cleanText = (value: string): string => {
    const element = document.createElement('div');
    element.innerHTML = value;
    return element.textContent?.trim() ?? '';
};

// Шукаємо фотографію автомобіля у Wikimedia Commons
export const getCarCatalogImage = async (
    brand: string,
    model: string,
    year?: number
): Promise<CarImage | null> => {
    const make = brand.trim();
    const carModel = model.trim();

    if (!make || !carModel) return null;

    try {
        const params = new URLSearchParams({
            action: 'query',
            generator: 'search',
            gsrsearch: `${make} ${carModel} filetype:bitmap`,
            gsrnamespace: '6',
            gsrlimit: '15',
            prop: 'imageinfo',
            iiprop: 'url|extmetadata',
            iiurlwidth: '600',
            format: 'json',
            origin: '*',
        });

        const response = await fetch(
            `https://commons.wikimedia.org/w/api.php?${params.toString()}`
        );

        if (!response.ok) return null;

        const data: WikiResponse = await response.json();
        const pages = Object.values(data.query?.pages ?? {});

        // Відбираємо фотографії з потрібною маркою та моделлю
        const matchingPages = pages.filter((page) => {
            const title = page.title.toLowerCase();

            return (
                title.includes(make.toLowerCase()) &&
                title.includes(carModel.toLowerCase()) &&
                Boolean(page.imageinfo?.[0]?.thumburl)
            );
        });

        // Якщо в назві є потрібний рік, віддаємо їй перевагу
        const sortedPages = matchingPages.sort((a, b) => {
            if (!year) return 0;

            const aMatchesYear = a.title.includes(String(year)) ? 1 : 0;
            const bMatchesYear = b.title.includes(String(year)) ? 1 : 0;

            return bMatchesYear - aMatchesYear;
        });

        for (const page of sortedPages) {
            const info = page.imageinfo?.[0];
            const metadata = info?.extmetadata;

            if (!info?.thumburl || !info.descriptionurl) continue;

            const license = cleanText(
                metadata?.LicenseShortName?.value ?? ''
            );

            const licenseUrl = metadata?.LicenseUrl?.value ?? '';

            // Використовуємо лише відомі вільні ліцензії
            if (
                license !== 'CC0' &&
                !/^CC BY(?:-SA)? \d\.\d$/.test(license)
            ) {
                continue;
            }

            const author = cleanText(
                metadata?.Artist?.value ?? 'Автор невідомий'
            );

            return {
                imageUrl: info.thumburl,
                author,
                license,
                licenseUrl,
                sourceUrl: info.descriptionurl,
                attribution: `${page.title} — ${author}, ${license}`,
            };
        }

        return null;
    } catch (error) {
        console.error('Помилка Wikimedia Commons:', error);
        return null;
    }
};


/**
 * Отримує інформацію про фотографію Wikimedia
 * за точним URL зображення.
 */
export const getCarImageInfoByUrl = async (
    imageUrl: string,
    brand: string,
    model: string,
    year?: number
): Promise<CarImage | null> => {
    // Перевіряємо, що фото походить із Wikimedia
    const isWikimediaImage =
        imageUrl.startsWith('https://upload.wikimedia.org/') ||
        imageUrl.startsWith('https://thumb.wikimedia.org/');

    if (!isWikimediaImage) return null;

    // Повторно шукаємо фотографію
    const carImage = await getCarCatalogImage(brand, model, year);

    if (!carImage) return null;

    // Показуємо авторство лише для того самого URL
    if (carImage.imageUrl !== imageUrl) return null;

    return carImage;
};
