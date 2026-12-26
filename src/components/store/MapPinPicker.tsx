'use client'

import { useEffect, useRef } from 'react'
import 'leaflet/dist/leaflet.css'

type Props = {
  lat: number | null
  lng: number | null
  onChange: (lat: number, lng: number) => void
}

const DEFAULT_CENTER: [number, number] = [10.8505, 76.2711]

export function MapPinPicker({ lat, lng, onChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<{ remove: () => void } | null>(null)
  const markerRef = useRef<{ setLatLng: (value: [number, number]) => void } | null>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    let cancelled = false
    if (!containerRef.current) return

    void import('leaflet').then((L) => {
      if (cancelled || !containerRef.current) return
      const start: [number, number] = lat != null && lng != null ? [lat, lng] : DEFAULT_CENTER
      const map = L.map(containerRef.current).setView(start, lat != null ? 15 : 7)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
      }).addTo(map)
      const marker = L.marker(start, {
        draggable: true,
        icon: L.divIcon({
          className: '',
          html: '<div style="width:16px;height:16px;border-radius:999px;background:#111;border:2px solid #fff"></div>',
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        }),
      }).addTo(map)
      marker.on('dragend', () => {
        const point = marker.getLatLng()
        onChangeRef.current(point.lat, point.lng)
      })
      map.on('click', (event: { latlng: { lat: number; lng: number } }) => {
        marker.setLatLng([event.latlng.lat, event.latlng.lng])
        onChangeRef.current(event.latlng.lat, event.latlng.lng)
      })
      mapRef.current = map
      markerRef.current = marker
      setTimeout(() => map.invalidateSize(), 50)
    })

    return () => {
      cancelled = true
      mapRef.current?.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (lat == null || lng == null || !markerRef.current) return
    markerRef.current.setLatLng([lat, lng])
  }, [lat, lng])

  return (
    <div className="space-y-2">
      <div ref={containerRef} className="h-56 overflow-hidden rounded-xl border border-store-border" />
      <button
        type="button"
        className="text-sm font-medium text-store-primary"
        onClick={() => {
          if (!navigator.geolocation) return
          navigator.geolocation.getCurrentPosition((position) => {
            onChange(position.coords.latitude, position.coords.longitude)
          })
        }}
      >
        Use current location
      </button>
    </div>
  )
}
