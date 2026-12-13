import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { HourForecast } from '@/services/weather/gearAdvice';

/** Ícone Ionicons para um símbolo da MET Norway. */
export function weatherIcon(h: HourForecast): ComponentProps<typeof Ionicons>['name'] {
  const s = h.symbol ?? '';
  if (s.includes('thunder')) return 'thunderstorm';
  if (s.includes('snow') || s.includes('sleet')) return 'snow';
  if (s.includes('rain') || s.includes('showers')) return 'rainy';
  if (s.includes('fog')) return 'cloudy';
  if (s.includes('cloudy')) return s.includes('partly') ? 'partly-sunny' : 'cloud';
  if (s.includes('night')) return 'moon';
  return 'sunny';
}

/** Descrição curta em português. */
export function weatherLabel(h: HourForecast): string {
  const s = h.symbol ?? '';
  if (s.includes('thunder')) return 'Trovoada';
  if (s.includes('snow')) return 'Neve';
  if (s.includes('sleet')) return 'Água-neve';
  if (s.includes('heavyrain')) return 'Chuva forte';
  if (s.includes('lightrain') || s.includes('lightrainshowers')) return 'Chuva fraca';
  if (s.includes('rain') || s.includes('showers')) return 'Chuva';
  if (s.includes('fog')) return 'Nevoeiro';
  if (s.includes('partlycloudy')) return 'Pouco nublado';
  if (s.includes('cloudy')) return 'Nublado';
  if (s.includes('fair')) return 'Quase limpo';
  return 'Céu limpo';
}
