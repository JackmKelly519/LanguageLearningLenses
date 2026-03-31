// @input Component.Text baseTextComponent
// @input Component.Text highlightTextComponent
// @input SceneObject wordListPanel
// @input SceneObject definitionPanel
// @input Component.Text definitionText
// @input Asset.ObjectPrefab wordButtonPrefab

var internetModule = require('LensStudio:InternetModule');
var asrModule = require('LensStudio:AsrModule');
var SIK = require('SpectaclesInteractionKit.lspkg/SIK').SIK;
//var handInputData = SIK.HandInputData;

var BACKEND_URL = "http://192.168.86.26:5001";

// --- State ---
var sentenceHistory = [];       // max 3 sentences, each is { text, wordData, ordered }
var unknownWordMap = {};         // deduplicated unknown words across all 3 sentences
var wordButtonObjects = [];      // track spawned word buttons for cleanup
var wordListVisible = false;
var currentDefinitionWord = null;

// --- Caption ---

function buildCaptionLayers() {
    // Build base text: newest on top, separated by newlines
    var lines = [];
    for (var i = 0; i < sentenceHistory.length; i++) {
        lines.push(sentenceHistory[i].text);
    }
    script.baseTextComponent.text = lines.join("\n");

    // Build highlight layer across all lines
    var fullText = script.baseTextComponent.text;
    script.highlightTextComponent.text = buildHighlightLayer(fullText);
}

function buildHighlightLayer(fullText) {
    var highlightLayer = "";
    var currentPos = 0;

    // Collect all unknown words that appear in the full text
    var unknownPositions = [];
    for (var word in unknownWordMap) {
        var searchFrom = 0;
        while (true) {
            var pos = fullText.indexOf(word, searchFrom);
            if (pos === -1) break;
            unknownPositions.push({ word: word, pos: pos });
            searchFrom = pos + word.length;
        }
    }

    // Sort by position
    unknownPositions.sort(function(a, b) { return a.pos - b.pos; });

    for (var i = 0; i < unknownPositions.length; i++) {
        var entry = unknownPositions[i];
        var charsNeeded = (entry.pos - currentPos) * 2;
        for (var j = 0; j < charsNeeded; j++) {
            highlightLayer += "\u2000";
        }
        highlightLayer += entry.word;
        currentPos = entry.pos + entry.word.length;
    }

    return highlightLayer;
}

// --- Word list panel ---

function rebuildUnknownWordMap() {
    unknownWordMap = {};
    for (var i = 0; i < sentenceHistory.length; i++) {
        var wordData = sentenceHistory[i].wordData;
        for (var word in wordData) {
            if (!wordData[word].known && !unknownWordMap[word]) {
                unknownWordMap[word] = wordData[word];
            }
        }
    }
}

function clearWordButtons() {
    for (var i = 0; i < wordButtonObjects.length; i++) {
        wordButtonObjects[i].destroy();
    }
    wordButtonObjects = [];
}

function buildWordListPanel() {
    clearWordButtons();
    var yOffset = 200;

    for (var word in unknownWordMap) {
        var data = unknownWordMap[word];
        (function(w, d, y) {
            // Word + pinyin label
            var labelObj = global.scene.createSceneObject("label_" + w);
            labelObj.setParent(script.wordListPanel);
            var labelText = labelObj.createComponent("Component.Text");
            labelText.text = w + "  " + d.pinyin;
            labelText.size = 28;
            var labelTransform = labelObj.getComponent("Component.ScreenTransform");
            labelTransform.position = new vec2(-0.3, y / 500);
            wordButtonObjects.push(labelObj);

            // Definition button
            var defObj = global.scene.createSceneObject("def_" + w);
            defObj.setParent(script.wordListPanel);
            var defText = defObj.createComponent("Component.Text");
            defText.text = "[Definition]";
            defText.size = 24;
            defText.textFill.color = new vec4(0.4, 0.8, 1, 1);
            var defTransform = defObj.getComponent("Component.ScreenTransform");
            defTransform.position = new vec2(0.2, y / 500);

            var defTouchEvent = defObj.createComponent("Component.TouchComponent");
            defTouchEvent.addTouchStartCallback(function() {
                showDefinition(w, d);
            });
            wordButtonObjects.push(defObj);

            // Mark as known button
            var knownObj = global.scene.createSceneObject("known_" + w);
            knownObj.setParent(script.wordListPanel);
            var knownText = knownObj.createComponent("Component.Text");
            knownText.text = "[Mark Known]";
            knownText.size = 24;
            knownText.textFill.color = new vec4(0.4, 1, 0.4, 1);
            var knownTransform = knownObj.getComponent("Component.ScreenTransform");
            knownTransform.position = new vec2(0.5, y / 500);

            var knownTouchEvent = knownObj.createComponent("Component.TouchComponent");
            knownTouchEvent.addTouchStartCallback(function() {
                markAsKnown(w);
            });
            wordButtonObjects.push(knownObj);

        })(word, data, yOffset);

        yOffset -= 60;
    }
}

function showWordList() {
    wordListVisible = true;
    script.wordListPanel.enabled = true;
    buildWordListPanel();
}

function hideWordList() {
    wordListVisible = false;
    script.wordListPanel.enabled = false;
    clearWordButtons();
}

// --- Definition popup ---

function showDefinition(word, data) {
    currentDefinitionWord = word;
    script.definitionPanel.enabled = true;
    script.definitionText.text = word + "  " + data.pinyin + "\n" + data.definition;
}

function hideDefinition() {
    currentDefinitionWord = null;
    script.definitionPanel.enabled = false;
    script.definitionText.text = "";
}

// --- Mark as known ---

function markAsKnown(word) {
    var request = new Request(BACKEND_URL + "/word/" + encodeURIComponent(word), {
        method: "PATCH",
        body: JSON.stringify({ known: true }),
        headers: { "Content-Type": "application/json" }
    });

    internetModule.fetch(request)
        .then(function(response) { return response.text(); })
        .then(function() {
            print("Marked as known: " + word);
            // Remove from local map and rebuild panel
            delete unknownWordMap[word];
            // Update word data in sentence history too
            for (var i = 0; i < sentenceHistory.length; i++) {
                if (sentenceHistory[i].wordData[word]) {
                    sentenceHistory[i].wordData[word].known = true;
                }
            }
            if (currentDefinitionWord === word) {
                hideDefinition();
            }
            buildWordListPanel();
        })
        .catch(function(e) { print("Mark known error: " + e); });
}

// --- Backend ---

function analyzeText(text) {
    var request = new Request(BACKEND_URL + "/analyze", {
        method: "POST",
        body: JSON.stringify({ text: text }),
        headers: { "Content-Type": "application/json" }
    });

    internetModule.fetch(request)
        .then(function(response) { return response.text(); })
        .then(function(rawText) {
            if (!rawText || rawText.trim() === "") return;
            try {
                var data = JSON.parse(rawText);

                // Add to sentence history, keep max 3
                sentenceHistory.unshift({
                    text: text,
                    wordData: data.words,
                    ordered: data.ordered
                });
                if (sentenceHistory.length > 3) {
                    sentenceHistory.pop();
                }

                rebuildUnknownWordMap();
                buildCaptionLayers();

                // Rebuild word list if it's open
                if (wordListVisible) {
                    buildWordListPanel();
                }
            } catch(e) {
                print("Parse error: " + e);
            }
        })
        .catch(function(e) { print("Fetch error: " + e); });
}

// --- ASR ---

function onTranscriptionUpdate(eventArgs) {
    if (eventArgs.text && eventArgs.text.trim() !== "") {
        // Show live transcription as first line while waiting
        var liveLines = [eventArgs.text];
        for (var i = 0; i < sentenceHistory.length && liveLines.length < 3; i++) {
            liveLines.push(sentenceHistory[i].text);
        }
        script.baseTextComponent.text = liveLines.join("\n");
        script.highlightTextComponent.text = "";
    }

    if (eventArgs.isFinal && eventArgs.text && eventArgs.text.trim() !== "") {
        analyzeText(eventArgs.text);
    }
}

function onTranscriptionError(errorCode) {
    print("ASR error: " + errorCode);
}

function startSession() {
    var options = AsrModule.AsrTranscriptionOptions.create();
    options.silenceUntilTerminationMs = 1000;
    options.mode = AsrModule.AsrMode.HighAccuracy;
    options.onTranscriptionUpdateEvent.add(onTranscriptionUpdate);
    options.onTranscriptionErrorEvent.add(onTranscriptionError);
    asrModule.startTranscribing(options);
}

// --- Pinch to toggle word list ---

script.createEvent('OnStartEvent').bind(function() {
    var leftHand = handInputData.getHand('left');
    var rightHand = handInputData.getHand('right');

    function onPinch() {
        if (script.definitionPanel.enabled) {
            hideDefinition();
        } else if (wordListVisible) {
            hideWordList();
        } else {
            showWordList();
        }
    }

    leftHand.onPinchDown.add(onPinch);
    rightHand.onPinchDown.add(onPinch);
});

// --- Init ---
script.wordListPanel.enabled = false;
script.definitionPanel.enabled = false;
startSession();