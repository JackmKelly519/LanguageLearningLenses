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
    print("buildWordList called, count = " + unknownWords.length);
    try {
        clearButtons();
        print("step A: buttons cleared");

        for (var i = 0; i < unknownWords.length; i++) {
            (function(word, data, index) {
                print("step B: spawning button for " + word);
                
                var labelledObj = script.labelledButtonPrefab.instantiate(script.buttonContainer);
                print("step C: labelledObj instantiated");
                
                var labelledTransform = labelledObj.getTransform();
                print("step D: got transform");
                
                labelledTransform.setLocalPosition(new vec3(LABELLED_X, BUTTON_Y_START - (index * BUTTON_Y_SPACING), 0));
                print("step E: position set");

                var label = labelledObj.getChild(0);
                if (label) {
                    var textComp = label.getComponent("Component.Text");
                    if (textComp) {
                        textComp.text = word + "  " + data.pinyin;
                        print("label text set to: " + textComp.text);
                    }
                }

                // Try different component name formats
                var rectangleButton = labelledObj.getComponent("RectangleButton") ||
                                    labelledObj.getComponent("Scripts.RectangleButton") ||
                                    labelledObj.getComponent("Component.RectangleButton");
                print("rectangleButton attempt: " + rectangleButton);
                
                if (rectangleButton) {
                    rectangleButton.onButtonPinched.add(function() {
                        showDefinition(word, data);
                    });
                }

                spawnedButtons.push(labelledObj);

            })(unknownWords[i].word, unknownWords[i].data, i);
        }
    } catch(e) {
        print("buildWordList error: " + e);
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
    try {
        var unknownWords = [];
        for (var word in currentWordData) {
            unknownWords.push({ word: word, data: currentWordData[word] });
        }
        buildWordList(unknownWords);
        print("step 3: buildWordList done");
    } catch(e) {
        print("rebuildList error: " + e);
    }
}

global.updateWordList = function(wordData) {
    try {
        for (var word in wordData) {
            if (!wordData[word].known) {
                currentWordData[word] = wordData[word];
            }
        }
        if (script.wordListPanel.enabled) {
            rebuildList();
        }
    } catch(e) {
        print("updateWordList error: " + e);
    }
};

global.rebuildWordList = function() {
    rebuildList();
};

script.definitionPanel.enabled = false;