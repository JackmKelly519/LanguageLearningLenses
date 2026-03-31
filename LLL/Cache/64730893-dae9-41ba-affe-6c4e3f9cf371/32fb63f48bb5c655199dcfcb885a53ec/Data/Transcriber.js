// @input Component.Text textComponent

const asrModule = require('LensStudio:AsrModule');

function onTranscriptionError(errorCode) {
    switch (errorCode) {
        case AsrModule.AsrStatusCode.InternalError:
            print('Error: Internal Error');
            break;
        case AsrModule.AsrStatusCode.Unauthenticated:
            print('Error: Unauthenticated');
            break;
        case AsrModule.AsrStatusCode.NoInternet:
            print('Error: No Internet');
            break;
    }
}

function onTranscriptionUpdate(eventArgs) {
    const text = eventArgs.text;
    const isFinal = eventArgs.isFinal;

    if (text && text.trim() !== "") {
        script.textComponent.text = text;
    }

    if (isFinal) {
        print("Final: " + text);
    }
}

function startSession() {
    const options = AsrModule.AsrTranscriptionOptions.create();
    options.silenceUntilTerminationMs = 1000;
    options.mode = AsrModule.AsrMode.HighAccuracy;
    options.onTranscriptionUpdateEvent.add(onTranscriptionUpdate);
    options.onTranscriptionErrorEvent.add(onTranscriptionError);
    asrModule.startTranscribing(options);
}

script.textComponent.text = "Listening...";
startSession();