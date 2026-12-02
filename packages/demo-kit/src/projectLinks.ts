/** GitHub and npm icon links shared by the showcase, playgrounds and example pages. */

export const GITHUB_REPO_URL = 'https://github.com/nexgraph/nexgraph';
export const NPM_CORE_URL = 'https://www.npmjs.com/package/@nexgraph/core';
export const NPM_REACT_URL = 'https://www.npmjs.com/package/@nexgraph/react';

export type ProjectLinksFlavor = 'core' | 'react';

const CSS_ID = 'ng-project-links-css';

const CSS = `
.ng-project-links {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ng-project-links a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid #203640;
  border-radius: 4px;
  background: rgba(15, 18, 23, 0.86);
  color: #91a6af;
  text-decoration: none;
  border-bottom: none;
  transition: color .15s, border-color .15s, background .15s;
}
.ng-project-links a:hover,
.ng-project-links a:focus-visible {
  color: #59d8e8;
  border-color: #59d8e8;
  background: rgba(89, 216, 232, 0.1);
  outline: none;
}
.ng-project-links svg {
  width: 15px;
  height: 15px;
  fill: currentColor;
  display: block;
}
.ng-project-links--header a {
  width: 24px;
  height: 24px;
  background: transparent;
}
.ng-project-links--header svg {
  width: 13px;
  height: 13px;
}
.ex-top .ng-project-links {
  pointer-events: auto;
}
`;

const GITHUB_SVG =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';

const NPM_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.763 0C.786 0 0 .786 0 1.763v20.474C0 23.214.786 24 1.763 24h20.474c.977 0 1.763-.786 1.763-1.763V1.763C24 .786 23.214 0 22.237 0zM5.13 5.323l13.837.019-.009 13.836h-3.464l.01-10.382h-3.456L11.99 19.15H5.113z"/></svg>';

export function projectLinksFlavorFromPath(pathname = location.pathname): ProjectLinksFlavor {
  return pathname.includes('/react') ? 'react' : 'core';
}

export function npmUrlFor(flavor: ProjectLinksFlavor): string {
  return flavor === 'react' ? NPM_REACT_URL : NPM_CORE_URL;
}

function ensureCss(): void {
  if (document.getElementById(CSS_ID)) return;
  const style = document.createElement('style');
  style.id = CSS_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}

export function projectLinksElement(
  flavor: ProjectLinksFlavor,
  variant: 'page' | 'header' = 'page',
): HTMLElement {
  ensureCss();
  const nav = document.createElement('nav');
  nav.className = variant === 'header' ? 'ng-project-links ng-project-links--header' : 'ng-project-links';
  nav.setAttribute('aria-label', 'Nexgraph on GitHub and npm');
  const npmUrl = npmUrlFor(flavor);
  const npmLabel = flavor === 'react' ? '@nexgraph/react on npm' : '@nexgraph/core on npm';
  nav.innerHTML = [
    `<a href="${GITHUB_REPO_URL}" target="_blank" rel="noopener noreferrer" aria-label="Nexgraph on GitHub" title="GitHub">${GITHUB_SVG}</a>`,
    `<a href="${npmUrl}" target="_blank" rel="noopener noreferrer" aria-label="${npmLabel}" title="npm">${NPM_SVG}</a>`,
  ].join('');
  return nav;
}

/** Append icon links to an example page header (`.ex-top`) when present. */
export function mountProjectLinksOnExampleHeader(
  flavor: ProjectLinksFlavor = projectLinksFlavorFromPath(),
): HTMLElement | null {
  const header = document.querySelector('.ex-top');
  if (!(header instanceof HTMLElement)) return null;
  const existing = header.querySelector('.ng-project-links');
  if (existing instanceof HTMLElement) return existing;
  const nav = projectLinksElement(flavor, 'page');
  header.appendChild(nav);
  return nav;
}
