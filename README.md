# Little Explorer 🌍

A free, picture-first learning app for young children who don't read yet.
Module 1: **Flags of the world**: discover flags, find each country's continent, and spot it on the map.
Spoken in **English, French or Arabic** using the voice built into the device.

Works in Safari on iPad and Chrome on Android. Once it has been opened, it also works **offline**.

---

## Put it online with GitHub Pages (free, about 10 minutes)

1. Create a free account at <https://github.com> if you don't have one.
2. Click **+ → New repository**. Name it `little-explorer`, choose **Public**, and click **Create repository**.
3. On the new repository page, click **uploading an existing file**.
4. Unzip `little-explorer.zip` on your computer. Open the unzipped folder, select **everything inside it** (index.html, core, modules, icons, vendor, …), and drag it into the browser window.
   Make sure `index.html` sits at the top level of the repository, not inside a sub-folder.
5. Wait for the upload to finish, then click **Commit changes**.
6. Go to **Settings → Pages**. Under *Build and deployment*, set **Source: Deploy from a branch**, **Branch: main**, folder **/(root)**, then click **Save**.
7. After 1 to 2 minutes, the page shows your address: `https://<your-username>.github.io/little-explorer/`

## Install it on the devices

- **iPad (Safari):** open the address, tap **Share** (the square with an arrow), then **Add to Home Screen**.
- **Android (Chrome):** open the address, tap **⋮**, then **Add to Home screen** (or **Install app**).

Open it once while online so everything is saved for offline use.

## Voices

The app speaks with the device's own voices. If a language sounds wrong or stays silent:

- **iPad:** Settings → Accessibility → Spoken Content → Voices → install *Arabic* / *French* / *English* (choose an "Enhanced" voice for better quality).
- **Android:** Settings → System → Languages → Text-to-speech output → Google → Install voice data → install the language.

The parent corner shows ✓ or ⚠️ next to each language.

## Parent corner

On the home screen, **hold the 🔒 button for about 3 seconds**. From there you can:

- choose the language (English / Français / العربية)
- enter the child's name
- turn sounds on or off
- show written names, for when he starts reading
- see progress by continent and the flags that need practice
- unlock more flags, or reset progress

Progress is saved on each device separately, so the iPad and the phone each keep their own.

## How it adapts

- Each flag has a level from 0 to 5. A correct first answer moves it up a level. A mistake moves it down and brings the flag back sooner.
- New flags arrive in packs of 6, once most of the current ones are well known (level 3 or higher).
- The games unlock gradually:
  - **A. Find the flag** (hear a name, tap its flag): choices grow from 2 to 4, and look-alike flags appear later.
  - **B. Which continent?** (tap the right animal or continent): once 6 flags are at level 2.
  - **C. Find it on the map:** for flags at level 3 or higher.
  - **D. Memory pairs** (flag ↔ country shape): a bonus round every 3rd session.
- A flag that reaches level 5 earns a sticker in the passport 🛂.

## Module 2: Holy Quran (القرآن الكريم)

- A path of surahs: Al-Fatiha, then An-Nas back up to An-Naba. Each surah has its own colour, and a memorized surah turns green ✅👑.
- **▶ اِسْتَمِعْ:** the whole surah is recited by Sheikh Al-Husary (Al-Muallim), and each verse is highlighted as it is recited.
- **🔁 آيَةً آيَةً:** the sheikh recites one verse, then it's the child's turn («دَوْرُكَ»). In the parent corner you choose how it moves on: a button, automatically, or by microphone (the next verse plays when he stops talking). You can also set the number of repetitions and turn «الربط» (linking the verses) on or off.
- **Parent corner:** mark each surah as not started / in progress / memorized ✅. A "download all the audio" button makes it work offline.
- Audio needs internet the first time. Each verse is then kept on the device.

## Updating the app later

Upload the changed files to the same repository using **Add file → Upload files**, then **Commit**. The devices pick up the new version the next time the app is opened online, sometimes on the second opening.

## Adding new learning modules later

The app is a hub. Each module lives in `modules/<name>/` and is listed in `modules/registry.js`. The hub's locked tiles (Letters, Numbers, Animals, Colours) are placeholders for future modules. A module exports `init(core)`, `render(path, root, core)` and, optionally, `parentPanel(box, core)` and `stop()`. It can use the shared services: speech, sound effects, stars, storage and translations.

After adding files, regenerate `sw.js` so the new files are cached for offline use. The build script is provided with the source.

See `CREDITS.md` for the open data used.
