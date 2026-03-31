// @input SceneObject wordListPanel

var SIK = require('SpectaclesInteractionKit.lspkg/SIK').SIK;
var handInputData = SIK.HandInputData;

var panelVisible = false;

function togglePanel() {
    panelVisible = !panelVisible;
    script.wordListPanel.enabled = panelVisible;
    print("Panel visible: " + panelVisible);
    if (panelVisible && global.rebuildWordList) {
        global.rebuildWordList();
    }
}

script.createEvent('OnStartEvent').bind(function() {
    var leftHand = handInputData.getHand('left');
    leftHand.onPinchDown.add(togglePanel);
    print("Pinch menu initialized");
});