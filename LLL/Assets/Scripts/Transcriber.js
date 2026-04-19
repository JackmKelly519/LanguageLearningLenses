// @input Component.Text baseTextComponent
// @input Component.Text highlightTextComponent

const asrModule = require('LensStudio:AsrModule');
const internetModule = require('LensStudio:InternetModule');

var BACKEND_URL = global.CONFIG.BACKEND_URL + ":5001/analyze";

// --- Sentence history ---
var sentenceHistory = []; // max 3, each is { text, wordData, ordered }
var lastFinalText = "";

function buildCaptionLayers() {
    // Build base text: newest on top
    var lines = [];
    for (var i = 0; i < sentenceHistory.length; i++) {
        if (sentenceHistory[i].text && sentenceHistory[i].text.trim() !== "") {
            lines.push(sentenceHistory[i].text);
        }
    }
    var fullText = lines.join("\n");
    script.baseTextComponent.text = fullText;

    // Merge all wordData from all sentences
    var mergedWordData = {};
    for (var j = 0; j < sentenceHistory.length; j++) {
        var wordData = sentenceHistory[j].wordData;
        for (var word in wordData) {
            if (!mergedWordData[word]) {
                mergedWordData[word] = wordData[word];
            }
        }
    }

    script.highlightTextComponent.text = buildHighlightedLayer(fullText, mergedWordData);
    print("base text: " + JSON.stringify(fullText));
    print("highlight text: " + JSON.stringify(script.highlightTextComponent.text));
}

function buildHighlightedLayer(fullText, wordData) {
    var lines = fullText.split("\n");
    var highlightLines = [];

    for (var l = 0; l < lines.length; l++) {
        var line = lines[l];
        var highlightLine = "";
        var currentPos = 0;

        var unknownInLine = [];
        for (var word in wordData) {
            if (!wordData[word].known) {
                var searchFrom = 0;
                while (true) {
                    var pos = line.indexOf(word, searchFrom);
                    if (pos === -1) break;
                    unknownInLine.push({ word: word, pos: pos });
                    searchFrom = pos + word.length;
                }
            }
        }

        unknownInLine.sort(function(a, b) { return a.pos - b.pos; });
        highlightLine += "\u200b";

        for (var i = 0; i < unknownInLine.length; i++) {
            var entry = unknownInLine[i];
            var charsNeeded = (entry.pos - currentPos) * 2;
            for (var j = 0; j < charsNeeded; j++) {
                highlightLine += "\u2000";
            }
            highlightLine += entry.word;
            currentPos = entry.pos + entry.word.length;
        }

        // Pad the end to match full line width for center alignment
        var remainingChars = line.length - currentPos;
        for (var k = 0; k < remainingChars * 2; k++) {
            highlightLine += "\u2000";
        }
        highlightLine += "\u200b";
        highlightLines.push(highlightLine);
    }

    return highlightLines.join("\n");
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
                
                if (!fullText || fullText.trim() === "") {
                    print("Empty fullText, skipping");
                    return;
                }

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
                    print("UpdateWordList not found");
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
    print("ASR update: " + eventArgs.text);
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

global.getSentenceHistory = function() {
    return sentenceHistory;
};

script.baseTextComponent.text = "Listening...";
startSession();