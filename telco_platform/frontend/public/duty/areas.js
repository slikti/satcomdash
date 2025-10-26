// public/areas.js v3
let map, drawnItems;
let areas = [];

async function loadAreas() {
  const res = await fetch("/api/areas", { cache: "no-store" });
  const data = await res.json();
  areas = data.areas || [];
}

function initMap() {
  const center = [50.2796, 127.5405]; // Благовещенск
  map = L.map('map').setView(center, 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);

  drawnItems = new L.FeatureGroup();
  map.addLayer(drawnItems);

  const drawControl = new L.Control.Draw({
    edit: { featureGroup: drawnItems, remove: true },
    draw: { polygon: true, rectangle: false, circle: false, marker: false, polyline: false, circlemarker: false }
  });
  map.addControl(drawControl);

  areas.forEach(a => {
    if (a.geometry) {
      const layer = L.geoJSON(a.geometry).getLayers()[0];
      if (layer) {
        layer.options.color = '#69e0ff';
        layer.bindTooltip(a.name);
        layer.options.areaId = a.id;
        drawnItems.addLayer(layer);
      }
    }
  });

  map.on(L.Draw.Event.CREATED, (e) => {
    const layer = e.layer;
    const nameInput = document.getElementById('areaName');
    const name = (nameInput.value || 'Район').trim();
    const id = 'area-' + Date.now();
    layer.bindTooltip(name);
    layer.options.color = '#b388ff';
    layer.options.areaId = id;
    drawnItems.addLayer(layer);
    areas.push({ id, name, geometry: layer.toGeoJSON() });
    nameInput.value = '';
  });

  map.on(L.Draw.Event.EDITED, (e) => {
    e.layers.eachLayer(layer => {
      const id = layer.options.areaId;
      const idx = areas.findIndex(a => a.id === id);
      if (idx !== -1) areas[idx].geometry = layer.toGeoJSON();
    });
  });

  map.on(L.Draw.Event.DELETED, (e) => {
    e.layers.eachLayer(layer => {
      const id = layer.options.areaId;
      areas = areas.filter(a => a.id !== id);
    });
  });
}

async function saveAreas() {
  const current = [];
  drawnItems.eachLayer(layer => {
    const id = layer.options.areaId || ('area-' + Date.now() + Math.random().toString(36).slice(2,6));
    const name = (layer.getTooltip() && layer.getTooltip().getContent()) || 'Район';
    current.push({ id, name, geometry: layer.toGeoJSON() });
  });
  const res = await fetch('/api/areas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ areas: current })
  });
  alert(res.ok ? 'Сохранено' : 'Ошибка сохранения');
}

document.getElementById('saveBtn').addEventListener('click', saveAreas);

(async function main(){ await loadAreas(); initMap(); })();
