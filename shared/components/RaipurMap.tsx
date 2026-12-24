import React, { useEffect, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Map as GLMap, Marker } from 'maplibre-gl';
import type { Area } from '../reference';
import type { Cell } from '../domain';

export interface MapPoint { lat: number; lng: number; cls: string; title?: string; id?: string; clickable?: boolean; }

// A geo-referenced raster laid over the streets (e.g. the DP-2031 zoning sheet).
export interface MapOverlay { href: string; south: number; west: number; north: number; east: number; opacity?: number; }

interface Props {
  area?: Area;
  overlay?: MapOverlay | null;
  cells?: Cell[];
  sel?: string | null;
  points?: MapPoint[];
  pin?: { lat: number; lng: number } | null;
  hi?: boolean;
  label?: string;
  pinMode?: boolean;
  onCell?: (k: string) => void;
  onPoint?: (id: string) => void;
  onPin?: (lat: number, lng: number) => void;
}

// Free OpenStreetMap vector tiles, no API key needed.
const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
// The project covers Raipur district only, so the map cannot be dragged elsewhere.
const RAIPUR: [[number, number], [number, number]] = [[81.45, 20.80], [82.20, 21.63]];
const VIEW = (area: Area) => ({ center: [81.64, 21.245] as [number, number], zoom: area === 'district' ? 9 : 11 });

export function RaipurMap(props: Props) {
  const { area = 'city', overlay, cells, sel, points, pin, hi, label, pinMode } = props;
  const box = useRef<HTMLDivElement>(null);
  const [gl, setGl] = useState<{ ml: typeof import('maplibre-gl'); map: GLMap } | null>(null);
  const [styled, setStyled] = useState(false);
  const [failed, setFailed] = useState(false);
  const cb = useRef(props); // map listeners are added once, so they read the latest props here
  cb.current = props;

  useEffect(() => {
    let map: GLMap | undefined;
    let gone = false;
    // loaded on demand: screens without a map don't pay for it
    import('maplibre-gl').then((mod) => {
      const ml: typeof import('maplibre-gl') = (mod as any).default ?? mod; // v5 is a CommonJS-style bundle
      if (gone || !box.current) return;
      map = new ml.Map({
        container: box.current, style: STYLE, ...VIEW(area), maxBounds: RAIPUR,
        // one finger scrolls the page, two fingers move the map
        cooperativeGestures: true, dragRotate: false, pitchWithRotate: false,
        locale: hi ? {
          'CooperativeGesturesHandler.MobileHelpText': 'नक्शा खिसकाने के लिए दो उंगली लगाएँ',
          'CooperativeGesturesHandler.WindowsHelpText': 'ज़ूम के लिए Ctrl दबाकर स्क्रॉल करें',
        } : undefined,
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
      map.on('click', (e) => { if (cb.current.pinMode) cb.current.onPin?.(e.lngLat.lat, e.lngLat.lng); });
      map.on('load', () => setStyled(true));
      setGl({ ml, map });
    }).catch(() => setFailed(true));
    return () => { gone = true; map?.remove(); };
  }, []);

  useEffect(() => { gl?.map.jumpTo(VIEW(area)); }, [gl, area]);

  useEffect(() => {
    if (!gl) return;
    const { ml, map } = gl;
    const added: Marker[] = [];
    const add = (lat: number, lng: number, cls: string, title: string, text: string, onClick?: () => void) => {
      const el = document.createElement(onClick ? 'button' : 'div');
      el.className = cls;
      el.title = title;
      el.textContent = text;
      if (onClick) el.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
      added.push(new ml.Marker({ element: el }).setLngLat([lng, lat]).addTo(map));
    };
    (points || []).forEach((p) => add(p.lat, p.lng, 'mk mk-pt pt-' + p.cls, p.title || '', '',
      p.clickable && p.id ? () => cb.current.onPoint?.(p.id!) : undefined));
    // one circle per place with demand, placed among its requests
    (cells || []).forEach((c) => {
      const mid = (k: 'lat' | 'lng') => c.list.reduce((a, r) => a + r[k], 0) / c.list.length;
      add(mid('lat'), mid('lng'), 'mk mk-cell' + (c.k === sel ? ' sel' : ''), `${c.trees} trees, ${c.n} requests`, String(c.trees),
        () => cb.current.onCell?.(c.k));
    });
    return () => added.forEach((m) => m.remove());
  }, [gl, points, cells, sel]);

  useEffect(() => {
    if (!gl || !pin) return;
    const marker = new gl.ml.Marker({ color: '#2b7a4b' }).setLngLat([pin.lng, pin.lat]).addTo(gl.map);
    // zoom in so the spot can be checked against real streets
    if (gl.map.getZoom() < 13 || !gl.map.getBounds().contains([pin.lng, pin.lat])) gl.map.easeTo({ center: [pin.lng, pin.lat], zoom: 15 });
    return () => { marker.remove(); };
  }, [gl, pin?.lat, pin?.lng]);

  useEffect(() => {
    if (!gl || !styled || !overlay) return;
    const { map } = gl;
    const { href, west: w, east: e, north: n, south: s } = overlay;
    map.addSource('zoning', { type: 'image', url: href, coordinates: [[w, n], [e, n], [e, s], [w, s]] });
    map.addLayer({ id: 'zoning', type: 'raster', source: 'zoning', paint: { 'raster-opacity': overlay.opacity ?? 0.6 } });
    return () => { if (map.getStyle()) { map.removeLayer('zoning'); map.removeSource('zoning'); } };
  }, [gl, styled, overlay?.href, overlay?.opacity]);

  if (failed) return <p className="err" role="alert">{hi ? 'नक्शा लोड नहीं हुआ। इंटरनेट जाँचें।' : 'The map could not load. Check your internet.'}</p>;
  return <div ref={box} className={'gmap' + (pinMode ? ' pinning' : '')} role="region" aria-label={label || 'Raipur map'} />;
}
