// @input Asset.ObjectPrefab labelledButtonPrefab
// @input Asset.ObjectPrefab knownButtonPrefab
// @input SceneObject buttonContainer
// @input SceneObject wordListPanel
// @input SceneObject definitionPanel
// @input Component.Text definitionText
// @input SceneObject scrollWindowObject

var internetModule = require('LensStudio:InternetModule');
var ScrollWindow = require('SpectaclesUIKit.lspkg/Scripts/Components/ScrollWindow/ScrollWindow').ScrollWindow;
var Frame = require('SpectaclesUIKit.lspkg/Scripts/Components/Frame/Frame').Frame;

var BACKEND_URL = IP_ADDRESS;

var spawnedButtons = [];
var currentWordData = {};

// Button layout
var BUTTON_Y_SPACING = 6;
var BUTTON_Y_START = 10;
var LABELLED_X = -3;
var KNOWN_X = 8;
var MAX_VISIBLE_WORDS = 4;

// Definition panel sizing
var BASE_WIDTH = 12.5;
var CHARS_PER_LINE = 20;
var LINE_HEIGHT = 1.5;
var MIN_HEIGHT = 7.5;
var PADDING = 2.0;

// --- Definition panel ---

function updateDefinitionPanelSize(text) {
    var frame = script.definitionPanel.getComponent(Frame.getTypeName());
    if (!frame) return;
    var lines = text.split("\n");
    var totalLines = 0;
    for (var i = 0; i < lines.length; i++) {
        totalLines += Math.ceil(lines[i].length / CHARS_PER_LINE);
    }
    var estimatedHeight = Math.max(MIN_HEIGHT, totalLines * LINE_HEIGHT + PADDING);
    frame.innerSize = new vec2(BASE_WIDTH, estimatedHeight);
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
                    showDefinition(word, data);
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

script.definitionPanel.enabled = false;