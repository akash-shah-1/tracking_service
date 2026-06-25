const { io } = require("socket.io-client");

const socket = io("http://localhost:5000");

// Restaurant & User
const restaurant = { lat: 22.7533, lng: 75.8937 }; // Vijay Nagar
const user = { lat: 22.7452, lng: 75.8626 };       // Pardesipura (Electronic Complex)

// Start from restaurant
let lat = restaurant.lat;
let lng = restaurant.lng;

// Check if reached
function isNear(a, b) {
  return Math.abs(a - b) < 0.0005;
}

// Move rider
const interval = setInterval(() => {
  const step = 0.0005;

  // Stop when reached
  if (isNear(lat, user.lat) && isNear(lng, user.lng)) {
    console.log("✅ Reached user!");
    clearInterval(interval);
    return;
  }

  // Move toward user
  if (lat < user.lat) lat += step;
  else if (lat > user.lat) lat -= step;

  if (lng < user.lng) lng += step;
  else if (lng > user.lng) lng -= step;

  console.log("Rider:", lat, lng);

  socket.emit("rider_location", { lat, lng });

}, 3000);