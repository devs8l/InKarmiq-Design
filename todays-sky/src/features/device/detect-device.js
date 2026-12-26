// @ts-check
// Adds device-* and os-* classes to <body> for the stylesheets, and keeps --ios-vh-fix at the real viewport height
// on iOS (Safari's 100vh includes the toolbar).

export function detectDevice() {
  const w = /** @type {any} */ (window);
  const ua = navigator.userAgent || navigator.vendor || w.opera;
  let deviceType = 'desktop';
  let osType = 'unknown';

  if (/android/i.test(ua)) {
    deviceType = 'mobile';
    osType = 'android';
  } else if (/iPad|iPhone|iPod/.test(ua) && !w.MSStream) {
    deviceType = 'mobile';
    osType = 'ios';
  } else if (window.innerWidth <= 768) {
    deviceType = 'mobile';
    // Simulated responsive viewports fallback
    if (/Mac|iPad|iPhone|iPod/i.test(navigator.platform) || /Macintosh|Intel Mac OS X/i.test(ua)) {
      osType = 'ios';
    } else {
      osType = 'android';
    }
  }

  document.body.classList.add(`device-${deviceType}`);
  document.body.classList.add(`os-${osType}`);

  // Custom native viewport touch height fixes for iOS Safari
  if (osType === 'ios') {
    document.documentElement.style.setProperty('--ios-vh-fix', `${window.innerHeight}px`);
    window.addEventListener('resize', () => {
      document.documentElement.style.setProperty('--ios-vh-fix', `${window.innerHeight}px`);
    });
  }
}
