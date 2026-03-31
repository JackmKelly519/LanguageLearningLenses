// @input SceneObject wordListPanel
// @input SceneObject definitionPanel

var Frame = require('SpectaclesUIKit.lspkg/Scripts/Components/Frame/Frame').Frame;

function setupCloseButtons() {
    var wordListFrame = script.wordListPanel.getComponent(Frame.getTypeName());
    var definitionFrame = script.definitionPanel.getComponent(Frame.getTypeName());

    if (wordListFrame && wordListFrame.closeButton) {
        var wordListCloseButton = wordListFrame.closeButton;
        if (wordListCloseButton && wordListCloseButton.onTriggerUp) {
            wordListCloseButton.onTriggerUp(function() {
                print("Word list closed");
                script.wordListPanel.enabled = false;
            });
            print("Word list close button wired up");
        }
    } else {
        print("Word list close button not ready, retrying...");
        var delay = script.createEvent("DelayedCallbackEvent");
        delay.bind(function() {
            setupCloseButtons();
        });
        delay.reset(0.5);
        return;
    }

    if (definitionFrame) {
        print("definitionFrame found");
        var definitionCloseButton = definitionFrame.closeButton;
        print("definitionCloseButton: " + definitionCloseButton);
        if (definitionCloseButton && definitionCloseButton.onTriggerUp) {
            definitionCloseButton.onTriggerUp(function() {
                print("Definition panel closed");
                script.definitionPanel.enabled = false;
            });
            print("Definition close button wired up");
        }
    }
}

script.createEvent('OnStartEvent').bind(function() {
    var delay = script.createEvent("DelayedCallbackEvent");
    delay.bind(setupCloseButtons);
    delay.reset(0.3);
});