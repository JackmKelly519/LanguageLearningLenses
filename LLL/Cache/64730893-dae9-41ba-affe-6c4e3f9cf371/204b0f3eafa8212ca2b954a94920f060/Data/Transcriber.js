// @input Component.Text textComponent

const asrModule = require('LensStudio:AsrModule');
const internetModule = require('LensStudio:InternetModule');

var BACKEND_URL = "http://10.24.142.81:5001/analyze";

function analyzeText(text) {
    var request = new Request(BACKEND_URL, {
        method: "POST",
        body: JSON.stringify({ text: text }),
        headers: { "Content-Type": "application/json" }
    });

    internetModule.fetch(request)
        .then(function(response) {
            return response.text();
        })
        .then(function(rawText) {
            if (!rawText || rawText.trim() === "") {
                print("Empty response from backend");
                return;
            }
            try {
                var data = JSON.parse(rawText);
                print("Backend response: " + JSON.stringify(data));
                // For now just display the raw transcription
                script.textComponent.text = text;
            } catch(e) {
                print("Parse error: " + e);
            }
        })
        .catch(function(e) {
            print("Fetch error: " + e);
        });
}

function onTranscriptionError(errorCode) {
    switch (errorCode) {
        case AsrModule.AsrStatusCode.InternalError:
            print('Error: Internal Error');
            break;
        case AsrModule.AsrStatusCode.Unauthenticated:
            print('Error: Unauthenticated');
            break;
        case AsrModule.AsrStatusCode.NoInternet:
            print('Error: No Internet');
            break;
    }
}

function onTranscriptionUpdate(eventArgs) {
    const text = eventArgs.text;
    const isFinal = eventArgs.isFinal;

    // Always show live transcription on screen
    if (text && text.trim() !== "") {
        script.textComponent.text = text;
    }

    // Only send final transcriptions to backend
    if (isFinal && text && text.trim() !== "") {
        print("Final transcription: " + text);
        analyzeText(text);
    }
}

function startSession() {
    const options = AsrModule.AsrTranscriptionOptions.create();
    options.silenceUntilTerminationMs = 1000;
    options.mode = AsrModule.AsrMode.HighAccuracy;
    options.onTranscriptionUpdateEvent.add(onTranscriptionUpdate);
    options.onTranscriptionErrorEvent.add(onTranscriptionError);
    asrModule.startTranscribing(options);
}
// @input vec4 myColor = {255,0,0,1} {"widget":"color"}
script.textComponent.text = "你好";
script.textComponent.textFill.color = script.myColor;
script.textComponent.text += " <color=#FF0000>怎么样</color>"
startSession();