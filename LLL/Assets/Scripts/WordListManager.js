// @input Asset.ObjectPrefab labelledButtonPrefab
// @input Asset.ObjectPrefab knownButtonPrefab
// @input SceneObject buttonContainer
// @input SceneObject wordListPanel
// @input SceneObject definitionPanel
// @input Component.Text definitionText
// @input SceneObject scrollWindowObject


var internetModule = require('LensStudio:InternetModule');
var BACKEND_URL = ;

var spawnedButtons = [];
var currentWordData = {};

var BUTTON_Y_START = 21.5;
var BUTTON_Y_SPACING = 6;
var LABELLED_X = -3;
var KNOWN_X = 8;

var BASE_WIDTH = 12.5;
var CHARS_PER_LINE = 20;   // approximate, tune this based on your font size
var LINE_HEIGHT = 1.5;     // tune this based on your font size
var MIN_HEIGHT = 7.5;
var PADDING = 2.0;
var Frame = require('SpectaclesUIKit.lspkg/Scripts/Components/Frame/Frame').Frame;

function updateDefinitionPanelSize(text) {
    var frame = script.definitionPanel.getComponent(Frame.getTypeName());
    if (!frame) return;

    // Estimate number of lines
    var lines = text.split("\n");
    var totalLines = 0;
    for (var i = 0; i < lines.length; i++) {
        totalLines += Math.ceil(lines[i].length / CHARS_PER_LINE);
    }

    var estimatedHeight = Math.max(MIN_HEIGHT, totalLines * LINE_HEIGHT + PADDING);
    frame.innerSize = new vec2(BASE_WIDTH, estimatedHeight);
}

// var ScrollWindow = require('SpectaclesUIKit.lspkg/Scripts/Components/ScrollWindow/ScrollWindow').ScrollWindow;
// var MAX_VISIBLE_WORDS = 5;
// var SCROLL_WINDOW_HEIGHT = 27;

// function updateScrollDimensions(wordCount) {
//     var scrollWindow = script.scrollWindowObject.getComponent(ScrollWindow.getTypeName());
//     if (!scrollWindow) {
//         print("ScrollWindow not found");
//         return;
//     }

//     if (wordCount <= MAX_VISIBLE_WORDS) {
//         // No scrolling needed — match window size
//         scrollWindow.setScrollDimensions(new vec2(0, SCROLL_WINDOW_HEIGHT));
//     } else {
//         // Grow scroll area to fit all words
//         var totalHeight = wordCount * BUTTON_Y_SPACING;
//         scrollWindow.setScrollDimensions(new vec2(0, totalHeight));
//     }
// }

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

            // Spawn WordButton
            var labelledObj = script.labelledButtonPrefab.instantiate(script.buttonContainer);
            labelledObj.getTransform().setLocalPosition(new vec3(LABELLED_X, yPos, 0));

            // Set label text
            var label = labelledObj.getChild(0);
            print("label: " + label);
            if (label) {
                print("label name: " + label.name);
                var textComp = label.getComponent("Component.Text");
                print("textComp: " + textComp);
                if (textComp) {
                    textComp.text = word + "  " + data.pinyin;
                    print("text set to: " + word + "  " + data.pinyin);
                }
            }

            // Wire up pinch to show definition
            var rectangleButton = labelledObj.getComponentByIndex("", 0);
            if (rectangleButton) {
                rectangleButton.onTriggerUpEvent.add(function() {
                    showDefinition(word, data);
                });
            }

            spawnedButtons.push(labelledObj);

            // Spawn KnownButton
            var knownObj = script.knownButtonPrefab.instantiate(script.buttonContainer);
            knownObj.getTransform().setLocalPosition(new vec3(KNOWN_X, yPos, 0));

            // Set known label text
            var knownLabel = knownObj.getChild(0);
            if (knownLabel) {
                var knownTextComp = knownLabel.getComponent("Component.Text");
                if (knownTextComp) {
                    knownTextComp.text = "Known";
                }
            }

            // Wire up pinch to mark as known
            var knownButton = knownObj.getComponentByIndex("", 0);
            if (knownButton) {
                knownButton.onTriggerUpEvent.add(function() {
                    markAsKnown(word);
                });
            }

            spawnedButtons.push(knownObj);

        })(unknownWords[i].word, unknownWords[i].data, i);
    }
    // updateScrollDimensions(unknownWords.length);
}

function showDefinition(word, data) {
    var text = word + "  " + data.pinyin + "\n" + data.definition;
    script.definitionText.text = text;
    updateDefinitionPanelSize(text);
    script.definitionPanel.enabled = true;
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
        // Rebuild currentWordData from scratch based on current sentence history
        currentWordData = {};
        var history = global.getSentenceHistory ? global.getSentenceHistory() : [];
        for (var i = 0; i < history.length; i++) {
            var wd = history[i].wordData;
            for (var word in wd) {
                if (!wd[word].known && !currentWordData[word]) {
                    currentWordData[word] = wd[word];
                }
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