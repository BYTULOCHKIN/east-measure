/**
 * Одноразова підготовка статичних даних:
 *   - конвертує Excel-файли старої та нової структури в JSON;
 *   - завантажує знімок API structure і зберігає населені пункти Східного управління.
 *
 * Запуск:
 *   npm run data:prepare -- --old <шлях до старої.xlsx> --new <шлях до нової.xlsx>
 *
 * URL API (з ключем доступу) береться зі змінної STRUCTURE_API_URL у `.env.local`.
 * Якщо змінна не задана, знімок API не оновлюється.
 */
import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import ExcelJS from 'exceljs';

const OUT_DIR = new URL('../src/data/', import.meta.url);
const REGION_NAME = 'Східне';

interface RawKust {
    excelId: number | null;
    name: string;
    number: number;
    ab: number;
}

interface RawSection {
    label: string | null;
    kusts: RawKust[];
}

interface RawSubdivision {
    excelId: number | null;
    label: string;
    ab: number | null;
    sections: RawSection[];
}

interface ApiRow {
    city_id: number;
    city_name: string;
    kust_id: number;
    kust_name: string;
    kust_number: string;
    subdivision_name: string;
    region_name: string;
    obl: string;
    lat: number;
    lon: number;
}

const cellText = (cell: ExcelJS.Cell): string | null => {
    const source = cell.isMerged ? cell.master : cell;
    const value = source.value;
    if (value === null || value === undefined) {
        return null;
    }
    const text = String(typeof value === 'object' && 'result' in value ? value.result : value)
        .replace(/\s+/g, ' ')
        .trim();
    return text === '' ? null : text;
};

const cellNumber = (cell: ExcelJS.Cell): number | null => {
    const text = cellText(cell);
    if (text === null) {
        return null;
    }
    const value = Number(text);
    return Number.isFinite(value) ? value : null;
};

/** Повертає адресу «головної» комірки: для об'єднаних діапазонів — адресу master. */
const masterAddress = (cell: ExcelJS.Cell) => {
    return cell.isMerged ? cell.master.address : cell.address;
};

const parseStructure = async (filePath: string): Promise<RawSubdivision[]> => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);
    const sheet = workbook.worksheets[0];

    // Колонки: C — підрозділ, D — ID підрозділу, E — дільниця, G — кущ, H — ID куща, I — № куща,
    // J — АБ куща, K — АБ підрозділу
    const subdivisions: RawSubdivision[] = [];
    let currentSubdivisionKey: string | null = null;
    let currentSectionKey: string | null = null;

    for (let rowIndex = 3; rowIndex <= sheet.rowCount; rowIndex++) {
        const row = sheet.getRow(rowIndex);
        const kustName = cellText(row.getCell('G'));
        const kustNumber = cellNumber(row.getCell('I'));
        if (kustName === null || kustNumber === null) {
            continue;
        }

        const subdivisionCell = row.getCell('C');
        const subdivisionKey = masterAddress(subdivisionCell);
        if (subdivisionKey !== currentSubdivisionKey) {
            const label = cellText(subdivisionCell);
            if (label === null) {
                throw new Error(`${filePath}: рядок ${rowIndex} без підрозділу`);
            }
            subdivisions.push({
                excelId: cellNumber(row.getCell('D')),
                label,
                ab: cellNumber(row.getCell('K')),
                sections: [],
            });
            currentSubdivisionKey = subdivisionKey;
            currentSectionKey = null;
        }

        const subdivision = subdivisions[subdivisions.length - 1];
        const sectionCell = row.getCell('E');
        const sectionKey = masterAddress(sectionCell);
        if (sectionKey !== currentSectionKey) {
            subdivision.sections.push({ label: cellText(sectionCell), kusts: [] });
            currentSectionKey = sectionKey;
        }

        subdivision.sections[subdivision.sections.length - 1].kusts.push({
            excelId: cellNumber(row.getCell('H')),
            name: kustName,
            number: kustNumber,
            ab: cellNumber(row.getCell('J')) ?? 0,
        });
    }

    return subdivisions;
};

const fetchSettlements = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`API structure відповів ${response.status}`);
    }
    const body = (await response.json()) as { Result: string; Data: ApiRow[] };
    if (body.Result !== 'OK') {
        throw new Error(`API structure повернув Result=${body.Result}`);
    }
    return body.Data.filter((row) => {
        return row.region_name === REGION_NAME;
    })
        .map((row) => {
            return {
                cityId: row.city_id,
                cityName: row.city_name,
                kustId: row.kust_id,
                kustName: row.kust_name,
                kustNumber: Number(row.kust_number),
                subdivisionName: row.subdivision_name,
                obl: row.obl,
                lat: row.lat,
                lon: row.lon,
            };
        })
        .sort((a, b) => {
            return a.kustNumber - b.kustNumber || a.cityId - b.cityId;
        });
};

const writeJson = async (fileName: string, data: unknown) => {
    const target = new URL(fileName, OUT_DIR);
    await writeFile(target, `${JSON.stringify(data, null, 4)}\n`);
    process.stdout.write(`✔ ${target.pathname}\n`);
};

const main = async () => {
    const { values } = parseArgs({
        options: {
            old: { type: 'string' },
            new: { type: 'string' },
        },
    });

    if (values.old) {
        await writeJson('oldStructure.json', await parseStructure(values.old));
    }
    if (values.new) {
        await writeJson('newStructure.json', await parseStructure(values.new));
    }

    const apiUrl = process.env.STRUCTURE_API_URL;
    if (apiUrl) {
        await writeJson('settlements.json', await fetchSettlements(apiUrl));
    } else {
        process.stdout.write('ℹ STRUCTURE_API_URL не задано — знімок API не оновлено\n');
    }
};

await main();
