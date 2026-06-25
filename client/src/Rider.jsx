import { useEffect, useRef, useState } from "react";

function Rider() {
  const mapRef = useRef(null);
  const [eta, setEta] = useState(0);

  const riderStart = { lat: 22.7533, lng: 75.8937 };

  const orders = [
    { id: 1, lat: 22.7452, lng: 75.8626 },
    { id: 2, lat: 22.7520, lng: 75.8800 },
    { id: 3, lat: 22.7600, lng: 75.8700 },
    { id: 4, lat: 22.7480, lng: 75.8950 },
  ];

  // ✅ Format ETA
  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  }

  // ✅ Distance (for sorting)
  function getDistance(a, b) {
    const dx = a.lat - b.lat;
    const dy = a.lng - b.lng;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function sortByNearest(current, orders) {
    return [...orders].sort(
      (a, b) => getDistance(current, a) - getDistance(current, b)
    );
  }

  // ✅ Calculate heading (REAL rotation)
  function getHeading(start, end) {
    return window.google.maps.geometry.spherical.computeHeading(
      start,
      end
    );
  }

  // ✅ Smooth animation
  function animateMarker(start, end, marker, duration, callback) {
    const frames = 60;
    const totalFrames = duration / (1000 / frames);
    let frame = 0;

    const heading = getHeading(start, end);

    function animate() {
      frame++;

      const progress = frame / totalFrames;

      const lat =
        start.lat() + (end.lat() - start.lat()) * progress;

      const lng =
        start.lng() + (end.lng() - start.lng()) * progress;

      const pos = new window.google.maps.LatLng(lat, lng);
      marker.setPosition(pos);

      // 🔥 rotate bike
      const icon = marker.getIcon();
      icon.rotation = heading;
      marker.setIcon(icon);

      if (frame < totalFrames) {
        requestAnimationFrame(animate);
      } else {
        callback();
      }
    }

    animate();
  }

  useEffect(() => {
    const map = new window.google.maps.Map(mapRef.current, {
      center: riderStart,
      zoom: 13,
    });

    // 🔥 BIKE ICON (rotatable)
    const bikeIcon = {
      path: "M12 2 L15 8 L12 6 L9 8 Z", // simple arrow-like bike head
      fillColor: "blue",
      fillOpacity: 1,
      scale: 2,
      strokeWeight: 1,
      rotation: 0,
      anchor: new window.google.maps.Point(12, 6),
    };

    const riderMarker = new window.google.maps.Marker({
      position: riderStart,
      map,
      icon: bikeIcon,
    });

    const directionsService = new window.google.maps.DirectionsService();
    const directionsRenderer = new window.google.maps.DirectionsRenderer({
      suppressMarkers: true,
    });

    directionsRenderer.setMap(map);

    let sortedOrders = sortByNearest(riderStart, orders);

    // show delivery points
    sortedOrders.forEach((o, i) => {
      new window.google.maps.Marker({
        position: o,
        map,
        label: `${i + 1}`,
      });
    });

    function deliverNext(index, currentPos) {
      if (index >= sortedOrders.length) {
        console.log("✅ All delivered");
        setEta(0);
        return;
      }

      const next = sortedOrders[index];

      directionsService.route(
        {
          origin: currentPos,
          destination: next,
          travelMode: "DRIVING",
        },
        (res, status) => {
          if (status !== "OK") return;

          directionsRenderer.setDirections(res);

          const leg = res.routes[0].legs[0];

          // 🔥 REAL ETA (seconds)
          setEta(leg.duration.value);

          const path = res.routes[0].overview_path;
          const totalDuration = leg.duration.value * 1000;

          let i = 0;

          function move() {
            if (i >= path.length - 1) {
              console.log("📦 Delivered:", next.id);
              deliverNext(index + 1, next);
              return;
            }

            const start = path[i];
            const end = path[i + 1];

            animateMarker(
              start,
              end,
              riderMarker,
              totalDuration / path.length,
              () => {
                i++;
                move();
              }
            );
          }

          move();
        }
      );
    }

    deliverNext(0, riderStart);

  }, []);

  // 🔥 countdown
  useEffect(() => {
    if (!eta) return;

    const t = setInterval(() => {
      setEta((p) => (p > 0 ? p - 1 : 0));
    }, 1000);

    return () => clearInterval(t);
  }, [eta]);

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 20,
          background: "white",
          padding: "10px",
          borderRadius: "8px",
          zIndex: 10,
        }}
      >
        ETA: {formatTime(eta)}
      </div>

      <div ref={mapRef} style={{ height: "100vh" }} />
    </>
  );
}

export default Rider;