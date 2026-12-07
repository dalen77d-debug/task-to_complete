// API base URL (configurable).
// - On your own computer (localhost) -> talks to the Node API on port 5000.
// - In production (EC2 + Nginx)      -> uses "/api" and Nginx forwards it to Node.
// To use a different API, just replace the value below with your own URL.
const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
window.API_BASE_URL = window.TODO_API_URL || (isLocal ? "http://localhost:5000/api" : "https://task-to-complete.onrender.com/api");
