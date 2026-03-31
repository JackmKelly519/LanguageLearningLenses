// @input SceneObject wordListPanel
// @input SceneObject definitionPanel

var Frame = require('SpectaclesUIKit.lspkg/Scripts/Components/Frame/Frame').Frame;

function setupCloseButtons() {
    var wordListFrame = script.wordListPanel.getComponent(Frame.getTypeName());
    var definitionFrame = script.definitionPanel.getComponent(Frame.getTypeName());

    print("wordListFrame: " + wordListFrame);
    print("wordListFrame closeButton: " + (wordListFrame ? wordListFrame.closeButton : "N/A"));

    if (wordListFrame && wordListFrame.closeButton) {
    var wordListCloseButton = wordListFrame.closeButton;
    print("closeButton stored: " + wordListCloseButton);
    print("onTriggerUp: " + (wordListCloseButton ? wordListCloseButton.onTriggerUp : "N/A"));
    
    if (wordListCloseButton && wordListCloseButton.onTriggerUp) {
        wordListCloseButton.onTriggerUp.add(function() {
            print("Word list closed");
            script.wordListPanel.enabled = false;
        });
        print("Word list close button wired up");
    }
}

    if (definitionFrame && definitionFrame.closeButton) {
        definitionFrame.closeButton.onTriggerUp.add(function() {
            print("Definition panel closed");
            script.definitionPanel.enabled = false;
        });
        print("Definition close button wired up");
    }
}

script.createEvent('OnStartEvent').bind(function() {
    var delay = script.createEvent("DelayedCallbackEvent");
    delay.bind(setupCloseButtons);
    delay.reset(0.3);
});