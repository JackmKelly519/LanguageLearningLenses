// @input SceneObject wordListPanel

var SIK = require('SpectaclesInteractionKit.lspkg/SIK').SIK;
var handInputData = SIK.HandInputData;

var panelVisible = false;

function togglePanel() {
    print("Toggle called, panelVisible: " + panelVisible);
    panelVisible = !panelVisible;
    script.wordListPanel.enabled = panelVisible;
    print("wordListPanel enabled set to: " + panelVisible);
}

script.createEvent('OnStartEvent').bind(function() {
    var leftHand = handInputData.getHand('left');
    var rightHand = handInputData.getHand('right');

    leftHand.onPinchDown.add(function() {
        print("Left pinch detected");
        togglePanel();
    });

    rightHand.onPinchDown.add(function() {
        print("Right pinch detected");
        togglePanel();
    });

    print("Pinch menu initialized");
});