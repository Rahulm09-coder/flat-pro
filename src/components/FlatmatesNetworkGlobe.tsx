import { useEffect, useMemo, useRef, useState } from 'react';
import createGlobe, { type Globe } from 'cobe';
import { MapPin } from 'lucide-react';
import { FLATMATES_CITIES, type CityHub } from '../data/apartmentData';
import { AnimatedNumber } from './AnimatedNumber';

interface FlatmatesNetworkGlobeProps {
  compact?: boolean;
}

function latLngToVec(lat: number, lng: number): [number, number, number] {
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180 - Math.PI;
  const cosLat = Math.cos(latRad);
  return [-cosLat * Math.cos(lngRad), Math.sin(latRad), cosLat * Math.sin(lngRad)];
}

function targetPhiForCity(lng: number): number {
  const lngRad = (lng * Math.PI) / 180 - Math.PI;
  const x = -Math.cos(lngRad);
  const z = Math.sin(lngRad);
  let phi = Math.atan2(-x, z);
  const zRotated = Math.cos(phi) * z - Math.sin(phi) * x;
  if (zRotated < 0) phi += Math.PI;
  return phi;
}

function projectCityTo2D(
  city: CityHub,
  phi: number,
  theta: number
): { xPct: number; yPct: number; visible: boolean } {
  const [vx, vy, vz] = latLngToVec(city.lat, city.lng);
  const cosP = Math.cos(phi);
  const sinP = Math.sin(phi);
  const rx = cosP * vx + sinP * vz;
  const ry = vy;
  const rz = cosP * vz - sinP * vx;

  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const px = rx;
  const py = cosT * ry - sinT * rz;
  const pz = sinT * ry + cosT * rz;

  const scale = 0.8;
  return {
    xPct: (px * scale * 0.5 + 0.5) * 100,
    yPct: (-py * scale * 0.5 + 0.5) * 100,
    visible: pz > 0.12,
  };
}

export function FlatmatesNetworkGlobe({ compact = false }: FlatmatesNetworkGlobeProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  // Dedicated imperative DOM host so Cobe v2's internal wrapper div never breaks React StrictMode reconciliation
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const pinElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const [selectedCity, setSelectedCity] = useState<CityHub>(FLATMATES_CITIES[0]);
  const [hoveredCity, setHoveredCity] = useState<CityHub | null>(null);

  const animRef = useRef({
    phi: targetPhiForCity(FLATMATES_CITIES[0].lng),
    theta: 0.34,
    targetPhi: null as number | null,
    targetTheta: null as number | null,
    dragging: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    velPhi: 0,
    visible: true,
    dragLocked: false,
  });

  const markers = useMemo(
    () =>
      FLATMATES_CITIES.map((city) => ({
        id: city.id,
        location: [city.lat, city.lng] as [number, number],
        size: city.id === selectedCity.id ? 0.085 : 0.055,
      })),
    [selectedCity.id]
  );

  const arcs = useMemo(
    () => [
      {
        id: 'blr-bom',
        from: [FLATMATES_CITIES[0].lat, FLATMATES_CITIES[0].lng] as [number, number],
        to: [FLATMATES_CITIES[1].lat, FLATMATES_CITIES[1].lng] as [number, number],
      },
      {
        id: 'blr-hyd',
        from: [FLATMATES_CITIES[0].lat, FLATMATES_CITIES[0].lng] as [number, number],
        to: [FLATMATES_CITIES[4].lat, FLATMATES_CITIES[4].lng] as [number, number],
      },
      {
        id: 'bom-del',
        from: [FLATMATES_CITIES[1].lat, FLATMATES_CITIES[1].lng] as [number, number],
        to: [FLATMATES_CITIES[2].lat, FLATMATES_CITIES[2].lng] as [number, number],
      },
      {
        id: 'bom-pnq',
        from: [FLATMATES_CITIES[1].lat, FLATMATES_CITIES[1].lng] as [number, number],
        to: [FLATMATES_CITIES[3].lat, FLATMATES_CITIES[3].lng] as [number, number],
      },
      {
        id: 'blr-maa',
        from: [FLATMATES_CITIES[0].lat, FLATMATES_CITIES[0].lng] as [number, number],
        to: [FLATMATES_CITIES[5].lat, FLATMATES_CITIES[5].lng] as [number, number],
      },
    ],
    []
  );

  const globeRef = useRef<Globe | null>(null);
  const markersRef = useRef(markers);

  useEffect(() => {
    markersRef.current = markers;
    globeRef.current?.update({ markers });
  }, [markers]);

  useEffect(() => {
    const host = canvasHostRef.current;
    const wrap = wrapRef.current;
    if (!host || !wrap) return;

    let disposed = false;
    let rafId = 0;

    host.replaceChildren();
    const canvas = document.createElement('canvas');
    canvas.className = 'cobe-globe-canvas';
    host.appendChild(canvas);

    const size = Math.max(180, wrap.clientWidth);
    let globe: Globe | null = null;
    try {
      globe = createGlobe(canvas, {
        devicePixelRatio: Math.min(window.devicePixelRatio, 2),
        width: size,
        height: size,
        phi: animRef.current.phi,
        theta: animRef.current.theta,
        dark: 0.85,
        diffuse: 1.35,
        mapSamples: 14000,
        mapBrightness: 5.5,
        mapBaseBrightness: 0.08,
        baseColor: [0.89, 0.82, 0.72],
        markerColor: [0.85, 0.36, 0.24],
        glowColor: [0.92, 0.74, 0.56],
        arcColor: [0.78, 0.39, 0.25],
        arcWidth: 0.5,
        arcHeight: 0.16,
        markerElevation: 0.06,
        markers: markersRef.current,
        arcs,
      });
      globeRef.current = globe;
    } catch {
      host.replaceChildren();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        animRef.current.visible = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(wrap);

    const resizeObserver = new ResizeObserver(() => {
      if (!wrap || !globe) return;
      const s = Math.max(180, wrap.clientWidth);
      globe.update({ width: s, height: s });
    });
    resizeObserver.observe(wrap);

    const tick = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);

      const st = animRef.current;
      if (!st.visible || document.hidden) return;

      if (st.targetPhi !== null && !st.dragging) {
        const diff = ((st.targetPhi - st.phi + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        st.phi += diff * 0.085;
        if (st.targetTheta !== null) {
          st.theta += (st.targetTheta - st.theta) * 0.085;
        }
        if (Math.abs(diff) < 0.005) {
          st.targetPhi = null;
          st.targetTheta = null;
        }
      } else if (!st.dragging) {
        st.phi += 0.0024 + st.velPhi;
        st.velPhi *= 0.92;
      }

      globe?.update({
        phi: st.phi,
        theta: st.theta,
      });

      FLATMATES_CITIES.forEach((city) => {
        const btn = pinElsRef.current[city.id];
        if (!btn) return;
        const proj = projectCityTo2D(city, st.phi, st.theta);
        btn.style.left = `${proj.xPct.toFixed(1)}%`;
        btn.style.top = `${proj.yPct.toFixed(1)}%`;
        btn.style.opacity = proj.visible ? '1' : '0';
        btn.style.pointerEvents = proj.visible ? 'auto' : 'none';
      });
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      globe?.destroy();
      globeRef.current = null;
      const glCtx = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
      glCtx?.getExtension('WEBGL_lose_context')?.loseContext();
      host.replaceChildren();
    };
  }, [arcs]);

  const focusCity = (city: CityHub) => {
    setSelectedCity(city);
    animRef.current.targetPhi = targetPhiForCity(city.lng);
    animRef.current.targetTheta = Math.max(0.12, Math.min(0.55, (city.lat * Math.PI) / 180));
    animRef.current.velPhi = 0;
  };

  const activeStatCity = hoveredCity ?? selectedCity;

  return (
    <div className={`cobe-network-widget ${compact ? 'is-compact' : ''}`}>
      <div className="cobe-network-header">
        <div>
          <span className="fm-mono-label">LIVE FLATMATES NETWORK · 6 INDIAN METROS</span>
          <div className="cobe-network-stat-pill" role="status">
            <MapPin size={12} />
            <strong>{activeStatCity.name}</strong>
            <span>
              —{' '}
              <AnimatedNumber
                value={activeStatCity.flatsNum}
                format={(v) => `${Math.round(v).toLocaleString('en-IN')}+ verified flats`}
              />
            </span>
          </div>
          <div className="cobe-network-sub">{activeStatCity.highlight}</div>
        </div>
      </div>

      <div className="cobe-canvas-row">
        <div
          ref={wrapRef}
          className="cobe-globe-stage"
          onPointerDown={(e) => {
            const st = animRef.current;
            st.dragging = true;
            st.pointerId = e.pointerId;
            st.startX = e.clientX;
            st.startY = e.clientY;
            st.lastX = e.clientX;
            st.targetPhi = null;
            st.targetTheta = null;
            st.dragLocked = e.pointerType === 'mouse';
          }}
          onPointerMove={(e) => {
            const st = animRef.current;
            if (!st.dragging || e.pointerId !== st.pointerId) return;
            const dxTotal = e.clientX - st.startX;
            const dyTotal = e.clientY - st.startY;
            if (!st.dragLocked) {
              if (Math.abs(dxTotal) > Math.abs(dyTotal) * 1.25 && Math.abs(dxTotal) > 6) {
                st.dragLocked = true;
              } else if (Math.abs(dyTotal) > 8) {
                st.dragging = false;
                return;
              } else {
                return;
              }
            }
            const deltaX = e.clientX - st.lastX;
            st.lastX = e.clientX;
            st.phi += deltaX * 0.009;
            st.velPhi = deltaX * 0.004;
          }}
          onPointerUp={() => {
            animRef.current.dragging = false;
            animRef.current.dragLocked = false;
          }}
          onPointerCancel={() => {
            animRef.current.dragging = false;
            animRef.current.dragLocked = false;
          }}
        >
          <div ref={canvasHostRef} className="cobe-globe-canvas-host" />
          <div className="cobe-pin-layer">
            {FLATMATES_CITIES.map((city) => {
              const isSelected = activeStatCity.id === city.id;
              return (
                <button
                  key={city.id}
                  ref={(el) => {
                    pinElsRef.current[city.id] = el;
                  }}
                  type="button"
                  className={`cobe-city-hotspot ${isSelected ? 'is-active' : ''}`}
                  aria-label={`${city.name}: ${city.flatsCount}`}
                  onMouseEnter={() => setHoveredCity(city)}
                  onMouseLeave={() => setHoveredCity(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    focusCity(city);
                  }}
                >
                  <span className="cobe-city-hotspot__dot" />
                  <span className="cobe-city-hotspot__name">{city.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="cobe-city-chips" role="group" aria-label="Select Flatmates metro hub">
          {FLATMATES_CITIES.map((city) => {
            const active = activeStatCity.id === city.id;
            return (
              <button
                key={city.id}
                type="button"
                className={`cobe-city-chip ${active ? 'is-active' : ''}`}
                onMouseEnter={() => setHoveredCity(city)}
                onMouseLeave={() => setHoveredCity(null)}
                onClick={() => focusCity(city)}
              >
                <span>{city.name}</span>
                <small>{city.flatsCount.split(' ')[0]}</small>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
