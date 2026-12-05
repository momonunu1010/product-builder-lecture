const storageKey = 'luckypick.history';
const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit'
});
const colors = ['yellow', 'blue', 'red', 'gray', 'green'];
const [balls, statusLabel, draw, copy, clear, count, records, confirm] =
  ['balls', 'status', 'draw', 'copy', 'clear', 'count', 'records', 'confirm']
    .map(id => document.getElementById(id));

let history = loadHistory();
let current = [];
let copyFeedback;

function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!Array.isArray(saved)) return [];
    return saved.filter(entry => entry && Number.isFinite(new Date(entry.date).getTime())
      && Array.isArray(entry.numbers) && entry.numbers.length === 6
      && new Set(entry.numbers).size === 6
      && entry.numbers.every(number => Number.isInteger(number) && number >= 1 && number <= 45));
  } catch {
    return [];
  }
}

function saveHistory() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(history));
  } catch {
    // The current page can still show history when browser storage is unavailable.
  }
}

function generateNumbers() {
  const numbers = new Set();
  const random = new Uint32Array(1);
  const limit = Math.floor(2 ** 32 / 45) * 45;
  while (numbers.size < 6) {
    crypto.getRandomValues(random);
    if (random[0] < limit) numbers.add(random[0] % 45 + 1);
  }
  return [...numbers].sort((a, b) => a - b);
}

function makeBall(number) {
  const ball = document.createElement('span');
  ball.className = 'ball ' + colors[Math.floor((number - 1) / 10)];
  ball.textContent = number;
  return ball;
}

function renderHistory() {
  count.textContent = history.length;
  clear.disabled = history.length === 0;
  if (!history.length) {
    const message = document.createElement('p');
    message.className = 'empty-records';
    message.textContent = '아직 추첨 기록이 없어요.';
    records.replaceChildren(message);
    return;
  }

  records.replaceChildren(...history.map(entry => {
    const row = document.createElement('div');
    const date = document.createElement('time');
    const numbers = document.createElement('div');
    row.className = 'record';
    date.dateTime = entry.date;
    date.textContent = dateFormat.format(new Date(entry.date));
    numbers.className = 'balls';
    numbers.append(...entry.numbers.map(makeBall));
    row.append(date, numbers);
    return row;
  }));
}

draw.addEventListener('click', () => {
  current = generateNumbers();
  balls.replaceChildren(...current.map(makeBall));
  statusLabel.textContent = '추첨 완료';
  copy.disabled = false;
  clearTimeout(copyFeedback);
  copy.lastElementChild.textContent = '번호 복사';
  history.unshift({ numbers: current, date: new Date().toISOString() });
  saveHistory();
  renderHistory();
});

copy.addEventListener('click', async () => {
  const selected = current;
  let feedback = '복사 완료';
  try {
    await navigator.clipboard.writeText(selected.join(', '));
  } catch {
    const range = document.createRange();
    range.selectNodeContents(balls);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback = '선택한 번호를 복사하세요';
  }
  if (selected !== current) return;
  clearTimeout(copyFeedback);
  copy.lastElementChild.textContent = feedback;
  copyFeedback = setTimeout(() => { copy.lastElementChild.textContent = '번호 복사'; }, 1800);
});

clear.addEventListener('click', () => {
  confirm.returnValue = 'cancel';
  confirm.showModal();
});

confirm.addEventListener('close', () => {
  if (confirm.returnValue !== 'clear') return;
  history = [];
  saveHistory();
  renderHistory();
  draw.focus();
});

renderHistory();

const themeToggle = document.getElementById('theme-toggle');
const themeColor = document.querySelector('meta[name="theme-color"]');
const root = document.documentElement;

function updateThemeToggle() {
  const light = root.dataset.theme === 'light';
  themeToggle.setAttribute('aria-pressed', String(light));
  themeColor.content = light ? '#f5f7f1' : '#101213';
}

themeToggle.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  updateThemeToggle();
  try {
    localStorage.setItem('luckypick.theme', root.dataset.theme);
  } catch {
    // The toggle remains available when browser storage is disabled.
  }
});

updateThemeToggle();
themeToggle.hidden = false;
