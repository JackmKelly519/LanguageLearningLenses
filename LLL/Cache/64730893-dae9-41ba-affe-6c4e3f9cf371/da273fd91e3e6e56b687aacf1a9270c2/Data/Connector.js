// @input Component.Text captionText

var remoteServiceModule = require("RemoteServiceModule");

function sendAudio(audioData) {

    remoteServiceModule.performHttpRequest({
        url: "http://YOUR_LAPTOP_IP:8765/transcribe",
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: audioData
    }, function(response) {

        if (response.statusCode == 200) {
            script.captionText.text = response.body;
        } else {
            print("HTTP error: " + response.statusCode);
        }
    });
}