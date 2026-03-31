// @input Component.Text textComponent
// @input Component.Text highlightTextComponent

const asrModule = require('LensStudio:AsrModule');
const internetModule = require('LensStudio:InternetModule');

var BACKEND_URL = "http://192.168.86.26:5001/analyze";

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
                var fullText = data.ordered.join("");

                // Set base layer
                script.baseTextComponent.text = fullText;

                // Set highlight layer
                var highlightText = buildHighlightedLayer(fullText, data.words);
                script.highlightTextComponent.text = highlightText;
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

script.textComponent.text = "Listening...";
startSession();