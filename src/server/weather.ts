import type { Destination, ItineraryDay } from '../shared/types.ts';

export interface WeatherDayForecast {
  mode: 'live' | 'demo';
  condition: ItineraryDay['weatherCondition'];
  tempC: number;
  summary: string;
  isOutdoorRisk: boolean;
}

export async function fetchDestinationWeather(
  destination: Destination,
  daysCount: number
): Promise<WeatherDayForecast[]> {
  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();

  if (apiKey) {
    try {
      const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${encodeURIComponent(
        destination.lat
      )}&lon=${encodeURIComponent(destination.lng)}&units=metric&appid=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = (await res.json()) as {
          list?: Array<{
            main?: { temp?: number };
            weather?: Array<{ main?: string; description?: string }>;
            wind?: { speed?: number };
          }>;
        };
        const list = json.list || [];
        if (list.length > 0) {
          const days: WeatherDayForecast[] = [];
          for (let i = 0; i < daysCount; i++) {
            const sample = list[Math.min(list.length - 1, i * 8)];
            const mainWeather = (sample.weather?.[0]?.main || 'Clear').toLowerCase();
            const windSpeed = sample.wind?.speed || 0;
            let condition: ItineraryDay['weatherCondition'] = 'Sunny';
            let isOutdoorRisk = false;
            if (mainWeather.includes('thunder') || mainWeather.includes('storm')) {
              condition = 'Storm';
              isOutdoorRisk = true;
            } else if (mainWeather.includes('rain') || mainWeather.includes('drizzle')) {
              condition = 'Rain';
              isOutdoorRisk = true;
            } else if (windSpeed > 11) {
              condition = 'Windy';
              isOutdoorRisk = true;
            } else if (mainWeather.includes('cloud')) {
              condition = 'Partly Cloudy';
            }
            days.push({
              mode: 'live',
              condition,
              tempC: Math.round(sample.main?.temp ?? 20),
              summary: `Live OpenWeather forecast: ${sample.weather?.[0]?.description || condition}`,
              isOutdoorRisk,
            });
          }
          return days;
        }
      }
    } catch (err) {
      console.warn('[DuoTrip Weather] OpenWeather request failed, switching to demo forecast mode:', err);
    }
  }

  // Clearly labelled Demo Weather Forecast Mode based on destination climate
  const baseTemp =
    destination.climate === 'tropical'
      ? 28
      : destination.climate === 'arid'
      ? 26
      : destination.climate === 'alpine'
      ? 13
      : destination.climate === 'coastal'
      ? 22
      : 19;

  const days: WeatherDayForecast[] = [];
  for (let i = 0; i < daysCount; i++) {
    const isRainDay = i % 4 === 2;
    const isBreezy = i % 5 === 3;
    const condition: ItineraryDay['weatherCondition'] = isRainDay
      ? 'Rain'
      : isBreezy
      ? 'Partly Cloudy'
      : 'Sunny';

    days.push({
      mode: 'demo',
      condition,
      tempC: baseTemp + (i % 3) - 1,
      summary: isRainDay
        ? 'Demo Weather Mode: Passing afternoon showers — Plan B indoor swap suggested.'
        : 'Demo Weather Mode: Mild, clear travel conditions.',
      isOutdoorRisk: isRainDay,
    });
  }
  return days;
}
