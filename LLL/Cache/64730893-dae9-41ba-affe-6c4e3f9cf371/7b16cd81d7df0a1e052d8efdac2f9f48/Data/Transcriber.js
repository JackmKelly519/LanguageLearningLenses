// @input Component.Text textComponent

var internetModule = require('LensStudio:InternetModule');

print("Script started");
script.textComponent.text = "Waiting...";

var lastText = "";
var isFetching = false;

function fetchTranscription() {
    if (isFetching) return;
    isFetching = true;

    var request = new Request("http://10.49.214.147:5000/transcription", {
        method: "GET"
    });

    internetModule.fetch(request)
        .then(function(response) {
            print("Status: " + response.status);
            isFetching = false;
            return response.text();
        })
        .then(function(rawText) {
            print("Raw response: " + rawText);
            if (!rawText || rawText.trim() === "") {
                print("Empty response, skipping");
                isFetching = false;
                return;
            }
            try {
                var data = JSON.parse(rawText);
                if (data.text && data.text !== lastText) {
                    lastText = data.text;
                    script.textComponent.text = data.text;
                }
            } catch(e) {
                print("JSON parse error: " + e);
            }
            isFetching = false;
        })
        .catch(function(e) {
            print("Fetch error: " + e);
            isFetching = false;
        });
}

var elapsed = 0;
var updateEvent = script.createEvent("UpdateEvent");
updateEvent.bind(function(eventData) {
    elapsed += getDeltaTime();
    if (elapsed >= 2.0) {
        elapsed = 0;
        fetchTranscription();
    }
});