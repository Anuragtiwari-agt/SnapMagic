// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import vm from 'vm';

function loadPlatformAdapter() {
  if (!window.MeetingPlatformAdapter) {
    const code = fs.readFileSync(path.resolve(__dirname, '../content/platform-adapters.js'), 'utf8');
    const script = new vm.Script(code, { filename: 'platform-adapters.js' });
    script.runInThisContext();
  }
  return window.MeetingPlatformAdapter;
}

function makePlayingVideo(props = {}) {
  const v = document.createElement('video');
  if (props.id) v.id = props.id;
  if (props.attrs) {
    for (const [k, val] of Object.entries(props.attrs)) {
      v.setAttribute(k, val);
    }
  }
  Object.defineProperty(v, 'paused', { value: props.paused ?? false, configurable: true });
  Object.defineProperty(v, 'readyState', { value: props.readyState ?? 4, configurable: true });
  v.getBoundingClientRect = () => ({
    width: props.width ?? 640,
    height: props.height ?? 360,
    top: 0,
    left: 0,
    right: props.width ?? 640,
    bottom: props.height ?? 360
  });
  return v;
}

describe('MeetingPlatformAdapter DOM Sample Test Cases', () => {
  let MeetingPlatformAdapter;
  let adapter;

  beforeEach(() => {
    document.body.innerHTML = '';
    MeetingPlatformAdapter = loadPlatformAdapter();
    adapter = new MeetingPlatformAdapter();
  });

  it('TC-PA-01: strictly ignores #snapmagic-raw-camera internal capture video', () => {
    const rawCam = makePlayingVideo({
      id: 'snapmagic-raw-camera',
      attrs: { 'data-snapmagic-source': 'raw-feed' },
      width: 2,
      height: 2
    });
    document.body.appendChild(rawCam);

    expect(adapter.isValidPlayingVideo(rawCam)).toBe(false);
    expect(adapter.findLocalVideo()).toBeNull();
  });

  it('TC-PA-02: prioritizes data-snapmagic-local="true" tagged by camera interceptor', () => {
    const remoteParticipant = makePlayingVideo({ id: 'remote-user', width: 640, height: 360 });
    const localSelfVideo = makePlayingVideo({
      id: 'meet-self',
      attrs: { 'data-snapmagic-local': 'true' },
      width: 320,
      height: 180
    });

    document.body.appendChild(remoteParticipant);
    document.body.appendChild(localSelfVideo);

    const found = adapter.findLocalVideo();
    expect(found).toBe(localSelfVideo);
  });

  it('TC-PA-03: locates Google Meet self-view tile and Microsoft Teams local video via selectors', () => {
    const meetTile = document.createElement('div');
    meetTile.setAttribute('data-self-name', 'You');
    const meetVideo = makePlayingVideo({ width: 480, height: 270 });
    meetTile.appendChild(meetVideo);
    document.body.appendChild(meetTile);

    adapter.platform = 'Google Meet';
    expect(adapter.findGoogleMeetVideo()).toBe(meetVideo);

    document.body.innerHTML = '';
    const teamsTile = document.createElement('div');
    teamsTile.setAttribute('data-cid', 'roster-me');
    const teamsVideo = makePlayingVideo({ width: 480, height: 270 });
    teamsTile.appendChild(teamsVideo);
    document.body.appendChild(teamsTile);

    adapter.platform = 'Microsoft Teams';
    expect(adapter.findTeamsVideo()).toBe(teamsVideo);
  });

  it('TC-PA-04: hideLocalVideo masks video + non-particle canvas and renders opaque disguise badge', () => {
    const container = document.createElement('div');
    const video = makePlayingVideo({ width: 640, height: 360 });
    const meetBlurCanvas = document.createElement('canvas');
    const particleCanvas = document.createElement('canvas');
    particleCanvas.className = 'snapmagic-particle-canvas';

    container.appendChild(video);
    container.appendChild(meetBlurCanvas);
    container.appendChild(particleCanvas);
    document.body.appendChild(container);

    adapter.hideLocalVideo(video, container);

    expect(video.classList.contains('snapmagic-video-hidden')).toBe(true);
    expect(video.style.opacity).toBe('0');
    expect(meetBlurCanvas.classList.contains('snapmagic-video-hidden')).toBe(true);
    expect(particleCanvas.classList.contains('snapmagic-video-hidden')).toBe(false);

    const badge = container.querySelector('.snapmagic-hidden-badge');
    expect(badge).not.toBeNull();
    expect(badge.textContent).toContain('SnapMagic Disguise Active');
  });

  it('TC-PA-05: restoreLocalVideo removes hidden classes, inline opacity, and hides disguise badge', () => {
    const container = document.createElement('div');
    const video = makePlayingVideo({ width: 640, height: 360 });
    container.appendChild(video);
    document.body.appendChild(container);

    adapter.hideLocalVideo(video, container);
    expect(video.getAttribute('data-snapmagic-hidden')).toBe('true');

    adapter.restoreLocalVideo(video, container);
    expect(video.classList.contains('snapmagic-video-hidden')).toBe(false);
    expect(video.hasAttribute('data-snapmagic-hidden')).toBe(false);
    expect(video.style.opacity).toBe('');
    expect(container.querySelector('.snapmagic-hidden-badge').style.display).toBe('none');
  });
});
