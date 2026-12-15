import type { CountryCode, CountryRegulation, PlannedRoute, RegulationItem, Stage } from '../../domain/types';
import { gearAdvice, type GearAdvice, type HourForecast, type PointWeather, type WeatherPoint } from '../weather/gearAdvice';

/**
 * Aviso "Antes de partir" para as viagens grandes (ex.: uma ida aos Picos da Europa):
 * verificação da mota, equipamento conforme o tempo previsto para os dias da viagem
 * e as leis dos países por onde se passa fora de Portugal.
 */

/** A partir daqui a viagem conta como "grande". */
export const LONG_TRIP_KM = 250;
export const LONG_TRIP_MIN = 4 * 60;
/** Tempo de condução por dia ao dividir a viagem em dias (sem contar paragens). */
export const RIDE_MIN_PER_DAY = 6 * 60;
/** Hora a que cada dia de viagem começa (a seguir ao primeiro). */
export const DAY_START_HOUR = 9;

export function isLongTrip(route: Pick<PlannedRoute, 'distanceKm' | 'durationMin'>): boolean {
  return route.distanceKm >= LONG_TRIP_KM || route.durationMin >= LONG_TRIP_MIN;
}

export type TripDay = {
  /** 0 = primeiro dia. */
  index: number;
  stages: Stage[];
  distanceKm: number;
  durationMin: number;
};

/**
 * Divide a viagem em dias, fechando cada dia no fim de uma etapa (numa paragem).
 * Um dia leva etapas até somar cerca de 6 h de condução; uma etapa mais longa
 * do que isso fica sozinha nesse dia.
 */
export function splitIntoDays(stages: Stage[], maxRideMin = RIDE_MIN_PER_DAY): TripDay[] {
  const days: TripDay[] = [];
  let cur: TripDay | null = null;
  for (const s of stages) {
    if (!cur || (cur.stages.length && cur.durationMin + s.durationMin > maxRideMin)) {
      cur = { index: days.length, stages: [], distanceKm: 0, durationMin: 0 };
      days.push(cur);
    }
    cur.stages.push(s);
    cur.distanceKm += s.distanceKm;
    cur.durationMin += s.durationMin;
  }
  return days;
}

/** Início de um dia de viagem: `dayOffset` dias depois de `from`, às 9h (hora local). */
export function dayStart(from: number, dayOffset: number, hour = DAY_START_HOUR): number {
  const d = new Date(from);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
}

export type DayWeatherPoint = WeatherPoint & { day: number };

/**
 * Pontos onde ver o tempo em cada dia da viagem: partida e chegada de cada etapa
 * (mais o meio das etapas longas), à hora prevista de passagem. O primeiro dia
 * começa em `departure`; os seguintes às 9h dos dias seguintes.
 */
export function tripWeatherPoints(days: TripDay[], departure: number): DayWeatherPoint[] {
  const pts: DayWeatherPoint[] = [];
  days.forEach((day, i) => {
    let t = i === 0 ? departure : dayStart(departure, i);
    const first = day.stages[0];
    if (!first) return;
    pts.push({ day: i, name: first.from.name, coord: first.from.coord, eta: t });
    for (const s of day.stages) {
      if (s.distanceKm > 120 && s.geometry.length > 2) {
        const mid = s.geometry[Math.floor(s.geometry.length / 2)];
        pts.push({ day: i, name: `A meio: ${s.from.name} → ${s.to.name}`, coord: mid, eta: t + (s.durationMin / 2) * 60_000 });
      }
      t += s.durationMin * 60_000;
      pts.push({ day: i, name: s.to.name, coord: s.to.coord, eta: t });
    }
  });
  return pts;
}

export type DayWeatherSummary = {
  day: number;
  /** Sem previsão para nenhum ponto do dia. */
  unknown: boolean;
  minT?: number;
  maxT?: number;
  maxWindKmh?: number;
  rain: boolean;
  advice: GearAdvice[];
};

const wetHour = (h: HourForecast) => h.rain >= 0.2 || /rain|sleet|snow|showers/.test(h.symbol ?? '');

/** Resumo do tempo de cada dia (mín./máx., vento, chuva) e o equipamento para esse dia. */
export function summarizeDays(points: (PointWeather & { day: number })[], dayCount: number): DayWeatherSummary[] {
  return Array.from({ length: dayCount }, (_, day) => {
    const pts = points.filter((p) => p.day === day);
    const hours = pts.map((p) => p.hour).filter((h): h is HourForecast => !!h);
    if (!hours.length) return { day, unknown: true, rain: false, advice: [] };
    return {
      day,
      unknown: false,
      minT: Math.min(...hours.map((h) => h.temp)),
      maxT: Math.max(...hours.map((h) => h.temp)),
      maxWindKmh: Math.round(Math.max(...hours.map((h) => h.wind)) * 3.6),
      rain: hours.some(wetHour),
      advice: gearAdvice(pts),
    };
  });
}

export type CheckItem = { id: string; title: string; detail: string };

/** Lembrete de manutenção e verificação da mota antes de uma viagem grande. */
export function bikeChecklist(route: Pick<PlannedRoute, 'distanceKm' | 'countries'>): CheckItem[] {
  const km = Math.round(route.distanceKm);
  const abroad = route.countries.some((c) => c !== 'PT');
  const items: CheckItem[] = [
    {
      id: 'revisao',
      title: 'Revisão em dia',
      detail: `A viagem soma cerca de ${km} km. Se a próxima revisão ou mudança de óleo calha a menos disso, faz antes de partir.`,
    },
    { id: 'pneus', title: 'Pneus: pressão e piso', detail: 'Pressão a frio (com carga e passageiro, se for o caso) e piso com margem para os km todos.' },
    { id: 'travoes', title: 'Travões', detail: 'Pastilhas com espessura e líquido de travões no nível e dentro do prazo.' },
    { id: 'oleo', title: 'Óleo e refrigeração', detail: 'Nível do óleo do motor e do líquido de refrigeração; sem fugas.' },
    { id: 'transmissao', title: 'Corrente ou correia', detail: 'Tensão certa e corrente lubrificada. Leva lubrificante se a viagem tem vários dias.' },
    { id: 'luzes', title: 'Luzes, piscas e buzina', detail: 'Médios, máximos, travão, piscas e buzina a funcionar. Lâmpadas de reserva se a mota não for LED.' },
    { id: 'bateria', title: 'Bateria e carregadores', detail: 'Bateria em bom estado; carregador do telemóvel/GPS e intercomunicador carregado.' },
    { id: 'kit', title: 'Kit de furos e ferramentas', detail: 'Kit de reparação de furos, compressor ou cartuchos, ferramentas da mota e abraçadeiras.' },
    {
      id: 'documentos',
      title: 'Documentos',
      detail: abroad
        ? 'Carta de condução, documento único/certificado de matrícula, seguro (certificado internacional/carta verde) e Cartão Europeu de Seguro de Doença.'
        : 'Carta de condução, documento único/certificado de matrícula e seguro.',
    },
    { id: 'assistencia', title: 'Assistência em viagem', detail: abroad ? 'Confirma se o seguro inclui assistência no estrangeiro e guarda o número.' : 'Confirma se o seguro inclui assistência e guarda o número.' },
  ];
  return items;
}

export type CountryLaws = {
  country: CountryCode;
  name: string;
  flag: string;
  emergencyNumber: string;
  sourceUrl: string;
  lastVerified: string;
  mandatory: RegulationItem[];
  recommended: RegulationItem[];
};

/** Leis e equipamento dos países da rota que não são Portugal, pela ordem em que se entra. */
export function countryLawsFor(route: Pick<PlannedRoute, 'countries'>, regulations: CountryRegulation[]): CountryLaws[] {
  return route.countries
    .filter((c) => c !== 'PT')
    .map((c) => regulations.find((r) => r.country === c))
    .filter((r): r is CountryRegulation => !!r)
    .map((r) => ({
      country: r.country,
      name: r.name,
      flag: r.flag,
      emergencyNumber: r.emergencyNumber,
      sourceUrl: r.sourceUrl,
      lastVerified: r.lastVerified,
      mandatory: r.items.filter((i) => i.level === 'obrigatorio'),
      recommended: r.items.filter((i) => i.level === 'recomendado'),
    }));
}
