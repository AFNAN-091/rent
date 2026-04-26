import { useEffect, useState } from "react";
import { getFare, getRoute, getRoutes } from "./api";

function App() {
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState("");
  const [selectedFromStop, setSelectedFromStop] = useState("");
  const [selectedToStop, setSelectedToStop] = useState("");
  const [routeDetail, setRouteDetail] = useState(null);
  const [fareResult, setFareResult] = useState(null);
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loadingFare, setLoadingFare] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadRoutes() {
      try {
        setLoadingRoutes(true);
        const data = await getRoutes();
        setRoutes(data);
        if (data.length > 0) {
          setSelectedRouteId(String(data[0].id));
        }
      } catch (err) {
        setError("Failed to load routes. Make sure the Django API is running.");
      } finally {
        setLoadingRoutes(false);
      }
    }

    loadRoutes();
  }, []);

  useEffect(() => {
    if (!selectedRouteId) {
      setRouteDetail(null);
      return;
    }

    async function loadRouteDetail() {
      try {
        setLoadingDetail(true);
        setError("");
        setFareResult(null);
        setSelectedFromStop("");
        setSelectedToStop("");
        const data = await getRoute(selectedRouteId);
        setRouteDetail(data);
      } catch (err) {
        setError("Failed to load stops for the selected route.");
      } finally {
        setLoadingDetail(false);
      }
    }

    loadRouteDetail();
  }, [selectedRouteId]);

  async function handleFindFare(event) {
    event.preventDefault();

    if (!selectedRouteId || !selectedFromStop || !selectedToStop) {
      setError("Select a route, a source stop, and a destination stop.");
      return;
    }

    if (selectedFromStop === selectedToStop) {
      setError("Source and destination cannot be the same.");
      return;
    }

    try {
      setLoadingFare(true);
      setError("");
      const data = await getFare(selectedRouteId, selectedFromStop, selectedToStop);
      setFareResult(data);
    } catch (err) {
      setFareResult(null);
      setError("Fare not found for the selected route and stops.");
    } finally {
      setLoadingFare(false);
    }
  }

  const stops = routeDetail?.stops ?? [];
  const fromStopOrder = stops.find((stop) => String(stop.id) === selectedFromStop)?.order ?? 0;
  const destinationStops = stops.filter((stop) => stop.order > fromStopOrder);

  return (
    <main className="app-shell">
      <section className="hero">
        <p className="eyebrow">Dhaka Route Rent Finder</p>
        <h1>Find the fare for any source and destination on a route.</h1>
        <p className="intro">
          React handles the route selection UI while Django serves route, stop, and fare data
          from the extracted PDF dataset.
        </p>
      </section>

      <section className="panel">
        <form className="lookup-form" onSubmit={handleFindFare}>
          <label>
            <span>Route</span>
            <select
              value={selectedRouteId}
              onChange={(event) => setSelectedRouteId(event.target.value)}
              disabled={loadingRoutes}
            >
              {routes.map((route) => (
                <option key={route.id} value={route.id}>
                  {route.code} - {route.name_bn}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Source</span>
            <select
              value={selectedFromStop}
              onChange={(event) => {
                setSelectedFromStop(event.target.value);
                setSelectedToStop("");
                setFareResult(null);
              }}
              disabled={loadingDetail || stops.length === 0}
            >
              <option value="">Select source stop</option>
              {stops.map((stop) => (
                <option key={stop.id} value={stop.id}>
                  {stop.order}. {stop.name_bn}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Destination</span>
            <select
              value={selectedToStop}
              onChange={(event) => setSelectedToStop(event.target.value)}
              disabled={!selectedFromStop}
            >
              <option value="">Select destination stop</option>
              {destinationStops.map((stop) => (
                <option key={stop.id} value={stop.id}>
                  {stop.order}. {stop.name_bn}
                </option>
              ))}
            </select>
          </label>

          <button type="submit" disabled={loadingFare}>
            {loadingFare ? "Checking fare..." : "Find fare"}
          </button>
        </form>

        {error ? <p className="message error">{error}</p> : null}
        {loadingRoutes ? <p className="message">Loading routes...</p> : null}
        {loadingDetail ? <p className="message">Loading stops...</p> : null}

        {fareResult ? (
          <article className="fare-card">
            <p className="fare-label">Fare</p>
            <h2>৳ {fareResult.fare}</h2>
            <p>
              {fareResult.from_stop_name} to {fareResult.to_stop_name}
            </p>
            <p className="muted">Route {fareResult.route_code}</p>
          </article>
        ) : null}

        {routeDetail ? (
          <section className="route-meta">
            <div>
              <p className="meta-label">Route</p>
              <strong>
                {routeDetail.code} - {routeDetail.name_bn}
              </strong>
            </div>
            <div>
              <p className="meta-label">Distance</p>
              <strong>{routeDetail.total_distance_km} km</strong>
            </div>
            <div>
              <p className="meta-label">Minimum fare</p>
              <strong>৳ {routeDetail.minimum_fare}</strong>
            </div>
          </section>
        ) : null}
      </section>
    </main>
  );
}

export default App;
