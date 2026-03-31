// @input Component.Text captionText

var socket = new WebSocket("ws://10.49.214.147:8765");

socket.onOpen = function() {
    print("Connected to server");
    script.captionText.text = "Connected...";
};

socket.onMessage = function(message) {
    print("Received: " + message.data);
    script.captionText.text = message.data;
};

socket.onError = function(error) {
    print("WebSocket error");
    script.captionText.text = "Connection error";
};