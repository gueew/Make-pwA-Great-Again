<p align="center">
  <img src="extension/icons/icon128.png" alt="BestPWA icon" width="80">
</p>

<h1 align="center">BestPWA</h1>

<p align="center">
  <img src="README/screenshot.png" alt="BestPWA popup interface" width="360">
</p>

BestPWA is a Chromium browser extension that lets you choose a PWA window's title bar color.

***This extension requires that you create shortcut as an app (in single window) for the website you are intending to change the color.*** 
See https://support.google.com/chrome_webstore/answer/3060053?hl=en for more details.

It is especially useful web the web developper did not specified the color for his website and when the color inferred by Chrome is ugly.

Each website can have separate active and inactive title bar colors for light and dark mode. The extension selects the matching colors automatically using the browser or system `prefers-color-scheme` setting.

Enable **Match page header color automatically** in the extension popup to match the title bar to the page's visible top area. It samples several points and refreshes after scrolling, resizing, or page style/content changes; turn it off to use the custom colors.

You can also use it to easily distinguish windows when you have lots of them opened or when you want to quickly discriminate the current environment (DEV, TEST or PRODUCTION) you are working on.

No data is sent to a webserver, all informations are stored locally on your device.



## Install


## Licence
This project is licensed under the AGPL-3.0 License - see the LICENSE.md file for details
