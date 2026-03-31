// @input SceneObject wordListPanel

var SIK = require('SpectaclesInteractionKit.lspkg/SIK').SIK;
var handInputData = SIK.HandInputData;

var panelVisible = false;

function togglePanel() {
    panelVisible = !panelVisible;
    script.wordListPanel.enabled = panelVisible;
    if (panelVisible && global.rebuildWordList) {
        global.rebuildWordList();
    }
    print("Panel visible: " + panelVisible);
}

script.createEvent('OnStartEvent').bind(function() {
    var leftHand = handInputData.getHand('left');
    var rightHand = handInputData.getHand('right');

    leftHand.onPinchDown.add(togglePanel);
    rightHand.onPinchDown.add(togglePanel);

    print("Pinch menu initialized");
});