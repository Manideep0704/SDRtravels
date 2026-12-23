import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const DEFAULT_CENTER = [17.385, 78.4867] // Hyderabad default

const pinIcon = L.divIcon({
  className: 'sdr-map-pin',
  html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#0f56b3;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.35);transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;"><span style="width:8px;height:8px;border-radius:50%;background:#fff;display:block;"></span></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
})

export default function PickupMapPicker({ coords, onPick }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const onPickRef = useRef(onPick)
  onPickRef.current = onPick

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const initial = coords ? [coords.lat, coords.lon] : DEFAULT_CENTER
    const map = L.map(containerRef.current, {
      center: initial,
      zoom: coords ? 17 : 12,
      scrollWheelZoom: false,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)

    const marker = L.marker(initial, { draggable: true, icon: pinIcon }).addTo(map)

    marker.on('dragend', () => {
      const pos = marker.getLatLng()
      onPickRef.current(pos.lat, pos.lng)
    })

    map.on('click', (e) => {
      marker.setLatLng(e.latlng)
      onPickRef.current(e.latlng.lat, e.latlng.lng)
    })

    mapRef.current = map
    markerRef.current = marker

    setTimeout(() => map.invalidateSize(), 150)

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!mapRef.current || !markerRef.current || !coords) return
    const next = [coords.lat, coords.lon]
    markerRef.current.setLatLng(next)
    mapRef.current.setView(next, Math.max(mapRef.current.getZoom(), 17), { animate: true })
  }, [coords?.lat, coords?.lon])

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: 240,
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid #cbd5e1',
      }}
    />
  )
}
