/**
 * SnapMagic - Video Meeting Platform Adapters
 * Specialised DOM adapters for Google Meet and Microsoft Teams
 * with resilient multi-tier self-view detection and mutation monitoring.
 */

class MeetingPlatformAdapter {
  constructor() {
    this.platform = this.detectPlatform();
    this.localVideoElement = null;
    this.rawCameraElement = null;
    this.localTileContainer = null;
    this.observer = null;
    this.isOutgoingTransformed = false;
    this.onVideoFound = () => {};
    this.onVideoLost = () => {};

    // Listen for status from MAIN world camera interceptor
    if (typeof window !== 'undefined') {
      window.addEventListener('message', (e) => {
        if (e.data && e.data.source === 'SNAPMAGIC_INTERCEPTOR') {
          this.isOutgoingTransformed = !!e.data.outgoingTransformed;
        }
      });
      // Ping interceptor for initial status
      window.postMessage({ source: 'SNAPMAGIC_CONTENT', action: 'QUERY_STATUS' }, '*');
    }
  }

  detectPlatform() {
    const host = window.location.hostname;
    if (host.includes('meet.google.com')) return 'Google Meet';
    if (host.includes('teams.microsoft.com') || host.includes('teams.live.com')) return 'Microsoft Teams';
    if (document.querySelector('#snapmagic-test-canvas') || window.isSnapMagicTestRoom) return 'Test Studio';
    return 'WebRTC Video';
  }

  getPlatformName() {
    return this.platform;
  }

  getOutgoingStatus() {
    return {
      transformed: this.isOutgoingTransformed,
      label: this.isOutgoingTransformed ? 'Outgoing Stream Transformed' : 'Local Masking (Reload for Outgoing Stream)'
    };
  }

  getRawCameraElement() {
    return document.getElementById('snapmagic-raw-camera') || this.localVideoElement;
  }

  /**
   * Start observing DOM for self-view video element
   */
  startWatching(onFound, onLost) {
    this.onVideoFound = onFound || this.onVideoFound;
    this.onVideoLost = onLost || this.onVideoLost;

    // Check immediately
    this.findLocalVideo();

    // Set up mutation observer to track dynamic DOM tile changes
    if (!this.observer) {
      this.observer = new MutationObserver(() => {
        this.findLocalVideo();
      });
      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'src', 'data-participant-id', 'data-snapmagic-local']
      });
    }

    // Periodic safety poll every 1.5s
    this.pollInterval = setInterval(() => this.findLocalVideo(), 1500);
  }

  stopWatching() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  /**
   * Multi-tier resolution for the local user's video element
   */
  findLocalVideo() {
    let video = null;

    // Tier 0: Exact element tagged by MAIN-world camera interceptor srcObject hook
    const tagged = document.querySelector('video[data-snapmagic-local="true"]');
    if (this.isValidPlayingVideo(tagged)) {
      video = tagged;
    }

    if (!video && this.platform === 'Google Meet') {
      video = this.findGoogleMeetVideo();
    } else if (!video && this.platform === 'Microsoft Teams') {
      video = this.findTeamsVideo();
    }

    // Universal fallback: Mirrored video or active webcam video
    if (!video) {
      video = this.findGenericLocalVideo();
    }

    if (video && video !== this.localVideoElement) {
      this.localVideoElement = video;
      this.localTileContainer = this.findTileContainer(video);
      console.log('[SnapMagic Adapter] Local video feed identified:', video);
      this.onVideoFound(video, this.localTileContainer);
    } else if (!video && this.localVideoElement) {
      // Check if current video was detached
      if (!document.contains(this.localVideoElement)) {
        this.localVideoElement = null;
        this.localTileContainer = null;
        this.onVideoLost();
      }
    }

    return this.localVideoElement;
  }

  /**
   * Google Meet specific selectors and heuristics
   */
  findGoogleMeetVideo() {
    // 1. Known Google Meet self-view selectors
    const selectors = [
      'div[data-self-name] video',
      'div[data-allocation-index] video',
      'div[aria-label*="you" i] video',
      'div[aria-label*="Your presentation" i] video',
      'div[data-participant-id*="you" i] video',
      'video.Gv1Thf',
      'div[data-mdc-dialog-type] video' // pre-join screen
    ];

    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (this.isValidPlayingVideo(el)) return el;
    }

    // 2. Google Meet mirrors local video with transform: scaleX(-1) or matrix(-1, 0...)
    const videos = Array.from(document.querySelectorAll('video'));
    for (const v of videos) {
      if (!this.isValidPlayingVideo(v)) continue;
      const style = window.getComputedStyle(v);
      const isMirrored = style.transform.includes('-1') ||
                         v.style.transform.includes('scaleX(-1)') ||
                         style.transform.includes('matrix(-1');
      if (isMirrored) return v;
    }

    return null;
  }

  /**
   * Microsoft Teams specific selectors
   */
  findTeamsVideo() {
    const selectors = [
      'video[id*="local" i]',
      'video[id*="self" i]',
      'div[data-cid*="me" i] video',
      'div[id*="local-video" i] video',
      'div[aria-label*="me" i] video',
      'div[aria-label*="you" i] video',
      'div[data-tid*="local-video" i] video'
    ];

    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (this.isValidPlayingVideo(el)) return el;
    }

    return null;
  }

  /**
   * Universal heuristic: Mirrored or singular playing video element
   */
  findGenericLocalVideo() {
    const videos = Array.from(document.querySelectorAll('video')).filter(v => this.isValidPlayingVideo(v));
    if (videos.length === 0) return null;

    // Check for mirror transform
    for (const v of videos) {
      const transform = window.getComputedStyle(v).transform;
      if (transform.includes('-1') || v.style.transform.includes('scaleX(-1)')) {
        return v;
      }
    }

    // If only one video is on page (e.g. Test Room or 1:1 call setup), use it
    if (videos.length === 1) {
      return videos[0];
    }

    return videos[0];
  }

  isValidPlayingVideo(el) {
    if (!el || !(el instanceof HTMLVideoElement)) return false;
    // Never treat SnapMagic's internal hidden raw capture element as the user's visible tile
    if (el.id === 'snapmagic-raw-camera' || el.hasAttribute('data-snapmagic-source')) return false;
    if (el.paused || el.readyState < 1) return false;
    const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : { width: el.offsetWidth, height: el.offsetHeight };
    return rect.width >= 30 && rect.height >= 30;
  }

  isMirroredTransform(el) {
    if (!el || typeof window === 'undefined' || !window.getComputedStyle) return false;
    const tr = window.getComputedStyle(el).transform || '';
    return tr.includes('matrix(-1') || (el.style && el.style.transform && el.style.transform.includes('-1'));
  }

  /**
   * Find the parent participant tile container for overlay positioning (climbing past mirrored wrappers)
   */
  findTileContainer(video) {
    if (!video) return null;

    // Pass 1: look for semantic Meet/Teams participant tile wrappers
    let curr = video.parentElement;
    let depth = 0;
    while (curr && curr !== document.body && depth < 6) {
      if (
        (curr.getAttribute('data-participant-id') ||
          curr.getAttribute('data-self-name') ||
          curr.getAttribute('data-cid') ||
          curr.classList.contains('p2hjYe') ||
          curr.classList.contains('Gv1Thf')) &&
        !this.isMirroredTransform(curr)
      ) {
        return curr;
      }
      curr = curr.parentElement;
      depth++;
    }

    // Pass 2: fallback to first un-mirrored container wider than 150px
    curr = video.parentElement;
    depth = 0;
    while (curr && curr !== document.body && depth < 6) {
      if (!this.isMirroredTransform(curr) && (curr.offsetWidth > 150 || !curr.parentElement)) {
        return curr;
      }
      curr = curr.parentElement;
      depth++;
    }

    return video.parentElement || video;
  }

  /**
   * Safely hide the local video (and any internal render canvas in the tile) without disrupting the WebRTC stream
   */
  hideLocalVideo(video, container) {
    if (!video && !container) return;

    const markHidden = (el) => {
      if (!el || el.id === 'snapmagic-raw-camera' || el.classList.contains('snapmagic-particle-canvas')) return;
      el.classList.remove('snapmagic-video-disappearing');
      el.classList.add('snapmagic-video-hidden');
      el.setAttribute('data-snapmagic-hidden', 'true');
      el.style.setProperty('opacity', '0', 'important');
    };

    markHidden(video);
    if (container) {
      container.querySelectorAll('video, canvas:not(.snapmagic-particle-canvas)').forEach(markHidden);
    }

    if (container && window.getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }

    // Create or show opaque magical hidden aura badge in container
    if (container && !container.querySelector('.snapmagic-hidden-badge')) {
      const badge = document.createElement('div');
      badge.className = 'snapmagic-hidden-badge';
      badge.innerHTML = `
        <div class="snapmagic-badge-content">
          <div class="snapmagic-badge-icon">✨</div>
          <div class="snapmagic-badge-text">SnapMagic Disguise Active</div>
          <div class="snapmagic-badge-hint">Click Reappear or press Alt+Shift+R</div>
        </div>
      `;
      container.appendChild(badge);
    } else if (container) {
      const badge = container.querySelector('.snapmagic-hidden-badge');
      if (badge) badge.style.display = 'flex';
    }
  }

  /**
   * Restore local video visibility across tile and document fallback
   */
  restoreLocalVideo(video, container) {
    const unmarkHidden = (el) => {
      if (!el) return;
      el.classList.remove('snapmagic-video-disappearing');
      el.classList.remove('snapmagic-video-hidden');
      el.removeAttribute('data-snapmagic-hidden');
      el.style.removeProperty('opacity');
    };

    unmarkHidden(video);
    if (container) {
      container.querySelectorAll('video, canvas:not(.snapmagic-particle-canvas)').forEach(unmarkHidden);
      const badge = container.querySelector('.snapmagic-hidden-badge');
      if (badge) badge.style.display = 'none';
    }

    // Document-wide fail-safe cleanup in case Meet replaced the DOM node
    document.querySelectorAll('[data-snapmagic-hidden="true"], .snapmagic-video-disappearing').forEach(unmarkHidden);
    document.querySelectorAll('.snapmagic-hidden-badge').forEach(b => { b.style.display = 'none'; });
  }
}

// Make accessible to other content scripts
window.MeetingPlatformAdapter = MeetingPlatformAdapter;
