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
    await navigator.clipboard.writeText(sRGBHex);
  } catch (error) {
    if (error.name !== 'AbortError') throw error;
  }
}
