const api = globalThis.browser ?? chrome;
const form = document.querySelector('form');
const status = document.querySelector('#status');
const strings = {
  en: { enabled: 'Enable reminders', sound: 'Play a chime', eye: 'Eye break (minutes)', move: 'Movement (minutes)',
    water: 'Water (minutes)', language: 'Language', save: 'Save', preview: 'Preview', saved: 'Settings saved', error: 'Could not complete the action' },
  fa: { enabled: 'یادآورها فعال باشند', sound: 'پخش زنگ', eye: 'استراحت چشم (دقیقه)', move: 'تحرک (دقیقه)',
    water: 'آب (دقیقه)', language: 'زبان', save: 'ذخیره', preview: 'پیش‌نمایش', saved: 'تنظیمات ذخیره شد', error: 'انجام درخواست ممکن نشد' }
};
let language = api.i18n.getUILanguage().startsWith('fa') ? 'fa' : 'en';
function render() {
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
  document.querySelector('h1').textContent = language === 'fa' ? 'سلامت‌یار' : 'SalamatYar';
  document.querySelectorAll('[data-text]').forEach(el => { el.textContent = strings[language][el.dataset.text]; });
}
async function send(type, settings) {
  const response = await api.runtime.sendMessage({ type, settings });
  if (!response || response.error) throw new Error(response?.error);
  return response.value;
}
async function initialise() {
  render();
  const config = await send('settings');
  for (const [key, value] of Object.entries(config)) {
    const field = form.elements.namedItem(key);
    if (!field) continue;
    if (field.type === 'checkbox') field.checked = value;
    else field.value = value;
  }
  language = config.lang;
  render();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    data.enabled = form.elements.enabled.checked;
    data.sound = form.elements.sound.checked;
    try {
      const saved = await send('save', data);
      language = saved.lang;
      render();
      status.textContent = strings[language].saved;
    } catch { status.textContent = strings[language].error; }
  });
  document.querySelector('#preview').addEventListener('click', () => {
    send('preview').catch(() => { status.textContent = strings[language].error; });
  });
}
initialise().catch(() => { status.textContent = strings[language].error; });