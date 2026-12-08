# SalamatYar browser extension

Schedules eye, movement and water reminders while the browser is running. Defaults are 20, 30 and 60 minutes. The popup offers Persian and English, sound, pause, intervals and a preview. Settings are local. The extension does not request website or browsing-history access.

## Install from this GitHub release

- Chrome: extract the Chrome ZIP, open `chrome://extensions`, enable Developer mode, then choose **Load unpacked** and select the extracted folder containing `manifest.json`.
- Firefox: extract the Firefox ZIP, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select the extracted `manifest.json`. Standard Firefox removes temporary add-ons on restart. Persistent installation requires a Mozilla-signed build.

Enable system notifications for the browser to see reminders.

## Build

From this directory, run `node build.mjs`. The output folders each contain a browser-specific manifest at their root.
