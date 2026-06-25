import { useEffect, useRef, useState } from "react";

function App() {
  const mapRef = useRef(null);
  const [eta, setEta] = useState("");

  // 🔥 Rotation function
  function getRotation(start, end) {
    const dy = end.lat() - start.lat();
    const dx = end.lng() - start.lng();
    return Math.atan2(dy, dx) * (180 / Math.PI);
  }

  // 🔥 Smooth animation
  function animateMarker(start, end, marker, duration, rotation, callback) {
    const frameRate = 60;
    const totalFrames = duration / (1000 / frameRate);
    let frame = 0;

    function animate() {
      frame++;
      const progress = frame / totalFrames;

      const lat = start.lat() + (end.lat() - start.lat()) * progress;
      const lng = start.lng() + (end.lng() - start.lng()) * progress;

      const position = new window.google.maps.LatLng(lat, lng);
      marker.setPosition(position);

      // apply rotation
      const icon = marker.getIcon();
      icon.rotation = rotation;
      marker.setIcon(icon);

      if (frame < totalFrames) {
        requestAnimationFrame(animate);
      } else {
        callback();
      }
    }

    animate();
  }

  // 🔥 Main rider simulation
  function simulateRider(path, marker, totalDurationSec, user, directionsService, setEta) {
    let index = 0;

    // 🔥 calculate per segment time
    const segmentDuration = (totalDurationSec * 1000) / path.length;

    function move() {
      if (index >= path.length - 1) {
        console.log("✅ Reached destination");
        setEta("Arrived");
        return;
      }

      const start = path[index];
      const end = path[index + 1];

      const rotation = getRotation(start, end);

      animateMarker(start, end, marker, segmentDuration, rotation, () => {
        index++;

        // update ETA occasionally
        if (index % 15 === 0) {
          directionsService.route(
            {
              origin: end,
              destination: user,
              travelMode: "DRIVING",
            },
            (res, status) => {
              if (status === "OK") {
                const leg = res.routes[0].legs[0];
                setEta(leg.duration.value);
              }
            }
          );
        }

        move();
      });
    }

    move();
  }

  useEffect(() => {
    const map = new window.google.maps.Map(mapRef.current, {
      center: { lat: 22.7533, lng: 75.8937 },
      zoom: 14,
    });

    const restaurant = { lat: 22.7533, lng: 75.8937 };
    const user = { lat: 22.7452, lng: 75.8626 };

    const directionsService = new window.google.maps.DirectionsService();
    const directionsRenderer = new window.google.maps.DirectionsRenderer({
      suppressMarkers: true,
    });

    directionsRenderer.setMap(map);

    directionsService.route(
      {
        origin: restaurant,
        destination: user,
        travelMode: "DRIVING",
      },
      (result, status) => {
        if (status !== "OK") {
          console.error(status);
          return;
        }

        directionsRenderer.setDirections(result);

        const leg = result.routes[0].legs[0];

        // 🔥 total duration in seconds
        const totalDurationSec = leg.duration.value;

        setEta(leg.duration.value);

        const path = result.routes[0].overview_path;
        const start = leg.start_location;

        // 🔥 Rider icon (ROTATABLE)
        const riderIcon = {
          path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
          scale: 5,
          fillColor: "red",
          fillOpacity: 1,
          strokeWeight: 2,
          rotation: 0,
        };

        const riderMarker = new window.google.maps.Marker({
          position: start,
          map,
          icon: riderIcon,
        });

        // User marker
        new window.google.maps.Marker({
          position: user,
          map,
          icon: {
            url: "https://cdn-icons-png.flaticon.com/512/149/149071.png",
            scaledSize: new window.google.maps.Size(40, 40),
          },
        });

        // Restaurant marker
        new window.google.maps.Marker({
          position: start,
          map,
          icon: {
            url: "https://cdn-icons-png.flaticon.com/512/3075/3075977.png",
            scaledSize: new window.google.maps.Size(40, 40),
          },
        });

        // 🔥 Start simulation
        simulateRider(path, riderMarker, totalDurationSec, user, directionsService, setEta);
      }
    );
  }, []);

function formatTime(seconds) {
  if (!seconds) return "";

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return `${mins}m ${secs}s`;
}


useEffect(() => {
  if (!eta) return;

  const interval = setInterval(() => {
    setEta((prev) => {
      if (prev <= 1) {
        clearInterval(interval);
        return 0;
      }
      return prev - 1;
    });
  }, 1000);

  return () => clearInterval(interval);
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

      <div ref={mapRef} style={{ height: "100vh", width: "100%" }} />
    </>
  );
}

export default App;