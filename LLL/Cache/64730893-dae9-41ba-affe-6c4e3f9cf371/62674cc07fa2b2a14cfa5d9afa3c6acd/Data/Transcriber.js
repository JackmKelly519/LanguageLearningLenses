// @input Component.Text textComponent

var SERVER_URL = "http://0.0.0.0:5000/transcription";
var lastText = "";

var httpClient = RemoteServiceHttpClient.DefaultInstance;

function fetchTranscription() {
    var request = RemoteServiceHttpRequest.create();
    request.url = SERVER_URL;
    request.method = RemoteServiceHttpRequest.HttpMethods.GET;

    httpClient.performRequest(request, function(response) {
        try {
            var data = JSON.parse(response.body);
            if (data.text && data.text !== lastText) {
                lastText = data.text;
                script.textComponent.text = data.text;
            }
        } catch(e) {
            print("Parse error: " + e);
        }
    });
}

// Poll every 2 seconds
var elapsed = 0;
var updateEvent = script.createEvent("UpdateEvent");
updateEvent.bind(function(eventData) {
    elapsed += getDeltaTime();
    if (elapsed >= 2.0) {
        elapsed = 0;
        fetchTranscription();
    }
});