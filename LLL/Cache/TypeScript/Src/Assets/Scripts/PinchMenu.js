// @input SceneObject wordListPanel
// @input SceneObject wordPanelButton
// @input SceneObject cameraObject


var PANEL_OFFSET = new vec3(-12.5, 0, -110); 

function positionPanelInFrontOfCamera() {
    var cameraTransform = script.cameraObject.getTransform();
    var cameraRotation = cameraTransform.getWorldRotation();

    var rotatedOffset = cameraRotation.multiplyVec3(PANEL_OFFSET);
    var targetPos = cameraTransform.getWorldPosition().add(rotatedOffset);

    var panelTransform = script.wordListPanel.getTransform();
    panelTransform.setWorldPosition(targetPos);
    panelTransform.setWorldRotation(cameraRotation);
}

script.createEvent('OnStartEvent').bind(function() {
    var buttonComponent = script.wordPanelButton.getComponentByIndex("", 0);
    if (buttonComponent) {
        buttonComponent.onTriggerUpEvent.add(function() {
            print("WordPanelButton pinched");
            var isEnabled = !script.wordListPanel.enabled;
            if (isEnabled) {
                positionPanelInFrontOfCamera();
            }
            script.wordListPanel.enabled = isEnabled;
            if (isEnabled && global.rebuildWordList) {
                global.rebuildWordList();
            }
        });
        print("WordPanelButton wired up");
    } else {
        print("Button component not found on WordPanelButton");
    }
});