# Hock Tan departure model

A model from [Event Neutral](https://eventneutral.com): when will Hock Tan leave as Broadcom CEO? Built around Kalshi's `KXCEOAVGO-01JAN33` markets (before Jan 1, 2029, 2031 and 2033).

- `index.html`: the Question page (served at hock-tan-departure-model.eventneutral.com; pushing `main` publishes). `rules/`: the market's rules.
- `model/`: the interactive Model page. `model/model.js` holds the maths: causes of departure as hazards in two periods split at the award's vesting date, with death as a competing risk.
- `model/inputs.json`: the forecast's inputs. Edit inputs here only.
- The look shared by Event Neutral pages (styles, light/dark switch, D3, sliders) is loaded from `https://eventneutral.com/kit/v1/`. Its source is in the `event-neutral-site` repository.

## At each update

1. After each earnings call and annual meeting, check for succession, award or health news.
2. Add a row to the Model page's forecast-by-date table and a line to its update log.

---

Started 2026-12-02. Nothing here is financial advice.

License: MIT, see [LICENSE](LICENSE).
