/** What the menu and footer have to know about the page. */
export interface AboutLinks {
  hasPage: boolean;
  hasFounder: boolean;
}

export const NO_ABOUT: AboutLinks = { hasPage: false, hasFounder: false };
