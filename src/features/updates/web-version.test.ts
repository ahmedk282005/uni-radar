import { appRoot, isAppRoot, isNewBuild, scriptFiles } from "./web-version";

const WEB = "/uni-radar/app/_expo/static/js/web";

// Shaped like the index.html that `expo export --platform web` writes for GitHub Pages.
const page = (hash: string) => `<!doctype html><html lang="en"><head>
<meta charset="utf-8" /><title>Campus Radar</title>
<link rel="icon" href="/uni-radar/app/favicon.ico"/><link rel="apple-touch-icon" href="/uni-radar/app-icon.png"></head>
<body><div id="root"></div>
<script src="${WEB}/__expo-metro-runtime-bb21d83b.js" defer></script><script src="${WEB}/__common-93aa8b20.js" defer></script><script src="${WEB}/index-${hash}.js" defer></script>
</body></html>`;

describe("scriptFiles", () => {
  it("finds the app's scripts in index.html", () => {
    expect(scriptFiles(page("1a2b3c"))).toEqual([
      `${WEB}/__common-93aa8b20.js`,
      `${WEB}/__expo-metro-runtime-bb21d83b.js`,
      `${WEB}/index-1a2b3c.js`,
    ]);
  });

  it("ignores icons and other files", () => {
    expect(scriptFiles('<link rel="icon" href="/uni-radar/app/favicon.ico" />')).toEqual([]);
  });

  it("lists every script once, in a fixed order", () => {
    expect(scriptFiles(`${WEB}/index-b.js ${WEB}/__common-a.js ${WEB}/index-b.js`)).toEqual([
      `${WEB}/__common-a.js`,
      `${WEB}/index-b.js`,
    ]);
  });

  it("finds nothing on the development server, whose scripts aren't files", () => {
    expect(scriptFiles('<script src="/node_modules/expo-router/entry.bundle?platform=web&dev=true"></script>')).toEqual(
      [],
    );
  });
});

describe("isNewBuild", () => {
  const running = scriptFiles(page("old"));

  it("spots a deploy that changed the app", () => {
    expect(isNewBuild(running, scriptFiles(page("new")))).toBe(true);
  });

  it("stays quiet after a deploy that only changed the download page or the docs", () => {
    expect(isNewBuild(running, scriptFiles(page("old")))).toBe(false);
  });

  it("doesn't count screens' scripts loaded since the page opened", () => {
    expect(isNewBuild([...running, `${WEB}/settings-8d9b0ef1.js`], scriptFiles(page("old")))).toBe(false);
  });

  it("doesn't take an error page for a new version", () => {
    expect(isNewBuild(running, scriptFiles("<html><body>Page not found</body></html>"))).toBe(false);
  });

  it("never asks on the development server", () => {
    expect(isNewBuild([], scriptFiles(page("new")))).toBe(false);
  });
});

describe("appRoot", () => {
  it("is the folder above the app's scripts", () => {
    expect(appRoot(scriptFiles(page("1a2b3c")))).toBe("/uni-radar/app/");
  });

  it("is unknown on the development server", () => {
    expect(appRoot([])).toBeNull();
  });
});

describe("isAppRoot", () => {
  it("matches the app's address with or without the final slash", () => {
    expect(isAppRoot("/uni-radar/app", "/uni-radar/app/")).toBe(true);
    expect(isAppRoot("/uni-radar/app/", "/uni-radar/app/")).toBe(true);
  });

  it("doesn't match another screen of the app", () => {
    expect(isAppRoot("/uni-radar/app/settings", "/uni-radar/app/")).toBe(false);
  });
});
