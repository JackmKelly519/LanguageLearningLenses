// @input Asset.ObjectPrefab labelledButtonPrefab
// @input Asset.ObjectPrefab knownButtonPrefab
// @input SceneObject buttonContainer
// @input SceneObject wordListPanel
// @input SceneObject definitionPanel
// @input Component.Text definitionText

var internetModule = require('LensStudio:InternetModule');
var BACKEND_URL = "http://10.83.255.81:5001";

var spawnedButtons = [];
var currentWordData = {};

var BUTTON_Y_START = 21.5;
var BUTTON_Y_SPACING = 6;
var LABELLED_X = -3;
var KNOWN_X = 8;

function clearButtons() {
    for (var i = 0; i < spawnedButtons.length; i++) {
        spawnedButtons[i].destroy();
    }
    spawnedButtons = [];
}

function buildWordList(unknownWords) {
    clearButtons();

    for (var i = 0; i < unknownWords.length; i++) {
        (function(word, data, index) {
            var yPos = BUTTON_Y_START - (index * BUTTON_Y_SPACING);

            // Spawn LabelledButton
            var labelledObj = script.labelledButtonPrefab.instantiate(script.buttonContainer);
            var labelledTransform = labelledObj.getTransform();
            labelledTransform.setLocalPosition(new vec3(LABELLED_X, yPos, 0));

            // Set label text
            var label = labelledObj.findFirst("Label");
            if (label) {
                var textComp = label.getComponent("Component.Text");
                if (textComp) {
                    textComp.text = word + "  " + data.pinyin;
                }
            }

            // Wire up pinch to show definition
            var rectangleButton = labelledObj.getComponent("RectangleButton");
            if (rectangleButton) {
                rectangleButton.onButtonPinched.add(function() {
                    showDefinition(word, data);
                });
            }

            spawnedButtons.push(labelledObj);

            // Spawn KnownButton
            var knownObj = script.knownButtonPrefab.instantiate(script.buttonContainer);
            var knownTransform = knownObj.getTransform();
            knownTransform.setLocalPosition(new vec3(KNOWN_X, yPos, 0));

            // Set known button label
            var knownLabel = knownObj.findFirst("Known");
            if (knownLabel) {
                var knownTextComp = knownLabel.getComponent("Component.Text");
                if (knownTextComp) {
                    knownTextComp.text = "Known";
                }
            }

            // Wire up pinch to mark as known
            var knownButton = knownObj.getComponent("RectangleButton");
            if (knownButton) {
                knownButton.onButtonPinched.add(function() {
                    markAsKnown(word);
                });
            }

            spawnedButtons.push(knownObj);

        })(unknownWords[i].word, unknownWords[i].data, i);
    }
}

function showDefinition(word, data) {
    script.definitionPanel.enabled = true;
    script.definitionText.text = word + "  " + data.pinyin + "\n" + data.definition;
}

function hideDefinition() {
    script.definitionPanel.enabled = false;
    script.definitionText.text = "";
}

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
            delete currentWordData[word];
            hideDefinition();
            rebuildList();
        })
        .catch(function(e) { print("Mark known error: " + e); });
}

function rebuildList() {
    print("rebuildList called");
    try {
        print("step 1: building unknown words array");
        var unknownWords = [];
        for (var word in currentWordData) {
            unknownWords.push({ word: word, data: currentWordData[word] });
        }
        print("step 2: unknownWords length = " + unknownWords.length);
        buildWordList(unknownWords);
        print("step 3: buildWordList done");
    } catch(e) {
        print("rebuildList error: " + e);
    }
}

global.updateWordList = function(wordData) {
    print("updateWordList called");
    try {
        for (var word in wordData) {
            if (!wordData[word].known) {
                currentWordData[word] = wordData[word];
            }
        }
        if (script.wordListPanel.enabled) {
            print("step D: calling rebuildList");
            rebuildList();
        }
        print("step E: done");
    } catch(e) {
        print("updateWordList error: " + e);
    }
};

global.rebuildWordList = function() {
    rebuildList();
};

script.definitionPanel.enabled = false;