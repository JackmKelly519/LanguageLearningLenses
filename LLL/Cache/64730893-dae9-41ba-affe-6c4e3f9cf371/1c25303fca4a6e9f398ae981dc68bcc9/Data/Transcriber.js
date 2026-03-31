// @input Component.Text textComponent

// var internetModule = require('LensStudio:InternetModule');

// print("Script started");
// print("textComponent: " + script.textComponent);

// if (!script.textComponent) {
//     print("ERROR: textComponent is null - check Inspector");
// } else {
//     print("textComponent found: " + script.textComponent);
//     startFetchLoop();
// }

// function startFetchLoop() {
//     var SERVER_URL = "http://10.49.214.147:5000/transcription";
//     var lastText = "";
//     var isFetching = false;

//     function fetchTranscription() {
//         if (isFetching) return;
//         isFetching = true;

//         internetModule.fetch(SERVER_URL, { method: "GET" })
//             .then(function(rawText) {
//                 print("Raw response: " + rawText);
//                 if (!rawText || rawText.trim() === "") {
//                     print("Empty response, skipping");
//                     isFetching = false;
//                     return;
//                 }
//                 try {
//                     var data = JSON.parse(rawText);
//                     if (data.text && data.text !== lastText) {
//                         lastText = data.text;
//                         script.textComponent.text = data.text;
//                     }
//                 } catch(e) {
//                     print("JSON parse error: " + e);
//                 }
//                 isFetching = false;
//             })
//             .catch(function(e) {
//                 print("Fetch error: " + e);
//                 isFetching = false;
//             });
//     }

//     var elapsed = 0;
//     var updateEvent = script.createEvent("UpdateEvent");
//     updateEvent.bind(function(eventData) {
//         elapsed += getDeltaTime();
//         if (elapsed >= 2.0) {
//             elapsed = 0;
//             fetchTranscription();
//         }
//     });
// }
var internetModule = require('LensStudio:InternetModule');

print("Script started");
print("internetModule: " + internetModule);

script.textComponent.text = "Waiting for transcription...";

internetModule.fetch("http://10.49.214.147:5000/transcription", { method: "GET" })
    .then(function(rawText) {
        print("Raw response: " + rawText);
        if (!rawText || rawText.trim() === "") {
            print("Empty response, skipping");
            isFetching = false;
            return;
        }
        try {
            var data = JSON.parse(rawText);
            if (data.text && data.text !== lastText) {
                lastText = data.text;
                script.textComponent.text = data.text;
            }
        } catch(e) {
            print("JSON parse error: " + e);
        }
        isFetching = false;
    })
    .catch(function(e) {
        print("Fetch error: " + e);
        isFetching = false;
    });