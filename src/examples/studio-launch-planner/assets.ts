import maya from './assets/maya.webp';
import noah from './assets/noah.webp';
import ellis from './assets/ellis.webp';
import kai from './assets/kai.webp';

import previous from '@fortawesome/fontawesome-free/svgs/solid/chevron-left.svg?raw';
import next from '@fortawesome/fontawesome-free/svgs/solid/chevron-right.svg?raw';
import plus from '@fortawesome/fontawesome-free/svgs/solid/plus.svg?raw';
import filter from '@fortawesome/fontawesome-free/svgs/solid/filter.svg?raw';
import more from '@fortawesome/fontawesome-free/svgs/solid/ellipsis-vertical.svg?raw';
import checkIcon from '@fortawesome/fontawesome-free/svgs/solid/check.svg?raw';
import reopenIcon from '@fortawesome/fontawesome-free/svgs/solid/rotate-left.svg?raw';

export { checkIcon, reopenIcon };

// Angular emits media paths relative to its preview bundle.
const portraitUrl = (asset: string) => new URL(asset, import.meta.url).href;
export const portraits = {
  maya: portraitUrl(maya),
  noah: portraitUrl(noah),
  ellis: portraitUrl(ellis),
  kai: portraitUrl(kai),
};

const icons = { previous, next, plus, filter, more, check: checkIcon };

export function iconMask(name: keyof typeof icons): string {
  return `url("data:image/svg+xml,${encodeURIComponent(icons[name])}")`;
}
