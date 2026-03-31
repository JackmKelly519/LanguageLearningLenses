// @input Component.Text baseTextComponent
// @input Component.Text highlightTextComponent

const asrModule = require('LensStudio:AsrModule');
const internetModule = require('LensStudio:InternetModule');

var BACKEND_URL = "http://10.83.255.81:5001/analyze";

// --- Sentence history ---
var sentenceHistory = []; // max 3, each is { text, wordData, ordered }

function buildCaptionLayers() {
    // Build base text: newest on top
    var lines = [];
    for (var i = 0; i < sentenceHistory.length; i++) {
        lines.push(sentenceHistory[i].text);
    }
    var fullText = lines.join("\n");
    script.baseTextComponent.text = fullText;

    // Build highlight layer across all lines
    // Merge all wordData from all sentences
    var mergedWordData = {};
    for (var i = 0; i < sentenceHistory.length; i++) {
        var wordData = sentenceHistory[i].wordData;
        for (var word in wordData) {
            if (!mergedWordData[word]) {
                mergedWordData[word] = wordData[word];
            }
        }
    }

    script.highlightTextComponent.text = buildHighlightedLayer(fullText, mergedWordData);
}

function buildHighlightedLayer(fullText, wordData) {
    var highlightLayer = "";
    var currentPos = 0;

    var unknownWords = [];
    for (var word in wordData) {
        if (!wordData[word].known) {
            var searchFrom = 0;
            while (true) {
                var pos = fullText.indexOf(word, searchFrom);
                if (pos === -1) break;
                unknownWords.push({ word: word, pos: pos });
                searchFrom = pos + word.length;
            }
        }
    }

    unknownWords.sort(function(a, b) { return a.pos - b.pos; });

    for (var i = 0; i < unknownWords.length; i++) {
        var entry = unknownWords[i];
        var pos = entry.pos;
        var charsNeeded = (pos - currentPos) * 2;
        for (var j = 0; j < charsNeeded; j++) {
            highlightLayer += "\u2000";
        }
        highlightLayer += entry.word;
        currentPos = pos + entry.word.length;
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
        .then(function(response) { return response.text(); })
        .then(function(rawText) {
            if (!rawText || rawText.trim() === "") {
                print("Empty response from backend");
                return;
            }
            try {
                var data = JSON.parse(rawText);
                var fullText = data.ordered.join("");

                // Add to history, keep max 3
                sentenceHistory.unshift({
                    text: fullText,
                    wordData: data.words,
                    ordered: data.ordered
                });
                if (sentenceHistory.length > 3) {
                    sentenceHistory.pop();
                }

                buildCaptionLayers();
                if (global.updateWordList) {
                    global.updateWordList(data.words);
                } else {
                    print("updateWordList not found - WordListManager may not be initialized");
                }
            } catch(e) {
                print("ordered: " + JSON.stringify(data.ordered));
                print("words: " + JSON.stringify(Object.keys(data.words)));
                print("Parse error: " + e);
            }
        })
        .catch(function(e) { print("Fetch error: " + e); });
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

    // Show live transcription as top line while previous sentences sit below
    if (text && text.trim() !== "") {
        var liveLines = [text];
        for (var i = 0; i < sentenceHistory.length && liveLines.length < 3; i++) {
            liveLines.push(sentenceHistory[i].text);
        }
        script.baseTextComponent.text = liveLines.join("\n");
        // Don't touch highlight layer during live transcription
    }

    if (isFinal && text && text.trim() !== "") {
        script.highlightTextComponent.text = "";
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