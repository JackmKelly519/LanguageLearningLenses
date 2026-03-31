// @input SceneObject wordListPanel
// @input SceneObject definitionPanel

var Frame = require('SpectaclesUIKit.lspkg/Scripts/Components/Frame/Frame').Frame;

script.createEvent('OnStartEvent').bind(function() {
    var wordListFrame = script.wordListPanel.getComponent(Frame.getTypeName());
    var definitionFrame = script.definitionPanel.getComponent(Frame.getTypeName());

    if (wordListFrame) {
        wordListFrame.closeButton.onTriggerUp.add(function() {
            print("Word list closed");
            script.wordListPanel.enabled = false;
        });
    } else {
        print("wordListFrame not found");
    }

    if (definitionFrame) {
        definitionFrame.closeButton.onTriggerUp.add(function() {
            print("Definition panel closed");
            script.definitionPanel.enabled = false;
        });
    } else {
        print("definitionFrame not found");
    }
});