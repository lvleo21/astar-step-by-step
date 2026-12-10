/**
 * Ids of the screens Game stacks over the field (see GLOSSARY.md and
 * docs/adr/0001-screens-live-in-the-headless-core.md):
 * - title: title screen shown on load
 * - menu: pause menu (settings tabs, Continuar, Passo a passo)
 * - about: about screen
 * - guide: algorithm guide
 * - settings: the settings tabs opened from the title screen
 */
export const Screen = Object.freeze({
  TITLE: 'title',
  MENU: 'menu',
  ABOUT: 'about',
  GUIDE: 'guide',
  SETTINGS: 'settings',
});

const IDS = Object.freeze(Object.values(Screen));

/** Whether `id` names a screen. */
export function isScreen(id) {
  return IDS.includes(id);
}
