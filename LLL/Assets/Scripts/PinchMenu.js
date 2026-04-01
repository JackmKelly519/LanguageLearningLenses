// @input SceneObject wordListPanel
// @input SceneObject wordPanelButton

var Frame = require('SpectaclesUIKit.lspkg/Scripts/Components/Frame/Frame').Frame;

script.createEvent('OnStartEvent').bind(function() {
    var buttonComponent = script.wordPanelButton.getComponentByIndex("", 0);
    if (buttonComponent) {
        buttonComponent.onTriggerUpEvent.add(function() {
            print("WordPanelButton pinched");
            script.wordListPanel.enabled = !script.wordListPanel.enabled;
            if (script.wordListPanel.enabled && global.rebuildWordList) {
                global.rebuildWordList();
            }
        });
        print("WordPanelButton wired up");
    } else {
        print("Button component not found on WordPanelButton");
    }
});