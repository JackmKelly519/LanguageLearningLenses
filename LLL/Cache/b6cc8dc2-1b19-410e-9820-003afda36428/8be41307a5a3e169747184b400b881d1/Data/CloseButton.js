// @input SceneObject wordListPanel
// @input SceneObject definitionPanel

var Frame = require('SpectaclesUIKit.lspkg/Scripts/Components/Frame/Frame').Frame;

function setupCloseButtons() {
    // Temporarily enable definition panel so Frame can initialize
    script.definitionPanel.enabled = true;

    var wordListFrame = script.wordListPanel.getComponent(Frame.getTypeName());
    var definitionFrame = script.definitionPanel.getComponent(Frame.getTypeName());

    print("wordListFrame: " + wordListFrame);
    print("definitionFrame: " + definitionFrame);

    if (wordListFrame) {
        var wordListCloseButton = wordListFrame.closeButton;
        if (wordListCloseButton) {
            wordListCloseButton.onTriggerUp(function() {
                print("Word list closed");
                script.wordListPanel.enabled = false;
            });
            print("Word list close button wired up");
        }
    }

    if (definitionFrame) {
        var definitionCloseButton = definitionFrame.closeButton;
        if (definitionCloseButton) {
            definitionCloseButton.onTriggerUp(function() {
                print("Definition panel closed");
                script.definitionPanel.enabled = false;
            });
            print("Definition close button wired up");
        }
    }

    // Now hide definition panel
    script.definitionPanel.enabled = false;
}

script.createEvent('OnStartEvent').bind(function() {
    var delay = script.createEvent("DelayedCallbackEvent");
    delay.bind(setupCloseButtons);
    delay.reset(0.5);
});