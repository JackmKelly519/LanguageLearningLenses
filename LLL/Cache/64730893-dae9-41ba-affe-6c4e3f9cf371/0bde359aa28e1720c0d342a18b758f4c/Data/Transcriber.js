// // @input Component.Text textComponent

// var internetModule = require('LensStudio:InternetModule');
// var SERVER_URL = "http://10.49.214.147:5000/transcription";
// var lastText = "";
// var isFetching = false;

// function fetchTranscription() {
//     if (isFetching) return;
//     isFetching = true;

//     internetModule.fetch(SERVER_URL, { method: "GET" })
//         .then(function(response) {
//             print("Status: " + response.status);
//             return response.text();  // use .text() instead of .json() to see raw response
//         })
//         .then(function(rawText) {
//             print("Raw response: " + rawText);  // <-- check Lens Studio logger for this
//             try {
//                 var data = JSON.parse(rawText);
//                 if (data.text && data.text !== lastText) {
//                     lastText = data.text;
//                     script.textComponent.text = data.text;
//                 }
//             } catch(e) {
//                 print("JSON parse error: " + e);
//             }
//             isFetching = false;
//         })
//         .catch(function(e) {
//             print("Fetch error: " + e);
//             isFetching = false;
//         });
// }

// var elapsed = 0;
// var updateEvent = script.createEvent("UpdateEvent");
// updateEvent.bind(function(eventData) {
//     elapsed += getDeltaTime();
//     if (elapsed >= 2.0) {
//         elapsed = 0;
//         fetchTranscription();
//     }
// });

var internetModule = require('LensStudio:InternetModule');

print("Script started");

var updateEvent = script.createEvent("UpdateEvent");
updateEvent.bind(function(eventData) {
    print("Update tick");
});