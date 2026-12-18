/**
 * ColabRunner: Интерактивная «Пилюля на прогулке» в стиле Google Colab Corgi/Cat mode
 * Регулярно пробегает через экран в праздничном новогоднем колпачке
 */

export class ColabRunner {
  constructor(containerElement) {
    this.container = containerElement;
    this.isRunning = false;
    this.timer = null;
    this.init();
  }

  init() {
    // Первый запуск через 3 секунды, затем каждые 14-22 секунды
    setTimeout(() => {
      this.runAcross();
      this.scheduleNextRun();
    }, 3000);
  }

  scheduleNextRun() {
    const nextInterval = 14000 + Math.random() * 8000;
    this.timer = setTimeout(() => {
      this.runAcross();
      this.scheduleNextRun();
    }, nextInterval);
  }

  runAcross() {
    if (this.isRunning) return;
    this.isRunning = true;

    const goingRight = Math.random() < 0.5;
    const runner = document.createElement('div');
    runner.className = `colab-runner-mascot ${goingRight ? 'going-right' : 'going-left'} lane-bottom`;
    runner.title = 'Перетащи меня мышкой!';
    runner.style.top = '0';
    runner.style.bottom = 'auto';
    runner.style.touchAction = 'none';

    const width = 44;
    const height = 52;
    const floorMargin = 14;
    const floorY = () => Math.max(0, window.innerHeight - height - floorMargin);
    const speed = 105;
    const gravity = 2200;
    let x = goingRight ? -width - 20 : window.innerWidth + 20;
    let y = floorY();
    let vx = goingRight ? speed : -speed;
    let vy = 0;
    let dragging = false;
    let falling = false;
    let pointerId = null;
    let offsetX = 0;
    let offsetY = 0;
    let lastTime = null;
    let frameId = null;
    let disposed = false;

    runner.innerHTML = `
      <div class="colab-hitbox">
        <!-- Внутренний контейнер с разворотом силуэта -->
        <div class="colab-runner-inner ${goingRight ? '' : 'flipped'}">
          <!-- Единый векторный силуэт: капсула + шапка СВЕРХУ капсулы -->
          <svg class="colab-unified-mascot" viewBox="0 0 56 75" fill="none">
            <!-- 1. Нижняя зеленая половина капсулы -->
            <path d="M14 42V56C14 63.7 20.3 70 28 70C35.7 70 42 63.7 42 56V42H14Z" fill="#00B074"/>
            <!-- 2. Верхняя белая половина капсулы -->
            <path d="M14 42V28C14 20.3 20.3 14 28 14C35.7 14 42 20.3 42 28V42H14Z" fill="#FFFFFF" stroke="#ECEFF2" stroke-width="1.2"/>
            <!-- 3. Глазки и улыбка -->
            <circle cx="23" cy="34" r="2.2" fill="#181C20"/>
            <circle cx="33" cy="34" r="2.2" fill="#181C20"/>
            <path d="M25 38C25 38 28 41 31 38" stroke="#181C20" stroke-width="1.6" stroke-linecap="round"/>

            <!-- 4. Новогодняя шапка строго ПОВЕРХ капсулы (передний слой, закрывает купол) -->
            <path d="M10 16 C 10 5, 20 -2, 28 -2 C 38 -2, 47 5, 47 13 C 47 16, 45 19, 42 16 C 41 13, 41 12, 40 12 Z" fill="#E53935"/>
            <circle cx="46.5" cy="16" r="4.5" fill="#FFFFFF" stroke="#ECEFF2" stroke-width="1"/>
            <circle cx="45.5" cy="15" r="1.5" fill="#F8FAFC"/>
            <path d="M9 17 C 14 12, 40 10, 46 15 C 47 19, 42 20, 28 20 C 14 20, 8 19, 9 17 Z" fill="#FFFFFF" stroke="#ECEFF2" stroke-width="1.2"/>
          </svg>

          <!-- Бегущие ножки -->
          <div class="colab-legs">
            <span class="colab-leg left"></span>
            <span class="colab-leg right"></span>
          </div>
        </div>

        <!-- Облачко реплики (НЕ внутри flipped, чтобы текст никогда не зеркалился!) -->
        <div class="colab-speech-popup show-above">
          Будьте здоровы!
        </div>
      </div>
    `;

    const inner = runner.querySelector('.colab-runner-inner');
    const render = () => {
      runner.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    const cleanup = () => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frameId);
      runner.remove();
      this.isRunning = false;
    };

    const tick = (time) => {
      if (disposed) return;
      const dt = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      if (!dragging) {
        if (falling) {
          vy += gravity * dt;
          y += vy * dt;
          if (y >= floorY()) {
            y = floorY();
            vy = 0;
            falling = false;
            runner.classList.remove('falling');
          }
        } else {
          y = floorY();
          x += vx * dt;
          if ((vx > 0 && x > window.innerWidth + width + 20) ||
              (vx < 0 && x < -width - 40)) {
            cleanup();
            return;
          }
        }
      }
      render();
      frameId = requestAnimationFrame(tick);
    };

    runner.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      event.preventDefault();
      event.stopPropagation();
      dragging = true;
      falling = false;
      vy = 0;
      pointerId = event.pointerId;
      offsetX = event.clientX - x;
      offsetY = event.clientY - y;
      runner.classList.add('dragging');
      runner.classList.remove('falling');
      runner.setPointerCapture(event.pointerId);
    });

    runner.addEventListener('pointermove', (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      x = Math.max(0, Math.min(window.innerWidth - width, event.clientX - offsetX));
      y = Math.max(0, Math.min(floorY(), event.clientY - offsetY));
      render();
    });

    const release = (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      pointerId = null;
      runner.classList.remove('dragging');
      if (y < floorY()) {
        falling = true;
        runner.classList.add('falling');
      } else {
        y = floorY();
      }
      if (runner.hasPointerCapture(event.pointerId)) {
        runner.releasePointerCapture(event.pointerId);
      }
    };
    runner.addEventListener('pointerup', release);
    runner.addEventListener('pointercancel', release);
    runner.addEventListener('lostpointercapture', (event) => {
      if (dragging && event.pointerId === pointerId) release(event);
    });

    document.body.appendChild(runner);
    render();
    frameId = requestAnimationFrame(tick);
  }
}
