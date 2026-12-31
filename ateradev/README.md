# Atera Dev's website

One page for Atera Dev, the team behind Rately. It has its own domain and hosting: nothing here is shared with Rately, and
the folder can move to a project of its own at any time (it only needs Vite).

```
npm run dev:ateradev     # work on it
npm run build:ateradev   # the finished site, in ateradev/dist/
```

**To put it online:** build it and upload what is inside `ateradev/dist/` to any hosting. It needs no database or server.

| To change | Open |
|---|---|
| Every word, the email and the number | `index.html` (the WhatsApp number is in the `send` button's link) |
| Colours, the space left and right, the 10% smaller size on computers | `src/styles/base.css`, at the top |
| A part's look | `src/styles/`: `bar`, `hero`, `services`, `work`, `steps`, `contact`; the laptop, phone and card reader: `devices` |
| The pictures on the screens | `public/img/` (keep the names and sizes) |
| The WhatsApp message, the top bar's marker, the menu | `src/main.js` |

The names, prices and numbers on the screens are examples: the line at the bottom of the page says so.
