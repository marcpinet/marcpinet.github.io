/* The seasonal effect of the homepage band. Off on every visit: nothing is downloaded until
   the button is pressed. The season follows the date; ?season=summer (or winter, spring,
   autumn) forces one, to preview it. */

const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
const LABELS = { winter: 'snow', spring: 'dandelions', summer: 'pool', autumn: 'rain' };

const button = document.querySelector('.season-toggle');
const band = document.querySelector('.hero-band');

if (button && band) {
  const asked = new URLSearchParams(location.search).get('season');
  // Dec-Feb, Mar-May, Jun-Aug, Sep-Nov
  const today = SEASONS[Math.floor(((new Date().getMonth() + 1) % 12) / 3)];
  const season = SEASONS.includes(asked) ? asked : today;

  let effect = null;
  let on = false;

  function label() {
    const text = `Turn the ${LABELS[season]} ${on ? 'off' : 'on'}`;
    button.setAttribute('aria-pressed', on);
    button.setAttribute('aria-label', text);
    button.title = text;
  }

  button.addEventListener('click', async () => {
    on = !on;
    label();
    if (!on) {
      if (effect) effect.stop();
      delete band.dataset.season;
      return;
    }
    band.dataset.season = season;
    try {
      if (!effect) {
        band.querySelector('.season-layer').dataset.season = season;
        const { default: Effect } = await import(`./seasons/${season}.js`);
        effect = effect || new Effect(band, band.querySelector('.season-layer'));
      }
      if (on) effect.start(); // it may have been turned off while loading
    } catch (error) {
      console.error('Seasonal effect unavailable', error);
      on = false;
      delete band.dataset.season;
      label();
    }
  });

  button.dataset.season = season;
  button.hidden = false;
  label();
}
