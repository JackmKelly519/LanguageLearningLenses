// @input Component.Text textComponent

const asrModule = require('LensStudio:AsrModule');

function onTranscriptionError(errorCode) {
  print('onTranscriptionErrorCallback errorCode: ' + errorCode);
  switch (errorCode) {
    case AsrModule.AsrStatusCode.InternalError:
      print('stopTranscribing: Internal Error');
      break;
    case AsrModule.AsrStatusCode.Unauthenticated:
      print('stopTranscribing: Unauthenticated');
      break;
    case AsrModule.AsrStatusCode.NoInternet:
      print('stopTranscribing: No Internet');
      break;
  }
}

function onTranscriptionUpdate(eventArgs) {
  const text = eventArgs.text;
  const isFinal = eventArgs.isFinal;
  print('onTranscriptionUpdateCallback text=' + text + ', isFinal=' + isFinal);
}

function startSession() {
  const options = AsrModule.AsrTranscriptionOptions.create();
  options.silenceUntilTerminationMs = 1000;
  options.mode = AsrModule.AsrMode.HighAccuracy;
  options.onTranscriptionUpdateEvent.add(onTranscriptionUpdate);
  options.onTranscriptionErrorEvent.add(onTranscriptionError);

  // Start session
  asrModule.startTranscribing(options);
}

function stopSession() {
  asrModule.stopTranscribing().then(function () {
    print('stopTranscribing successfully');
  });
}

// Initialize on script load
startSession();