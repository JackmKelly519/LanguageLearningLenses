// @input Component.Text textComponent

var internetModule = require('LensStudio:InternetModule');

print("Script started");
script.textComponent.text = "Connecting...";

var ws = internetModule.createWebSocket("ws://YOUR_PC_IP:5000/ws");

ws.onopen = function() {
    print("WebSocket connected");
    script.textComponent.text = "Connected, listening...";
};

ws.onmessage = function(event) {
    print("Received: " + event.data);
    script.textComponent.text = event.data;
};

ws.onerror = function(error) {
    print("WebSocket error: " + error);
    script.textComponent.text = "Connection error";
};

ws.onclose = function() {
    print("WebSocket closed");
    script.textComponent.text = "Disconnected";
};