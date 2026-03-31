// @input Component.Text baseTextComponent
// @input Component.Text highlightTextComponent

const asrModule = require('LensStudio:AsrModule');
const internetModule = require('LensStudio:InternetModule');

var BACKEND_URL = "http://10.83.255.81:5001/analyze";

// --- Sentence history ---
var sentenceHistory = []; // max 3, each is { text, wordData, ordered }
var lastFinalText = "";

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

        // Find all newlines between currentPos and pos
        // and insert them into the highlight layer
        var segment = fullText.substring(currentPos, pos);
        var lastNewline = segment.lastIndexOf("\n");

        if (lastNewline !== -1) {
            // There's at least one newline in this segment
            // Add newlines to highlight layer to match
            var newlineCount = segment.split("\n").length - 1;
            for (var n = 0; n < newlineCount; n++) {
                highlightLayer += "\n";
            }
            // Reset currentPos to after the last newline
            currentPos = currentPos + lastNewline + 1;
        }

        // Now pad from currentPos (on the current line) to pos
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
                print("step 1: parsed JSON");
                
                var fullText = data.ordered.join("");
                print("step 2: fullText = " + fullText);
                
                sentenceHistory.unshift({
                    text: fullText,
                    wordData: data.words,
                    ordered: data.ordered
                });
                print("step 3: history updated, length = " + sentenceHistory.length);
                
                if (sentenceHistory.length > 3) {
                    sentenceHistory.pop();
                }
                print("step 4: history trimmed");
                
                buildCaptionLayers();
                print("step 5: captions built");
                
                if (global.updateWordList) {
                    global.updateWordList(data.words);
                    print("step 6: word list updated");
                } else {
                    print("step 6: updateWordList not found");
                }
            } catch(e) {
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
    if (eventArgs.text && eventArgs.text.trim() !== "") {
        // update live caption
    }
    if (eventArgs.isFinal && eventArgs.text && eventArgs.text.trim() !== "") {
        if (eventArgs.text === lastFinalText) {
            print("Duplicate final, skipping");
            return;
        }
        lastFinalText = eventArgs.text;
        script.highlightTextComponent.text = "";
        analyzeText(eventArgs.text);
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