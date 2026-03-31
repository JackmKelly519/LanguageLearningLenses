// @input Component.Text baseTextComponent
// @input Component.Text highlightTextComponent

const asrModule = require('LensStudio:AsrModule');
const internetModule = require('LensStudio:InternetModule');

var BACKEND_URL = "http://192.168.86.26:5001/analyze";

function buildHighlightedLayer(fullText, wordData) {
    var highlightLayer = "";
    var currentPos = 0;

    // Build a list of unknown words in the order they appear in the text
    var unknownWords = [];
    for (var word in wordData) {
        if (!wordData[word].known) {
            var pos = fullText.indexOf(word);
            if (pos !== -1) {
                unknownWords.push({ word: word, pos: pos });
            }
        }
    }

    // Sort by position in the text
    unknownWords.sort(function(a, b) { return a.pos - b.pos; });

    for (var i = 0; i < unknownWords.length; i++) {
        var entry = unknownWords[i];
        var word = entry.word;
        var pos = entry.pos;

        // Pad from current position to where this word starts
        var charsNeeded = (pos - currentPos) * 2;
        for (var j = 0; j < charsNeeded; j++) {
            highlightLayer += "\u2000";
        }

        // Add the unknown word
        highlightLayer += word;
        currentPos = pos + word.length;
    }

    return highlightLayer;
}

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
        script.baseTextComponent.text = text;
    }

    // Only send final transcriptions to backend
    if (isFinal && text && text.trim() !== "") {
        script.highlightTextComponent.text = "";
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

script.baseTextComponent.text = "Listening...";
startSession();