const formats = document.querySelector('fieldset');
const choices = formats.querySelectorAll('input');
const status = document.querySelector('#status');
let savedFormat = 'hex';

chrome.storage.local.get({ colorFormat: 'hex' }).then(({ colorFormat }) => {
  const choice = Array.from(choices).find(({ value }) => value === colorFormat);
  if (choice) {
    choice.checked = true;
    savedFormat = colorFormat;
  }
  formats.disabled = false;
}).catch(() => {
  status.textContent = 'Could not load settings.';
});

formats.addEventListener('change', async ({ target }) => {
  status.textContent = '';

  try {
    await chrome.storage.local.set({ colorFormat: target.value });
    savedFormat = target.value;
  } catch {
    if (target.checked) {
      Array.from(choices).find(({ value }) => value === savedFormat).checked = true;
      status.textContent = 'Could not save the format.';
    }
  }
});
