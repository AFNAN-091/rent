const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

async function fetchJson(path) {
  const response = await fetch(`${API_BASE_URL}${path}`);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
}

export function getRoutes() {
  return fetchJson("/routes/");
}

export function getRoute(routeId) {
  return fetchJson(`/routes/${routeId}/`);
}

export function getFare(routeId, fromStopId, toStopId) {
  return fetchJson(`/fares/?route_id=${routeId}&from_stop=${fromStopId}&to_stop=${toStopId}`);
}
