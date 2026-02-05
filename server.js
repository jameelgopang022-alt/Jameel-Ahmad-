const express = require('express');
const http = require('http');
const { v4: uuidv4 } = require('uuid');
const app = express();
const server = http.createServer(app);
const io = require('socket.io')(server);

app.use(express.static('public'));

// Simple namespace: clients join rooms by sessionId
io.on('connection', (socket) => {
  socket.on('join-session', ({ sessionId, role }) => {
    if (!sessionId) return;
    socket.join(sessionId);
    socket.sessionId = sessionId;
    socket.role = role; // 'sharer' or 'viewer'
    console.log(`${role} joined ${sessionId}`);
  });

  // sharer sends location update; broadcast to room (viewers)
  socket.on('location-update', ({ sessionId, lat, lng, accuracy }) => {
    if (!sessionId) return;
    // broadcast to others in room
    socket.to(sessionId).emit('location-update', { lat, lng, accuracy, ts: Date.now() });
  });

  socket.on('disconnect', () => {
    if (socket.sessionId) {
      console.log(`${socket.role || 'client'} disconnected from ${socket.sessionId}`);
    }
  });
});

// Simple endpoint to create a new session id (optional)
app.get('/create-session', (req, res) => {
  res.json({ sessionId: uuidv4() });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
