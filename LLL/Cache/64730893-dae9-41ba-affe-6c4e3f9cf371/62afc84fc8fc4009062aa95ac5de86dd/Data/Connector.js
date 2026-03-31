var socket = new WebSocket("ws://10.49.214.147:8765");

socket.onOpen = function() {
    print("Connected to transcription server");
};

socket.onMessage = function(message) {
    script.captionText.text = message.data;
};

function sendAudioChunk(audioData) {
    socket.send(audioData);
}