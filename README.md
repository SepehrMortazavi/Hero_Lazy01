# Hero Lazy

[![CI](https://github.com/SepehrMortazavi/Hero_Lazy01/actions/workflows/ci.yml/badge.svg)](https://github.com/SepehrMortazavi/Hero_Lazy01/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A small daily planner in Persian for people who do not like planners. It suggests one or two tasks per area of life, and two finished tasks make a good day. It is an installable web app without a server, an account or a dependency.

**[Open the app](https://sepehrmortazavi.github.io/Hero_Lazy01/)**

<img src="docs/screenshot.png" alt="Today's tasks, voice input and settings" width="320">

## Functions

* Daily suggestions from four areas: body, mind, future and supplements
* Own tasks, sorted into an area by keywords
* Voice input in Persian: "دوشنبه ساعت ۱۰ یه قرار دکتر ثبت کن" becomes a reminder for Monday at 10
* Overview of the last seven days
* Works offline after the first visit

All data stays in the browser.

## Technology

Plain JavaScript, HTML and CSS. A service worker stores the files for offline use, and the Web Speech API provides the voice input. The sentence is analysed in the app with a few rules for days, times and keywords.

```bash
python3 -m http.server 8000   # then open http://localhost:8000
node --test                   # tests for the sentence analysis
```

## Limits

* Voice input needs a browser with the Web Speech API, for example Chrome. Some browsers send the recording to their own server for recognition.
* Reminders appear only while the app is open, because there is no server that could send them.

## License

[MIT License](LICENSE)
