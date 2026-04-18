// @input SceneObject wordListPanel

var Frame = require('SpectaclesUIKit.lspkg/Scripts/Components/Frame/Frame').Frame;
var attempts = 0;
var maxAttempts = 10;

function setupCloseButtons() {
    attempts++;

    // Make sure both are enabled so Frame can initialize
    script.wordListPanel.enabled = true;

    var wordListFrame = script.wordListPanel.getComponent(Frame.getTypeName());

    if (!wordListFrame || !wordListFrame._buttonHandler) {
        if (attempts < maxAttempts) {
            var delay = script.createEvent("DelayedCallbackEvent");
            delay.bind(setupCloseButtons);
            delay.reset(0.5);
        } else {
            print("CloseButton setup failed after max attempts");
        }
        return;
    }

    wordListFrame.closeButton.onTriggerUp(function() {
        script.wordListPanel.enabled = false;
    });

    // Hide both panels after wiring up
    script.wordListPanel.enabled = false;
    print("Close buttons wired up, panels hidden");
}

global.setCloseButtonVisible = function(visible) {
    var wordListFrame = script.wordListPanel.getComponent(Frame.getTypeName());
    if (wordListFrame) {
        wordListFrame.showCloseButton = visible;
    }
};

script.createEvent('OnStartEvent').bind(function() {
    var delay = script.createEvent("DelayedCallbackEvent");
    delay.bind(setupCloseButtons);
    delay.reset(0.5);
});