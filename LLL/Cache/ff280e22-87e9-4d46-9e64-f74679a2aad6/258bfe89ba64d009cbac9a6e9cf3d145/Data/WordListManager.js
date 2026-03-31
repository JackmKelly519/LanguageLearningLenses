// @input Asset.ObjectPrefab labelledButtonPrefab
// @input SceneObject buttonContainer
// @input SceneObject wordListPanel
// @input SceneObject definitionPanel
// @input Component.Text definitionText

var internetModule = require('LensStudio:InternetModule');
var BACKEND_URL = "http://YOUR_PC_IP:5001";

var spawnedButtons = [];
var currentWordData = {};  // word -> data, populated from Transcriber.js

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
            var buttonObj = script.labelledButtonPrefab.instantiate(script.buttonContainer);
            
            // Set label text
            var label = buttonObj.findFirst("Label");
            if (label) {
                var textComp = label.getComponent("Component.Text");
                if (textComp) {
                    textComp.text = word + "  " + data.pinyin;
                }
            }

            // Wire up pinch callback
            var rectangleButton = buttonObj.getComponent("RectangleButton");
            if (rectangleButton) {
                rectangleButton.onButtonPinched.add(function() {
                    showDefinition(word, data);
                });
            }

            spawnedButtons.push(buttonObj);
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
            rebuildList();
        })
        .catch(function(e) { print("Mark known error: " + e); });
}

function rebuildList() {
    var unknownWords = [];
    for (var word in currentWordData) {
        unknownWords.push({ word: word, data: currentWordData[word] });
    }
    buildWordList(unknownWords);
}

// Called from Transcriber.js when new word data arrives
global.updateWordList = function(wordData) {
    for (var word in wordData) {
        if (!wordData[word].known) {
            currentWordData[word] = wordData[word];
        }
    }
    if (script.wordListPanel.enabled) {
        rebuildList();
    }
};

script.definitionPanel.enabled = false;