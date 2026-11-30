import { File, Paths } from 'expo-file-system';

import { SESSION_STATUS } from '@/features/charging';

import { api, unwrap, type Envelope } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';

import type {
  ChargingSession,
  Invoice,
  InvoiceDto,
  SessionDto,
  SessionStatus,
} from '../types/history.types';
import { minutesBetween } from '../utils/history';

const num = (v: number | string | null | undefined): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const text = (v: number | string | null | undefined): string | null => {
  const s = v === null || v === undefined ? '' : String(v).trim();
  return s ? s : null;
};

const paise = (v: number | string | null | undefined): number | null => {
  const n = num(v);
  return n === null ? null : Math.round(n * 100);
};

// Codes live with the charging protocol (OPEN_QUESTIONS #27).
export const toStatus = (code: number | string | null | undefined): SessionStatus | null => {
  const n = num(code);
  if (n === null) return null;
  if ((SESSION_STATUS.completed as readonly number[]).includes(n)) return 'completed';
  if ((SESSION_STATUS.active as readonly number[]).includes(n)) return 'active';
  return 'failed';
};

export const toSession = (dto: SessionDto): ChargingSession => {
  const wh = num(dto.totalWh);
  return {
    id: String(dto.id),
    transactionId: text(dto.transactionId),
    status: toStatus(dto.status) ?? 'failed',
    startedAt: text(dto.startDate),
    energyKwh: wh === null ? null : wh / 1000,
    durationMin: num(dto.charginDuration),
    costPaise: paise(dto.price),
    connectorId: text(dto.connectorId),
    sessionId: text(dto.session?.sessionId),
    powerKw: num(dto.charger?.capacity),
    powerType: text(dto.charger?.powerType),
    stationName: text(dto.charger?.station?.name) ?? '',
    address: text(dto.charger?.station?.stationLocation?.address) ?? '',
  };
};

// Same maths as the old invoice: energy charge = amount, rate = amount / kWh, tax split equally
// into SGST and CGST, total = price.
export const toInvoice = (dto: InvoiceDto): Invoice => {
  const wh = num(dto.totalWh);
  const kwh = wh === null ? null : wh / 1000;
  const energyPaise = paise(dto.amount);
  const place = dto.charger?.station?.stationLocation;
  const address = [place?.address, place?.city, place?.state, place?.pincode, place?.country]
    .map(part => text(part))
    .filter(Boolean)
    .join(', ');

  return {
    id: String(dto.id),
    transactionId: text(dto.transactionId),
    status: toStatus(dto.status),
    startedAt: text(dto.startDate),
    stoppedAt: text(dto.stopDate),
    durationMin: minutesBetween(text(dto.startDate), text(dto.stopDate)),
    energyKwh: kwh,
    startSoc: num(dto.startSoc),
    stopSoc: num(dto.stopSoc),
    chargerType: text(dto.charger?.powerType),
    connectorType: text(dto.connectorDetails?.portType),
    chargerId: text(dto.chargerId),
    connectorId: text(dto.connectorId),
    stationName: text(dto.charger?.station?.name) ?? '',
    address,
    helpNumber: text(dto.charger?.station?.helpNumber),
    vehicleRegNo: text(dto.vehicle?.regNo)?.toUpperCase() ?? null,
    energyPaise,
    ratePaise: energyPaise !== null && kwh ? Math.round(energyPaise / kwh) : null,
    taxPaise: paise(dto.gst),
    taxPercent: num(dto.calcTaxPercent),
    totalPaise: paise(dto.price),
  };
};

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46]; // "%PDF"

export const isPdf = (bytes: Uint8Array): boolean => PDF_MAGIC.every((b, i) => bytes[i] === b);

// A JSON error body's `message`, read from the bytes the server sent instead of a PDF.
export const messageIn = (bytes: Uint8Array): string | null => {
  const text = String.fromCharCode(...bytes.slice(0, 2000));
  try {
    const body = JSON.parse(text) as { message?: unknown };
    return typeof body.message === 'string' && body.message.trim() ? body.message.trim() : null;
  } catch {
    return null;
  }
};

export const invoiceNotPdf = (message: string | null) =>
  Object.assign(new Error(message ?? 'The invoice file is not a PDF'), {
    name: 'InvoiceNotPdf',
    serverMessage: message,
  });

export const isInvoiceNotPdf = (
  error: unknown,
): error is Error & { serverMessage: string | null } =>
  error instanceof Error && error.name === 'InvoiceNotPdf';

export const historyApi = {
  getSessions: async (): Promise<ChargingSession[]> => {
    const res = await api.get<Envelope<{ transactions?: SessionDto[] | null } | null>>(
      ENDPOINTS.CHARGING.HISTORY,
    );
    return (unwrap(res)?.transactions ?? []).map(toSession);
  },

  getInvoice: async (transactionId: string): Promise<Invoice> => {
    const res = await api.get<Envelope<InvoiceDto>>(ENDPOINTS.INVOICE.SUMMARY(transactionId));
    return toInvoice(unwrap(res));
  },

  // Through the API client, so an expired token is refreshed like any call. Only real PDF bytes
  // are saved (an error page never becomes a broken .pdf), into the cache: the share sheet is
  // where the driver keeps it.
  downloadInvoicePdf: async (transactionId: string, fileName: string): Promise<string> => {
    const res = await api.get<ArrayBuffer>(ENDPOINTS.INVOICE.PDF(transactionId), {
      responseType: 'arraybuffer',
      headers: { Accept: 'application/pdf' },
    });
    const bytes = new Uint8Array(res.data);
    if (!isPdf(bytes)) throw invoiceNotPdf(messageIn(bytes));

    const file = new File(Paths.cache, fileName);
    file.create({ overwrite: true });
    await file.write(bytes);
    return file.uri;
  },
};
