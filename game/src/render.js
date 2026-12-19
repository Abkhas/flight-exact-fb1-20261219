// Renderer orchestrator. Scales the 1280x800 logical playfield to the window and paints the active
// scene: flight (chase or cockpit), hangar, turnaround, debrief, pause or fail overlay.
import { VIEW, COLORS, WORLD_Y, BOTTOM_Y } from './config.js';
import { drawSky, drawSun, drawKarst, drawStormWall, stormFlash } from './karstWorld.js';
import { drawSea, drawTargetRing } from './seaRenderer.js';
import { drawJunk, drawLighthouse, drawRescuees } from './rescueCast.js';
import { drawRain, drawLightningWash } from './rainAndSpray.js';
import { drawFlyingBoat, createChaseCamera, updateChaseCamera } from './chaseCamera.js';
import { drawCockpitOverlay } from './cockpitView.js';
import { drawFlightHud, buildHudInfo, ov } from './hud.js';
import { drawInstrumentPanel } from './instrumentPanel.js';
import { drawChartOverlay } from './chartPlotter.js';
import { drawHangar, drawTurnaround, drawDebrief, drawPauseOverlay, drawFailOverlay, drawCampaignFailOverlay } from './screens.js';
import { drawCover } from './coverShot.js';
import { createSeaState, swellPhaseAt } from './seaState.js';
import { frontForSortie } from './sorties.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, dpr: 1 };
  const cam = createChaseCamera();
  let lastNow = 0;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    canvas.width = w;
    canvas.height = h;
    view.dpr = dpr;
    view.scale = Math.min(w / VIEW.width, h / VIEW.height);
    view.x = (w - VIEW.width * view.scale) / 2;
    view.y = (h - VIEW.height * view.scale) / 2;
  }

  function drawWorldChase(state, sortie, t, info) {
    const front = frontForSortie(sortie);
    const wallNm = info.front.wallNm;
    const storm = Math.max(0.35, Math.min(1, 1 - wallNm / 30 + 0.25));
    const flash = stormFlash(t, front.lightning);
    const scroll = state.routeNm * 0.8;
    drawSky(ctx, t, { storm, flash });
    drawSun(ctx, 560, 320, 44, 0.95);
    drawKarst(ctx, t, scroll, { storm });
    drawStormWall(ctx, t, wallNm, { intensity: Math.max(0.3, Math.min(1, 1.15 - wallNm / 22)) });
    const sea = createSeaState(sortie.swell, sortie.lane, 0.05);
    const phase = swellPhaseAt(sea, t, sortie.lane);
    drawSea(ctx, t, {
      scroll,
      storm,
      cockpit: false,
      swellPitch: phase.pitchDeg,
      lane: sortie.lane,
      flareLit: Boolean(state.flareLit || state.flareTimer > 0),
      sunX: 560,
    });
    // Living bay.
    drawJunk(ctx, 338, 452, 0.62, t, { sail: '#b33a2e', crew: true });
    drawJunk(ctx, 1000, 492, 0.56, t, { sail: '#8f2f29', crew: true, flip: true });
    drawLighthouse(ctx, 930, 452, 0.58, t, { beam: true, flash, beamDir: -1 });
    drawRescuees(ctx, 338, 452 - 18, t, { count: 2, scale: 0.62 });
    // Target ring ahead.
    const ringX = 760 + cam.x * 0.4;
    const ringY = 322 + cam.y * 0.2;
    const ringInfo = info.ringInfo;
    drawTargetRing(ctx, ringX, ringY, {
      t,
      rx: 56,
      ry: 72,
      number: ringInfo ? ringInfo.number : sortie.rings,
      ok: info.ringStatus.ok,
      tilt: -0.03,
    });
    // Plane.
    updateChaseCamera(cam, state, 1 / 60);
    const rollDeg = (state.bank || 0) * 0.82 + cam.roll;
    drawFlyingBoat(ctx, cam.planeX, cam.planeY, 1.13 * cam.zoom, rollDeg, {
      t,
      floatL: info.floatL,
      floatR: info.floatR,
      engineR: info.engineR,
      controlRoll: (state.turn && state.turn.active ? Math.sign(state.bank || 0) : 0) || (state.bank || 0) / 36,
      bank: state.bank,
    });
    // Rain in front of the boat.
    drawRain(ctx, t, { gust: info.front.gust, intensity: 0.72, top: WORLD_Y, bottom: BOTTOM_Y });
    drawLightningWash(ctx, flash * 0.8, WORLD_Y, BOTTOM_Y);
    // Soft bottom fade behind the instrument panel.
    const fade = ctx.createLinearGradient(0, 520, 0, BOTTOM_Y);
    fade.addColorStop(0, 'rgba(7,23,34,0)');
    fade.addColorStop(1, 'rgba(7,23,34,0.55)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 520, 1280, BOTTOM_Y - 520);
  }

  function drawWorldCockpit(state, sortie, t, info) {
    const front = frontForSortie(sortie);
    const wallNm = info.front.wallNm;
    const storm = Math.max(0.4, Math.min(1, 1 - wallNm / 30 + 0.3));
    const flash = stormFlash(t, front.lightning);
    const scroll = state.routeNm * 0.8;
    drawSky(ctx, t, { storm, flash });
    drawSun(ctx, 470, 318, 40, 0.85);
    drawKarst(ctx, t, scroll, { storm, cockpit: true });
    drawStormWall(ctx, t, wallNm, { intensity: Math.max(0.35, Math.min(1, 1.1 - wallNm / 26)), cockpit: true });
    const sea = createSeaState(sortie.swell, sortie.lane, 0.05);
    const phase = swellPhaseAt(sea, t, sortie.lane);
    drawSea(ctx, t, {
      scroll,
      storm,
      cockpit: true,
      swellPitch: phase.pitchDeg,
      lane: sortie.lane,
      flareLit: Boolean(state.flareLit || state.flareTimer > 0),
      sunX: 470,
    });
    drawJunk(ctx, 320, 455, 0.58, t, { sail: '#b33a2e', crew: true });
    drawJunk(ctx, 1000, 490, 0.52, t, { sail: '#8f2f29', crew: true, flip: true });
    drawLighthouse(ctx, 900, 455, 0.58, t, { beam: true, flash, beamDir: -1 });
    // Ring ahead through the windscreen.
    const ringInfo = info.ringInfo;
    drawTargetRing(ctx, 640, 310, {
      t,
      rx: 54,
      ry: 68,
      number: ringInfo ? ringInfo.number : sortie.rings,
      ok: info.ringStatus.ok,
      tilt: 0.02,
    });
    drawRain(ctx, t, { gust: info.front.gust, intensity: 0.8, top: WORLD_Y, bottom: BOTTOM_Y, cockpit: true });
    drawLightningWash(ctx, flash * 0.8, WORLD_Y, BOTTOM_Y);
    drawCockpitOverlay(ctx, t, { throttle: state.throttle, speed: info.speed, altitude: info.altitude, heading: info.heading });
  }

  function drawFlight(ctx, scene, t) {
    if (scene.cover) {
      drawCover(ctx, t, scene);
      return;
    }
    const { state, campaign, sortie, ui } = scene;
    const info = buildHudInfo(state, campaign, sortie);
    if (state.view === 'cockpit') drawWorldCockpit(state, sortie, t, info);
    else drawWorldChase(state, sortie, t, info);
    // HUD (top bars, panels, callouts).
    drawFlightHud(ctx, state, campaign, sortie);
    drawInstrumentPanel(ctx, t, state);
    if (state.chartOpen || ui.chartOpen) drawChartOverlay(ctx, state, sortie, t);
    if (state.paused) drawPauseOverlay(ctx, t, state);
    if (scene.crash) drawFailOverlay(ctx, t, state, scene.crash);
  }

  function draw(scene, now = 0) {
    const t = scene.t ?? scene.state?.t ?? now / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#04101a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW.width, VIEW.height);
    ctx.clip();
    switch (scene.screen) {
      case 'flight':
      case 'fail':
        drawFlight(ctx, scene, t);
        break;
      case 'hangar':
        drawHangar(ctx, t, scene.campaign, scene.ui || {});
        break;
      case 'turnaround':
        drawTurnaround(ctx, t, scene.campaign, scene.ui || {});
        break;
      case 'debrief':
        drawDebrief(ctx, t, scene.campaign, scene.ui || {});
        break;
      case 'campaignFail':
        drawTurnaround(ctx, t, scene.campaign, { hovered: null, selected: null });
        drawCampaignFailOverlay(ctx, t, scene.campaign);
        break;
      default:
        drawHangar(ctx, t, scene.campaign, scene.ui || {});
    }
    ctx.restore();
    lastNow = now;
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, view, ctx, cam };
}
