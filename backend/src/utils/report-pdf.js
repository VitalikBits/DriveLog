import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { displayDate, formatMoney, formatMileage } from './report.js';

const C = {
  red: '#92162F', redPale: '#FCECEF', dark: '#171717', softDark: '#344054',
  gray: '#667085', pale: '#F6F7F9', border: '#E0E3E8', white: '#FFFFFF',
  pink: '#F8DDE3', light: '#98A2B3', grid: '#D0D5DD',
};
const LEFT = 40, RIGHT = 555, W = RIGHT - LEFT;

/** PDF-only money formatting: whole hryvnias, spaced thousands, no kopecks. */
export function formatPdfMoney(value) {
  if (value == null || value === '—') return '—';
  const raw = typeof value === 'string' ? value.trim() : formatMoney(value);
  // Values from report.js look like "10501.75 грн"; also accept numeric amounts.
  const match = raw.replace(/[\u00a0\u202f ]/g, '').match(/^(-?\d+(?:[.,]\d+)?)\s*(?:грн)?$/u);
  if (!match) return raw;
  const amount = Number(match[1].replace(',', '.'));
  if (!Number.isFinite(amount)) return raw;
  const rounded = Math.round(amount);
  const grouped = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${grouped} грн`;
}

/** Two decimal places for analytics page ONLY; summary/service cards use formatPdfMoney. */
function formatAnalyticsMoney(value) {
  if (value == null || value === '—') return '—';
  const raw = typeof value === 'string' ? value.trim() : formatMoney(value);
  const match = raw.replace(/[\u00a0\u202f ]/g, '').match(/^(-?\d+(?:[.,]\d+)?)\s*(?:грн)?$/u);
  if (!match) return raw;
  const amount = Number(match[1].replace(',', '.'));
  if (!Number.isFinite(amount)) return raw;
  const [whole, kopecks] = amount.toFixed(2).split('.');
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')},${kopecks} грн`;
}

/** Percentages on analytics page: exactly one decimal place. */
export function formatPdfPercent(value) {
  if (!Number.isFinite(value)) return '—';
  return `${(value * 100).toFixed(1).replace('.', ',')}%`;
}

const MONTHS = ['Січ', 'Лют', 'Бер', 'Кві', 'Тра', 'Чер', 'Лип', 'Сер', 'Вер', 'Жов', 'Лис', 'Гру'];
/** Human-readable X-axis labels; backend bucket keys and calculations stay intact. */
export function formatPdfMonthLabel(label) {
  const parts = String(label).split('–');
  const converted = parts.map(part => {
    const match = part.trim().match(/^(\d{1,2})\.(\d{2})$/);
    if (!match) return part;
    const idx = Number(match[1]) - 1;
    return MONTHS[idx] ?? part;
  });
  return converted.join('–');
}

export function findReportFont() {
  const font = process.env.PDF_FONT_PATH || path.join(process.cwd(), 'assets', 'fonts', 'NotoSans-Regular.ttf');
  if (!fs.existsSync(font)) throw new Error(`PDF font missing: ${font}. Add Cyrillic TTF or set PDF_FONT_PATH.`);
  return font;
}

function splitToFit(doc, source, width, maxHeight, size = 11) {
  const words = String(source || 'Без опису').split(/\s+/);
  const chunks = [];
  let chunk = '';
  doc.font('normal').fontSize(size);
  for (const word of words) {
    const attempt = chunk ? `${chunk} ${word}` : word;
    if (chunk && doc.heightOfString(attempt, { width, lineGap: 3 }) > maxHeight) {
      chunks.push(chunk);
      chunk = word;
    } else chunk = attempt;
  }
  if (chunk) chunks.push(chunk);
  return chunks.length ? chunks : ['Без опису'];
}

export function createReportPdf(report, { fontPath = findReportFont() } = {}) {
  const doc = new PDFDocument({ size: 'A4', margin: 0, bufferPages: true, autoFirstPage: false,
    info: { Title: 'DriveLog — Звіт про автомобіль', Author: 'DriveLog' } });
  doc.registerFont('normal', fontPath);
  const preferredBold = process.env.PDF_FONT_BOLD_PATH || path.join(path.dirname(fontPath), 'NotoSans-Bold.ttf');
  doc.registerFont('bold', fs.existsSync(preferredBold) ? preferredBold : fontPath);

  function txt(str, x, y, w, size = 10, color = C.dark, font = 'normal', extra = {}) {
    doc.font(font).fontSize(size).fillColor(color).text(String(str), x, y, {
      width: w, lineBreak: false, ...extra,
    });
  }
  function paragraph(str, x, y, w, size = 10, color = C.dark, font = 'normal') {
    doc.font(font).fontSize(size).fillColor(color).text(String(str), x, y, {
      width: w, lineGap: 3,
    });
  }
  function shape(x,y,w,h,fill=C.pale,r=9) {
    doc.roundedRect(x,y,w,h,r).fill(fill);
  }
  function line(x,y,w,color=C.border) { doc.moveTo(x,y).lineTo(x+w,y).lineWidth(0.7).stroke(color); }
  function base() {
    doc.addPage();
    shape(LEFT, 40, 36, 36, C.red, 9);
    txt('D', LEFT + 10, 42, 22, 24, C.white, 'bold');
    txt('DriveLog', LEFT + 40, 47, 140, 16, C.red, 'bold');
    txt('ЗВІТ ПРО АВТОМОБІЛЬ', 362, 51, 190, 9, C.softDark, 'normal', { align: 'right' });
    doc.rect(LEFT, 92, W, 2).fill(C.red);
  }
  function heading(str, subtitle = '') {
    txt(str, LEFT, 106, W, 21, C.dark, 'bold');
    if (subtitle) txt(subtitle, LEFT, 144, W, 9, C.softDark);
  }
  function statCard(x,y,w,h,label,value,valueSize=15) {
    shape(x,y,w,h);
    const contentWidth = w - 24;
    const labelSize = 8;
    const text = String(value);
    // Shrink unusually long values to keep them inside a single card.
    let actualValueSize = valueSize;
    doc.font('bold');
    while (actualValueSize > 9 && doc.fontSize(actualValueSize).widthOfString(text) > contentWidth) {
      actualValueSize -= 0.5;
    }
    const labelHeight = doc.font('normal').fontSize(labelSize).currentLineHeight();
    const valueHeight = doc.font('bold').fontSize(actualValueSize).currentLineHeight();
    const gap = 8;
    // Centre the LABEL + GAP + VALUE group inside the card, not each line alone.
    const groupHeight = labelHeight + gap + valueHeight;
    const contentTop = y + (h - groupHeight) / 2;
    txt(label,x+12,contentTop,contentWidth,labelSize,C.gray);
    txt(text,x+12,contentTop+labelHeight+gap,contentWidth,actualValueSize,C.red,'bold');
  }
  function headingSmall(str,y) { txt(str,LEFT,y-2,W,12,C.dark,'bold'); }
  function footer() {
    const pages = doc.bufferedPageRange();
    for (let i=pages.start; i<pages.start+pages.count; i++) {
      doc.switchToPage(i);
      line(LEFT,780,W,C.border);
      txt('DriveLog', LEFT, 792, 100, 10, C.red);
      txt(`Сторінка ${i-pages.start+1}`, 425, 793, 130, 9, C.light, 'normal', { align: 'right' });
    }
  }

  // 7.0 — vehicle details, financial & maintenance summaries.
  base();
  heading('Звіт про автомобіль', 'Аналітика витрат та історія технічного обслуговування');
  shape(LEFT,170,W,264);
  txt('Інформація про автомобіль', LEFT+20,184,W-40,10,C.red,'bold');
  txt(`${report.car.brand} ${report.car.model}`,LEFT+20,205,W-40,17,C.dark,'bold');
  line(LEFT+20,237,W-40);
  const data = [
    ['Марка',report.car.brand, LEFT+20,254], ['Модель',report.car.model, LEFT+290,254],
    ['Рік випуску',String(report.car.year), LEFT+20,299],
    ['Тип пального',report.car.fuelType === 'ELECTRIC' ? 'Електроенергія' : ({ PETROL:'Бензин', DIESEL:'Дизель', LPG:'Газ', HYBRID:'Гібрид' }[report.car.fuelType] || '—'), LEFT+290,299],
    ['Поточний пробіг',formatMileage(report.currentMileage), LEFT+20,344],
    ['Звітний період',report.period, LEFT+290,344],
    ['Дата формування',displayDate(report.createdAt), LEFT+20,389],
  ];
  for (const [label,value,x,y] of data) { txt(label,x,y,x>250?200:235,8,C.gray); txt(value,x,y+16,x>250?205:235,11,C.dark,'bold'); }
  headingSmall('Фінансовий підсумок',448);
  const cardW= (W-24)/3;
  statCard(LEFT,465,cardW,86,'Загальні витрати',formatPdfMoney(report.totals.total),14);
  statCard(LEFT+cardW+12,465,cardW,86,`Витрати на ${report.fuelLabel.toLowerCase()}`,formatPdfMoney(report.totals.fuel),14);
  statCard(LEFT+2*(cardW+12),465,cardW,86,'Витрати на сервіс',formatPdfMoney(report.totals.service),14);
  headingSmall('Підсумок обслуговування',564);
  statCard(LEFT,581,cardW,86,'Записів ТО',String(report.serviceLogs.length),16);
  statCard(LEFT+cardW+12,581,cardW,86,'Останнє ТО',displayDate(report.lastServiceDate),14);
  statCard(LEFT+2*(cardW+12),581,cardW,86,'До наступного ТО',formatMileage(report.maintenance.km_until_next_service),14);
  headingSmall('Про документ',689);
  paragraph(`Цей звіт сформовано автоматично в DriveLog за записами про ${report.car.fuelType==='ELECTRIC'?'заряджання':'заправки'} та технічне обслуговування автомобіля. Витрати й історія відповідають вибраному періоду, а показники пробігу та нагадування про ТО — актуальному стану.`, LEFT,706,W,8,C.softDark);

  // 7.1 — dynamic analytics page.
  base();
  heading('Аналітика витрат',`${report.car.brand} ${report.car.model} · ${report.period}`);
  shape(LEFT,172,W,320,C.white,14);
  txt('Динаміка витрат',LEFT+14,187,W-28,15,C.dark,'bold');
  doc.rect(LEFT+14,217,9,9).fill(C.red);
  txt(report.fuelLabel,LEFT+27,215,145,8);
  doc.rect(LEFT+144,217,9,9).fill(C.pink);
  txt('Сервіс',LEFT+157,215,130,8);
  const buckets=report.expenseBuckets ?? [];
  if (!buckets.length) {
    txt('Немає записів про витрати за вибраний період.',LEFT+28,345,W-56,11,C.gray);
  } else {
    const plot={x:LEFT+70,y:245,w:W-135,h:192};
    const max=Math.max(1,...buckets.map(b=>Math.max(b.fuel,b.service)));
    const ceiling=Math.ceil(max/1000)*1000 || 1;
    for(let k=0;k<=4;k++) {
      const py=plot.y+plot.h-k*plot.h/4;
      doc.save().dash(3,{space:4}).moveTo(plot.x,py).lineTo(plot.x+plot.w,py).lineWidth(0.5).stroke(C.grid).undash().restore();
      txt((k === 0 ? '0' : (ceiling*k/4/1000).toFixed(ceiling<1000?1:0).replace('.', ',')+' тис.'),LEFT+15,py-6,49,8,C.light,'normal',{align:'right'});
    }
    const step=plot.w/buckets.length;
    const bw=Math.min(18,Math.max(6,step*0.23));
    buckets.forEach((b,i)=>{
      const center=plot.x+(i+0.5)*step;
      const h1=Math.max(0,b.fuel/ceiling*plot.h), h2=Math.max(0,b.service/ceiling*plot.h);
      doc.roundedRect(center-bw-2,plot.y+plot.h-h1,bw,h1,Math.min(3,h1/2)).fill(C.red);
      doc.roundedRect(center+2,plot.y+plot.h-h2,bw,h2,Math.min(3,h2/2)).fill(C.pink);
      txt(formatPdfMonthLabel(b.label),center-step/2,plot.y+plot.h+11,step,7,C.light,'normal',{align:'center'});
    });
  }
  shape(LEFT,509,W,129,C.white,13);
  txt('Розподіл витрат',LEFT+14,523,W-28,15,C.dark,'bold');
  const total=report.totals.total;
  function progress(y,label,amount,color) {
    const share=total>0?amount/total:0;
    txt(label,LEFT+14,y,W/2,9);
    txt(`${formatAnalyticsMoney(amount)} · ${formatPdfPercent(share)}`,LEFT+275,y,W-289,9,C.dark,'bold',{align:'right'});
    shape(LEFT+14,y+20,W-28,7,'#D5D5D5',3);
    if(share>0) shape(LEFT+14,y+20,(W-28)*share,7,color,3);
  }
  progress(553,report.fuelLabel,report.totals.fuel,C.red);
  progress(598,'Сервіс',report.totals.service,C.pink);
  headingSmall('Додаткові показники',654);
  statCard(LEFT,672,(W-12)/2,77,'Вартість 1 км',report.totals.costPerKm == null?'—':`${formatAnalyticsMoney(report.totals.costPerKm)}/км`,14);
  statCard(LEFT+(W-12)/2+12,672,(W-12)/2,77,
    `Середня витрата ${report.car.fuelType==='ELECTRIC'?'енергії':'пального'}`,
    report.consumption == null ? '—' : `${Number(report.consumption).toFixed(1).replace('.', ',')} ${report.energyUnit}`,14);

  // 7.2+ — one service card per page, repeated for every record.
  function historyHead() {
    base();
    heading('Історія технічного обслуговування',
      `${report.car.brand} ${report.car.model} · ${report.period} · Усього записів: ${report.serviceLogs.length}`);
  }
  if (!report.serviceLogs.length) {
    historyHead();
    shape(LEFT,224,W,125,C.pale,12);
    txt('За вибраний період записів ТО немає.',LEFT+22,268,W-44,12,C.gray);
  } else {
    report.serviceLogs.forEach((item,idx)=>{
      const descriptionPieces=splitToFit(doc,item.description,W-70,165,10);
      descriptionPieces.forEach((part,chunkIndex)=>{
        historyHead();
        const continuation=descriptionPieces.length>1;
        const descriptionHeight=doc.font('normal').fontSize(10).heightOfString(part,{width:W-32,lineGap:3});
        const h=321 + Math.min(165,descriptionHeight);
        const top=220;
        doc.roundedRect(LEFT,top,W,h,9).lineWidth(0.8).stroke(C.border);
        txt(`${displayDate(item.date)} · ${formatMileage(item.mileage)}`,LEFT+16,top+18,W-175,12,C.dark,'bold');
        shape(RIGHT-84,top+18,74,21,C.redPale,9);
        txt(item.categoryLabel,RIGHT-80,top+23,67,8,C.red,'bold',{align:'center'});
        txt(`Запис №${idx+1}${continuation?` · частина ${chunkIndex+1}/${descriptionPieces.length}`:''}`,LEFT+16,top+49,W-32,8,C.gray);
        line(LEFT+16,top+75,W-32);
        txt('Опис робіт',LEFT+16,top+94,W-32,12,C.dark,'bold');
        paragraph(part,LEFT+16,top+120,W-32,10,C.softDark);
        const detailsY=top+145+Math.min(165,descriptionHeight)+14;
        // Align the LEFT edge of the service/location/parts/labor column with
        // the actual LEFT edge of the right-aligned total amount below.
        const totalValue = chunkIndex === descriptionPieces.length - 1
          ? formatPdfMoney(item.amount)
          : 'Продовження';
        const totalRight = RIGHT - 16;
        const totalTextWidth = doc.font('bold').fontSize(12).widthOfString(totalValue);
        const valueX = Math.max(LEFT + 300, totalRight - totalTextWidth);
        const valueWidth = totalRight - valueX;
        txt('Місце обслуговування',LEFT+16,detailsY,230,9,C.gray);
        txt(item.serviceLocation,valueX,detailsY,valueWidth,9,C.dark);
        line(LEFT+16,detailsY+31,W-32);
        txt('Запчастини',LEFT+16,detailsY+46,240,9,C.gray);
        txt(chunkIndex===descriptionPieces.length-1?formatPdfMoney(item.partsCost):'—',valueX,detailsY+46,valueWidth,9,C.dark);
        txt('Роботи',LEFT+16,detailsY+77,240,9,C.gray);
        txt(chunkIndex===descriptionPieces.length-1?formatPdfMoney(item.laborCost):'—',valueX,detailsY+77,valueWidth,9,C.dark);
        // Keep the strip in the same position, but leave an equal visual gap
        // beneath it as between the labor row and the strip above.
        const totalStripY = top + h - 55;
        const totalStripH = 34;
        shape(LEFT+2,totalStripY,W-4,totalStripH,C.pale,6);
        // Use a fixed inset for a visually centered text baseline.
        const totalTextY = totalStripY + 9;
        txt('Загальна сума',LEFT+16,totalTextY,250,10,C.dark,'bold');
        txt(totalValue,valueX,totalTextY,valueWidth,10,C.dark,'bold');
      });
    });
  }
  footer();
  return doc;
}
