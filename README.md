# Candles 3DS — virtual church candles for Nintendo 3DS

**Website: https://candles3ds.github.io**

Candles 3DS is a free homebrew app for the Nintendo 3DS (Old 3DS and New 3DS): light a virtual church
candle, drag it from the cup onto the stand with the stylus, and if your 3DS is online the candle shows up
live on [candles3ds.github.io](https://candles3ds.github.io) — with the name it was lit for, a counter of
all candles ever lit, and the Dome Repair Fund (virtual money only).

## Install
1. A 3DS with custom firmware ([3ds.hacks.guide](https://3ds.hacks.guide/)).
2. Download [`candles3ds.3dsx`](https://candles3ds.github.io/candles3ds.3dsx) and put it into `/3ds/` on the SD card.
3. Launch it from the Homebrew Launcher. Sound needs `dspfirm.cdc` (run DSP1 once).

## Website backend
App source code: https://github.com/lucasAnni/candles3ds

`supabase.sql` creates the database (Supabase, free tier). Put the project URL and anon key into `config.js`.

Photos and recordings: Wikimedia Commons, see [credits.txt](credits.txt). Not affiliated with Nintendo.
