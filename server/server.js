const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

let currentLocation = {
  lat: 28.6139,
  lng: 77.2090
};

io.on("connection", (socket) => {
  console.log("User connected");

  // Send current location immediately
  socket.emit("location_update", currentLocation);

  // Receive rider updates
  socket.on("rider_location", (data) => {
    currentLocation = data;

    // Broadcast to all users
    io.emit("location_update", currentLocation);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected");
  });
});

server.listen(5000, () => {
  console.log("Server running on port 5000");
});