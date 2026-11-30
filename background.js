const optionsMenuId = 'options';

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: optionsMenuId,
    title: 'Options',
    contexts: ['action'],
  });
});

chrome.contextMenus.onClicked.addListener(async ({ menuItemId }, tab) => {
  if (menuItemId !== optionsMenuId) return;

  if (tab?.id !== undefined && chrome.action.openPopup) {
    try {
      await chrome.action.setPopup({ tabId: tab.id, popup: 'options.html' });
      await chrome.action.openPopup({ windowId: tab.windowId });
      return;
    } catch (error) {
      console.debug('Could not open the toolbar popup.', error);
    } finally {
      // Clear the temporary popup so the next toolbar click picks a color.
      await chrome.action.setPopup({ tabId: tab.id, popup: '' }).catch(() => {});
    }
  }

  await chrome.windows.create({ url: 'options.html', type: 'popup', width: 270, height: 165 });
});

chrome.action.onClicked.addListener((tab) => {
  if (tab.id === undefined) return;

  // Inject directly from the toolbar click so the eyedropper gets user activation.
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: pickColor,
  }).catch((error) => console.debug('Color picker could not run on this tab.', error));
});

async function pickColor() {
  if (typeof EyeDropper === 'undefined') return;

  try {
    const { sRGBHex } = await new EyeDropper().open();
    const { colorFormat } = await chrome.storage.local.get({ colorFormat: 'hex' });
    await navigator.clipboard.writeText(formatColor(sRGBHex, colorFormat));
  } catch (error) {
    if (error.name !== 'AbortError') throw error;
  }

  // executeScript serializes pickColor, so its formatter travels with it.
  function formatColor(hex, format) {
    if (format !== 'rgb' && format !== 'hsl') return hex;

    const channels = hex.slice(1).match(/../g).map((channel) => parseInt(channel, 16));
    if (format === 'rgb') return `rgb(${channels.join(', ')})`;

    const [red, green, blue] = channels.map((channel) => channel / 255);
    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    const chroma = max - min;
    const lightness = (max + min) / 2;

    let hue = 0;
    let saturation = 0;
    if (chroma > 0) {
      if (max === red) hue = (green - blue) / chroma;
      else if (max === green) hue = (blue - red) / chroma + 2;
      else hue = (red - green) / chroma + 4;

      hue = ((hue + 6) % 6) * 60;
      saturation = chroma / (1 - Math.abs(2 * lightness - 1));
    }

    const round = (value) => Math.round(value * 100) / 100;
    return `hsl(${round(hue)}, ${round(saturation * 100)}%, ${round(lightness * 100)}%)`;
  }
}
