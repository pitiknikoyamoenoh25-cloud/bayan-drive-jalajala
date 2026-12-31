import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./style.css";

// Bayan Drive uses OpenStreetMap road tiles and OSRM road-routing data.
// Barangay names follow the 11 official PSGC barangay entries for Jala-Jala.
const START = [121.3238, 14.3536];
const MUNICIPALITY = "Jala-Jala, Rizal, Philippines";
const BARANGAYS = [
  "Bagumbong", "Bayugo", "Lubo", "Paalaman", "Pagkalinawan", "Palaypalay",
  "Punta", "Second District", "Sipsipin", "Special District", "Third District"
];
const state = {
  lng: START[0], lat: START[1], heading: 0, speed: 0,
  throttle: false, brake: false, left: false, right: false,
  running: false, last: performance.now(), route: [], routeDistance: 0,
  routeLength: 0, destination: null, destinationName: "Town Proper",
  alternatives: [], selectedAlternative: 0, mapMode: "DRIVE", loadingRoute: false
};

const map = new maplibregl.Map({
  container: "map",
  style: { version: 8, sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, attribution: "© OpenStreetMap contributors" } }, layers: [{ id: "osm", type: "raster", source: "osm" }] },
  center: START, zoom: 15.2, pitch: 58, bearing: 0, maxZoom: 19, minZoom: 11, antialias: true
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
const $ = id => document.getElementById(id);
const speedEl = $("speed"), gearEl = $("gear"), coordsEl = $("coords");
const locationEl = $("locationName"), statusEl = $("status");

const car = document.createElement("div");
car.className = "player-car";
car.innerHTML = `<svg viewBox="0 0 64 104" aria-hidden="true"><ellipse cx="32" cy="54" rx="27" ry="44" fill="#000" opacity=".35"/><path d="M18 8 Q32 0 46 8 L54 28 L58 78 Q56 93 46 96 L18 96 Q8 93 6 78 L10 28Z" fill="#f4f6f8" stroke="#18222b" stroke-width="3"/><path d="M17 22 Q32 15 47 22 L49 42 L15 42Z" fill="#263d50"/><path d="M14 49 L50 49 L48 76 L16 76Z" fill="#d7e1e8"/><path d="M18 81 L46 81 L43 91 L21 91Z" fill="#243746"/><rect x="5" y="28" width="7" height="17" rx="3" fill="#1c2730"/><rect x="52" y="28" width="7" height="17" rx="3" fill="#1c2730"/><rect x="6" y="77" width="7" height="15" rx="3" fill="#1c2730"/><rect x="51" y="77" width="7" height="15" rx="3" fill="#1c2730"/><rect x="15" y="5" width="11" height="5" rx="2" fill="#fff5c2"/><rect x="38" y="5" width="11" height="5" rx="2" fill="#fff5c2"/></svg>`;
const carMarker = new maplibregl.Marker({ element: car, anchor: "center" }).setLngLat(START).addTo(map);
const destinationMarkerEl = document.createElement("div");
destinationMarkerEl.className = "destination-pin";
destinationMarkerEl.textContent = "★";
const destinationMarker = new maplibregl.Marker({ element: destinationMarkerEl, anchor: "bottom" });

function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 2800);
}
function haversine(a, b) {
  const R = 6371000, p = Math.PI / 180;
  const dLat = (b[1] - a[1]) * p, dLng = (b[0] - a[0]) * p;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * p) * Math.cos(b[1] * p) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
function lineLength(coords) { let n = 0; for (let i = 1; i < coords.length; i++) n += haversine(coords[i - 1], coords[i]); return n; }
function pointAtDistance(coords, distance) {
  let left = distance;
  for (let i = 1; i < coords.length; i++) {
    const seg = haversine(coords[i - 1], coords[i]);
    if (left <= seg) {
      const t = seg ? left / seg : 0;
      const a = coords[i - 1], b = coords[i];
      const heading = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
      return { point: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], heading };
    }
    left -= seg;
  }
  const a = coords[coords.length - 2], b = coords[coords.length - 1];
  return { point: b, heading: Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI };
}
function updateRouteLayer(coords) {
  const data = { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } };
  if (map.getSource("drive-route")) map.getSource("drive-route").setData(data);
  else {
    map.addSource("drive-route", { type: "geojson", data });
    map.addLayer({ id: "drive-route-outline", type: "line", source: "drive-route", paint: { "line-color": "#092b3b", "line-width": 8, "line-opacity": .75 } });
    map.addLayer({ id: "drive-route-line", type: "line", source: "drive-route", paint: { "line-color": "#39e59b", "line-width": 4, "line-opacity": .95, "line-dasharray": [1.2, 1] } });
  }
}
async function geocodeBarangay(name) {
  const q = encodeURIComponent(`Barangay ${name}, ${MUNICIPALITY}`);
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ph&viewbox=121.28,14.40,121.40,14.28&bounded=1&q=${q}`;
  const response = await fetch(url, { headers: { "Accept": "application/json" } });
  if (!response.ok) throw new Error("Could not look up barangay location.");
  const results = await response.json();
  if (!results.length) throw new Error(`No mapped center found for Barangay ${name}.`);
  return [Number(results[0].lon), Number(results[0].lat)];
}
async function getRoadRoute(to) {
  const from = [state.lng, state.lat];
  const url = `https://router.project-osrm.org/route/v1/driving/${from[0]},${from[1]};${to[0]},${to[1]}?overview=full&geometries=geojson&alternatives=true&steps=true`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Road route service is unavailable. Try again in a moment.");
  const data = await response.json();
  if (data.code !== "Ok" || !data.routes?.length) throw new Error("No drivable road route was found to that destination.");
  return data.routes;
}
function selectRoute(index) {
  if (!state.alternatives.length) return;
  state.selectedAlternative = (index + state.alternatives.length) % state.alternatives.length;
  const r = state.alternatives[state.selectedAlternative];
  state.route = r.geometry.coordinates;
  state.routeLength = lineLength(state.route);
  state.routeDistance = 0;
  updateRouteLayer(state.route);
  const end = state.route[state.route.length - 1];
  destinationMarker.setLngLat(end).addTo(map);
  map.fitBounds([state.route[0], end], { padding: { top: 170, bottom: 190, left: 45, right: 45 }, maxZoom: 16.5, duration: 900 });
  toast(`Route ${state.selectedAlternative + 1} selected · ${(r.distance / 1000).toFixed(1)} km`);
}
async function setDestination(name) {
  if (!name) {
    state.destination = null; state.destinationName = "Free Drive";
    state.route = []; state.alternatives = []; state.routeLength = 0; state.routeDistance = 0;
    destinationMarker.remove();
    if (map.getSource("drive-route")) map.getSource("drive-route").setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [] } });
    toast("Choose a barangay to load a road route."); return;
  }
  if (state.loadingRoute) return;
  state.loadingRoute = true; $("destination").disabled = true;
  try {
    toast(`Finding Barangay ${name}…`);
    const point = await geocodeBarangay(name);
    const routes = await getRoadRoute(point);
    state.destination = { point, name }; state.destinationName = name; state.alternatives = routes;
    selectRoute(0);
    locationEl.textContent = `To Barangay ${name}`;
  } catch (err) { toast(err.message || "Unable to load this route."); }
  finally { state.loadingRoute = false; $("destination").disabled = false; }
}
function updateHud() {
  speedEl.textContent = Math.round(state.speed);
  gearEl.textContent = state.speed > .5 ? "D" : "N";
  coordsEl.textContent = `${state.lat.toFixed(5)}, ${state.lng.toFixed(5)}`;
  statusEl.textContent = state.running ? "ENGINE ON" : "ENGINE OFF";
  car.style.transform = `translate(-50%,-50%) rotate(${state.heading}deg)`;
  if (state.routeLength && state.destination) {
    const remaining = Math.max(0, state.routeLength - state.routeDistance);
    locationEl.textContent = remaining < 25 ? `Arrived · ${state.destinationName}` : `${(remaining / 1000).toFixed(2)} km · ${state.destinationName}`;
  } else if (!state.destination) locationEl.textContent = "Choose a barangay destination";
}
function frame(now) {
  const dt = Math.min((now - state.last) / 1000, .05); state.last = now;
  if (state.running && state.route.length > 1 && state.routeDistance < state.routeLength) {
    if (state.throttle) state.speed = Math.min(65, state.speed + 22 * dt);
    else state.speed = Math.max(0, state.speed - 5 * dt);
    if (state.brake) state.speed = Math.max(0, state.speed - 42 * dt);
    // Steering selects alternate real-road routes; it never drives the car off-road.
    if (state.left && state.alternatives.length > 1) { selectRoute(state.selectedAlternative - 1); state.left = false; }
    if (state.right && state.alternatives.length > 1) { selectRoute(state.selectedAlternative + 1); state.right = false; }
    state.routeDistance = Math.min(state.routeLength, state.routeDistance + state.speed / 3.6 * dt);
    const pos = pointAtDistance(state.route, state.routeDistance);
    state.lng = pos.point[0]; state.lat = pos.point[1]; state.heading = pos.heading;
    carMarker.setLngLat(pos.point);
    map.jumpTo({ center: pos.point, bearing: -state.heading, pitch: state.mapMode === "DRIVE" ? 58 : 0 });
    if (state.routeDistance >= state.routeLength) { state.speed = 0; toast(`Arrived at Barangay ${state.destinationName}!`); }
  } else if (state.running && (!state.route.length || !state.destination)) {
    state.speed = Math.max(0, state.speed - 10 * dt);
  }
  updateHud(); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function setHeld(id, key) {
  const el = $(id);
  const down = e => { e.preventDefault(); state[key] = true; };
  const up = e => { e.preventDefault(); state[key] = false; };
  el.addEventListener("pointerdown", down);
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev => el.addEventListener(ev, up));
}
setHeld("gas", "throttle"); setHeld("brake", "brake");
setHeld("left", "left"); setHeld("right", "right");
const keyMap = { ArrowUp: "throttle", KeyW: "throttle", ArrowDown: "brake", KeyS: "brake", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
window.addEventListener("keydown", e => { if (keyMap[e.code]) { e.preventDefault(); state[keyMap[e.code]] = true; } });
window.addEventListener("keyup", e => { if (keyMap[e.code]) { e.preventDefault(); state[keyMap[e.code]] = false; } });
window.addEventListener("blur", () => { state.throttle = state.brake = state.left = state.right = false; });

$("start").addEventListener("click", () => {
  state.running = true; $("startScreen").classList.add("hidden");
  toast("Engine started. Select a barangay, then accelerate!");
});
$("recenter").addEventListener("click", () => map.flyTo({ center: [state.lng, state.lat], zoom: 15.4, pitch: state.mapMode === "DRIVE" ? 58 : 0, bearing: -state.heading }));
$("mapMode").addEventListener("click", () => {
  state.mapMode = state.mapMode === "DRIVE" ? "MAP" : "DRIVE";
  $("mapMode").textContent = state.mapMode === "DRIVE" ? "MAP VIEW" : "DRIVE VIEW";
  map.easeTo({ pitch: state.mapMode === "DRIVE" ? 58 : 0, bearing: state.mapMode === "DRIVE" ? -state.heading : 0 });
});
$("destination").addEventListener("change", e => setDestination(e.target.value));
map.on("load", () => toast("Road map loaded · © OpenStreetMap · Routing by OSRM"));
map.on("error", e => { if (e.error) console.warn("Map issue:", e.error.message); });


// Installable PWA support. The live map and routing still require internet access.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(error =>
      console.warn("PWA service worker registration failed:", error)
    );
  });
}
