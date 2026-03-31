// @input Component.Text textComponent

var SERVER_URL = "http://0.0.0.0:5000/transcription";
var lastText = "";

function fetchTranscription() {
    fetch(SERVER_URL)
        .then(function(response) { return response.json(); })
        .then(function(data) {
            if (data.text && data.text !== lastText) {
                lastText = data.text;
                script.textComponent.text = data.text;
            }
        })
        .catch(function(e) {
            print("Fetch error: " + e);
        });
}

// Poll every 2 seconds
var updateEvent = script.createEvent("UpdateEvent");
var elapsed = 0;
updateEvent.bind(function(eventData) {
    elapsed += getDeltaTime();
    if (elapsed >= 2.0) {
        elapsed = 0;
        fetchTranscription();
    }
});