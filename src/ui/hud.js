// DOM-based HUD overlay. Kept as plain DOM/CSS (not a Three.js Sprite/canvas)
// because it's text-heavy, fixed-position UI — cheaper and crisper this way.
// Enemy/boss health bars are the in-world exception; see combat/healthBar.js.
export function createHud(container) {
  container.innerHTML = `
    <div class="hud-vitals">
      <div class="hud-bar hud-bar--health"><div class="hud-bar__fill" data-fill="health"></div></div>
      <div class="hud-bar hud-bar--stamina"><div class="hud-bar__fill" data-fill="stamina"></div></div>
    </div>
    <div class="hud-info">
      <span data-field="weapon"></span>
      <span data-field="potions"></span>
      <span data-field="souls"></span>
    </div>
    <div class="hud-objective">
      <span class="hud-compass" data-field="compass">&#9650;</span>
      <span data-field="objective"></span>
    </div>
    <div class="hud-hazard" data-field="hazard"></div>
    <div class="hud-toast" data-field="toast"></div>
    <div class="hud-interact" data-field="interact"></div>
  `;

  const healthFill = container.querySelector('[data-fill="health"]');
  const staminaFill = container.querySelector('[data-fill="stamina"]');
  const weaponLabel = container.querySelector('[data-field="weapon"]');
  const potionsLabel = container.querySelector('[data-field="potions"]');
  const soulsLabel = container.querySelector('[data-field="souls"]');
  const objectiveLabel = container.querySelector('[data-field="objective"]');
  const compassArrow = container.querySelector('[data-field="compass"]');
  const hazardLabel = container.querySelector('[data-field="hazard"]');
  const toastLabel = container.querySelector('[data-field="toast"]');
  const interactLabel = container.querySelector('[data-field="interact"]');
  const hitFlashEl = document.getElementById('hit-flash');
  let toastTimer = null;

  return {
    setHealth(hp, maxHp) {
      healthFill.style.width = `${Math.max(0, (hp / maxHp) * 100)}%`;
    },
    setStamina(stamina, maxStamina) {
      staminaFill.style.width = `${Math.max(0, (stamina / maxStamina) * 100)}%`;
    },
    setWeaponName(name) {
      weaponLabel.textContent = name;
    },
    setPotions(count, max) {
      potionsLabel.textContent = `药瓶 x${count}/${max}`;
    },
    setSouls(count) {
      soulsLabel.textContent = `魂 ${count}`;
    },
    setObjectiveText(text) {
      objectiveLabel.textContent = text;
    },
    // angleRad: 0 = objective straight ahead, +/-PI/2 = right/left, PI = behind.
    setCompassAngle(angleRad) {
      compassArrow.style.transform = `rotate(${angleRad}rad)`;
    },
    setHazardStatus(text) {
      hazardLabel.textContent = text ?? '';
      hazardLabel.classList.toggle('hud-hazard--visible', !!text);
    },
    showToast(text, durationMs = 2200) {
      toastLabel.textContent = text;
      toastLabel.classList.add('hud-toast--visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastLabel.classList.remove('hud-toast--visible'), durationMs);
    },
    setInteractPrompt(text) {
      interactLabel.textContent = text ?? '';
      interactLabel.classList.toggle('hud-interact--visible', !!text);
    },
    // Full-screen red pulse for "you just took damage" — guaranteed visible
    // regardless of camera angle or where the struck model is on screen.
    flashDamage() {
      hitFlashEl.classList.add('hit-flash--active');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => hitFlashEl.classList.remove('hit-flash--active'));
      });
    },
  };
}
