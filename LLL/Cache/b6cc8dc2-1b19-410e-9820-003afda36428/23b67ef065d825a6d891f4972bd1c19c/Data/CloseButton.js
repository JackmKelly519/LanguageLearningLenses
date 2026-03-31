// @input Component.ScriptComponent wordListFrame {"hint": "Frame component on ExampleInterface"}
// @input Component.ScriptComponent definitionFrame {"hint": "Frame component on DefinitionsPanel"}
// @input SceneObject wordListPanel
// @input SceneObject definitionPanel

script.createEvent('OnStartEvent').bind(function() {
    // Wire up word list close button
    script.wordListFrame.closeButton.onTriggerUp.add(function() {
        print("Word list closed");
        script.wordListPanel.enabled = false;
    });

    // Wire up definition panel close button
    script.definitionFrame.closeButton.onTriggerUp.add(function() {
        print("Definition panel closed");
        script.definitionPanel.enabled = false;
    });
});