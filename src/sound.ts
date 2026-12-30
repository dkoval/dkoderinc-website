// A short mechanical switch. Damped resonances model the key and its housing.
export function initSound() {
  const button = document.querySelector<HTMLButtonElement>('#sound')!;
  const key = 'dkoder-sound-enabled';
  let enabled = false;
  let audio: AudioContext | undefined;
  let pending: AudioBufferSourceNode | undefined;
  try {
    enabled = localStorage.getItem(key) === '1';
  } catch {
    /* Default off */
  }

  function display() {
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', enabled ? 'Sound on' : 'Sound off');
    button.querySelector('span')!.textContent = enabled ? 'On' : 'Off';
  }
  function unavailable() {
    enabled = false;
    display();
    button.disabled = true;
    button.title = 'Sound off — audio unavailable';
    button.setAttribute('aria-label', button.title);
  }
  if (!window.AudioContext) return unavailable();
  display();

  function click(frequency: number) {
    try {
      audio ??= new AudioContext();
      const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.105), audio.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const t = i / audio.sampleRate;
        const phase = 2 * Math.PI * frequency * t;
        const body = Math.sin(phase) + 0.55 * Math.sin(phase * 2.67);
        const spring = (Math.random() - 0.5) * Math.exp(-480 * t);
        samples[i] = 0.075 * (body * Math.exp(-72 * t) + spring) * Math.min(1, t * 2400);
      }
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      // Schedule on the gesture itself. If the device is slow to wake up,
      // discard stale clicks instead of playing a backlog when it returns.
      if (audio.state !== 'running') {
        pending?.disconnect();
        pending = source;
        void audio.resume().catch(unavailable);
        window.setTimeout(() => {
          if (pending !== source) return;
          if (audio?.state !== 'running') source.disconnect();
          pending = undefined;
        }, 250);
      }
      source.start();
    } catch {
      unavailable();
    }
  }

  document.addEventListener('click', (event) => {
    const control = (event.target as Element).closest('button, a, summary, input[type="radio"]');
    if (!control) return;
    if (control === button) {
      enabled = !enabled;
      display();
      try {
        localStorage.setItem(key, enabled ? '1' : '0');
      } catch {
        /* Session only */
      }
    }
    if (enabled) click(control === button ? 820 : control.matches('summary') ? 370 : 540);
    else if (pending) {
      pending.disconnect();
      pending = undefined;
    }
  });
}
