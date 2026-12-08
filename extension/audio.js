chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== 'chime') return false;
  new Audio('chime.wav').play().then(() => reply(true), () => reply(false));
  return true;
});