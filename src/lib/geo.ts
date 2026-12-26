// Place search via Open-Meteo's free geocoding API (no key). Only the typed place name is sent.
export interface Place { name: string; admin?: string; country: string; lat: number; lon: number; zone: string }
export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&format=json&name=${encodeURIComponent(q)}`, { signal })
  if (!r.ok) throw new Error('Place search failed (' + r.status + ')')
  const j = await r.json()
  return (j.results ?? []).map((x: any) => ({ name: x.name, admin: x.admin1, country: x.country, lat: x.latitude, lon: x.longitude, zone: x.timezone }))
}
