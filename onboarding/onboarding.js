/**
 * SnapMagic - Interactive Onboarding Controller
 */

document.addEventListener('DOMContentLoaded', async () => {
  const progressBar = document.getElementById('progress-bar');
  const dots = document.querySelectorAll('.step-dots .dot');
  const panes = document.querySelectorAll('.step-pane');
  const nextBtns = document.querySelectorAll('.btn-next');
  const prevBtns = document.querySelectorAll('.btn-prev');

  const onboardingVideo = document.getElementById('onboarding-video');
  const snapHint = document.getElementById('onboarding-snap-hint');
  const effectsPickerGrid = document.getElementById('onboarding-effects-grid');
  const btnFinishStudio = document.getElementById('btn-finish-studio');
  const btnFinishTest = document.getElementById('btn-finish-test');

  let currentStep = 1;
  let webcamStream = null;
  let selectedEffectId = 'magic-sparkle';

  // 1. Play Logo Assembly Animation on Step 1
  if (typeof window.SnapMagicLogoAnimation !== 'undefined') {
    new window.SnapMagicLogoAnimation('#welcome-logo-box', { size: 120, autoPlay: true });
  }

  // 2. Populate Effects Grid for Step 3
  if (typeof window.EffectsRegistry !== 'undefined') {
    const reg = new window.EffectsRegistry();
    await reg.loadFromStorage();
    selectedEffectId = reg.selectedDisappearId || 'magic-sparkle';

    const effects = reg.getAllEffects().slice(0, 6); // First 6 primary effects
    effectsPickerGrid.innerHTML = '';

    effects.forEach(e => {
      const card = document.createElement('div');
      card.className = `onboarding-effect-card ${e.id === selectedEffectId ? 'selected' : ''}`;
      card.dataset.id = e.id;
      card.innerHTML = `
        <span class="eff-icon">${e.icon}</span>
        <span class="eff-name">${e.name}</span>
      `;
      card.addEventListener('click', () => {
        document.querySelectorAll('.onboarding-effect-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        selectedEffectId = e.id;
        reg.setDisappearEffect(e.id);
        reg.setReappearEffect(e.id);
      });
      effectsPickerGrid.appendChild(card);
    });
  }

  // Step Switcher
  function goToStep(stepNum) {
    currentStep = stepNum;
    progressBar.style.width = `${stepNum * 25}%`;

    dots.forEach((dot, idx) => {
      dot.classList.toggle('active', idx + 1 === stepNum);
      dot.classList.toggle('completed', idx + 1 < stepNum);
    });

    panes.forEach(p => p.classList.remove('active'));
    document.getElementById(`step-${stepNum}`).classList.add('active');

    // Step-specific hooks
    if (stepNum === 2) {
      startCameraTest();
    } else if (webcamStream && stepNum !== 2) {
      stopCameraTest();
    }
  }

  nextBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const nextStep = parseInt(btn.dataset.next, 10);
      goToStep(nextStep);
    });
  });

  prevBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const prevStep = parseInt(btn.dataset.prev, 10);
      goToStep(prevStep);
    });
  });

  // Camera acquisition for Step 2
  async function startCameraTest() {
    try {
      snapHint.textContent = 'CAMERA CONNECTED - TRY SNAPPING YOUR FINGERS!';
      snapHint.style.color = '#FFFFFF';
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      webcamStream = stream;
      onboardingVideo.srcObject = stream;
    } catch (err) {
      snapHint.textContent = 'CAMERA ACCESS DENIED (CONTINUE ANYWAY)';
      snapHint.style.color = '#FF1F3A';
    }
  }

  function stopCameraTest() {
    if (webcamStream) {
      webcamStream.getTracks().forEach(t => t.stop());
      webcamStream = null;
    }
  }

  // Step 4 Actions
  btnFinishStudio.addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('studio/studio.html') });
  });

  btnFinishTest.addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('test-room/test-room.html') });
  });
});
