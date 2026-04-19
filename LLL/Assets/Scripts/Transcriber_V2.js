// @input Component.Text baseTextComponent
// @input Component.Text highlightTextComponent

var internetModule = require('LensStudio:InternetModule');
var BACKEND_URL = global.CONFIG.BACKEND_URL + ":5001";
var POLL_INTERVAL = 1.0;

var sentenceHistory = [];

function poll() {
    var request = new Request(BACKEND_URL + "/latest", {
        method: "GET"
    });

    internetModule.fetch(request)
        .then(function(response) { return response.text(); })
        .then(function(rawText) {
            if (!rawText || rawText.trim() === "") return;
            var data = JSON.parse(rawText);
            if (data.result) {
                handleResult(data.result);
            }
        })
        .catch(function(e) {
            print("Poll error: " + e);
        })
        .finally(function() {
            // Schedule next poll
            var delay = script.createEvent("DelayedCallbackEvent");
            delay.bind(poll);
            delay.reset(POLL_INTERVAL);
        });
}

function handleResult(parsed) {
    var fullText = parsed.ordered.join("");
    print("handleResult called with: " + fullText);
    if (!fullText || fullText.trim() === "") return;

    sentenceHistory.unshift({
        text: fullText,
        wordData: parsed.words,
        ordered: parsed.ordered
    });

    if (sentenceHistory.length > 3) {
        sentenceHistory.pop();
    }

    buildCaptionLayers();

    if (global.updateWordList) {
        global.updateWordList(parsed.words);
    }
}

function buildCaptionLayers() {
    var lines = [];
    for (var i = 0; i < sentenceHistory.length; i++) {
        if (sentenceHistory[i].text && sentenceHistory[i].text.trim() !== "") {
            lines.push(sentenceHistory[i].text);
        }
    }
    var fullText = lines.join("\n");
    script.baseTextComponent.text = fullText;
    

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

        for (var i = 0; i < unknownInLine.length; i++) {
            var entry = unknownInLine[i];
            var charsNeeded = (entry.pos - currentPos) * 2;
            for (var j = 0; j < charsNeeded; j++) {
                highlightLine += "\u2000";
            }
            highlightLine += entry.word;
            currentPos = entry.pos + entry.word.length;
        }

        var remainingChars = line.length - currentPos;
        for (var k = 0; k < remainingChars * 2; k++) {
            highlightLine += "\u2000";
        }
        highlightLine += "\u3164";
        highlightLines.push(highlightLine);
    }

    return highlightLines.join("\n");
}

global.getSentenceHistory = function() {
    return sentenceHistory;
};

script.baseTextComponent.text = "Listening...";
poll();