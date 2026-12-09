const theme = document.documentElement.dataset.theme;
const form = document.querySelector('form');
const summary = document.querySelector('#summary');
const copy = document.querySelector('#copy');
const fallback = document.querySelector('#fallback');
const status = document.querySelector('#status');
const dateLabel = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' });
const today = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Krasnoyarsk',
}).format();
const dayMs = 86_400_000;
let request = '';

function describeRequest(data) {
  if (theme === 'auto') {
    return [`Автомобиль: ${data.get('model').trim()}`, data.get('details').trim()];
  }
  if (theme === 'wood') {
    return [`Размеры (Ш × В): ${data.get('width')} × ${data.get('height')} мм`, data.get('details').trim()];
  }
  const date = dateLabel.format(Date.parse(data.get('day')));
  const guests = `Гостей: ${data.get('guests')}`;
  if (theme === 'spa') {
    return [`Визит: ${date}, ${data.get('time')}`, guests, `Длительность: ${data.get('duration')} ч`];
  }
  const checkout = dateLabel.format(Date.parse(data.get('checkout')));
  const nights = (Date.parse(data.get('checkout')) - Date.parse(data.get('day'))) / dayMs;
  return [`Даты: ${date} — ${checkout}`, guests, `Ночей: ${nights}`];
}

function update() {
  const data = new FormData(form);
  const arrival = form.elements.namedItem('day');
  const checkout = form.elements.namedItem('checkout');
  if (checkout) {
    const earliest = (arrival.valueAsNumber || Date.parse(today)) + dayMs;
    checkout.min = new Date(earliest).toISOString().slice(0, 10);
  }
  const model = form.elements.namedItem('model');
  if (model) model.setCustomValidity(model.value.trim() ? '' : 'Укажите марку и модель.');
  const valid = form.checkValidity();
  copy.disabled = !valid;
  summary.hidden = !valid;
  status.textContent = '';
  fallback.hidden = true;
  if (!valid) {
    summary.textContent = '';
    request = '';
    return;
  }
  const fields = describeRequest(data).filter(Boolean);
  summary.textContent = [data.get('item'), ...fields].join(' · ');
  request = [
    `Здравствуйте! Хочу уточнить условия в «${form.dataset.business}».`,
    data.get('item'), ...fields, 'Подскажите, пожалуйста, стоимость и когда можно обратиться?',
  ].join('\n');
}

const arrival = form.elements.namedItem('day');
if (arrival) arrival.min = today;
update();
form.addEventListener('input', update);
form.addEventListener('submit', event => event.preventDefault());
copy.addEventListener('click', async () => {
  if (!request) return;
  try {
    await navigator.clipboard.writeText(request);
    status.textContent = 'Запрос скопирован.';
  } catch {
    fallback.value = request;
    fallback.hidden = false;
    fallback.focus();
    fallback.select();
    status.textContent = 'Скопируйте выделенный текст.';
  }
});

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero');
const visual = document.querySelector('.visual');
let aim = { x: 0, y: 0 };

function tilt(element, offset, event) {
  if (motion.matches || event.pointerType !== 'mouse') return;
  const bounds = element.getBoundingClientRect();
  const a = (event.clientX - bounds.left) / bounds.width;
  const b = (event.clientY - bounds.top) / bounds.height;
  element.style.setProperty('--light-x', `${a * 100}%`);
  element.style.setProperty('--light-y', `${b * 100}%`);
  offset.style.setProperty('--aim-x', `${(0.5 - b) * 9}deg`);
  offset.style.setProperty('--aim-y', `${(a - 0.5) * 10}deg`);
  if (element === hero) aim = { x: a - .5, y: b - .5 };
}

function reset(element, offset) {
  element.style.removeProperty('--light-x');
  element.style.removeProperty('--light-y');
  offset.style.removeProperty('--aim-x');
  offset.style.removeProperty('--aim-y');
  if (element === hero) aim = { x: 0, y: 0 };
}

for (const element of [hero, ...document.querySelectorAll('.tilt')]) {
  const offset = element === hero ? visual : element;
  element.addEventListener('pointermove', event => tilt(element, offset, event));
  element.addEventListener('pointerleave', () => reset(element, offset));
}

const canvas = visual.querySelector('canvas');
const context = canvas.getContext('2d');
if (context) renderAtmosphere();

function renderAtmosphere() {
  const hue = +document.body.style.getPropertyValue('--hue');
  const points = Array.from({ length: 42 }, (_, index) => {
    const random = (seed) => Math.abs(Math.sin(seed * 343.31) * 613.763) % 1;
    return [random(index + 1), random(index * 9 + 1), random(index * 13 + 3)];
  });
  let width = 0, height = 0, dpi = 1, frame;
  let x = 0, y = 0, visible = true;

  function draw(time = 0) {
    const moving = !motion.matches;
    x += (aim.x - x) * .055;
    y += (aim.y - y) * .055;
    context.setTransform(dpi, 0, 0, dpi, 0, 0);
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = 'screen';
    const speed = moving ? time / 11500 : 0;
    if (theme === 'auto') {
      const shineX = (0.54 + Math.sin(speed) * .12) * width + x * 35;
      const shine = context.createRadialGradient(shineX, .64 * height, 0, shineX, .64 * height, width * .31);
      shine.addColorStop(0, `hsl(${hue} 90% 60% / .16)`);
      shine.addColorStop(1, `hsl(${hue} 90% 56% / 0)`);
      context.fillStyle = shine;
      context.fillRect(0, height * .37, width, height * .38);
    }
    if (theme === 'spa') {
      for (let i = 0; i < 4; i++) {
        const t = (speed * 1.8 + i * .29) % 1;
        const mx = width * (.72 + Math.sin(t * 3 + i) * .10) + x * 18;
        const my = height * (.55 - t * .34) + y * 18;
        const haze = context.createRadialGradient(mx, my, 1, mx, my, width * (.085 + .07 * t));
        haze.addColorStop(0, `rgba(249,194,139,${(1-t) * .14})`);
        haze.addColorStop(1, 'rgba(249,194,139,0)');
        context.fillStyle = haze;
        context.fillRect(0, 0, width, height);
      }
    }
    for (const [px, py, size] of points) {
      const cy = (py + speed * (.18 + .16 * size)) % 1;
      context.beginPath();
      context.fillStyle = `hsl(${hue} 72% 81% / ${Math.sin(cy * Math.PI) * (.11 + size * .29)})`;
      context.arc(px * width + x * 17, (1 - cy) * height + y * 15, .55 + size * 1.18, 0, 2 * Math.PI);
      context.fill();
    }
    if (moving && visible) frame = requestAnimationFrame(draw);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    if (visible && width > 0) draw();
  }

  new ResizeObserver(() => {
    width = Math.max(1, visual.clientWidth);
    height = Math.max(1, visual.clientHeight);
    dpi = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(width * dpi);
    canvas.height = Math.ceil(height * dpi);
    refresh();
  }).observe(visual);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(visual);
  motion.addEventListener('change', refresh);
}
