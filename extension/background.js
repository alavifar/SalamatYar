const api = globalThis.browser ?? chrome;
const periods = { eye: 20, move: 30, water: 60 };
let pending = Promise.resolve();

function enqueue(task) {
  const result = pending.then(task);
  pending = result.catch(console.error);
  return result;
}

async function settings() {
  return { enabled: true, sound: true, lang: api.i18n.getUILanguage().startsWith('fa') ? 'fa' : 'en',
    ...periods, ...(await api.storage.local.get('settings')).settings };
}

async function schedule(config, reset = false) {
  for (const key of Object.keys(periods)) {
    const name = 'health-' + key;
    if (!config.enabled) {
      await api.alarms.clear(name);
    } else if (reset || !(await api.alarms.get(name))) {
      await api.alarms.create(name, { periodInMinutes: config[key] });
    }
  }
}

const messages = {
  fa: { eye: ['استراحت چشم', '۲۰ ثانیه به نقطه‌ای در فاصله‌ی حدود ۶ متر نگاه کنید.'],
    move: ['وقت تحرک', 'بلند شوید و دو دقیقه کمی راه بروید یا حرکت کنید.'],
    water: ['یادآور آب', 'اگر نیاز دارید، کمی آب بنوشید.'] },
  en: { eye: ['Eye break', 'Look about 6 metres (20 feet) away for 20 seconds.'],
    move: ['Movement break', 'Stand and walk or move gently for two minutes.'],
    water: ['Water reminder', 'Take a drink of water if you need one.'] }
};

async function playChime() {
  if (!api.offscreen) {
    await new Audio(api.runtime.getURL('chime.wav')).play();
    return;
  }
  const contexts = await api.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'], documentUrls: [api.runtime.getURL('audio.html')]
  });
  if (!contexts.length) {
    await api.offscreen.createDocument({
      url: 'audio.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Play the optional reminder chime.'
    });
  }
  await api.runtime.sendMessage({ type: 'chime' });
}

async function remind(key, config, preview = false) {
  const [title, message] = messages[config.lang][key];
  await api.notifications.create('health-' + key, {
    type: 'basic', iconUrl: api.runtime.getURL('icon.png'),
    title: preview ? (config.lang === 'fa' ? 'پیش‌نمایش · ' : 'Preview · ') + title : title, message
  });
  if (config.sound) await playChime().catch(console.warn);
}

function initialise() {
  enqueue(async () => schedule(await settings()));
}
api.runtime.onInstalled.addListener(initialise);
api.runtime.onStartup.addListener(initialise);
api.alarms.onAlarm.addListener(({ name }) => {
  const key = name.slice('health-'.length);
  if (!name.startsWith('health-') || !Object.hasOwn(periods, key)) return;
  enqueue(async () => {
    const config = await settings();
    if (config.enabled) await remind(key, config);
  });
});

api.runtime.onMessage.addListener((message, sender, reply) => {
  if (!['settings', 'save', 'preview'].includes(message?.type)) return false;
  enqueue(async () => {
    if (message.type === 'preview') return remind('eye', await settings(), true);
    const config = await settings();
    if (message.type === 'settings') {
      await schedule(config);
      return config;
    }
    const input = message.settings ?? {};
    const next = { enabled: input.enabled === true, sound: input.sound === true, lang: input.lang === 'fa' ? 'fa' : 'en' };
    for (const key of Object.keys(periods)) {
      const minutes = Number(input[key]);
      next[key] = Number.isInteger(minutes) && minutes >= 1 && minutes <= 240 ? minutes : periods[key];
    }
    await api.storage.local.set({ settings: next });
    await schedule(next, Object.keys(periods).some(key => config[key] !== next[key]));
    return next;
  }).then(value => reply({ value }), error => reply({ error: String(error) }));
  return true;
});
