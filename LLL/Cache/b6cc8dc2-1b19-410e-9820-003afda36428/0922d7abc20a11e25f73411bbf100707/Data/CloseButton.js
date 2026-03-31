// @input SceneObject wordListPanel
// @input SceneObject definitionPanel

var Frame = require('SpectaclesUIKit.lspkg/Scripts/Components/Frame/Frame').Frame;
var attempts = 0;
var maxAttempts = 20;

function setupCloseButtons() {
    attempts++;
    print("Attempt " + attempts);

    script.definitionPanel.enabled = true;

    var wordListFrame = script.wordListPanel.getComponent(Frame.getTypeName());
    var definitionFrame = script.definitionPanel.getComponent(Frame.getTypeName());

    print("wordListFrame._buttonHandler: " + (wordListFrame ? wordListFrame._buttonHandler : "N/A"));
    print("definitionFrame._buttonHandler: " + (definitionFrame ? definitionFrame._buttonHandler : "N/A"));

    if (!wordListFrame || !wordListFrame._buttonHandler || 
        !definitionFrame || !definitionFrame._buttonHandler) {
        if (attempts < maxAttempts) {
            var delay = script.createEvent("DelayedCallbackEvent");
            delay.bind(setupCloseButtons);
            delay.reset(0.5);
        } else {
            print("Max attempts reached, giving up");
        }
        return;
    }

    wordListFrame.closeButton.onTriggerUp(function() {
        print("Word list closed");
        script.wordListPanel.enabled = false;
    });
    print("Word list close button wired up");

    definitionFrame.closeButton.onTriggerUp(function() {
        print("Definition panel closed");
        script.definitionPanel.enabled = false;
    });
    print("Definition close button wired up");

    script.definitionPanel.enabled = false;
}

script.createEvent('OnStartEvent').bind(function() {
    var delay = script.createEvent("DelayedCallbackEvent");
    delay.bind(setupCloseButtons);
    delay.reset(1.0);
});