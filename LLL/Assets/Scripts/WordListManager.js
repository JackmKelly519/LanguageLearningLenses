// @input Asset.ObjectPrefab labelledButtonPrefab
// @input Asset.ObjectPrefab knownButtonPrefab
// @input SceneObject buttonContainer
// @input SceneObject wordListPanel
// @input SceneObject scrollWindowObject

var internetModule = require('LensStudio:InternetModule');
var ScrollWindow = require('SpectaclesUIKit.lspkg/Scripts/Components/ScrollWindow/ScrollWindow').ScrollWindow;

var BACKEND_URL = global.CONFIG.BACKEND_URL + ":5001";

var spawnedButtons = [];
var currentWordData = {};

// Button layout
var BUTTON_Y_SPACING = 6;
var BUTTON_Y_START = 10;
var LABELLED_X = -3;
var KNOWN_X = 8;
var MAX_VISIBLE_WORDS = 4;


// --- Scroll window ---

function updateScrollDimensions(wordCount) {
    var scrollWindow = script.scrollWindowObject.getComponent(ScrollWindow.getTypeName());
    if (!scrollWindow) return;
    var contentHeight = wordCount * BUTTON_Y_SPACING;
    scrollWindow.setScrollDimensions(new vec2(0, contentHeight));
}

function resetScrollPosition() {
    var delayedEvent = script.createEvent("DelayedCallbackEvent");
    delayedEvent.bind(function() {
        var scrollWindow = script.scrollWindowObject.getComponent(ScrollWindow.getTypeName());
        if (scrollWindow) {
            scrollWindow.scrollPositionNormalized = new vec2(0, 1);
        }
    });
    delayedEvent.reset(1.0);
}

// --- Word list ---

function clearButtons() {
    for (var i = 0; i < spawnedButtons.length; i++) {
        spawnedButtons[i].destroy();
    }
    spawnedButtons = [];
}

function buildWordList(unknownWords) {
    clearButtons();

    var wordCount = unknownWords.length;
    var contentHeight = wordCount * BUTTON_Y_SPACING;
    var yStart = wordCount <= MAX_VISIBLE_WORDS
        ? BUTTON_Y_START
        : (contentHeight / 2) - (BUTTON_Y_SPACING / 2);

    for (var i = 0; i < unknownWords.length; i++) {
        (function(word, data, index) {
            var yPos = yStart - (index * BUTTON_Y_SPACING);

            // Word button
            var labelledObj = script.labelledButtonPrefab.instantiate(script.buttonContainer);
            labelledObj.getTransform().setLocalPosition(new vec3(LABELLED_X, yPos, 0));
            var label = labelledObj.getChild(0);
            if (label) {
                var textComp = label.getComponent("Component.Text");
                if (textComp) textComp.text = word + "  " + data.pinyin;
            }
            var rectangleButton = labelledObj.getComponentByIndex("", 0);
            if (rectangleButton) {
                rectangleButton.onTriggerUpEvent.add(function() {
                    if (global.showDefinition) {
                        global.showDefinition(word, data);
                    }
                });
            }
            spawnedButtons.push(labelledObj);

            // Known button
            var knownObj = script.knownButtonPrefab.instantiate(script.buttonContainer);
            knownObj.getTransform().setLocalPosition(new vec3(KNOWN_X, yPos, 0));
            var knownLabel = knownObj.getChild(0);
            if (knownLabel) {
                var knownTextComp = knownLabel.getComponent("Component.Text");
                if (knownTextComp) knownTextComp.text = "Known";
            }
            var knownButton = knownObj.getComponentByIndex("", 0);
            if (knownButton) {
                knownButton.onTriggerUpEvent.add(function() {
                    markAsKnown(word);
                });
            }
            spawnedButtons.push(knownObj);

        })(unknownWords[i].word, unknownWords[i].data, i);
    }

    updateScrollDimensions(wordCount);
    resetScrollPosition();
}

// --- Backend ---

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

// --- List management ---

function rebuildList() {
    var unknownWords = [];
    for (var word in currentWordData) {
        unknownWords.push({ word: word, data: currentWordData[word] });
    }
    buildWordList(unknownWords);
}

global.updateWordList = function() {
    try {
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

global.getCurrentWordData = function() {
    return currentWordData;
};

if (global.showDefinition) {
    global.showDefinition(word, data);
}