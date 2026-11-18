import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap, LayersControl, Circle } from 'react-leaflet';
import { useEffect } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function Recenter({ center, follow }) {
  const map = useMap();
  useEffect(() => {
    if (center && follow) map.setView(center, map.getZoom(), { animate: true });
  }, [center, follow, map]);
  return null;
}

export default function TrackingMap({
  points = [], current = null, follow = true, height = '100%',
  center = [23.685, 90.3563], navRoute = null, destination = null, waypoints = []
}) {
  const mapCenter = current ? [current.lat, current.lng] : center;
  const polyline = points.map((p) => [p.lat, p.lng]);
  const start = points[0];
  const end = points[points.length - 1];

  // ✅ Breadcrumbs (প্রতি ৫টি পয়েন্ট পর পর একটি ডট)
  const breadcrumbs = points.filter((_, index) => index % 5 === 0);

  const waypointIcon = L.divIcon({
    className: 'custom-div-icon',
    html: `<div style="background-color:#F9A825; width:20px; height:20px; border-radius:50%; border:3px solid white; box-shadow:0 2px 4px rgba(0,0,0,0.3);"></div>`,
    iconSize: [20, 20], iconAnchor: [10, 10]
  });

  return (
    <div style={{ height, width: '100%' }}>
      <MapContainer center={mapCenter} zoom={15} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
        {/* ✅ Map Layers Control (Standard, Satellite, Terrain) */}
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="Standard (Roadmap)">
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap' />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="Satellite">
            <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution='&copy; Esri' />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="Terrain (Hills)">
            <TileLayer url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png" attribution='&copy; OpenTopoMap' />
          </LayersControl.BaseLayer>
        </LayersControl>

        <Recenter center={current ? [current.lat, current.lng] : null} follow={follow} />

        {/* Navigation Route */}
        {navRoute && navRoute.length > 0 && <Polyline positions={navRoute} color="#1E88E5" weight={5} opacity={0.8} dashArray="5, 10" />}
        {destination && <Marker position={destination}><Popup>🎯 গন্তব্য</Popup></Marker>}

        {/* Recorded Route */}
        {polyline.length > 1 && <Polyline positions={polyline} color="#2E7D32" weight={5} opacity={0.9} />}

        {/* ✅ Breadcrumbs (ছোট নীল ডট) */}
        {breadcrumbs.map((pt, i) => (
          <Circle key={i} center={[pt.lat, pt.lng]} radius={2} pathOptions={{ color: 'white', fillColor: '#1E88E5', fillOpacity: 1, weight: 1 }} />
        ))}

        {current && <Marker position={[current.lat, current.lng]}><Popup>📍 আপনি এখানে</Popup></Marker>}
        {start && <Marker position={[start.lat, start.lng]}><Popup>🚩 শুরু</Popup></Marker>}
        {end && points.length > 1 && <Marker position={[end.lat, end.lng]}><Popup>🏁 শেষ</Popup></Marker>}

        {/* Waypoints */}
        {waypoints.map(wp => (
          <Marker key={wp.id} position={[wp.lat, wp.lng]} icon={waypointIcon}>
            <Popup>
              <div className="w-48">
                {wp.image && <img src={wp.image} className="w-full h-24 object-cover rounded mb-2" alt="waypoint" />}
                <p className="text-sm font-semibold">{wp.note || 'নোট নেই'}</p>
                <p className="text-[10px] text-gray-500">{new Date(wp.timestamp).toLocaleTimeString()}</p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}