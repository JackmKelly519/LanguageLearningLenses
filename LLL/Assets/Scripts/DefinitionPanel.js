// @input SceneObject definitionPanel
// @input Component.Text definitionText
// @input SceneObject wordListPanel
// @input Asset.ObjectPrefab returnButtonPrefab
// @input Asset.ObjectPrefab leftButtonPrefab
// @input Asset.ObjectPrefab rightButtonPrefab
// @input Component.Text counterText
// @input SceneObject scrollBar


var wordList = [];
var currentIndex = 0;

var returnButton = null;
var leftButton = null;
var rightButton = null;

function initialize() {
    returnButton = script.returnButtonPrefab.instantiate(script.definitionPanel);
    returnButton.getTransform().setLocalPosition(new vec3(-11, 13, 1));
    var rb = returnButton.getComponentByIndex("", 0);
    if (rb) {
        rb.onTriggerUpEvent.add(function() {
            hideDefinition();
        });
    }

    leftButton = script.leftButtonPrefab.instantiate(script.definitionPanel);
    leftButton.getTransform().setLocalPosition(new vec3(-7, -11, 1));
    var lb = leftButton.getComponentByIndex("", 0);
    if (lb) {
        lb.onTriggerUpEvent.add(function() {
            navigateCarousel(-1);
        });
    }

    rightButton = script.rightButtonPrefab.instantiate(script.definitionPanel);
    rightButton.getTransform().setLocalPosition(new vec3(7, -11, 1));
    var rrb = rightButton.getComponentByIndex("", 0);
    if (rrb) {
        rrb.onTriggerUpEvent.add(function() {
            navigateCarousel(1);
        });
    }

    script.definitionPanel.enabled = false;
}

function navigateCarousel(direction) {
    currentIndex = (currentIndex + direction + wordList.length) % wordList.length;
    renderDefinition();
}

function renderDefinition() {
    var entry = wordList[currentIndex];
    script.definitionText.text = entry.word + "  " + entry.data.pinyin + "\n" + entry.data.definition;
    script.counterText.text = (currentIndex + 1) + " / " + wordList.length;
    var hasMultiple = wordList.length > 1;
    leftButton.enabled = hasMultiple;
    rightButton.enabled = hasMultiple;
}

function showDefinition(word, data) {
    wordList = [];
    var allWords = global.getCurrentWordData ? global.getCurrentWordData() : {};
    for (var w in allWords) {
        wordList.push({ word: w, data: allWords[w] });
    }

    currentIndex = 0;
    for (var i = 0; i < wordList.length; i++) {
        if (wordList[i].word === word) {
            currentIndex = i;
            break;
        }
    }

    renderDefinition();
    if (global.setCloseButtonVisible) global.setCloseButtonVisible(false);
    script.scrollBar.enabled = false;
    script.wordListPanel.enabled = false;
    script.definitionPanel.enabled = true;
}

function hideDefinition() {
    script.definitionPanel.enabled = false;
    script.wordListPanel.enabled = true;
    script.scrollBar.enabled = true;
    if (global.setCloseButtonVisible) global.setCloseButtonVisible(true);
    if (global.rebuildWordList) {
        global.rebuildWordList();
    }
}

global.showDefinition = function(word, data) {
    showDefinition(word, data);
};

global.hideDefinition = function() {
    hideDefinition();
};

initialize();