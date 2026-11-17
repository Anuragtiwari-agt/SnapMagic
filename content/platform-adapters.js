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
        attributeFilter: ['class', 'style', 'src', 'data-participant-id']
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

    if (this.platform === 'Google Meet') {
      video = this.findGoogleMeetVideo();
    } else if (this.platform === 'Microsoft Teams') {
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
    return el &&
      el instanceof HTMLVideoElement &&
      !el.paused &&
      el.readyState >= 1 &&
      (el.videoWidth > 0 || el.offsetWidth > 0);
  }

  /**
   * Find the parent participant tile container for overlay positioning
   */
  findTileContainer(video) {
    if (!video) return null;
    let curr = video.parentElement;
    let depth = 0;
    while (curr && depth < 6) {
      if (
        curr.getAttribute('data-participant-id') ||
        curr.getAttribute('data-self-name') ||
        curr.getAttribute('data-cid') ||
        curr.classList.contains('p2hjYe') || // Meet tile class
        curr.classList.contains('Gv1Thf') ||
        curr.offsetWidth > 150
      ) {
        return curr;
      }
      curr = curr.parentElement;
      depth++;
    }
    return video.parentElement || video;
  }

  /**
   * Safely hide the local video without disrupting the WebRTC stream
   */
  hideLocalVideo(video, container) {
    if (!video) return;

    // Mark video element
    video.classList.add('snapmagic-video-hidden');
    video.setAttribute('data-snapmagic-hidden', 'true');

    // Create or show magical hidden aura badge in container if not present
    if (container && !container.querySelector('.snapmagic-hidden-badge')) {
      const badge = document.createElement('div');
      badge.className = 'snapmagic-hidden-badge';
      badge.innerHTML = `
        <div class="snapmagic-badge-content">
          <div class="snapmagic-badge-icon">✌️</div>
          <div class="snapmagic-badge-text">SnapMagic Disguise Active</div>
          <div class="snapmagic-badge-hint">Show V sign (✌️) to reappear</div>
        </div>
      `;
      container.appendChild(badge);
    } else if (container) {
      const badge = container.querySelector('.snapmagic-hidden-badge');
      if (badge) badge.style.display = 'flex';
    }
  }

  /**
   * Restore local video visibility
   */
  restoreLocalVideo(video, container) {
    if (!video) return;

    video.classList.remove('snapmagic-video-hidden');
    video.removeAttribute('data-snapmagic-hidden');

    if (container) {
      const badge = container.querySelector('.snapmagic-hidden-badge');
      if (badge) {
        badge.style.display = 'none';
      }
    }
  }
}

// Make accessible to other content scripts
window.MeetingPlatformAdapter = MeetingPlatformAdapter;
