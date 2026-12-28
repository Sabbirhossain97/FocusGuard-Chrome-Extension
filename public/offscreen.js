function beep(context, startAt, frequency, duration, gainValue) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(gainValue, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.02);
}

async function playAlarmSound() {
  const context = new AudioContext();
  if (context.state === 'suspended') {
    await context.resume();
  }
  const now = context.currentTime;
  beep(context, now, 880, 0.18, 0.18);
  beep(context, now + 0.22, 988, 0.18, 0.18);
  beep(context, now + 0.44, 1174, 0.28, 0.22);
  beep(context, now + 0.86, 880, 0.18, 0.16);
  beep(context, now + 1.08, 1318, 0.42, 0.24);
}

chrome.runtime.onMessage.addListener((message) => {
  if (message?.target === 'offscreen' && message.action === 'playAlarm') {
    playAlarmSound().catch((error) => {
      console.log('FocusGuard alarm failed:', error);
    });
  }
});
